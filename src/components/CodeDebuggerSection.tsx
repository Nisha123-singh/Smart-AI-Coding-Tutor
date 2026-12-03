import { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bug,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Lightbulb,
  Loader2,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useToast } from '../context/ToastContext';
import { DEBUG_CHALLENGES } from '../data/debugChallenges';
import { postJson } from '../utils/api';
import type { LanguageId } from '../types';
import { SyntaxCodeEditor } from './SyntaxCodeEditor';

interface CodeDebuggerSectionProps {
  solvedChallenges?: string[];
  onChallengeSolved?: (challengeId: string) => void;
}

interface DebuggerErrorItem {
  category: 'Syntax Error' | 'Logical Error' | 'Runtime Risk';
  errorType: string;
  lineNumber: string;
  whyItOccurred: string;
}

interface DebugAnalysisResult {
  hasErrors: boolean;
  summary: string;
  errors: DebuggerErrorItem[];
  correctedCode: string;
  howFixWorks: string;
}

const LANGUAGES: Array<{ id: LanguageId; label: string; ext: string }> = [
  { id: 'python', label: 'Python', ext: 'main.py' },
  { id: 'java', label: 'Java', ext: 'Main.java' },
  { id: 'cpp', label: 'C++', ext: 'main.cpp' },
  { id: 'sql', label: 'SQL', ext: 'query.sql' },
];

const SAMPLE_BUGGY_CODE: Record<LanguageId, string> = {
  python: `def average_even(numbers):
    total = 0
    count = 0
    for n in numbers
        if n % 2 = 0:
            total += n
            count += 1
    return total / count

print(average_even([1, 3, 5]))
`,
  java: `public class Main {
    public static void main(String[] args) {
        int[] nums = {10, 20, 30};
        int sum = 0;
        for (int i = 0; i <= nums.length; i++) {
            sum += nums[i]
        }
        System.out.println("Sum is: " + sum);
    }
}
`,
  cpp: `#include <iostream>
using namespace std;

int main() {
    int a = 5, b = 10;
    if (a = b) {
        cout << "a and b are equal" << endl
    }
    return 0;
}
`,
  sql: `SELECT department, COUNT(*)
FROM employees
WHERE salary > 50000
ORDER BY COUNT(*) DESC;
`,
};

