import { Fragment, useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  GraduationCap,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { usePortalAuth } from '../context/PortalAuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useToast } from '../context/ToastContext';
import { QUIZ_QUESTIONS } from '../data/quizzes';
import type { MilestoneEvent } from '../hooks/useProgress';
import type {
  LanguageId,
  PortalUser,
  ProgressRecord,
  ProgressState,
  SectionId,
  SubmissionRecord,
} from '../types';
import { getJson, postJson } from '../utils/api';
import { AchievementsPanel } from './AchievementsPanel';
import { LearningRoadmapPanel } from './LearningRoadmapPanel';
import { ProgressAnalyticsPanel } from './ProgressAnalyticsPanel';
import { SolvedQuestionsPanel } from './SolvedQuestionsPanel';

interface StudentPanelSectionProps {
  progress: ProgressState;
  onNavigate: (section: SectionId) => void;
  onOpenLesson: (language: LanguageId, lessonId: string) => void;
  initialInviteCode?: string | null;
  recentMilestone?: MilestoneEvent | null;
  onDismissMilestone?: () => void;
}

interface AuthSuccessResponse {
  token: string;
  user: PortalUser;
}

interface InviteStatusResponse {
  requireInvite: boolean;
  inviteValid: boolean;
}

interface StudentResultsResponse {
  user: PortalUser;
  submissions: SubmissionRecord[];
  progress: ProgressRecord | null;
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

function extractInviteCode(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.includes('invite=')) {
    try {
      const parsed = new URL(trimmed);
      return parsed.searchParams.get('invite')?.trim() || '';
    } catch {
      const match = trimmed.match(/invite=([^&\s]+)/);
      return match ? match[1].trim() : trimmed;
    }
  }
  return trimmed;
}

export function StudentPanelSection({
  progress,
  onNavigate,
  onOpenLesson,
  initialInviteCode,
  recentMilestone,
  onDismissMilestone,
}: StudentPanelSectionProps) {
  const { studentSession, setStudentSession, clearStudentSession } = usePortalAuth();
  const { t } = usePreferences();
  const { showToast } = useToast();
  const [authTab, setAuthTab] = useState<'login' | 'signup'>(initialInviteCode ? 'signup' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteInput, setInviteInput] = useState(initialInviteCode || '');
  const [requireInvite, setRequireInvite] = useState(false);
  const [inviteValid, setInviteValid] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [resultsLoading, setResultsLoading] = useState(false);
  const [resultsError, setResultsError] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [remoteProgress, setRemoteProgress] = useState<ProgressRecord | null>(null);
  const [expandedCodeId, setExpandedCodeId] = useState<string | null>(null);
  const [copiedSubId, setCopiedSubId] = useState<string | null>(null);

  useEffect(() => {
    if (initialInviteCode) {
      setInviteInput(initialInviteCode);
    }
  }, [initialInviteCode]);

  useEffect(() => {
    const code = extractInviteCode(inviteInput);
    let cancelled = false;
    const query = code ? `?code=${encodeURIComponent(code)}` : '';
    void getJson<InviteStatusResponse>(`/api/student/invite/status${query}`)
      .then((res) => {
        if (cancelled) return;
        setRequireInvite(res.requireInvite);
        setInviteValid(res.inviteValid);
      })
      .catch(() => {
        // ignore transient errors
      });
    return () => {
      cancelled = true;
    };
  }, [inviteInput]);

  const loadStudentResults = useCallback(async () => {
    if (!studentSession?.token) return;
    setResultsLoading(true);
    setResultsError(null);
    try {
      const data = await getJson<StudentResultsResponse>(
        '/api/student/me/results',
        studentSession.token
      );
      setSubmissions(data.submissions);
      setRemoteProgress(data.progress);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load your student results.';
      setResultsError(msg);
      if (msg.toLowerCase().includes('expired') || msg.toLowerCase().includes('sign in')) {
        clearStudentSession();
      }
    } finally {
      setResultsLoading(false);
    }
  }, [studentSession?.token, clearStudentSession]);

  useEffect(() => {
    if (studentSession?.token) {
      void loadStudentResults();
    }
  }, [studentSession?.token, loadStudentResults]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    try {
      const endpoint =
        authTab === 'signup' ? '/api/auth/student/signup' : '/api/auth/student/login';
      const inviteCode = extractInviteCode(inviteInput);
      const payload =
        authTab === 'signup'
          ? { name, email, password, inviteCode }
          : { email, password };

      const res = await postJson<AuthSuccessResponse>(endpoint, payload);
      setStudentSession({ token: res.token, user: res.user });
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCopySubmissionCode = async (sub: SubmissionRecord) => {
    try {
      await navigator.clipboard.writeText(sub.code);
      setCopiedSubId(sub.id);
      showToast(t.student.copiedCode, 'success');
      setTimeout(() => setCopiedSubId((prev) => (prev === sub.id ? null : prev)), 1800);
    } catch {
      // Ignore clipboard permission failures
    }
  };

  // Deduplicated latest saved exercise per coding problem
  const savedExercises = useMemo(() => {
    const map = new Map<string, SubmissionRecord>();
    for (const sub of submissions) {
      const existing = map.get(sub.problemId);
      if (!existing || (sub.verdict === 'Accepted' && existing.verdict !== 'Accepted')) {
        map.set(sub.problemId, sub);
      }
    }
    return Array.from(map.values()).slice(0, 6);
  }, [submissions]);

  const acceptedProblemIds = useMemo(
    () =>
      Array.from(
        new Set(submissions.filter((s) => s.verdict === 'Accepted').map((s) => s.problemId))
      ),
    [submissions]
  );
  const acceptedProblemCount = acceptedProblemIds.length;

  if (!studentSession) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-lg reveal-up">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-700">
              <GraduationCap className="w-4 h-4 icon-glow" />
              <span>{t.student.portalLabel}</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {authTab === 'login' ? t.student.signInTitle : t.student.signUpTitle}
            </h1>
            <p className="text-sm text-slate-600">{t.student.authSubtitle}</p>
          </div>

          <div
            role="tablist"
            aria-label="Student authentication mode"
            className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={authTab === 'login'}
              onClick={() => {
                setAuthTab('login');
                setAuthError(null);
              }}
              className={`py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                authTab === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.student.loginTab}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authTab === 'signup'}
              onClick={() => {
                setAuthTab('signup');
                setAuthError(null);
              }}
              className={`py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                authTab === 'signup'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.student.signUpTab}
            </button>
          </div>

          {inviteValid && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{t.student.inviteVerified}</span>
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authTab === 'signup' && (
              <>
                <div className="space-y-1.5">
                  <label htmlFor="student-name" className="block text-sm font-medium text-slate-800">
                    {t.student.fullName}
                  </label>
                  <input
                    id="student-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.student.fullNamePlaceholder}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                </div>

                {(requireInvite || Boolean(inviteInput)) && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="student-invite"
                      className="block text-sm font-medium text-slate-800"
                    >
                      {t.student.inviteLabel}
                      {requireInvite ? ` ${t.student.inviteRequired}` : ''}
                    </label>
                    <input
                      id="student-invite"
                      type="text"
                      required={requireInvite}
                      value={inviteInput}
                      onChange={(e) => setInviteInput(e.target.value)}
                      placeholder={t.student.invitePlaceholder}
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                )}
              </>
            )}

            <div className="space-y-1.5">
              <label htmlFor="student-email" className="block text-sm font-medium text-slate-800">
                {t.student.emailLabel}
              </label>
              <input
                id="student-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@example.com"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="student-password" className="block text-sm font-medium text-slate-800">
                {t.student.passwordLabel}
              </label>
              <input
                id="student-password"
                type="password"
                required
                minLength={6}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  authTab === 'signup'
                    ? t.student.passwordPlaceholderSignup
                    : t.student.passwordPlaceholderLogin
                }
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="futuristic-btn-primary w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {authLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    {authTab === 'signup' ? t.student.creatingAccount : t.student.signingIn}
                  </span>
                </>
              ) : authTab === 'signup' ? (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>{t.student.createAccountBtn}</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>{t.student.signInBtn}</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const acceptedCount = submissions.filter((s) => s.verdict === 'Accepted').length;
  const quizAnswers =
    Object.keys(progress.quizAnswers).length > 0
      ? progress.quizAnswers
      : remoteProgress?.quizAnswers ?? {};
  const answeredCount = Object.keys(quizAnswers).length;
  const correctQuizCount = QUIZ_QUESTIONS.filter(
    (q) => quizAnswers[q.id] === q.correctIndex
  ).length;
  const quizAccuracyPct =
    answeredCount > 0 ? Math.round((correctQuizCount / answeredCount) * 100) : 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Student Profile Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm reveal-up">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-700">
            <GraduationCap className="w-4 h-4 icon-glow" />
            <span>{t.student.panelLabel}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{studentSession.user.name}</h1>
          <p className="text-sm text-slate-600">
            {studentSession.user.email} · {t.student.joinedLabel}{' '}
            {formatDateTime(studentSession.user.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadStudentResults()}
            disabled={resultsLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${resultsLoading ? 'animate-spin' : ''}`} />
            <span>{t.student.refresh}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('coding-practice')}
            className="futuristic-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold cursor-pointer"
          >
            <Code2 className="w-4 h-4 icon-glow" />
            <span>{t.student.solveProblems}</span>
          </button>

          <button
            type="button"
            onClick={clearStudentSession}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 active:scale-[0.98] transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.student.signOut}</span>
          </button>
        </div>
      </div>

      {resultsError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{resultsError}</span>
        </div>
      )}

      {/* Personal Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 reveal-up reveal-delay-1">
        <div className="interactive-card bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
          <div className="text-xs font-semibold text-slate-500">{t.student.codingAttempts}</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{submissions.length}</div>
          <div className="text-xs text-slate-500">{t.student.runsRecorded}</div>
        </div>

        <div className="interactive-card bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
          <div className="text-xs font-semibold text-slate-500">{t.student.acceptedSolutions}</div>
          <div className="text-2xl font-bold text-emerald-700 tabular-nums">{acceptedCount}</div>
          <div className="text-xs text-slate-500">{t.student.passedAll}</div>
        </div>

        <div className="interactive-card bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
          <div className="text-xs font-semibold text-slate-500">{t.student.quizAccuracy}</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{quizAccuracyPct}%</div>
          <div className="text-xs text-slate-500 tabular-nums">
            {correctQuizCount}/{answeredCount} {t.student.correctAnswers}
          </div>
        </div>

        <div className="interactive-card bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
          <div className="text-xs font-semibold text-slate-500">{t.student.lessonsCompleted}</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">
            {Math.max(progress.completedLessons.length, remoteProgress?.completedLessons.length ?? 0)}
          </div>
          <div className="text-xs text-slate-500">
            {t.student.codeLabRunsLabel}{' '}
            {Math.max(progress.codeRuns, remoteProgress?.codeRuns ?? 0)}
          </div>
        </div>
      </div>

      {/* Animated Learning Progress, XP, Streak & Weekly Activity */}
      <ProgressAnalyticsPanel
        progress={progress}
        extraSolvedCount={acceptedProblemCount}
        recentMilestone={recentMilestone}
        onDismissMilestone={onDismissMilestone}
        onOpenLesson={onOpenLesson}
      />

      {/* Personalized Learning Roadmap */}
      <LearningRoadmapPanel
        progress={progress}
        extraSolvedCount={acceptedProblemCount}
        onNavigate={onNavigate}
        onOpenLesson={onOpenLesson}
      />

      {/* Solved Coding Questions & Debugging Challenges */}
      <SolvedQuestionsPanel
        progress={progress}
        extraSolvedIds={acceptedProblemIds}
        onNavigate={onNavigate}
      />

      {/* Achievement & Badge System */}
      <AchievementsPanel progress={progress} extraSolvedCount={acceptedProblemCount} />

      {/* Saved Coding Exercises Cards */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm reveal-up reveal-delay-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">{t.student.savedExercisesTitle}</h2>
          <span className="text-xs font-semibold text-slate-500 tabular-nums">
            {savedExercises.length}
          </span>
        </div>

        {savedExercises.length === 0 ? (
          <p className="text-sm text-slate-600">{t.student.noSavedExercises}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedExercises.map((sub) => {
              const isSolved = sub.verdict === 'Accepted';
              const isCopied = copiedSubId === sub.id;
              return (
                <div
                  key={sub.id}
                  className="interactive-card p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs uppercase font-bold text-sky-700">
                        {sub.language}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          isSolved ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {isSolved ? t.student.solvedBadge : sub.verdict}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 truncate">
                      {sub.problemTitle}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {sub.passedCount}/{sub.totalCount} · {formatDateTime(sub.createdAt)}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCopySubmissionCode(sub)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{t.student.copiedCode}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>{t.student.copyCode}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Submissions History Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t.student.resultsHeading}</h2>
            <p className="text-xs text-slate-500">
              {t.student.resultsSubheadingPrefix} {studentSession.user.name}.
            </p>
          </div>
        </div>

        {resultsLoading && submissions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{t.student.loadingResults}</span>
          </div>
        ) : submissions.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-slate-600">{t.student.noSubmissions}</p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('coding-practice')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-xs font-semibold text-white cursor-pointer"
              >
                <Code2 className="w-4 h-4" />
                <span>{t.student.goToCodingPractice}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('practice')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>{t.student.tryPracticeQuiz}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">{t.student.colQuestion}</th>
                  <th className="py-3 px-4">{t.student.colLanguage}</th>
                  <th className="py-3 px-4">{t.student.colMode}</th>
                  <th className="py-3 px-4">{t.student.colVerdict}</th>
                  <th className="py-3 px-4">{t.student.colScore}</th>
                  <th className="py-3 px-4">{t.student.colSubmitted}</th>
                  <th className="py-3 px-4 text-right">{t.student.colCode}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submissions.map((sub) => {
                  const isAccepted = sub.verdict === 'Accepted';
                  const isExpanded = expandedCodeId === sub.id;
                  return (
                    <Fragment key={sub.id}>
                      <tr className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {sub.problemTitle}
                        </td>
                        <td className="py-3 px-4 uppercase text-xs font-mono text-slate-700">
                          {sub.language}
                        </td>
                        <td className="py-3 px-4 capitalize text-xs text-slate-600">{sub.mode}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold ${
                              isAccepted ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {isAccepted ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5" />
                            )}
                            <span>{sub.verdict}</span>
                          </span>
                        </td>
                        <td className="py-3 px-4 tabular-nums text-xs font-semibold text-slate-800">
                          {sub.passedCount}/{sub.totalCount}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                          {formatDateTime(sub.createdAt)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setExpandedCodeId(isExpanded ? null : sub.id)}
                            className="text-xs font-semibold text-sky-700 hover:text-sky-900 cursor-pointer"
                          >
                            {isExpanded ? t.student.hide : t.student.view}
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-[#070b1a]">
                          <td colSpan={7} className="p-4">
                            <pre className="text-xs font-mono text-slate-100 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                              {sub.code}
                            </pre>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
