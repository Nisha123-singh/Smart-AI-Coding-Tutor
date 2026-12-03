import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { CODING_PROBLEMS } from './src/data/codingProblems.ts';
import { executeCodingSubmission, runPlaygroundCode } from './serverCodingRunner.ts';
import {
  adminAccountExists,
  authenticatePortalUser,
  createAdminAccount,
  createStudentAccount,
  deleteSnippetForUser,
  getAdminOverview,
  getOrCreateActiveInvite,
  getProgressByUser,
  getRequireStudentInvite,
  incrementStudentInviteUse,
  insertLocalSubmission,
  issueAuthToken,
  listSnippetsByUser,
  listSubmissionsByUser,
  recordSolvedProblemInProgress,
  rotateStudentInvite,
  saveSnippetForUser,
  setRequireStudentInvite,
  upsertLocalProgress,
  verifyAuthToken,
  verifyStudentInviteCode,
  type DailyActivityEntry,
  type PublicPortalUser,
} from './serverDb.ts';
import {
  deleteCodeSnippet,
  saveCodeDebugLog,
  saveCodeLabRun,
  saveCodeSnippet,
  saveCodingSubmission,
  saveLearnerProgress,
  savePortalUser,
  saveTutorInteraction,
} from './serverSupabase.ts';
import type { CodingLanguageId, LanguageId } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface GeminiCallOptions {
  contents: string;
  systemInstruction: string;
  responseMimeType?: string;
  responseSchema?: unknown;
}

class RequestTimeoutError extends Error {
  status = 504;
  constructor(message = 'The AI Tutor took too long to respond. Please try again.') {
    super(message);
    this.name = 'RequestTimeoutError';
  }
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs = 12000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new RequestTimeoutError()), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 15000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface ChatMessagePayload {
  role: 'user' | 'assistant';
  content: string;
}

function extractErrorMessage(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as { error?: { message?: string }; message?: string };
      if (parsed?.error?.message) return parsed.error.message;
      if (parsed?.message) return parsed.message;
    } catch {
      // Keep original message
    }
  }
  return raw;
}

function getReadableApiError(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; message?: string };
  const rawMessage = extractErrorMessage(errObj?.message || 'Unable to reach AI Tutor right now.');
  const status = typeof errObj?.status === 'number' ? errObj.status : 500;

  if (rawMessage.includes('GEMINI_API_KEY is not configured')) {
    return {
      status: 500,
      message: 'API key is not configured. Please check Settings > Secrets.',
    };
  }
  if (status === 403 || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Please check your API key in Settings > Secrets.',
    };
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Rate limit reached. Please wait a moment and try again.',
    };
  }
  if (status === 504 || rawMessage.includes('took too long') || rawMessage.includes('aborted')) {
    return {
      status: 504,
      message: 'The AI service timed out while generating your answer. Please try again.',
    };
  }
  if (status === 503 || rawMessage.includes('UNAVAILABLE') || rawMessage.includes('high demand')) {
    return {
      status: 503,
      message: 'The AI Tutor service is experiencing temporary high demand. Please try again in a few seconds.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
  };
}

function isRetryableError(error: unknown): boolean {
  const errObj = error as { status?: number; message?: string; name?: string };
  const status = errObj?.status;
  const msg = errObj?.message || '';
  const name = errObj?.name || '';
  return (
    status === 504 ||
    status === 503 ||
    status === 502 ||
    status === 500 ||
    name === 'AbortError' ||
    msg.includes('aborted') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('took too long') ||
    msg.includes('ECONNRESET') ||
    msg.includes('ETIMEDOUT')
  );
}

async function generateWithResilience(ai: GoogleGenAI, options: GeminiCallOptions) {
  const models: Array<{ name: string; useThinkingLow: boolean; timeoutMs: number }> = [
    { name: 'gemini-4-hydrogen', useThinkingLow: true, timeoutMs: 16000 },
    { name: 'gemini-3.1-flash-lite', useThinkingLow: false, timeoutMs: 16000 },
  ];

  let lastError: unknown;
  for (let idx = 0; idx < models.length; idx++) {
    const candidate = models[idx];
    try {
      const config: Record<string, unknown> = {
        systemInstruction: options.systemInstruction,
      };
      if (candidate.useThinkingLow) {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      }
      if (options.responseMimeType) {
        config.responseMimeType = options.responseMimeType;
      }
      if (options.responseSchema) {
        config.responseSchema = options.responseSchema;
      }

      return await withTimeout(
        ai.models.generateContent({
          model: candidate.name,
          contents: options.contents,
          config,
        }),
        candidate.timeoutMs
      );
    } catch (error) {
      lastError = error;
      if (idx === models.length - 1 || !isRetryableError(error)) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
  }
  throw lastError;
}

function getBearerUser(req: Request): PublicPortalUser | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) return null;
  return verifyAuthToken(token);
}

