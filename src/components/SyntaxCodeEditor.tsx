import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { LanguageId } from '../types';

interface SyntaxCodeEditorProps {
  id: string;
  ariaLabel: string;
  value: string;
  language: LanguageId;
  placeholder?: string;
  onChange: (value: string) => void;
  minHeightClass?: string;
  maxHeightClass?: string;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
  animateKey?: string | number;
}

type TokenType = 'plain' | 'keyword' | 'type' | 'string' | 'comment' | 'number' | 'directive';

interface CodeToken {
  type: TokenType;
  text: string;
}

const KEYWORD_SETS: Record<LanguageId, Set<string>> = {
  java: new Set([
    'public',
    'private',
    'protected',
    'class',
    'interface',
    'extends',
    'implements',
    'static',
    'final',
    'void',
    'return',
    'if',
    'else',
    'for',
    'while',
    'do',
    'switch',
    'case',
    'break',
    'continue',
    'default',
    'new',
    'import',
    'package',
    'try',
    'catch',
    'finally',
    'throw',
    'throws',
    'true',
    'false',
    'null',
    'this',
    'super',
  ]),
  python: new Set([
    'def',
    'class',
    'return',
    'if',
    'elif',
    'else',
    'for',
    'while',
    'break',
    'continue',
    'pass',
    'import',
    'from',
    'as',
    'in',
    'is',
    'not',
    'and',
    'or',
    'try',
    'except',
    'finally',
    'with',
    'lambda',
    'yield',
    'True',
    'False',
    'None',
    'global',
    'async',
    'await',
  ]),
  cpp: new Set([
    'int',
    'long',
    'double',
    'float',
    'char',
    'bool',
    'void',
    'auto',
    'const',
    'using',
    'namespace',
    'std',
    'class',
    'struct',
    'public',
    'private',
    'return',
    'if',
    'else',
    'for',
    'while',
    'do',
    'switch',
    'case',
    'break',
    'continue',
    'true',
    'false',
    'nullptr',
    'new',
    'delete',
    'template',
    'typename',
  ]),
  sql: new Set([
    'SELECT',
    'FROM',
    'WHERE',
    'INSERT',
    'INTO',
    'VALUES',
    'UPDATE',
    'SET',
    'DELETE',
    'CREATE',
    'TABLE',
    'DROP',
    'ALTER',
    'PRIMARY',
    'KEY',
    'NOT',
    'NULL',
    'AND',
    'OR',
    'ORDER',
    'BY',
    'GROUP',
    'HAVING',
    'LIMIT',
    'AS',
    'JOIN',
    'INNER',
    'LEFT',
    'RIGHT',
    'ON',
    'ASC',
    'DESC',
    'DISTINCT',
  ]),
};

const TYPE_SETS: Record<LanguageId, Set<string>> = {
  java: new Set([
    'int',
    'long',
    'double',
    'float',
    'boolean',
    'char',
    'byte',
    'short',
    'String',
    'System',
    'Scanner',
    'Arrays',
    'ArrayList',
    'List',
    'Map',
    'HashMap',
    'Math',
    'Integer',
    'Object',
  ]),
  python: new Set([
    'print',
    'input',
    'len',
    'range',
    'int',
    'float',
    'str',
    'list',
    'dict',
    'set',
    'tuple',
    'sum',
    'max',
    'min',
    'sorted',
    'enumerate',
    'map',
    'zip',
  ]),
  cpp: new Set([
    'string',
    'vector',
    'map',
    'set',
    'pair',
    'cin',
    'cout',
    'endl',
    'getline',
    'sort',
    'size_t',
  ]),
  sql: new Set([
    'INT',
    'INTEGER',
    'TEXT',
    'VARCHAR',
    'REAL',
    'FLOAT',
    'BOOLEAN',
    'DATE',
    'COUNT',
    'SUM',
    'AVG',
    'MIN',
    'MAX',
    'ROUND',
  ]),
};

function tokenizeLine(line: string, language: LanguageId): CodeToken[] {
  const tokens: CodeToken[] = [];
  const keywords = KEYWORD_SETS[language];
  const types = TYPE_SETS[language];
  let i = 0;

  while (i < line.length) {
    const ch = line[i];

    // Comments
    if (
      (language === 'python' && ch === '#') ||
      (language === 'sql' && line.startsWith('--', i)) ||
      ((language === 'java' || language === 'cpp') && line.startsWith('//', i))
    ) {
      tokens.push({ type: 'comment', text: line.slice(i) });
      break;
    }

    // C++ preprocessor directives
    if (language === 'cpp' && ch === '#' && line.slice(0, i).trim() === '') {
      tokens.push({ type: 'directive', text: line.slice(i) });
      break;
    }

    // Strings (' or ")
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\' && j + 1 < line.length) {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      tokens.push({ type: 'string', text: line.slice(i, j) });
      i = j;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_]/.test(line[i - 1]))) {
      let j = i;
      while (j < line.length && /[0-9._xXa-fA-FlL]/.test(line[j])) {
        j += 1;
      }
      tokens.push({ type: 'number', text: line.slice(i, j) });
      i = j;
      continue;
    }

    // Identifiers / Keywords
    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (j < line.length && /[A-Za-z0-9_]/.test(line[j])) {
        j += 1;
      }
      const word = line.slice(i, j);
      const checkWord = language === 'sql' ? word.toUpperCase() : word;
      if (keywords.has(checkWord)) {
        tokens.push({ type: 'keyword', text: word });
      } else if (types.has(checkWord)) {
        tokens.push({ type: 'type', text: word });
      } else {
        tokens.push({ type: 'plain', text: word });
      }
      i = j;
      continue;
    }

    // Any other characters batched together
    let j = i + 1;
    while (
      j < line.length &&
      !/[A-Za-z0-9_"'#/-]/.test(line[j])
    ) {
      j += 1;
    }
    tokens.push({ type: 'plain', text: line.slice(i, j) });
    i = j;
  }

  return tokens;
}

