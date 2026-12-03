import { spawn } from 'child_process';
import fs from 'fs/promises';
import { DatabaseSync } from 'node:sqlite';
import os from 'os';
import path from 'path';
import type { CodingLanguageId, CodingProblem, CodingTestCase, LanguageId } from './src/types.ts';

export type ExecutionVerdict =
  | 'Accepted'
  | 'Wrong Answer'
  | 'Compile Error'
  | 'Runtime Error'
  | 'Time Limit Exceeded';

export interface TestCaseExecutionResult {
  id: string;
  label: string;
  isHidden: boolean;
  passed: boolean;
  input: string | null;
  expectedOutput: string | null;
  actualOutput: string;
  stderr: string;
  status: 'Passed' | 'Wrong Answer' | 'Runtime Error' | 'Time Limit Exceeded';
}

export interface CodingExecutionResponse {
  verdict: ExecutionVerdict;
  mode: 'run' | 'submit';
  language: CodingLanguageId;
  compileError: string | null;
  stdout: string;
  stderr: string;
  passedCount: number;
  totalCount: number;
  results: TestCaseExecutionResult[];
}

export interface JavaAiOutput {
  compiled: boolean;
  compileError: string;
  cases: Array<{
    stdout: string;
    stderr: string;
    runtimeError: boolean;
  }>;
}

export interface PlaygroundRunResult {
  stdout: string;
  stderr: string;
  compileError: string | null;
  hasError: boolean;
  errorType: 'compile' | 'runtime' | 'timeout' | null;
  executionTimeMs: number;
  engine: string;
}

const MAX_OUTPUT_BYTES = 64 * 1024;
const COMPILE_TIMEOUT_MS = 9000;
const RUN_TIMEOUT_MS = 4000;
const WANDBOX_TIMEOUT_MS = 14000;

export function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/\s+$/g, ''))
    .join('\n')
    .trim();
}

interface ProcessResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timedOut: boolean;
}

function runCommandProcess(
  command: string,
  args: string[],
  cwd: string,
  stdinInput: string,
  timeoutMs: number
): Promise<ProcessResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      shell: false,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let settled = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);

    child.stdout.on('data', (chunk: Buffer) => {
      if (stdout.length < MAX_OUTPUT_BYTES) {
        stdout += chunk.toString('utf8');
      }
    });

    child.stderr.on('data', (chunk: Buffer) => {
      if (stderr.length < MAX_OUTPUT_BYTES) {
        stderr += chunk.toString('utf8');
      }
    });

    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });

    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        stdout: stdout.slice(0, MAX_OUTPUT_BYTES),
        stderr: stderr.slice(0, MAX_OUTPUT_BYTES),
        exitCode: code,
        timedOut,
      });
    });

    if (stdinInput) {
      child.stdin.write(stdinInput.endsWith('\n') ? stdinInput : `${stdinInput}\n`);
    }
    child.stdin.end();
  });
}

async function hasCommand(cmd: string): Promise<boolean> {
  try {
    const res = await runCommandProcess('which', [cmd], os.tmpdir(), '', 2000);
    return res.exitCode === 0 && res.stdout.trim().length > 0;
  } catch {
    return false;
  }
}

interface WandboxResponse {
  status?: string;
  signal?: string;
  compiler_output?: string;
  compiler_error?: string;
  compiler_message?: string;
  program_output?: string;
  program_error?: string;
}

function normalizeJavaForSingleFile(code: string): string {
  // Wandbox compiles as prog.java, so `public class Foo` would fail filename check unless non-public.
  return code.replace(/\bpublic\s+(?=(?:final\s+|abstract\s+)?class\s+[A-Za-z_][A-Za-z0-9_]*)/g, '');
}

