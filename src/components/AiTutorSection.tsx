import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Copy,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useToast } from '../context/ToastContext';
import { postJson } from '../utils/api';
import type { ChatMessage, LanguageId } from '../types';

interface AiTutorSectionProps {
  pendingCodeContext: { language: LanguageId; code: string } | null;
  onClearCodeContext: () => void;
  onQuestionAsked: () => void;
  onOpenInCodeLab: (language: LanguageId, code: string) => void;
}

type TutorFocus = 'General' | 'Python' | 'Java' | 'C++' | 'SQL';

const FOCUS_OPTIONS: TutorFocus[] = ['General', 'Python', 'Java', 'C++', 'SQL'];

function renderInlineMarkdown(text: string): ReactNode[] {
  const tokens = text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('`') && token.endsWith('`') && token.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-200/80 text-slate-900 font-mono text-[0.85em]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('**') && token.endsWith('**') && token.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{token}</span>;
  });
}

function renderFormattedProse(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const blocks = trimmed.split(/\n\n+/);

  return (
    <div className="space-y-2.5">
      {blocks.map((block, blockIdx) => {
        const lines = block.split('\n');
        const isBulletList = lines.every((l) => /^\s*[-*•]\s+/.test(l));
        const isNumberedList = lines.every((l) => /^\s*\d+[.)]\s+/.test(l));

        if (isBulletList) {
          return (
            <ul key={blockIdx} className="list-disc pl-5 space-y-1">
              {lines.map((line, i) => (
                <li key={i}>{renderInlineMarkdown(line.replace(/^\s*[-*•]\s+/, ''))}</li>
              ))}
            </ul>
          );
        }

        if (isNumberedList) {
          return (
            <ol key={blockIdx} className="list-decimal pl-5 space-y-1">
              {lines.map((line, i) => (
                <li key={i}>{renderInlineMarkdown(line.replace(/^\s*\d+[.)]\s+/, ''))}</li>
              ))}
            </ol>
          );
        }

        return (
          <p key={blockIdx} className="whitespace-pre-wrap leading-relaxed">
            {lines.map((line, i) => (
              <span key={i}>
                {i > 0 && <br />}
                {renderInlineMarkdown(line)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

const INITIAL_ASSISTANT_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content: '',
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
};

export function AiTutorSection({
  pendingCodeContext,
  onClearCodeContext,
  onQuestionAsked,
  onOpenInCodeLab,
}: AiTutorSectionProps) {
  const { user } = useAuth();
  const { t, uiLang } = usePreferences();
  const { showToast } = useToast();
  const [focus, setFocus] = useState<TutorFocus>('General');
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_ASSISTANT_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [typingMsgId, setTypingMsgId] = useState<string | null>(null);
  const [typedLength, setTypedLength] = useState<number>(0);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!typingMsgId) return;
    const targetMsg = messages.find((m) => m.id === typingMsgId);
    if (!targetMsg) {
      setTypingMsgId(null);
      return;
    }

    const fullLength = targetMsg.content.length;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || fullLength === 0) {
      setTypedLength(fullLength);
      setTypingMsgId(null);
      return;
    }

    const step = Math.max(2, Math.ceil(fullLength / 60));
    const timer = window.setInterval(() => {
      setTypedLength((prev) => {
        const next = Math.min(fullLength, prev + step);
        if (next >= fullLength) {
          window.clearInterval(timer);
          setTypingMsgId(null);
        }
        return next;
      });
    }, 18);

    return () => window.clearInterval(timer);
  }, [typingMsgId, messages]);

  useEffect(() => {
    if (pendingCodeContext) {
      setFocus(
        pendingCodeContext.language === 'java'
          ? 'Java'
          : pendingCodeContext.language === 'cpp'
            ? 'C++'
            : pendingCodeContext.language === 'sql'
              ? 'SQL'
              : 'Python'
      );
      setInput(
        uiLang === 'hi'
          ? 'कृपया समझाएं कि यह कोड क्या करता है और इसमें कोई सुधार बताएं।'
          : 'Can you explain what this code does and point out any improvements?'
      );
    }
  }, [pendingCodeContext, uiLang]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, typedLength]);

  const handleCopyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      showToast(t.tutor.copied, 'success');
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setError(null);
    setLoading(true);
    onQuestionAsked();

    try {
      const data = await postJson<{ reply?: string }>('/api/tutor/chat', {
        messages: nextMessages
          .filter((m) => m.id !== 'welcome')
          .map((m) => ({ role: m.role, content: m.content })),
        language: focus,
        uiLanguage: uiLang,
        codeContext: pendingCodeContext?.code,
        userId: user?.uid ?? 'guest',
        userEmail: user?.email ?? null,
      });

      if (!data.reply) {
        throw new Error('Could not get a response from the AI Tutor.');
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setTypedLength(0);
      setTypingMsgId(assistantMsg.id);
      setMessages((prev) => [...prev, assistantMsg]);
      if (pendingCodeContext) {
        onClearCodeContext();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong.';
      setError(message);
      showToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResetChat = () => {
    setTypingMsgId(null);
    setTypedLength(0);
    setMessages([INITIAL_ASSISTANT_MESSAGE]);
    setError(null);
    onClearCodeContext();
  };

  const renderMessageContent = (msgId: string, content: string) => {
    const parts = content.split(/(```[\s\S]*?```)/g);

    return (
      <div className="space-y-3 text-sm leading-relaxed">
        {parts.map((part, idx) => {
          if (part.startsWith('```') && part.endsWith('```')) {
            const lines = part.slice(3, -3).split('\n');
            const langHint = (lines[0] || '').trim().toLowerCase();
            const codeBody = (
              lines.length > 1 && /^[a-z+#]+$/i.test(langHint) ? lines.slice(1) : lines
            )
              .join('\n')
              .trim();

            const mappedLang: LanguageId =
              langHint === 'java'
                ? 'java'
                : langHint === 'cpp' || langHint === 'c++'
                  ? 'cpp'
                  : langHint === 'sql'
                    ? 'sql'
                    : 'python';

            const blockKey = `${msgId}-code-${idx}`;
            const isCopied = copiedId === blockKey;

            return (
              <div
                key={idx}
                className="rounded-xl overflow-hidden border border-indigo-500/30 bg-[#070b1a] shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-[#0d1530] border-b border-indigo-500/20 text-xs text-slate-300">
                  <span className="font-mono uppercase tracking-wide text-[11px] text-cyan-300 font-semibold">
                    {langHint || 'code'}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void handleCopyText(codeBody, blockKey)}
                      className="inline-flex items-center gap-1 text-slate-200 hover:text-white font-medium cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{t.tutor.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{t.tutor.copyCode}</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenInCodeLab(mappedLang, codeBody)}
                      className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 font-medium cursor-pointer"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      <span>{t.tutor.openInCodeLab}</span>
                    </button>
                  </div>
                </div>
                <pre className="p-3.5 overflow-x-auto text-xs sm:text-sm font-mono text-slate-100 leading-relaxed">
                  <code>{codeBody}</code>
                </pre>
              </div>
            );
          }

          return <div key={idx}>{renderFormattedProse(part)}</div>;
        })}
      </div>
    );
  };

  const hasConversationReply = messages.some((m) => m.role === 'assistant' && m.id !== 'welcome');

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {t.tutor.title}
          </h1>
          <p className="text-sm text-slate-600">{t.tutor.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
            {FOCUS_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setFocus(option)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  focus === option
                    ? 'bg-white text-slate-900 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {option === 'General' ? t.tutor.generalOption : option}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleResetChat}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t.tutor.newChat}
          </button>
        </div>
      </div>

      {/* Quick Starter Prompts */}
      <div className="flex flex-wrap gap-2">
        {t.tutor.starterPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={loading}
            onClick={() => sendMessage(prompt)}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:border-sky-300 hover:text-sky-700 hover:-translate-y-0.5 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50 text-left shadow-xs"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Container */}
      <div className="bg-white border border-slate-200 rounded-2xl flex flex-col h-[540px] shadow-md overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const fullContent = msg.id === 'welcome' ? t.tutor.welcomeMsg : msg.content;
            const isCurrentlyTyping = !isUser && typingMsgId === msg.id;
            const displayContent = isCurrentlyTyping
              ? fullContent.slice(0, typedLength)
              : fullContent;
            const replyCopied = copiedId === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex flex-col reveal-up ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1 px-1">
                  <span>
                    {isUser ? t.tutor.you : t.tutor.aiTutor} · {msg.timestamp}
                  </span>
                  {isCurrentlyTyping && (
                    <button
                      type="button"
                      onClick={() => {
                        setTypedLength(fullContent.length);
                        setTypingMsgId(null);
                      }}
                      className="text-sky-700 hover:text-sky-900 font-medium cursor-pointer"
                    >
                      {uiLang === 'hi' ? 'पूरा उत्तर दिखाएं' : 'Show full reply'}
                    </button>
                  )}
                  {!isUser && !isCurrentlyTyping && msg.id !== 'welcome' && (
                    <button
                      type="button"
                      onClick={() => void handleCopyText(fullContent, msg.id)}
                      className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                    >
                      {replyCopied ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-700 font-medium">{t.tutor.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>{t.tutor.copyReply}</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
                <div
                  className={`max-w-[92%] sm:max-w-[80%] rounded-2xl px-4 py-3 shadow-xs ${
                    isUser
                      ? 'bg-gradient-to-br from-violet-600 to-blue-600 text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-800'
                  }`}
                >
                  {isUser ? (
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">{displayContent}</p>
                  ) : isCurrentlyTyping ? (
                    <div className="text-sm whitespace-pre-wrap leading-relaxed">
                      {displayContent}
                      <span className="typing-caret" aria-hidden="true" />
                    </div>
                  ) : (
                    renderMessageContent(msg.id, displayContent)
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex flex-col items-start drawer-enter">
              <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 mb-1 px-1">
                <Sparkles className="w-3.5 h-3.5 text-violet-500 icon-glow animate-pulse" />
                <span>{t.tutor.aiTutor}</span>
              </div>
              <div className="rounded-2xl px-4 py-3 bg-slate-50 border border-slate-200 text-sm text-slate-600 space-y-2.5 min-w-[230px] shadow-xs">
                <div className="inline-flex items-center gap-3">
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-violet-500 typing-dot" />
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 typing-dot" />
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 typing-dot" />
                  </span>
                  <span className="text-xs font-semibold">{t.tutor.thinking}</span>
                </div>
                <div className="loading-shimmer-track">
                  <div className="loading-shimmer-bar" />
                </div>
              </div>
            </div>
          )}

          {!loading && hasConversationReply && (
            <div className="pt-2 border-t border-slate-100 space-y-2 reveal-up">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Sparkles className="w-3.5 h-3.5 text-sky-600 icon-glow" />
                <span>{t.tutor.followUpLabel}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {t.tutor.followUpPrompts.map((followUp) => (
                  <button
                    key={followUp}
                    type="button"
                    onClick={() => sendMessage(followUp)}
                    className="px-3 py-1.5 text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded-xl hover:bg-sky-100 transition-colors cursor-pointer text-left"
                  >
                    {followUp}
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Attached Code Context Banner */}
        {pendingCodeContext && (
          <div className="px-4 py-2 bg-sky-50 border-t border-sky-200 flex items-center justify-between gap-3 text-xs text-sky-900">
            <span className="truncate">
              {t.tutor.snippetAttached} ({pendingCodeContext.language.toUpperCase()},{' '}
              {pendingCodeContext.code.split('\n').length} {t.tutor.linesUnit})
            </span>
            <button
              type="button"
              onClick={onClearCodeContext}
              aria-label="Remove attached code snippet"
              className="text-sky-700 hover:text-sky-900 cursor-pointer p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="border-t border-slate-200 p-3 sm:p-4 flex items-end gap-3"
        >
          <label htmlFor="tutor-input" className="sr-only">
            {t.tutor.placeholder}
          </label>
          <textarea
            id="tutor-input"
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder={t.tutor.placeholder}
            className="flex-1 resize-none rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600 focus:border-transparent"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="futuristic-btn-primary inline-flex items-center gap-2 px-4 py-2.5 h-10 text-sm font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4 icon-glow" />
            {t.tutor.send}
          </button>
        </form>
      </div>
    </div>
  );
}