function isValidEmail(email: unknown): email is string {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim();
  return trimmed.length >= 5 && trimmed.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/auth/admin/status', (_req, res) => {
    res.json({ adminExists: adminAccountExists() });
  });

  app.post('/api/auth/admin/signup', (req, res) => {
    const { name, email, password } = req.body as {
      name?: unknown;
      email?: unknown;
      password?: unknown;
    };

    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      res.status(400).json({ error: 'Please enter a valid admin name (2–80 characters).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Admin password must be between 8 and 128 characters.' });
      return;
    }

    const result = createAdminAccount(name, email, password);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    const token = issueAuthToken(result.user);
    void savePortalUser(result.user);
    res.status(201).json({ token, user: result.user });
  });

  app.post('/api/auth/admin/login', (req, res) => {
    const { email, password } = req.body as {
      email?: unknown;
      password?: unknown;
    };

    if (!isValidEmail(email) || typeof password !== 'string' || !password) {
      res.status(400).json({ error: 'Please enter your admin email and password.' });
      return;
    }

    const user = authenticatePortalUser(email, password, 'admin');
    if (!user) {
      res.status(401).json({ error: 'Invalid admin email or password.' });
      return;
    }

    const token = issueAuthToken(user);
    res.json({ token, user });
  });

  app.get('/api/student/invite/status', (req, res) => {
    const rawCode = typeof req.query.code === 'string' ? req.query.code.trim() : '';
    const requireInvite = getRequireStudentInvite();
    const inviteValid = rawCode ? verifyStudentInviteCode(rawCode) : false;
    res.json({ requireInvite, inviteValid });
  });

  app.post('/api/auth/student/signup', (req, res) => {
    const { name, email, password, inviteCode } = req.body as {
      name?: unknown;
      email?: unknown;
      password?: unknown;
      inviteCode?: unknown;
    };

    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      res.status(400).json({ error: 'Please enter your full name (2–80 characters).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const codeStr = typeof inviteCode === 'string' ? inviteCode.trim() : '';
    const inviteValid = codeStr ? verifyStudentInviteCode(codeStr) : false;
    if (getRequireStudentInvite() && !inviteValid) {
      res.status(403).json({
        error: 'An active Admin invite link is required to create a student account.',
      });
      return;
    }

    const result = createStudentAccount(name, email, password);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    if (inviteValid) {
      incrementStudentInviteUse(codeStr);
    }

    const token = issueAuthToken(result.user);
    void savePortalUser(result.user);
    res.status(201).json({ token, user: result.user });
  });

  app.post('/api/auth/student/login', (req, res) => {
    const { email, password } = req.body as {
      email?: unknown;
      password?: unknown;
    };

    if (!isValidEmail(email) || typeof password !== 'string' || !password) {
      res.status(400).json({ error: 'Please enter your student email and password.' });
      return;
    }

    const user = authenticatePortalUser(email, password, 'student');
    if (!user) {
      res.status(401).json({ error: 'Invalid student email or password.' });
      return;
    }

    const token = issueAuthToken(user);
    res.json({ token, user });
  });

  app.get('/api/auth/session', (req, res) => {
    const user = getBearerUser(req);
    if (!user) {
      res.status(401).json({ error: 'Session is invalid or expired.' });
      return;
    }
    res.json({ user });
  });

  app.get('/api/student/me/results', (req, res) => {
    const user = getBearerUser(req);
    if (!user) {
      res.status(401).json({ error: 'Please sign in to your student account.' });
      return;
    }
    if (user.role !== 'student') {
      res.status(403).json({ error: 'Student access required.' });
      return;
    }

    res.json({
      user,
      submissions: listSubmissionsByUser(user.id),
      progress: getProgressByUser(user.id),
    });
  });

  app.get('/api/admin/overview', (req, res) => {
    const user = getBearerUser(req);
    if (!user) {
      res.status(401).json({ error: 'Please sign in as admin to view student results.' });
      return;
    }
    if (user.role !== 'admin') {
      res.status(403).json({ error: 'Admin privileges required.' });
      return;
    }

    res.json(getAdminOverview(user.id));
  });

  app.post('/api/admin/invite/rotate', (req, res) => {
    const user = getBearerUser(req);
    if (!user) {
      res.status(401).json({ error: 'Please sign in as admin.' });
      return;
    }
    if (user.role !== 'admin') {
      res.status(403).json({ error: 'Admin privileges required.' });
      return;
    }

    const activeInvite = rotateStudentInvite(user.id);
    const requireInvite = getRequireStudentInvite();
    res.json({ activeInvite, requireInvite });
  });

  app.post('/api/admin/invite/policy', (req, res) => {
    const user = getBearerUser(req);
    if (!user) {
      res.status(401).json({ error: 'Please sign in as admin.' });
      return;
    }
    if (user.role !== 'admin') {
      res.status(403).json({ error: 'Admin privileges required.' });
      return;
    }

    const { requireInvite } = req.body as { requireInvite?: unknown };
    if (typeof requireInvite !== 'boolean') {
      res.status(400).json({ error: 'requireInvite must be a boolean.' });
      return;
    }

    const updated = setRequireStudentInvite(requireInvite);
    const activeInvite = getOrCreateActiveInvite(user.id);
    res.json({ activeInvite, requireInvite: updated });
  });

  app.post('/api/tutor/chat', async (req, res) => {
    try {
      const { messages, language, codeContext, userId, userEmail, uiLanguage } = req.body as {
        messages?: ChatMessagePayload[];
        language?: string;
        codeContext?: string;
        userId?: string;
        userEmail?: string | null;
        uiLanguage?: string;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Please provide at least one message.' });
        return;
      }

      const ai = getAiClient();
      const focusNote =
        language && language !== 'General'
          ? `The student is currently focusing on ${language}. Prioritize examples in ${language} unless they ask about another language.`
          : 'The student is learning beginner programming across Python, Java, C++, and SQL.';
      const hindiNote =
        uiLanguage === 'hi'
          ? '\n- IMPORTANT: Reply in clear, simple Hindi (Devanagari script), keeping programming keywords, syntax, and code blocks in standard English/code.'
          : '';

      const codeNote = codeContext?.trim()
        ? `\n\nThe student also shared this code from the Code Lab:\n\`\`\`\n${codeContext.trim()}\n\`\`\``
        : '';

      const systemInstruction = `You are a patient, encouraging, beginner-friendly coding tutor for "Smart AI Coding Tutor".
${focusNote}
Guidelines:
- Explain concepts in plain, everyday language with short paragraphs.
- Include short, clear, runnable code examples in fenced markdown blocks (\`\`\`python, \`\`\`java, \`\`\`cpp, or \`\`\`sql).
- Point out common beginner mistakes gently and suggest one small next step to practice.
- Keep responses concise (around 120-250 words unless a detailed walkthrough is requested).${hindiNote}`;

      const recentMessages = messages.slice(-10);
      const formattedHistory = recentMessages
        .slice(0, -1)
        .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content}`)
        .join('\n\n');

      const latestUserMessage = recentMessages[recentMessages.length - 1]?.content ?? '';
      const prompt = formattedHistory
        ? `Previous conversation:\n${formattedHistory}\n\nStudent's new question: ${latestUserMessage}${codeNote}`
        : `${latestUserMessage}${codeNote}`;

      const response = await generateWithResilience(ai, {
        contents: prompt,
        systemInstruction,
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Received an empty response from the AI Tutor.' });
        return;
      }

      void saveTutorInteraction({
        userId,
        userEmail,
        language: language || 'General',
        question: latestUserMessage,
        reply,
      });

      res.json({ reply });
    } catch (error) {
      const { status, message } = getReadableApiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.get('/api/snippets', (req, res) => {
    const user = getBearerUser(req);
    if (!user) {
      res.status(401).json({ error: 'Sign in to access your saved code snippets.' });
      return;
    }
    res.json({ snippets: listSnippetsByUser(user.id) });
  });

  app.post('/api/snippets', (req, res) => {
    const user = getBearerUser(req);
    if (!user) {
      res.status(401).json({ error: 'Sign in to save code snippets to your account.' });
      return;
    }

    const { id, title, language, code, stdin } = req.body as {
      id?: unknown;
      title?: unknown;
      language?: unknown;
      code?: unknown;
      stdin?: unknown;
    };

    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    if (!cleanTitle || cleanTitle.length > 100) {
      res.status(400).json({ error: 'Please provide a snippet title (1–100 characters).' });
      return;
    }

    if (language !== 'java' && language !== 'python' && language !== 'cpp' && language !== 'sql') {
      res.status(400).json({ error: 'Unsupported language for saved snippet.' });
      return;
    }

    if (typeof code !== 'string' || !code.trim() || code.length > 25000) {
      res.status(400).json({ error: 'Code must be non-empty and under 25,000 characters.' });
      return;
    }

    const cleanStdin = typeof stdin === 'string' ? stdin.slice(0, 10000) : '';
    const snippetId = typeof id === 'string' && id.trim() ? id.trim().slice(0, 80) : undefined;

    const saved = saveSnippetForUser({
      id: snippetId,
      userId: user.id,
      title: cleanTitle,
      language,
      code,
      stdin: cleanStdin,
    });

    void saveCodeSnippet(saved);
    res.status(201).json({ snippet: saved });
  });

  app.delete('/api/snippets/:id', (req, res) => {
    const user = getBearerUser(req);
    if (!user) {
      res.status(401).json({ error: 'Sign in to delete your saved code snippets.' });
      return;
    }

    const snippetId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!snippetId) {
      res.status(400).json({ error: 'Snippet ID is required.' });
      return;
    }

    const deleted = deleteSnippetForUser(snippetId, user.id);
    if (!deleted) {
      res.status(404).json({ error: 'Snippet not found for your account.' });
      return;
    }

    void deleteCodeSnippet(snippetId, user.id);
    res.json({ ok: true });
  });

  app.post('/api/lab/run', async (req, res) => {
    try {
      const { language, code, stdin, userId, userEmail } = req.body as {
        language?: string;
        code?: string;
        stdin?: string;
        userId?: string;
        userEmail?: string | null;
      };

      if (typeof code !== 'string' || !code.trim()) {
        res.status(400).json({ error: 'Write some code before running it.' });
        return;
      }

      if (code.length > 25000) {
        res.status(400).json({ error: 'Code is too long (maximum 25,000 characters).' });
        return;
      }

      if (language !== 'java' && language !== 'python' && language !== 'cpp' && language !== 'sql') {
        res.status(400).json({ error: 'Unsupported language. Choose Java, Python, C++, or SQL.' });
        return;
      }

      const targetLang: LanguageId = language;
      const safeStdin = typeof stdin === 'string' ? stdin.slice(0, 10000) : '';

      const sessionUser = getBearerUser(req);
      const resolvedUserId = sessionUser ? sessionUser.id : userId;
      const resolvedUserEmail = sessionUser ? sessionUser.email : userEmail;

      const execResult = await runPlaygroundCode({
        language: targetLang,
        code,
        stdin: safeStdin,
      });

      const targetLanguageName =
        targetLang === 'java'
          ? 'Java'
          : targetLang === 'cpp'
            ? 'C++'
            : targetLang === 'sql'
              ? 'SQL'
              : 'Python';

      void saveCodeLabRun({
        userId: resolvedUserId,
        userEmail: resolvedUserEmail,
        language: targetLanguageName,
        code,
        stdout: execResult.compileError || execResult.stdout || execResult.stderr,
        hasError: execResult.hasError,
      });

      res.json(execResult);
    } catch (error) {
      const { status, message } = getReadableApiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/coding-practice/execute', async (req, res) => {
    try {
      const { problemId, language, code, mode, userId, userName, userEmail } = req.body as {
        problemId?: string;
        language?: string;
        code?: string;
        mode?: string;
        userId?: string;
        userName?: string;
        userEmail?: string | null;
      };

      const sessionUser = getBearerUser(req);
      const resolvedUserId =
        sessionUser?.role === 'student'
          ? sessionUser.id
          : typeof userId === 'string' && userId.trim()
            ? userId.trim().slice(0, 128)
            : 'guest';
      const resolvedUserName =
        sessionUser?.role === 'student'
          ? sessionUser.name
          : typeof userName === 'string' && userName.trim()
            ? userName.trim().slice(0, 128)
            : typeof userEmail === 'string' && userEmail.trim()
              ? userEmail.split('@')[0]
              : 'Guest';
      const resolvedUserEmail =
        sessionUser?.role === 'student'
          ? sessionUser.email
          : typeof userEmail === 'string' && userEmail.trim()
            ? userEmail.trim().slice(0, 256)
            : null;

      const problem = CODING_PROBLEMS.find((p) => p.id === problemId);
      if (!problem) {
        res.status(404).json({ error: 'Selected coding problem was not found.' });
        return;
      }

      if (language !== 'python' && language !== 'java' && language !== 'cpp') {
        res.status(400).json({ error: 'Unsupported language. Choose Python, Java, or C++.' });
        return;
      }

      if (typeof code !== 'string' || !code.trim()) {
        res.status(400).json({ error: 'Write some code before running or submitting.' });
        return;
      }

      if (code.length > 25000) {
        res.status(400).json({ error: 'Code is too long (maximum 25,000 characters).' });
        return;
      }

      const execMode: 'run' | 'submit' = mode === 'submit' ? 'submit' : 'run';
      const targetLang: CodingLanguageId = language;

      const executionResult = await executeCodingSubmission(problem, targetLang, code, execMode);

      try {
        insertLocalSubmission({
          userId: resolvedUserId,
          userName: resolvedUserName,
          userEmail: resolvedUserEmail,
          problemId: problem.id,
          problemTitle: problem.title,
          language: targetLang,
          mode: execMode,
          code,
          verdict: executionResult.verdict,
          passedCount: executionResult.passedCount,
          totalCount: executionResult.totalCount,
        });

        if (execMode === 'submit' && executionResult.verdict === 'Accepted' && sessionUser?.role === 'student') {
          recordSolvedProblemInProgress({
            userId: resolvedUserId,
            userName: resolvedUserName,
            userEmail: resolvedUserEmail,
            problemId: problem.id,
          });
        }
      } catch (dbErr) {
        console.warn('Local coding submission persist warning:', dbErr);
      }

      void saveCodingSubmission({
        userId: resolvedUserId,
        userName: resolvedUserName,
        userEmail: resolvedUserEmail,
        problemId: problem.id,
        problemTitle: problem.title,
        language: targetLang,
        mode: execMode,
        code,
        verdict: executionResult.verdict,
        passedCount: executionResult.passedCount,
        totalCount: executionResult.totalCount,
      });

      res.json(executionResult);
    } catch (error) {
      const { status, message } = getReadableApiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/debugger/analyze', async (req, res) => {
    try {
      const { language, code, userId, userEmail, uiLanguage } = req.body as {
        language?: string;
        code?: string;
        userId?: string;
        userEmail?: string | null;
        uiLanguage?: string;
      };

      if (typeof code !== 'string' || !code.trim()) {
        res.status(400).json({ error: 'Write or paste some code before debugging.' });
        return;
      }

      if (code.length > 25000) {
        res.status(400).json({ error: 'Code is too long (maximum 25,000 characters).' });
        return;
      }

      const targetLanguage =
        language === 'java'
          ? 'Java'
          : language === 'cpp'
            ? 'C++'
            : language === 'sql'
              ? 'SQL'
              : 'Python';

      const numberedCode = code
        .split('\n')
        .map((line, index) => `${index + 1}: ${line}`)
        .join('\n');

      const ai = getAiClient();
      const hindiInstruction =
        uiLanguage === 'hi'
          ? ' Write summary, errorType, whyItOccurred, and howFixWorks in clear, simple Hindi (Devanagari), while keeping category strictly one of "Syntax Error", "Logical Error", or "Runtime Risk" and keeping correctedCode standard.'
          : '';

      const response = await generateWithResilience(ai, {
        contents: `Language: ${targetLanguage}

Line-numbered code to debug:
\`\`\`
${numberedCode}
\`\`\`

Inspect this ${targetLanguage} code carefully for BOTH syntax errors and common logical/runtime bugs (such as off-by-one bounds, assignment = instead of comparison ==, division by zero, missing colons/semicolons, uninitialized variables, missing GROUP BY in SQL, or infinite loops).
Return:
1. "hasErrors": true if any syntax, logical, or runtime error exists, otherwise false.
2. "summary": 1-2 sentence beginner-friendly summary of the findings.
3. "errors": array of every detected issue, each with:
   - "category": strictly one of "Syntax Error", "Logical Error", or "Runtime Risk"
   - "errorType": concise error name (e.g. "Missing Colon", "Off-by-One Loop Bound", "Assignment in Condition", "Division by Zero Risk")
   - "lineNumber": exact line number or range based on the numbered lines above (e.g. "Line 4" or "Lines 5-6")
   - "whyItOccurred": simple plain-English explanation of why this error happens for a beginner
4. "correctedCode": the full corrected ${targetLanguage} code (without line number prefixes or markdown fences).
5. "howFixWorks": clear plain-English explanation of how the corrected code works and resolves the issues.`,
        systemInstruction:
          `You are an accurate, beginner-friendly Code Debugger for Java, Python, C++, and SQL. Detect every syntax error, logical bug, and runtime risk using exact line numbers, explain causes in simple English, and provide clean runnable corrected code.${hindiInstruction}`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            hasErrors: {
              type: Type.BOOLEAN,
              description: 'True if syntax, logical, or runtime errors are present.',
            },
            summary: {
              type: Type.STRING,
              description: 'Short plain-English overview of the debug findings.',
            },
            errors: {
              type: Type.ARRAY,
              description: 'List of detected syntax and logical errors.',
              items: {
                type: Type.OBJECT,
                properties: {
                  category: {
                    type: Type.STRING,
                    description: 'One of: Syntax Error, Logical Error, Runtime Risk.',
                  },
                  errorType: {
                    type: Type.STRING,
                    description: 'Specific error type name.',
                  },
                  lineNumber: {
                    type: Type.STRING,
                    description: 'Exact line reference such as "Line 4".',
                  },
                  whyItOccurred: {
                    type: Type.STRING,
                    description: 'Simple English explanation of why the error occurred.',
                  },
                },
                required: ['category', 'errorType', 'lineNumber', 'whyItOccurred'],
              },
            },
            correctedCode: {
              type: Type.STRING,
              description: 'Complete corrected code without markdown fences or line numbers.',
            },
            howFixWorks: {
              type: Type.STRING,
              description: 'Plain-English explanation of how the correction works.',
            },
          },
          required: ['hasErrors', 'summary', 'errors', 'correctedCode', 'howFixWorks'],
        },
      });

      const rawJson = (response.text ?? '{}')
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '');
      const parsed = JSON.parse(rawJson) as {
        hasErrors?: boolean;
        summary?: string;
        errors?: Array<{
          category?: string;
          errorType?: string;
          lineNumber?: string;
          whyItOccurred?: string;
        }>;
        correctedCode?: string;
        howFixWorks?: string;
      };

      const normalizedErrors = Array.isArray(parsed.errors)
        ? parsed.errors.map((e) => ({
            category:
              e.category === 'Syntax Error' ||
              e.category === 'Logical Error' ||
              e.category === 'Runtime Risk'
                ? e.category
                : 'Logical Error',
            errorType: e.errorType || 'Code Issue',
            lineNumber: e.lineNumber || 'General',
            whyItOccurred: e.whyItOccurred || '',
          }))
        : [];

      const debugPayload = {
        hasErrors: Boolean(parsed.hasErrors) || normalizedErrors.length > 0,
        summary: parsed.summary ?? 'Debug analysis completed.',
        errors: normalizedErrors,
        correctedCode: (parsed.correctedCode ?? code)
          .replace(/^```[a-z+#]*\n?/i, '')
          .replace(/\n?```$/, ''),
        howFixWorks: parsed.howFixWorks ?? '',
      };

      void saveCodeDebugLog({
        userId,
        userEmail,
        language: targetLanguage,
        code,
        hasErrors: debugPayload.hasErrors,
        errorCount: debugPayload.errors.length,
        summary: debugPayload.summary,
      });

      res.json(debugPayload);
    } catch (error) {
      const { status, message } = getReadableApiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/supabase/progress', async (req, res) => {
    try {
      const { userId, userName, userEmail, progress } = req.body as {
        userId?: string;
        userName?: string;
        userEmail?: string | null;
        progress?: {
          completedLessons?: string[];
          lessonCompletedAt?: Record<string, string>;
          quizAnswers?: Record<string, number>;
          codeRuns?: number;
          tutorQuestions?: number;
          solvedProblems?: string[];
          solvedDebugChallenges?: string[];
          dailyActivity?: Record<string, DailyActivityEntry>;
          unlockedAchievements?: Record<string, string>;
          lastVisitedLanguage?: string;
        };
      };

      if (!progress || typeof progress !== 'object') {
        res.status(400).json({ error: 'Invalid progress payload.' });
        return;
      }

      const sessionUser = getBearerUser(req);
      const resolvedUserId =
        sessionUser?.role === 'student'
          ? sessionUser.id
          : typeof userId === 'string' && userId.trim()
            ? userId.trim().slice(0, 128)
            : 'guest';
      const resolvedUserName =
        sessionUser?.role === 'student'
          ? sessionUser.name
          : typeof userName === 'string' && userName.trim()
            ? userName.trim().slice(0, 128)
            : typeof userEmail === 'string' && userEmail.trim()
              ? userEmail.split('@')[0]
              : 'Guest';
      const resolvedUserEmail =
        sessionUser?.role === 'student'
          ? sessionUser.email
          : typeof userEmail === 'string' && userEmail.trim()
            ? userEmail.trim().slice(0, 256)
            : null;

      const completedLessons = Array.isArray(progress.completedLessons)
        ? progress.completedLessons
        : [];
      const lessonCompletedAt =
        progress.lessonCompletedAt && typeof progress.lessonCompletedAt === 'object'
          ? progress.lessonCompletedAt
          : {};
      const quizAnswers =
        progress.quizAnswers && typeof progress.quizAnswers === 'object'
          ? progress.quizAnswers
          : {};
      const codeRuns = typeof progress.codeRuns === 'number' ? progress.codeRuns : 0;
      const tutorQuestions =
        typeof progress.tutorQuestions === 'number' ? progress.tutorQuestions : 0;
      const solvedProblems = Array.isArray(progress.solvedProblems)
        ? progress.solvedProblems
        : [];
      const solvedDebugChallenges = Array.isArray(progress.solvedDebugChallenges)
        ? progress.solvedDebugChallenges
        : [];
      const dailyActivity =
        progress.dailyActivity && typeof progress.dailyActivity === 'object'
          ? progress.dailyActivity
          : {};
      const unlockedAchievements =
        progress.unlockedAchievements && typeof progress.unlockedAchievements === 'object'
          ? progress.unlockedAchievements
          : {};
      const lastVisitedLanguage =
        typeof progress.lastVisitedLanguage === 'string'
          ? progress.lastVisitedLanguage
          : 'java';

      try {
        upsertLocalProgress({
          userId: resolvedUserId,
          userName: resolvedUserName,
          userEmail: resolvedUserEmail,
          completedLessons,
          lessonCompletedAt,
          quizAnswers,
          codeRuns,
          tutorQuestions,
          solvedProblems,
          solvedDebugChallenges,
          dailyActivity,
          unlockedAchievements,
          lastVisitedLanguage,
        });
      } catch (dbErr) {
        console.warn('Local learner_progress persist warning:', dbErr);
      }

      const result = await saveLearnerProgress({
        userId: resolvedUserId,
        userName: resolvedUserName,
        userEmail: resolvedUserEmail,
        completedLessons,
        lessonCompletedAt,
        quizAnswers,
        codeRuns,
        tutorQuestions,
        solvedProblems,
        solvedDebugChallenges,
        dailyActivity,
        unlockedAchievements,
        lastVisitedLanguage,
      });

      res.json(result);
    } catch (error) {
      const { status, message } = getReadableApiError(error);
      res.status(status).json({ error: message });
    }
  });

  // Ensure any unknown /api/* route always returns JSON instead of falling through to HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Ensure Express middleware errors on /api/* return JSON instead of HTML error pages
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api') || req.originalUrl.startsWith('/api')) {
      const { status, message } = getReadableApiError(err);
      res.status(status).json({ error: message });
      return;
    }
    next(err);
  });

  const distPath = path.resolve(__dirname, 'dist');
  const isProduction = process.env.NODE_ENV === 'production' || (process.env.npm_lifecycle_event === 'start' && fs.existsSync(distPath));

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart AI Coding Tutor server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