async function runJavaOnWandbox(
  code: string,
  stdinInput: string
): Promise<{
  compiled: boolean;
  compileError: string;
  stdout: string;
  stderr: string;
  runtimeError: boolean;
  timedOut: boolean;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WANDBOX_TIMEOUT_MS);

  try {
    const preparedCode = normalizeJavaForSingleFile(code);
    const res = await fetch('https://wandbox.org/api/compile.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        compiler: 'openjdk-jdk-21+35',
        code: preparedCode,
        stdin: stdinInput,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`Java execution service returned status ${res.status}.`);
    }

    const data = (await res.json()) as WandboxResponse;
    const compilerErr = (data.compiler_error || data.compiler_message || '').trim();
    const hasSignalTimeout = Boolean(data.signal && /KILL|XCPU|TERM/i.test(data.signal));

    // Wandbox leaves status undefined or non-zero when compilation fails.
    if (compilerErr && !data.program_output && !data.program_error && data.status !== '0') {
      return {
        compiled: false,
        compileError: compilerErr,
        stdout: '',
        stderr: compilerErr,
        runtimeError: false,
        timedOut: false,
      };
    }

    const exitNonZero = data.status !== undefined && data.status !== '0';
    return {
      compiled: true,
      compileError: '',
      stdout: (data.program_output ?? '').slice(0, MAX_OUTPUT_BYTES),
      stderr: (data.program_error ?? '').slice(0, MAX_OUTPUT_BYTES),
      runtimeError: exitNonZero && !hasSignalTimeout,
      timedOut: hasSignalTimeout,
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        compiled: true,
        compileError: '',
        stdout: '',
        stderr: 'Java execution timed out.',
        runtimeError: false,
        timedOut: true,
      };
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function splitSqlStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = '';
  let inSingle = false;
  let inDouble = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    const next = sql[i + 1] ?? '';

    if (inLineComment) {
      current += ch;
      if (ch === '\n') inLineComment = false;
      continue;
    }

    if (inBlockComment) {
      current += ch;
      if (ch === '*' && next === '/') {
        current += '/';
        i++;
        inBlockComment = false;
      }
      continue;
    }

    if (!inSingle && !inDouble) {
      if (ch === '-' && next === '-') {
        current += '--';
        i++;
        inLineComment = true;
        continue;
      }
      if (ch === '/' && next === '*') {
        current += '/*';
        i++;
        inBlockComment = true;
        continue;
      }
    }

    if (ch === "'" && !inDouble) {
      if (inSingle && next === "'") {
        current += "''";
        i++;
        continue;
      }
      inSingle = !inSingle;
      current += ch;
      continue;
    }

    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      current += ch;
      continue;
    }

    if (ch === ';' && !inSingle && !inDouble) {
      const trimmed = current.trim();
      if (trimmed) statements.push(trimmed);
      current = '';
      continue;
    }

    current += ch;
  }

  const tail = current.trim();
  if (tail) statements.push(tail);
  return statements;
}

function formatSqlTable(columns: string[], rows: Array<Record<string, unknown>>): string {
  const stringRows = rows.map((row) =>
    columns.map((col) => {
      const val = row[col];
      if (val === null || val === undefined) return 'NULL';
      return String(val);
    })
  );

  const widths = columns.map((col, colIdx) => {
    let maxW = col.length;
    for (const r of stringRows) {
      if (r[colIdx].length > maxW) maxW = r[colIdx].length;
    }
    return Math.min(maxW, 48);
  });

  const padCell = (text: string, width: number) =>
    text.length > width ? `${text.slice(0, Math.max(0, width - 1))}…` : text.padEnd(width, ' ');

  const headerLine = columns.map((c, idx) => padCell(c, widths[idx])).join(' | ');
  const sepLine = widths.map((w) => '-'.repeat(w)).join('-+-');
  const bodyLines = stringRows.map((r) =>
    r.map((cell, idx) => padCell(cell, widths[idx])).join(' | ')
  );

  return [headerLine, sepLine, ...bodyLines, `(${rows.length} row${rows.length === 1 ? '' : 's'})`].join(
    '\n'
  );
}