export function CodeDebuggerSection({
  solvedChallenges = [],
  onChallengeSolved,
}: CodeDebuggerSectionProps) {
  const { user } = useAuth();
  const { t, uiLang } = usePreferences();
  const { showToast } = useToast();
  const [language, setLanguage] = useState<LanguageId>('python');
  const [activeChallengeId, setActiveChallengeId] = useState<string | null>(null);
  const [codeByLang, setCodeByLang] = useState<Record<LanguageId, string>>({
    python: SAMPLE_BUGGY_CODE.python,
    java: SAMPLE_BUGGY_CODE.java,
    cpp: SAMPLE_BUGGY_CODE.cpp,
    sql: SAMPLE_BUGGY_CODE.sql,
  });
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<DebugAnalysisResult | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [copiedInput, setCopiedInput] = useState(false);
  const [copiedFix, setCopiedFix] = useState(false);
  const [pasteHint, setPasteHint] = useState<string | null>(null);
  const [editorAnimTrigger, setEditorAnimTrigger] = useState(0);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  const currentCode = codeByLang[language];
  const activeLangMeta = LANGUAGES.find((l) => l.id === language) ?? LANGUAGES[0];
  const activeChallenge = activeChallengeId
    ? DEBUG_CHALLENGES.find((c) => c.id === activeChallengeId) ?? null
    : null;

  const handleCodeChange = (nextCode: string) => {
    setCodeByLang((prev) => ({
      ...prev,
      [language]: nextCode,
    }));
  };

  const handleSelectChallenge = (challengeId: string) => {
    const ch = DEBUG_CHALLENGES.find((item) => item.id === challengeId);
    if (!ch) return;
    setActiveChallengeId(ch.id);
    setLanguage(ch.language);
    setCodeByLang((prev) => ({
      ...prev,
      [ch.language]: ch.buggyCode,
    }));
    setResult(null);
    setApiError(null);
    setEditorAnimTrigger((n) => n + 1);
  };

  const handlePasteCode = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) {
        handleCodeChange(text);
        setResult(null);
        setApiError(null);
        setPasteHint('Code pasted from clipboard.');
        setTimeout(() => setPasteHint(null), 2000);
      } else {
        editorRef.current?.focus();
        setPasteHint('Clipboard is empty. Press Ctrl+V / Cmd+V inside the editor.');
        setTimeout(() => setPasteHint(null), 2600);
      }
    } catch {
      editorRef.current?.focus();
      setPasteHint('Press Ctrl+V / Cmd+V inside the editor to paste your code.');
      setTimeout(() => setPasteHint(null), 2600);
    }
  };

  const handleCopyInput = async () => {
    try {
      await navigator.clipboard.writeText(currentCode);
      setCopiedInput(true);
      setTimeout(() => setCopiedInput(false), 1800);
    } catch {
      setPasteHint('Select the code and press Ctrl+C / Cmd+C to copy.');
      setTimeout(() => setPasteHint(null), 2400);
    }
  };

  const handleCopyCorrected = async () => {
    if (!result?.correctedCode) return;
    try {
      await navigator.clipboard.writeText(result.correctedCode);
      setCopiedFix(true);
      showToast(t.debugger.copiedFixToast, 'success');
      setTimeout(() => setCopiedFix(false), 1800);
    } catch {
      setPasteHint('Select the corrected code and press Ctrl+C / Cmd+C to copy.');
      setTimeout(() => setPasteHint(null), 2400);
    }
  };

  const handleApplyFix = () => {
    if (!result?.correctedCode) return;
    handleCodeChange(result.correctedCode);
    setEditorAnimTrigger((n) => n + 1);
    showToast(t.debugger.fixAppliedToast, 'success');
  };

  const handleLoadSample = () => {
    setActiveChallengeId(null);
    handleCodeChange(SAMPLE_BUGGY_CODE[language]);
    setResult(null);
    setApiError(null);
    setEditorAnimTrigger((n) => n + 1);
  };

  const handleClear = () => {
    setActiveChallengeId(null);
    handleCodeChange('');
    setResult(null);
    setApiError(null);
    editorRef.current?.focus();
  };

  const handleDebugCode = async () => {
    if (!currentCode.trim() || analyzing) return;
    setAnalyzing(true);
    setApiError(null);

    try {
      const data = await postJson<DebugAnalysisResult>('/api/debugger/analyze', {
        language,
        code: currentCode,
        uiLanguage: uiLang,
        userId: user?.uid ?? 'guest',
        userEmail: user?.email ?? null,
      });

      const parsed: DebugAnalysisResult = {
        hasErrors: Boolean(data.hasErrors),
        summary: data.summary ?? '',
        errors: Array.isArray(data.errors) ? data.errors : [],
        correctedCode: data.correctedCode ?? currentCode,
        howFixWorks: data.howFixWorks ?? '',
      };
      setResult(parsed);

      if (!parsed.hasErrors && activeChallenge && currentCode.trim() !== activeChallenge.buggyCode.trim()) {
        onChallengeSolved?.(activeChallenge.id);
        showToast(t.debugger.challengeSolvedToast, 'success');
      } else {
        showToast(
          parsed.hasErrors ? t.debugger.debugIssuesToast : t.debugger.debugCleanToast,
          parsed.hasErrors ? 'info' : 'success'
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to debug code right now.';
      setApiError(msg);
      showToast(msg, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {t.debugger.title}
          </h1>
          <p className="text-sm text-slate-600">{t.debugger.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Select debugger language"
            className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl"
          >
            {LANGUAGES.map((lang) => (
              <button
                key={lang.id}
                type="button"
                role="tab"
                aria-selected={language === lang.id}
                onClick={() => {
                  setLanguage(lang.id);
                  setActiveChallengeId(null);
                  setResult(null);
                  setApiError(null);
                  setEditorAnimTrigger((n) => n + 1);
                }}
                className={`px-3.5 py-1.5 text-sm font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  language === lang.id
                    ? 'bg-white text-slate-900 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            {t.debugger.sampleBug}
          </button>

          <button
            type="button"
            onClick={handleDebugCode}
            disabled={analyzing || !currentCode.trim()}
            className="futuristic-btn-primary inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {t.debugger.debugging}
              </>
            ) : (
              <>
                <Bug className="w-4 h-4 icon-glow" />
                {t.debugger.debugCode}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Debugging Challenges Bar */}
      <section aria-label={t.debugger.challengesHeading} className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {t.debugger.challengesHeading} ({solvedChallenges.length}/{DEBUG_CHALLENGES.length})
          </h2>
          {activeChallenge && (
            <span className="text-xs text-sky-700 font-medium">{activeChallenge.goal}</span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {DEBUG_CHALLENGES.map((ch) => {
            const isSelected = ch.id === activeChallengeId;
            const isFixed = solvedChallenges.includes(ch.id);
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => handleSelectChallenge(ch.id)}
                className={`interactive-card text-left p-3.5 rounded-xl border cursor-pointer space-y-1 ${
                  isSelected
                    ? 'bg-sky-50 border-sky-300 ring-1 ring-sky-600'
                    : 'bg-white border-slate-200 hover:border-sky-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-mono text-[11px] font-semibold uppercase text-sky-700">
                    {ch.language} · {ch.difficulty}
                  </span>
                  {isFixed && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t.debugger.challengeSolvedBadge}
                    </span>
                  )}
                </div>
                <div className="text-xs font-semibold text-slate-900 line-clamp-1">
                  {ch.number}. {ch.title}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Syntax-Highlighted Code Editor */}
        <div className="lg:col-span-6 bg-[#070b1a] rounded-2xl border border-indigo-500/30 shadow-lg overflow-hidden flex flex-col min-h-[480px]">
          <div className="px-4 py-2.5 bg-[#0d1530] border-b border-indigo-500/20 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <span className="font-mono font-semibold text-cyan-300">{activeLangMeta.ext}</span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePasteCode}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#162044] hover:bg-[#1e2c5c] text-slate-200 transition-colors cursor-pointer"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                {t.debugger.paste}
              </button>
              <button
                type="button"
                onClick={handleCopyInput}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#162044] hover:bg-[#1e2c5c] text-slate-200 transition-colors cursor-pointer"
              >
                {copiedInput ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    {t.debugger.copied}
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    {t.debugger.copy}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#162044] hover:bg-[#1e2c5c] text-slate-200 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t.debugger.clear}
              </button>
            </div>
          </div>

          {pasteHint && (
            <div className="px-4 py-1.5 bg-indigo-950/90 text-cyan-200 text-xs border-b border-indigo-500/30">
              {pasteHint}
            </div>
          )}

          <SyntaxCodeEditor
            id="code-debugger-editor"
            ariaLabel="Code to debug"
            value={currentCode}
            language={language}
            placeholder={t.debugger.placeholder}
            onChange={handleCodeChange}
            textareaRef={editorRef}
            animateKey={`${language}:${activeChallengeId ?? 'custom'}:${editorAnimTrigger}`}
            minHeightClass="min-h-[380px]"
            maxHeightClass="max-h-[520px]"
          />
        </div>

        {/* Right: Debug Report & Corrected Code */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5 min-h-[480px] shadow-sm reveal-up reveal-delay-1">
          {apiError ? (
            <div
              role="alert"
              className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{apiError}</span>
            </div>
          ) : analyzing ? (
            <div className="flex-1 flex flex-col justify-center space-y-4 p-2" aria-busy="true">
              <div className="flex items-center gap-2.5 text-sm font-medium text-slate-800">
                <Loader2 className="w-5 h-5 animate-spin text-sky-600 shrink-0" />
                <span>
                  {t.debugger.inspectingPrefix} {activeLangMeta.label} {t.debugger.inspectingSuffix}
                </span>
              </div>
              <div className="loading-shimmer-track">
                <div className="loading-shimmer-bar" />
              </div>
              <div className="space-y-3 animate-pulse">
                <div className="h-16 rounded-xl bg-slate-100 border border-slate-200" />
                <div className="h-24 rounded-xl bg-slate-50 border border-slate-200" />
                <div className="h-32 rounded-xl bg-slate-100 border border-slate-200" />
              </div>
            </div>
          ) : !result ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-2 text-slate-500">
              <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 mb-1">
                <Bug className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-slate-700">{t.debugger.emptyTitle}</p>
              <p className="text-xs text-slate-500 max-w-sm">{t.debugger.emptyDesc}</p>
            </div>
          ) : (
            <div className="space-y-5 overflow-y-auto drawer-enter">
              {/* Summary Status Banner */}
              <div
                className={`p-4 rounded-xl border space-y-1 ${
                  result.hasErrors
                    ? 'bg-amber-50 border-amber-200 text-amber-950'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-bold">
                  {result.hasErrors ? (
                    <>
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                      <span>
                        {result.errors.length > 0
                          ? `${result.errors.length} ${
                              result.errors.length === 1
                                ? t.debugger.issueSingle
                                : t.debugger.issuePlural
                            } ${t.debugger.detectedSuffix}`
                          : t.debugger.issuesDetected}
                      </span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>{t.debugger.noErrors}</span>
                    </>
                  )}
                </div>
                {result.summary && <p className="text-sm leading-relaxed">{result.summary}</p>}
              </div>

              {/* Detected Errors List */}
              {result.errors.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-sm font-bold text-slate-900">{t.debugger.errorBreakdown}</h2>
                  <div className="space-y-3">
                    {result.errors.map((err, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-semibold">
                            <span
                              className={
                                err.category === 'Syntax Error'
                                  ? 'text-red-700'
                                  : err.category === 'Logical Error'
                                    ? 'text-amber-700'
                                    : 'text-sky-700'
                              }
                            >
                              {err.category === 'Syntax Error'
                                ? t.debugger.catSyntax
                                : err.category === 'Logical Error'
                                  ? t.debugger.catLogical
                                  : t.debugger.catRuntime}
                            </span>
                            <span aria-hidden="true" className="text-slate-400">
                              ·
                            </span>
                            <span className="text-slate-900">{err.errorType}</span>
                          </div>
                          <span className="font-mono text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md px-2 py-0.5 tabular-nums">
                            {err.lineNumber}
                          </span>
                        </div>

                        <p className="text-sm text-slate-700 leading-relaxed">
                          <span className="font-semibold text-slate-900">
                            {t.debugger.whyOccurred}{' '}
                          </span>
                          {err.whyItOccurred}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Suggested Corrected Code */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <Wrench className="w-4 h-4 text-sky-600" />
                    {t.debugger.suggestedCode}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleApplyFix}
                      className="futuristic-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      {t.debugger.applyFix}
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyCorrected}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                    >
                      {copiedFix ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          {t.debugger.copiedCorrected}
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          {t.debugger.copyCorrected}
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 border border-slate-800 font-mono text-xs sm:text-sm overflow-x-auto leading-relaxed">
                  <code>{result.correctedCode}</code>
                </pre>
              </div>

              {/* How the Correction Works */}
              {result.howFixWorks && (
                <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200 space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Lightbulb className="w-4 h-4 text-sky-600 shrink-0" />
                    <span>{t.debugger.howFixWorks}</span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{result.howFixWorks}</p>
                </div>
              )}
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 text-xs text-slate-500">
            {t.debugger.tip}
          </div>
        </div>
      </div>
    </div>
  );
}