const TOKEN_CLASSES: Record<TokenType, string> = {
  plain: 'text-slate-100',
  keyword: 'text-sky-400 font-semibold',
  type: 'text-amber-300',
  string: 'text-emerald-300',
  comment: 'text-slate-400 italic',
  number: 'text-purple-300',
  directive: 'text-rose-300',
};

export function SyntaxCodeEditor({
  id,
  ariaLabel,
  value,
  language,
  placeholder,
  onChange,
  minHeightClass = 'min-h-[290px]',
  maxHeightClass = 'max-h-[380px]',
  textareaRef,
  animateKey,
}: SyntaxCodeEditorProps) {
  const internalRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const [revealLength, setRevealLength] = useState<number>(value.length);
  const [isTypingAnim, setIsTypingAnim] = useState(false);

  useEffect(() => {
    if (animateKey === undefined) {
      setRevealLength(value.length);
      setIsTypingAnim(false);
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || value.length === 0) {
      setRevealLength(value.length);
      setIsTypingAnim(false);
      return;
    }

    setRevealLength(0);
    setIsTypingAnim(true);
    const total = value.length;
    const step = Math.max(4, Math.ceil(total / 26));

    const timer = window.setInterval(() => {
      setRevealLength((prev) => {
        const next = Math.min(total, prev + step);
        if (next >= total) {
          window.clearInterval(timer);
          setIsTypingAnim(false);
        }
        return next;
      });
    }, 16);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animateKey]);

  // If user edits manually while not animating, keep revealed text aligned with value length
  useEffect(() => {
    if (!isTypingAnim) {
      setRevealLength(value.length);
    }
  }, [value, isTypingAnim]);

  const displayValue = isTypingAnim ? value.slice(0, revealLength) : value;
  const lines = useMemo(() => displayValue.split('\n'), [displayValue]);
  const totalLines = useMemo(() => value.split('\n').length, [value]);
  const lineCount = Math.max(totalLines, 12);

  const tokenizedLines = useMemo(
    () => lines.map((line) => tokenizeLine(line, language)),
    [lines, language]
  );

  const syncScroll = () => {
    const ta = (textareaRef?.current ?? internalRef.current);
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (isTypingAnim) {
      setIsTypingAnim(false);
      setRevealLength(value.length);
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = value.substring(0, start) + '    ' + value.substring(end);
      onChange(updated);
      requestAnimationFrame(() => {
        target.selectionStart = start + 4;
        target.selectionEnd = start + 4;
      });
    }
  };

  return (
    <div className={`flex flex-1 overflow-hidden bg-[#070b1a] ${minHeightClass} ${maxHeightClass}`}>
      <div
        ref={gutterRef}
        aria-hidden="true"
        className="py-4 px-3 text-right font-mono text-xs sm:text-sm text-slate-500 select-none bg-[#0b1228] border-r border-indigo-500/20 tabular-nums leading-6 overflow-hidden shrink-0"
      >
        {Array.from({ length: lineCount }, (_, idx) => (
          <div key={idx}>{idx + 1}</div>
        ))}
      </div>

      <div className="relative flex-1 overflow-hidden bg-[#070b1a]">
        <pre
          ref={preRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 m-0 p-4 font-mono text-xs sm:text-sm leading-6 overflow-hidden whitespace-pre"
        >
          {tokenizedLines.map((lineTokens, lineIdx) => {
            const isLastLine = lineIdx === tokenizedLines.length - 1;
            return (
              <div key={lineIdx} className="min-h-6">
                {lineTokens.length === 0 ? (
                  isTypingAnim && isLastLine ? (
                    <span className="typing-caret" />
                  ) : (
                    ' '
                  )
                ) : (
                  <>
                    {lineTokens.map((tok, tokIdx) => (
                      <Fragment key={tokIdx}>
                        <span className={TOKEN_CLASSES[tok.type]}>{tok.text}</span>
                      </Fragment>
                    ))}
                    {isTypingAnim && isLastLine && <span className="typing-caret" />}
                  </>
                )}
              </div>
            );
          })}
        </pre>

        <label htmlFor={id} className="sr-only">
          {ariaLabel}
        </label>
        <textarea
          ref={textareaRef ?? internalRef}
          id={id}
          value={value}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          wrap="off"
          placeholder={placeholder}
          onScroll={syncScroll}
          onChange={(e) => {
            if (isTypingAnim) {
              setIsTypingAnim(false);
            }
            onChange(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          className={`relative z-10 w-full h-full ${minHeightClass} bg-transparent text-transparent caret-cyan-400 placeholder:text-slate-500 font-mono text-xs sm:text-sm p-4 leading-6 resize-none focus:outline-none overflow-auto whitespace-pre selection:bg-violet-500/35`}
        />
      </div>
    </div>
  );
}