function executeSqlInMemory(sql: string): PlaygroundRunResult {
  const startedAt = Date.now();
  const db = new DatabaseSync(':memory:');

  try {
    const statements = splitSqlStatements(sql);
    if (statements.length === 0) {
      return {
        stdout: '',
        stderr: 'No SQL statements found.',
        compileError: null,
        hasError: true,
        errorType: 'compile',
        executionTimeMs: Date.now() - startedAt,
        engine: 'SQLite In-Memory',
      };
    }

    const outputs: string[] = [];
    let statementsExecuted = 0;

    for (const rawStmt of statements) {
      // Strip leading comments so pure comment blocks don't crash prepare()
      const stripped = rawStmt
        .replace(/^\s*(?:--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/\s*)*/g, '')
        .trim();
      if (!stripped) continue;

      const stmt = db.prepare(stripped);
      const cols = stmt.columns().map((c) => c.name);
      statementsExecuted++;

      if (cols.length > 0) {
        const rows = stmt.all() as Array<Record<string, unknown>>;
        outputs.push(formatSqlTable(cols, rows));
      } else {
        stmt.run();
      }
    }

    if (outputs.length === 0 && statementsExecuted > 0) {
      outputs.push(`${statementsExecuted} SQL statement${statementsExecuted === 1 ? '' : 's'} executed successfully.`);
    }

    return {
      stdout: outputs.join('\n\n'),
      stderr: '',
      compileError: null,
      hasError: false,
      errorType: null,
      executionTimeMs: Date.now() - startedAt,
      engine: 'SQLite In-Memory',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'SQL execution failed.';
    return {
      stdout: '',
      stderr: msg,
      compileError: msg,
      hasError: true,
      errorType: 'compile',
      executionTimeMs: Date.now() - startedAt,
      engine: 'SQLite In-Memory',
    };
  } finally {
    db.close();
  }
}

export async function runPlaygroundCode(params: {
  language: LanguageId;
  code: string;
  stdin?: string;
}): Promise<PlaygroundRunResult> {
  const { language, code, stdin = '' } = params;
  const startedAt = Date.now();

  if (language === 'sql') {
    return executeSqlInMemory(code);
  }

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'playground-run-'));
  try {
    if (language === 'python') {
      const filePath = path.join(tempDir, 'main.py');
      await fs.writeFile(filePath, code, 'utf8');

      const syntaxCheck = await runCommandProcess(
        'python3',
        ['-m', 'py_compile', filePath],
        tempDir,
        '',
        COMPILE_TIMEOUT_MS
      );
      if (syntaxCheck.exitCode !== 0) {
        const errText = syntaxCheck.stderr.trim() || 'Python syntax error.';
        return {
          stdout: '',
          stderr: errText,
          compileError: errText,
          hasError: true,
          errorType: 'compile',
          executionTimeMs: Date.now() - startedAt,
          engine: 'Python 3.11',
        };
      }

      const runRes = await runCommandProcess('python3', ['-u', filePath], tempDir, stdin, RUN_TIMEOUT_MS);
      const hasRuntimeError = runRes.exitCode !== 0 && !runRes.timedOut;
      return {
        stdout: runRes.stdout.slice(0, MAX_OUTPUT_BYTES),
        stderr: runRes.timedOut
          ? 'Execution timed out (limit: 4 seconds).'
          : runRes.stderr.slice(0, MAX_OUTPUT_BYTES),
        compileError: null,
        hasError: runRes.timedOut || hasRuntimeError,
        errorType: runRes.timedOut ? 'timeout' : hasRuntimeError ? 'runtime' : null,
        executionTimeMs: Date.now() - startedAt,
        engine: 'Python 3.11',
      };
    }

    if (language === 'cpp') {
      const srcPath = path.join(tempDir, 'main.cpp');
      const binPath = path.join(tempDir, 'main');
      await fs.writeFile(srcPath, code, 'utf8');

      const compileRes = await runCommandProcess(
        'g++',
        ['-std=c++17', '-O2', srcPath, '-o', binPath],
        tempDir,
        '',
        COMPILE_TIMEOUT_MS
      );
      if (compileRes.timedOut || compileRes.exitCode !== 0) {
        const errText =
          compileRes.stderr.trim() ||
          (compileRes.timedOut ? 'C++ compilation timed out.' : 'C++ compilation failed.');
        return {
          stdout: '',
          stderr: errText,
          compileError: errText,
          hasError: true,
          errorType: compileRes.timedOut ? 'timeout' : 'compile',
          executionTimeMs: Date.now() - startedAt,
          engine: 'GCC C++17',
        };
      }

      const runRes = await runCommandProcess(binPath, [], tempDir, stdin, RUN_TIMEOUT_MS);
      const hasRuntimeError = runRes.exitCode !== 0 && !runRes.timedOut;
      return {
        stdout: runRes.stdout.slice(0, MAX_OUTPUT_BYTES),
        stderr: runRes.timedOut
          ? 'Execution timed out (limit: 4 seconds).'
          : runRes.stderr.slice(0, MAX_OUTPUT_BYTES),
        compileError: null,
        hasError: runRes.timedOut || hasRuntimeError,
        errorType: runRes.timedOut ? 'timeout' : hasRuntimeError ? 'runtime' : null,
        executionTimeMs: Date.now() - startedAt,
        engine: 'GCC C++17',
      };
    }

    // Java (Primary Language): native javac/java if available, otherwise OpenJDK 21 via Wandbox
    const hasJavac = (await hasCommand('javac')) && (await hasCommand('java'));
    if (hasJavac) {
      const classMatch = code.match(/public\s+class\s+([A-Za-z_][A-Za-z0-9_]*)/);
      const className = classMatch?.[1] || 'Main';
      const srcPath = path.join(tempDir, `${className}.java`);
      await fs.writeFile(srcPath, code, 'utf8');

      const compileRes = await runCommandProcess('javac', [srcPath], tempDir, '', COMPILE_TIMEOUT_MS);
      if (compileRes.timedOut || compileRes.exitCode !== 0) {
        const errText = compileRes.stderr.trim() || 'Java compilation failed.';
        return {
          stdout: '',
          stderr: errText,
          compileError: errText,
          hasError: true,
          errorType: compileRes.timedOut ? 'timeout' : 'compile',
          executionTimeMs: Date.now() - startedAt,
          engine: 'OpenJDK (Local)',
        };
      }

      const runRes = await runCommandProcess(
        'java',
        ['-cp', tempDir, className],
        tempDir,
        stdin,
        RUN_TIMEOUT_MS
      );
      const hasRuntimeError = runRes.exitCode !== 0 && !runRes.timedOut;
      return {
        stdout: runRes.stdout.slice(0, MAX_OUTPUT_BYTES),
        stderr: runRes.timedOut
          ? 'Execution timed out (limit: 4 seconds).'
          : runRes.stderr.slice(0, MAX_OUTPUT_BYTES),
        compileError: null,
        hasError: runRes.timedOut || hasRuntimeError,
        errorType: runRes.timedOut ? 'timeout' : hasRuntimeError ? 'runtime' : null,
        executionTimeMs: Date.now() - startedAt,
        engine: 'OpenJDK (Local)',
      };
    }

    const remoteJava = await runJavaOnWandbox(code, stdin);
    if (!remoteJava.compiled) {
      return {
        stdout: '',
        stderr: remoteJava.compileError,
        compileError: remoteJava.compileError,
        hasError: true,
        errorType: 'compile',
        executionTimeMs: Date.now() - startedAt,
        engine: 'OpenJDK 21',
      };
    }

    return {
      stdout: remoteJava.stdout,
      stderr: remoteJava.timedOut ? 'Java execution timed out.' : remoteJava.stderr,
      compileError: null,
      hasError: remoteJava.timedOut || remoteJava.runtimeError,
      errorType: remoteJava.timedOut
        ? 'timeout'
        : remoteJava.runtimeError
          ? 'runtime'
          : null,
      executionTimeMs: Date.now() - startedAt,
      engine: 'OpenJDK 21',
    };
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

function buildTestCaseResult(
  tc: CodingTestCase,
  index: number,
  actualStdout: string,
  stderr: string,
  hasRuntimeError: boolean,
  timedOut: boolean,
  isSubmit: boolean
): TestCaseExecutionResult {
  const isHidden = isSubmit && !tc.isSample;
  const normalizedActual = normalizeOutput(actualStdout);
  const normalizedExpected = normalizeOutput(tc.expectedOutput);

  let status: TestCaseExecutionResult['status'];
  let passed = false;

  if (timedOut) {
    status = 'Time Limit Exceeded';
  } else if (hasRuntimeError) {
    status = 'Runtime Error';
  } else if (normalizedActual === normalizedExpected) {
    status = 'Passed';
    passed = true;
  } else {
    status = 'Wrong Answer';
  }

  return {
    id: tc.id,
    label: isHidden ? `Hidden Case ${index + 1}` : `Sample Case ${index + 1}`,
    isHidden,
    passed,
    input: isHidden ? null : tc.input,
    expectedOutput: isHidden ? null : tc.expectedOutput,
    actualOutput: isHidden && !passed ? '(hidden)' : actualStdout.trimEnd(),
    stderr: stderr.trim(),
    status,
  };
}

function computeVerdict(results: TestCaseExecutionResult[]): ExecutionVerdict {
  if (results.some((r) => r.status === 'Time Limit Exceeded')) {
    return 'Time Limit Exceeded';
  }
  if (results.some((r) => r.status === 'Runtime Error')) {
    return 'Runtime Error';
  }
  if (results.length > 0 && results.every((r) => r.passed)) {
    return 'Accepted';
  }
  return 'Wrong Answer';
}

export async function executeCodingSubmission(
  problem: CodingProblem,
  language: CodingLanguageId,
  code: string,
  mode: 'run' | 'submit'
): Promise<CodingExecutionResponse> {
  const selectedCases =
    mode === 'run'
      ? problem.testCases.filter((tc) => tc.isSample)
      : problem.testCases;
  const casesToRun = selectedCases.length > 0 ? selectedCases : problem.testCases.slice(0, 1);

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'coding-practice-'));

  try {
    if (language === 'python') {
      const filePath = path.join(tempDir, 'main.py');
      await fs.writeFile(filePath, code, 'utf8');

      const syntaxCheck = await runCommandProcess(
        'python3',
        ['-m', 'py_compile', filePath],
        tempDir,
        '',
        COMPILE_TIMEOUT_MS
      );
      if (syntaxCheck.exitCode !== 0) {
        return {
          verdict: 'Compile Error',
          mode,
          language,
          compileError: syntaxCheck.stderr.trim() || 'Python syntax error.',
          stdout: '',
          stderr: syntaxCheck.stderr.trim(),
          passedCount: 0,
          totalCount: casesToRun.length,
          results: [],
        };
      }

      const results: TestCaseExecutionResult[] = [];
      for (let i = 0; i < casesToRun.length; i++) {
        const tc = casesToRun[i];
        const runRes = await runCommandProcess(
          'python3',
          ['-u', filePath],
          tempDir,
          tc.input,
          RUN_TIMEOUT_MS
        );
        results.push(
          buildTestCaseResult(
            tc,
            i,
            runRes.stdout,
            runRes.stderr,
            runRes.exitCode !== 0 && !runRes.timedOut,
            runRes.timedOut,
            mode === 'submit'
          )
        );
      }

      const first = results[0];
      return {
        verdict: computeVerdict(results),
        mode,
        language,
        compileError: null,
        stdout: first?.isHidden ? '' : first?.actualOutput ?? '',
        stderr: results.find((r) => r.stderr)?.stderr ?? '',
        passedCount: results.filter((r) => r.passed).length,
        totalCount: results.length,
        results,
      };
    }

    if (language === 'cpp') {
      const srcPath = path.join(tempDir, 'main.cpp');
      const binPath = path.join(tempDir, 'main');
      await fs.writeFile(srcPath, code, 'utf8');

      const compileRes = await runCommandProcess(
        'g++',
        ['-std=c++17', '-O2', srcPath, '-o', binPath],
        tempDir,
        '',
        COMPILE_TIMEOUT_MS
      );
      if (compileRes.timedOut || compileRes.exitCode !== 0) {
        return {
          verdict: 'Compile Error',
          mode,
          language,
          compileError:
            compileRes.stderr.trim() ||
            (compileRes.timedOut ? 'C++ compilation timed out.' : 'C++ compilation failed.'),
          stdout: '',
          stderr: compileRes.stderr.trim(),
          passedCount: 0,
          totalCount: casesToRun.length,
          results: [],
        };
      }

      const results: TestCaseExecutionResult[] = [];
      for (let i = 0; i < casesToRun.length; i++) {
        const tc = casesToRun[i];
        const runRes = await runCommandProcess(binPath, [], tempDir, tc.input, RUN_TIMEOUT_MS);
        results.push(
          buildTestCaseResult(
            tc,
            i,
            runRes.stdout,
            runRes.stderr,
            runRes.exitCode !== 0 && !runRes.timedOut,
            runRes.timedOut,
            mode === 'submit'
          )
        );
      }

      const first = results[0];
      return {
        verdict: computeVerdict(results),
        mode,
        language,
        compileError: null,
        stdout: first?.isHidden ? '' : first?.actualOutput ?? '',
        stderr: results.find((r) => r.stderr)?.stderr ?? '',
        passedCount: results.filter((r) => r.passed).length,
        totalCount: results.length,
        results,
      };
    }

    // Java: run natively with javac/java if installed, otherwise genuine OpenJDK 21 via Wandbox
    const hasJavac = (await hasCommand('javac')) && (await hasCommand('java'));
    if (hasJavac) {
      const classMatch = code.match(/public\s+class\s+([A-Za-z_][A-Za-z0-9_]*)/);
      const className = classMatch?.[1] || 'Main';
      const srcPath = path.join(tempDir, `${className}.java`);
      await fs.writeFile(srcPath, code, 'utf8');

      const compileRes = await runCommandProcess('javac', [srcPath], tempDir, '', COMPILE_TIMEOUT_MS);
      if (compileRes.timedOut || compileRes.exitCode !== 0) {
        return {
          verdict: 'Compile Error',
          mode,
          language,
          compileError: compileRes.stderr.trim() || 'Java compilation failed.',
          stdout: '',
          stderr: compileRes.stderr.trim(),
          passedCount: 0,
          totalCount: casesToRun.length,
          results: [],
        };
      }

      const results: TestCaseExecutionResult[] = [];
      for (let i = 0; i < casesToRun.length; i++) {
        const tc = casesToRun[i];
        const runRes = await runCommandProcess(
          'java',
          ['-cp', tempDir, className],
          tempDir,
          tc.input,
          RUN_TIMEOUT_MS
        );
        results.push(
          buildTestCaseResult(
            tc,
            i,
            runRes.stdout,
            runRes.stderr,
            runRes.exitCode !== 0 && !runRes.timedOut,
            runRes.timedOut,
            mode === 'submit'
          )
        );
      }

      const first = results[0];
      return {
        verdict: computeVerdict(results),
        mode,
        language,
        compileError: null,
        stdout: first?.isHidden ? '' : first?.actualOutput ?? '',
        stderr: results.find((r) => r.stderr)?.stderr ?? '',
        passedCount: results.filter((r) => r.passed).length,
        totalCount: results.length,
        results,
      };
    }

    const results: TestCaseExecutionResult[] = [];
    for (let i = 0; i < casesToRun.length; i++) {
      const tc = casesToRun[i];
      const remoteRes = await runJavaOnWandbox(code, tc.input);
      if (!remoteRes.compiled) {
        return {
          verdict: 'Compile Error',
          mode,
          language,
          compileError: remoteRes.compileError || 'Java compilation failed.',
          stdout: '',
          stderr: remoteRes.compileError || '',
          passedCount: 0,
          totalCount: casesToRun.length,
          results: [],
        };
      }
      results.push(
        buildTestCaseResult(
          tc,
          i,
          remoteRes.stdout,
          remoteRes.stderr,
          remoteRes.runtimeError,
          remoteRes.timedOut,
          mode === 'submit'
        )
      );
    }

    const first = results[0];
    return {
      verdict: computeVerdict(results),
      mode,
      language,
      compileError: null,
      stdout: first?.isHidden ? '' : first?.actualOutput ?? '',
      stderr: results.find((r) => r.stderr)?.stderr ?? '',
      passedCount: results.filter((r) => r.passed).length,
      totalCount: results.length,
      results,
    };
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}
