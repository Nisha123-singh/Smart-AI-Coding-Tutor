import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  Send,
  XCircle,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePortalAuth } from '../context/PortalAuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useToast } from '../context/ToastContext';
import { CODING_PROBLEMS } from '../data/codingProblems';
import { postJson } from '../utils/api';
import type {
  CodingLanguageId,
  CodingProblem,
  CodingTopic,
  DifficultyLevel,
} from '../types';
import { SyntaxCodeEditor } from './SyntaxCodeEditor';

interface CodingPracticeSectionProps {
  solvedProblems?: string[];
  onProblemSolved?: (problemId: string) => void;
}

type TopicFilter = 'All' | CodingTopic;
type DifficultyFilter = 'All' | DifficultyLevel;

type ExecutionVerdict =
  | 'Accepted'
  | 'Wrong Answer'
  | 'Compile Error'
  | 'Runtime Error'
  | 'Time Limit Exceeded';

interface TestCaseExecutionResult {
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

interface CodingExecutionResponse {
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

const SOLVED_STORAGE_KEY = 'smart_ai_coding_tutor_solved_problems_v1';

const LANGUAGES: Array<{ id: CodingLanguageId; label: string; ext: string }> = [
  { id: 'python', label: 'Python', ext: 'main.py' },
  { id: 'java', label: 'Java', ext: 'Main.java' },
  { id: 'cpp', label: 'C++', ext: 'main.cpp' },
];

const TOPICS: TopicFilter[] = [
  'All',
  'Arrays',
  'Strings',
  'Math & Loops',
  'Recursion & DP',
  'Searching & Sorting',
];

const DIFFICULTIES: DifficultyFilter[] = ['All', 'Easy', 'Medium', 'Hard'];

function loadSolvedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(SOLVED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function getDifficultyTextColor(level: DifficultyLevel): string {
  if (level === 'Easy') return 'text-emerald-700';
  if (level === 'Medium') return 'text-amber-700';
  return 'text-red-700';
}

export function CodingPracticeSection({
  solvedProblems = [],
  onProblemSolved,
}: CodingPracticeSectionProps) {
  const { user } = useAuth();
  const { studentSession } = usePortalAuth();
  const { t, uiLang } = usePreferences();
  const isHi = uiLang === 'hi';
  const { showToast } = useToast();
  const [topicFilter, setTopicFilter] = useState<TopicFilter>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('All');
  const [selectedProblemId, setSelectedProblemId] = useState<string>(CODING_PROBLEMS[0].id);
  const [language, setLanguage] = useState<CodingLanguageId>('python');
  const [codeDrafts, setCodeDrafts] = useState<Record<string, string>>({});
  const [localSolvedIds, setLocalSolvedIds] = useState<string[]>(loadSolvedIds);
  const [revealedHintsByProblem, setRevealedHintsByProblem] = useState<Record<string, number>>({});
  const [executingMode, setExecutingMode] = useState<'run' | 'submit' | null>(null);
  const [executionResult, setExecutionResult] = useState<CodingExecutionResponse | null>(null);
  const [activeCaseIndex, setActiveCaseIndex] = useState<number>(0);
  const [apiError, setApiError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [resetAnimCounter, setResetAnimCounter] = useState(0);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  const solvedIds = useMemo(
    () => Array.from(new Set([...localSolvedIds, ...solvedProblems])),
    [localSolvedIds, solvedProblems]
  );

  const filteredProblems = useMemo(() => {
    return CODING_PROBLEMS.filter((p) => {
      const topicOk = topicFilter === 'All' || p.topic === topicFilter;
      const diffOk = difficultyFilter === 'All' || p.difficulty === difficultyFilter;
      return topicOk && diffOk;
    });
  }, [topicFilter, difficultyFilter]);

  const activeProblem: CodingProblem = useMemo(() => {
    return (
      filteredProblems.find((p) => p.id === selectedProblemId) ??
      filteredProblems[0] ??
      CODING_PROBLEMS[0]
    );
  }, [filteredProblems, selectedProblemId]);

  const draftKey = `${activeProblem.id}:${language}`;
  const currentCode = codeDrafts[draftKey] ?? activeProblem.starterCode[language];
  const activeLangMeta = LANGUAGES.find((l) => l.id === language) ?? LANGUAGES[0];
  const availableHints = activeProblem.hints ?? [];
  const revealedHintCount = revealedHintsByProblem[activeProblem.id] ?? 0;

  const handleSelectProblem = (problemId: string) => {
    setSelectedProblemId(problemId);
    setExecutionResult(null);
    setActiveCaseIndex(0);
    setApiError(null);
  };

  const nextUnsolvedProblem = useMemo(() => {
    return (
      CODING_PROBLEMS.find((p) => p.id !== activeProblem.id && !solvedIds.includes(p.id)) ??
      CODING_PROBLEMS.find((p) => p.id !== activeProblem.id) ??
      null
    );
  }, [activeProblem.id, solvedIds]);

  const codingProgressPct = Math.round((solvedIds.length / CODING_PROBLEMS.length) * 100);

  const handleRevealNextHint = () => {
    setRevealedHintsByProblem((prev) => ({
      ...prev,
      [activeProblem.id]: Math.min((prev[activeProblem.id] ?? 0) + 1, availableHints.length),
    }));
  };

  const handleCodeChange = (next: string) => {
    setCodeDrafts((prev) => ({
      ...prev,
      [draftKey]: next,
    }));
  };

  const handleResetStarter = () => {
    setCodeDrafts((prev) => {
      const updated = { ...prev };
      delete updated[draftKey];
      return updated;
    });
    setExecutionResult(null);
    setApiError(null);
    setResetAnimCounter((n) => n + 1);
    showToast(t.codingPractice.resetToast, 'info');
    editorRef.current?.focus();
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(currentCode);
      setCopied(true);
      showToast(t.codingPractice.copiedToast, 'success');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures cleanly
    }
  };

  const executeCode = async (mode: 'run' | 'submit') => {
    if (!currentCode.trim() || executingMode !== null) return;
    setExecutingMode(mode);
    setApiError(null);

    try {
      const result = await postJson<CodingExecutionResponse>(
        '/api/coding-practice/execute',
        {
          problemId: activeProblem.id,
          language,
          code: currentCode,
          mode,
          userId: studentSession?.user.id ?? user?.uid ?? 'guest',
          userName: studentSession?.user.name ?? user?.displayName ?? undefined,
          userEmail: studentSession?.user.email ?? user?.email ?? null,
        },
        studentSession?.token
      );

      setExecutionResult(result);
      const firstFailIdx = result.results.findIndex((r) => !r.passed);
      setActiveCaseIndex(firstFailIdx >= 0 ? firstFailIdx : 0);

      if (mode === 'submit' && result.verdict === 'Accepted') {
        showToast(t.codingPractice.acceptedToast, 'success');
        onProblemSolved?.(activeProblem.id);
        setLocalSolvedIds((prev) => {
          if (prev.includes(activeProblem.id)) return prev;
          const next = [...prev, activeProblem.id];
          try {
            window.localStorage.setItem(SOLVED_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // Ignore localStorage quota errors
          }
          return next;
        });
      } else if (result.verdict === 'Accepted') {
        showToast(t.codingPractice.acceptedSample, 'success');
      } else {
        showToast(t.codingPractice.wrongAnswerToast, 'error');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to execute code right now.';
      setApiError(msg);
      showToast(msg, 'error');
    } finally {
      setExecutingMode(null);
    }
  };

  const activeCase = executionResult?.results[activeCaseIndex] ?? null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {t.codingPractice.title}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <span>{t.codingPractice.subtitlePrefix}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums font-semibold text-slate-800">
              {solvedIds.length}/{CODING_PROBLEMS.length} {t.codingPractice.solvedLabel} ({codingProgressPct}%)
            </span>
          </div>
          <div className="h-2 w-full max-w-sm bg-slate-200/80 rounded-full overflow-hidden">
            <div
              className="h-full futuristic-progress-fill rounded-full"
              style={{ width: `${codingProgressPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Topic Selector */}
          <div className="flex items-center gap-2">
            <label htmlFor="coding-topic-filter" className="text-xs font-medium text-slate-600">
              {t.codingPractice.topicLabel}
            </label>
            <select
              id="coding-topic-filter"
              value={topicFilter}
              onChange={(e) => {
                const nextTopic = e.target.value as TopicFilter;
                setTopicFilter(nextTopic);
                setExecutionResult(null);
                setApiError(null);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-600 cursor-pointer"
            >
              {TOPICS.map((topicItem) => (
                <option key={topicItem} value={topicItem}>
                  {topicItem === 'All' ? t.codingPractice.allTopics : topicItem}
                </option>
              ))}
            </select>
          </div>

          {/* Difficulty Filter */}
          <div
            role="tablist"
            aria-label="Filter problems by difficulty"
            className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl"
          >
            {DIFFICULTIES.map((diff) => (
              <button
                key={diff}
                type="button"
                role="tab"
                aria-selected={difficultyFilter === diff}
                onClick={() => {
                  setDifficultyFilter(diff);
                  setExecutionResult(null);
                  setApiError(null);
                }}
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  difficultyFilter === diff
                    ? 'bg-white text-slate-900 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {diff === 'All' ? t.codingPractice.allDifficulties : diff}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Two-Panel Workspace: Left = Questions + Statement | Right = Code Editor + Output */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* LEFT PANEL: Coding Questions & Problem Statement */}
        <section
          aria-label="Coding Questions"
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl flex flex-col overflow-hidden shadow-sm"
        >
          {/* Question List */}
          <div className="border-b border-slate-200">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                {t.codingPractice.problemsHeading} ({filteredProblems.length})
              </span>
              <span className="text-xs text-slate-500">{t.codingPractice.selectQuestionHint}</span>
            </div>

            {filteredProblems.length === 0 ? (
              <div className="p-5 text-sm text-slate-600">{t.codingPractice.noMatch}</div>
            ) : (
              <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                {filteredProblems.map((problem) => {
                  const isActive = problem.id === activeProblem.id;
                  const isSolved = solvedIds.includes(problem.id);
                  return (
                    <button
                      key={problem.id}
                      type="button"
                      onClick={() => handleSelectProblem(problem.id)}
                      className={`w-full text-left px-4 py-3 transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                        isActive ? 'bg-sky-50/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                            {problem.number}.
                          </span>
                          <span
                            className={`text-sm font-semibold truncate ${
                              isActive ? 'text-sky-900' : 'text-slate-900'
                            }`}
                          >
                            {problem.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 pl-6">
                          <span>{problem.topic}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-semibold ${getDifficultyTextColor(problem.difficulty)}`}>
                            {problem.difficulty}
                          </span>
                        </div>
                      </div>

                      {isSolved && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                          <CheckCircle2 className="w-4 h-4" />
                          {t.codingPractice.solvedBadge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Problem Statement */}
          <div key={activeProblem.id} className="p-5 sm:p-6 space-y-5 flex-1 overflow-y-auto reveal-up">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-mono tabular-nums text-sky-700 font-semibold">
                  {t.codingPractice.problemPrefix} {activeProblem.number}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeProblem.topic}</span>
                <span aria-hidden="true">·</span>
                <span className={`font-semibold ${getDifficultyTextColor(activeProblem.difficulty)}`}>
                  {activeProblem.difficulty}
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900">{activeProblem.title}</h2>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{activeProblem.statement}</p>

            <div className="space-y-3 text-sm">
              <div className="space-y-1">
                <h3 className="text-xs font-semibold text-slate-900">
                  {t.codingPractice.inputFormat}
                </h3>
                <p className="text-slate-700 leading-relaxed">{activeProblem.inputFormat}</p>
              </div>
              <div className="space-y-1">
                <h3 className="text-xs font-semibold text-slate-900">
                  {t.codingPractice.outputFormat}
                </h3>
                <p className="text-slate-700 leading-relaxed">{activeProblem.outputFormat}</p>
              </div>
              <div className="space-y-1">
                <h3 className="text-xs font-semibold text-slate-900">
                  {t.codingPractice.constraints}
                </h3>
                <p className="font-mono text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                  {activeProblem.constraints}
                </p>
              </div>
            </div>

            {/* Sample Input & Sample Output */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-800">
                  {t.codingPractice.sampleInput}
                </div>
                <pre className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 font-mono text-xs overflow-x-auto leading-relaxed">
                  {activeProblem.sampleInput}
                </pre>
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-800">
                  {t.codingPractice.sampleOutput}
                </div>
                <pre className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 font-mono text-xs overflow-x-auto leading-relaxed">
                  {activeProblem.sampleOutput}
                </pre>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
              <span className="font-semibold text-slate-900">{t.codingPractice.exampleNote} </span>
              {activeProblem.sampleExplanation}
            </div>

            {/* Progressive Problem Hints */}
            {availableHints.length > 0 && (
              <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Lightbulb className="w-4 h-4 text-sky-600" />
                    <span>
                      {t.codingPractice.hintsTitle} ({revealedHintCount}/{availableHints.length})
                    </span>
                  </div>
                  {revealedHintCount < availableHints.length && (
                    <button
                      type="button"
                      onClick={handleRevealNextHint}
                      className="px-2.5 py-1 rounded-lg bg-white border border-sky-200 text-xs font-semibold text-sky-800 hover:bg-sky-100 transition-colors cursor-pointer"
                    >
                      {revealedHintCount === 0
                        ? t.codingPractice.showHint
                        : t.codingPractice.nextHint}
                    </button>
                  )}
                </div>

                {revealedHintCount > 0 && (
                  <ol className="space-y-2 text-xs text-slate-700 leading-relaxed">
                    {availableHints.slice(0, revealedHintCount).map((hintText, idx) => (
                      <li
                        key={idx}
                        className="p-2.5 rounded-lg bg-white border border-sky-200/80"
                      >
                        <span className="font-semibold text-sky-800">
                          {t.codingPractice.hintPrefix} {idx + 1}:{' '}
                        </span>
                        {hintText}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PANEL: Code Editor + Output & Test Results */}
        <section
          aria-label="Code Editor and Test Results"
          className="lg:col-span-7 flex flex-col gap-5"
        >
          {/* Editor Card */}
          <div className="bg-[#070b1a] rounded-2xl border border-indigo-500/30 shadow-lg overflow-hidden flex flex-col min-h-[420px]">
            {/* Editor Toolbar */}
            <div className="px-4 py-2.5 bg-[#0d1530] border-b border-indigo-500/20 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  role="tablist"
                  aria-label="Select programming language"
                  className="inline-flex items-center gap-1 p-1 bg-[#070b1a] border border-indigo-500/20 rounded-xl"
                >
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang.id}
                      type="button"
                      role="tab"
                      aria-selected={language === lang.id}
                      onClick={() => {
                        setLanguage(lang.id);
                        setExecutionResult(null);
                        setApiError(null);
                      }}
                      className={`px-3 py-1 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        language === lang.id
                          ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white font-semibold shadow-sm'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-xs text-cyan-300/80 hidden sm:inline">
                  {activeLangMeta.ext}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetStarter}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#162044] hover:bg-[#1e2c5c] text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t.codingPractice.reset}
                </button>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#162044] hover:bg-[#1e2c5c] text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      {t.codingPractice.copied}
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      {t.codingPractice.copy}
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Syntax-Highlighted Editor */}
            <SyntaxCodeEditor
              id="coding-practice-editor"
              ariaLabel="Solution code editor"
              value={currentCode}
              language={language}
              placeholder={t.codingPractice.editorPlaceholder}
              onChange={handleCodeChange}
              textareaRef={editorRef}
              animateKey={`${activeProblem.id}:${language}:${resetAnimCounter}`}
              minHeightClass="min-h-[320px]"
              maxHeightClass="max-h-[380px]"
            />

            {/* Run & Submit Footer Bar */}
            <div className="px-4 py-3 bg-[#0d1530] border-t border-indigo-500/20 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-400">{t.codingPractice.stdinHint}</span>

              <div className="flex items-center gap-2.5 ml-auto">
                <button
                  type="button"
                  onClick={() => executeCode('run')}
                  disabled={executingMode !== null || !currentCode.trim()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-100 bg-[#1a2650] hover:bg-[#24346a] border border-indigo-400/25 rounded-xl active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                >
                  {executingMode === 'run' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {t.codingPractice.running}
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      {t.codingPractice.runCode}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => executeCode('submit')}
                  disabled={executingMode !== null || !currentCode.trim()}
                  className="futuristic-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                >
                  {executingMode === 'submit' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {t.codingPractice.submitting}
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 icon-glow" />
                      {t.codingPractice.submitCode}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Output & Test Case Results Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">{t.codingPractice.outputTitle}</h3>

              {executionResult && (
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-600 tabular-nums">
                    {executionResult.passedCount}/{executionResult.totalCount}{' '}
                    {t.codingPractice.testCasesPassed}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                      executionResult.verdict === 'Accepted'
                        ? 'text-emerald-700'
                        : executionResult.verdict === 'Time Limit Exceeded'
                          ? 'text-amber-700'
                          : 'text-red-700'
                    }`}
                  >
                    {executionResult.verdict === 'Accepted' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : executionResult.verdict === 'Time Limit Exceeded' ? (
                      <Clock className="w-4 h-4" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )}
                    {executionResult.verdict}
                  </span>
                </div>
              )}
            </div>

            {executingMode !== null ? (
              <div className="space-y-3 py-2" aria-busy="true">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-sky-700">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>
                    {executingMode === 'submit'
                      ? isHi
                        ? 'सभी टेस्ट केस पर आपका समाधान जांचा जा रहा है...'
                        : 'Evaluating your solution against all test cases...'
                      : isHi
                        ? 'उदाहरण टेस्ट केस चलाए जा रहे हैं...'
                        : 'Running your code against sample test cases...'}
                  </span>
                </div>
                <div className="loading-shimmer-track">
                  <div className="loading-shimmer-bar" />
                </div>
                <div className="space-y-2.5 animate-pulse pt-1">
                  <div className="h-11 rounded-lg bg-slate-100 border border-slate-200" />
                  <div className="h-20 rounded-lg bg-slate-50 border border-slate-200" />
                </div>
              </div>
            ) : apiError ? (
              <div
                role="alert"
                className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{apiError}</span>
              </div>
            ) : !executionResult ? (
              <div className="py-6 text-center text-sm text-slate-500 space-y-1">
                <p className="font-medium text-slate-700">{t.codingPractice.emptyTitle}</p>
                <p className="text-xs text-slate-500">{t.codingPractice.emptyDesc}</p>
              </div>
            ) : executionResult.compileError ? (
              <div className="space-y-2 drawer-enter">
                <div className="text-xs font-semibold text-red-700">
                  {t.codingPractice.compileError}
                </div>
                <pre className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-900 font-mono text-xs overflow-x-auto whitespace-pre-wrap">
                  {executionResult.compileError}
                </pre>
              </div>
            ) : (
              <div className="space-y-4 drawer-enter">
                {/* Instant Verdict & XP Feedback Banner */}
                <div
                  className={`p-4 rounded-xl border space-y-3 text-sm ${
                    executionResult.verdict === 'Accepted'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-red-50 border-red-200 text-red-950'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 font-semibold">
                      {executionResult.verdict === 'Accepted' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-700 shrink-0" />
                      )}
                      <span>
                        {executionResult.verdict === 'Accepted'
                          ? executionResult.mode === 'submit'
                            ? t.codingPractice.acceptedSubmit
                            : t.codingPractice.acceptedSample
                          : `${executionResult.verdict} — ${executionResult.passedCount}/${executionResult.totalCount} ${t.codingPractice.testCasesPassed}`}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {executionResult.verdict === 'Accepted' && executionResult.mode === 'submit' && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                          <Zap className="w-3.5 h-3.5 icon-glow" />
                          +100 XP
                        </span>
                      )}
                      {executionResult.verdict === 'Accepted' && nextUnsolvedProblem && (
                        <button
                          type="button"
                          onClick={() => handleSelectProblem(nextUnsolvedProblem.id)}
                          className="futuristic-btn-primary inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <span>{isHi ? 'अगला प्रश्न' : 'Next Challenge'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Animated Pass-Ratio Progress Bar */}
                  {executionResult.totalCount > 0 && (
                    <div className="h-1.5 w-full bg-white/70 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          executionResult.verdict === 'Accepted'
                            ? 'bg-emerald-500'
                            : 'bg-red-500'
                        }`}
                        style={{
                          width: `${Math.round((executionResult.passedCount / executionResult.totalCount) * 100)}%`,
                        }}
                      />
                    </div>
                  )}
                </div>

                {/* Test Case Tabs */}
                {executionResult.results.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {executionResult.results.map((tc, idx) => (
                        <button
                          key={tc.id}
                          type="button"
                          onClick={() => setActiveCaseIndex(idx)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                            idx === activeCaseIndex
                              ? 'border-sky-600 bg-sky-50 text-sky-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {tc.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-red-600" />
                          )}
                          <span>{tc.label}</span>
                        </button>
                      ))}
                    </div>

                    {activeCase && (
                      <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800">{activeCase.label}</span>
                          <span
                            className={`font-semibold ${
                              activeCase.passed ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {activeCase.status}
                          </span>
                        </div>

                        {activeCase.isHidden ? (
                          <p className="text-xs text-slate-600">
                            {t.codingPractice.hiddenCaseNote} {activeCase.status}.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div className="space-y-1">
                              <div className="text-xs font-medium text-slate-600">
                                {t.codingPractice.inputCol}
                              </div>
                              <pre className="p-2.5 rounded bg-white border border-slate-200 font-mono text-xs text-slate-800 overflow-x-auto">
                                {activeCase.input || '(empty)'}
                              </pre>
                            </div>
                            <div className="space-y-1">
                              <div className="text-xs font-medium text-slate-600">
                                {t.codingPractice.expectedCol}
                              </div>
                              <pre className="p-2.5 rounded bg-white border border-slate-200 font-mono text-xs text-slate-800 overflow-x-auto">
                                {activeCase.expectedOutput || '(empty)'}
                              </pre>
                            </div>
                            <div className="space-y-1">
                              <div className="text-xs font-medium text-slate-600">
                                {t.codingPractice.yourOutputCol}
                              </div>
                              <pre
                                className={`p-2.5 rounded border font-mono text-xs overflow-x-auto ${
                                  activeCase.passed
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                                    : 'bg-red-50 border-red-200 text-red-950'
                                }`}
                              >
                                {activeCase.actualOutput || '(no output)'}
                              </pre>
                            </div>
                          </div>
                        )}

                        {activeCase.stderr && (
                          <div className="space-y-1">
                            <div className="text-xs font-medium text-red-700">
                              {t.codingPractice.stderrLabel}
                            </div>
                            <pre className="p-2.5 rounded bg-red-50 border border-red-200 font-mono text-xs text-red-900 overflow-x-auto whitespace-pre-wrap">
                              {activeCase.stderr}
                            </pre>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
