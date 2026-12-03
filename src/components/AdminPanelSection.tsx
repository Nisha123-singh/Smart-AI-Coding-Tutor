import { Fragment, useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Link2,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { usePortalAuth } from '../context/PortalAuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { QUIZ_QUESTIONS } from '../data/quizzes';
import type { AdminOverviewData, PortalUser, StudentInviteInfo } from '../types';
import { getJson, postJson } from '../utils/api';

interface AdminStatusResponse {
  adminExists: boolean;
}

interface AuthSuccessResponse {
  token: string;
  user: PortalUser;
}

type AdminViewTab = 'results' | 'students' | 'progress';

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

export function AdminPanelSection() {
  const { adminSession, setAdminSession, clearAdminSession } = usePortalAuth();
  const { t } = usePreferences();
  const [statusLoading, setStatusLoading] = useState(true);
  const [adminExists, setAdminExists] = useState(false);
  const [authMode, setAuthMode] = useState<'signup' | 'login'>('signup');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminViewTab>('results');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSubmissionId, setExpandedSubmissionId] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [inviteBusy, setInviteBusy] = useState(false);

  const checkAdminStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const status = await getJson<AdminStatusResponse>('/api/auth/admin/status');
      setAdminExists(status.adminExists);
      setAuthMode(status.adminExists ? 'login' : 'signup');
    } catch {
      setAdminExists(false);
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkAdminStatus();
  }, [checkAdminStatus]);

  const loadOverview = useCallback(async () => {
    if (!adminSession?.token) return;
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const data = await getJson<AdminOverviewData>('/api/admin/overview', adminSession.token);
      setOverview(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load student results.';
      setOverviewError(msg);
      if (
        msg.toLowerCase().includes('sign in') ||
        msg.toLowerCase().includes('expired') ||
        msg.toLowerCase().includes('privileges')
      ) {
        clearAdminSession();
      }
    } finally {
      setOverviewLoading(false);
    }
  }, [adminSession?.token, clearAdminSession]);

  useEffect(() => {
    if (adminSession?.token) {
      void loadOverview();
    }
  }, [adminSession?.token, loadOverview]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);

    try {
      const useSignup = !adminExists && authMode === 'signup';
      const endpoint = useSignup ? '/api/auth/admin/signup' : '/api/auth/admin/login';
      const payload = useSignup ? { name, email, password } : { email, password };

      const res = await postJson<AuthSuccessResponse>(endpoint, payload);
      setAdminSession({ token: res.token, user: res.user });
      setAdminExists(true);
      setAuthMode('login');
      setPassword('');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Admin authentication failed.';
      setAuthError(message);
      if (message.toLowerCase().includes('already exists')) {
        setAdminExists(true);
        setAuthMode('login');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCopyInviteLink = async () => {
    if (!overview?.activeInvite?.code) return;
    const url = `${window.location.origin}/?invite=${overview.activeInvite.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handleRotateInvite = async () => {
    if (!adminSession?.token || inviteBusy) return;
    setInviteBusy(true);
    setOverviewError(null);
    try {
      const updated = await postJson<{ activeInvite: StudentInviteInfo; requireInvite: boolean }>(
        '/api/admin/invite/rotate',
        {},
        adminSession.token
      );
      setOverview((prev) =>
        prev
          ? { ...prev, activeInvite: updated.activeInvite, requireInvite: updated.requireInvite }
          : prev
      );
    } catch (err) {
      setOverviewError(err instanceof Error ? err.message : 'Unable to rotate invite link.');
    } finally {
      setInviteBusy(false);
    }
  };

  const handleToggleRequireInvite = async (nextRequired: boolean) => {
    if (!adminSession?.token || inviteBusy) return;
    setInviteBusy(true);
    setOverviewError(null);
    try {
      const updated = await postJson<{ activeInvite: StudentInviteInfo; requireInvite: boolean }>(
        '/api/admin/invite/policy',
        { requireInvite: nextRequired },
        adminSession.token
      );
      setOverview((prev) =>
        prev
          ? { ...prev, activeInvite: updated.activeInvite, requireInvite: updated.requireInvite }
          : prev
      );
    } catch (err) {
      setOverviewError(err instanceof Error ? err.message : 'Unable to update invite policy.');
    } finally {
      setInviteBusy(false);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredSubmissions = useMemo(() => {
    if (!overview) return [];
    if (!normalizedQuery) return overview.submissions;
    return overview.submissions.filter(
      (s) =>
        s.userName.toLowerCase().includes(normalizedQuery) ||
        (s.userEmail || '').toLowerCase().includes(normalizedQuery) ||
        s.problemTitle.toLowerCase().includes(normalizedQuery) ||
        s.language.toLowerCase().includes(normalizedQuery) ||
        s.verdict.toLowerCase().includes(normalizedQuery)
    );
  }, [overview, normalizedQuery]);

  const filteredStudents = useMemo(() => {
    if (!overview) return [];
    if (!normalizedQuery) return overview.students;
    return overview.students.filter(
      (st) =>
        st.name.toLowerCase().includes(normalizedQuery) ||
        st.email.toLowerCase().includes(normalizedQuery) ||
        st.id.toLowerCase().includes(normalizedQuery)
    );
  }, [overview, normalizedQuery]);

  const filteredProgress = useMemo(() => {
    if (!overview) return [];
    if (!normalizedQuery) return overview.progressRecords;
    return overview.progressRecords.filter(
      (p) =>
        p.userName.toLowerCase().includes(normalizedQuery) ||
        (p.userEmail || '').toLowerCase().includes(normalizedQuery) ||
        p.userId.toLowerCase().includes(normalizedQuery)
    );
  }, [overview, normalizedQuery]);

  if (!adminSession) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-lg">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-700">
              <ShieldCheck className="w-4 h-4 text-sky-600" />
              <span>{t.admin.accessLabel}</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {adminExists
                ? t.admin.signInTitle
                : authMode === 'signup'
                  ? t.admin.createAdminTitle
                  : t.admin.signInTitle}
            </h1>
            <p className="text-sm text-slate-600">
              {adminExists ? t.admin.signInSubtitle : t.admin.createAdminSubtitle}
            </p>
          </div>

          {statusLoading ? (
            <div className="py-6 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t.admin.checkingStatus}</span>
            </div>
          ) : (
            <>
              {!adminExists ? (
                <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>{t.admin.singleAdminPolicy}</span>
                </div>
              ) : (
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-center gap-2.5">
                  <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>{t.admin.alreadyRegisteredNote}</span>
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
                {!adminExists && authMode === 'signup' && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="admin-name"
                      className="block text-sm font-medium text-slate-800"
                    >
                      {t.admin.adminNameLabel}
                    </label>
                    <input
                      id="admin-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t.admin.adminNamePlaceholder}
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-email"
                    className="block text-sm font-medium text-slate-800"
                  >
                    {t.admin.adminEmailLabel}
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-password"
                    className="block text-sm font-medium text-slate-800"
                  >
                    {t.admin.passwordLabel}
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    minLength={!adminExists && authMode === 'signup' ? 8 : 1}
                    maxLength={128}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      !adminExists && authMode === 'signup'
                        ? t.admin.passwordPlaceholderSignup
                        : t.admin.passwordPlaceholderLogin
                    }
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authBusy}
                  className="futuristic-btn-primary w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {authBusy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {!adminExists && authMode === 'signup'
                          ? t.admin.creatingAdmin
                          : t.admin.signingIn}
                      </span>
                    </>
                  ) : !adminExists && authMode === 'signup' ? (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>{t.admin.createAdminBtn}</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      <span>{t.admin.signInBtn}</span>
                    </>
                  )}
                </button>
              </form>

              {!adminExists && (
                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode((prev) => (prev === 'signup' ? 'login' : 'signup'));
                      setAuthError(null);
                    }}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    {authMode === 'signup' ? t.admin.switchToLogin : t.admin.switchToSignup}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  const totalAttempts = overview?.submissions.length ?? 0;
  const acceptedSubmissions =
    overview?.submissions.filter((s) => s.verdict === 'Accepted').length ?? 0;
  const totalStudents = overview?.students.length ?? 0;
  const activeLearners = overview?.progressRecords.length ?? 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Admin Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-700">
            <ShieldCheck className="w-4 h-4" />
            <span>{t.admin.panelLabel}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{t.admin.dashboardTitle}</h1>
          <p className="text-sm text-slate-600">
            {t.admin.signedInAs}{' '}
            <span className="font-semibold text-slate-800">{adminSession.user.name}</span> (
            {adminSession.user.email})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadOverview()}
            disabled={overviewLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${overviewLoading ? 'animate-spin' : ''}`} />
            <span>{t.admin.refreshData}</span>
          </button>

          <button
            type="button"
            onClick={clearAdminSession}
            className="futuristic-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.admin.signOut}</span>
          </button>
        </div>
      </div>

      {overviewError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{overviewError}</span>
        </div>
      )}

      {/* Shareable Student Portal Link Card */}
      {overview?.activeInvite && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-700">
                <Link2 className="w-4 h-4" />
                <span>{t.admin.shareLinkEyebrow}</span>
              </div>
              <h2 className="text-base font-bold text-slate-900">{t.admin.shareLinkTitle}</h2>
              <p className="text-xs text-slate-600">
                {t.admin.shareLinkDesc} {t.admin.usedLabel}{' '}
                <span className="font-semibold text-slate-800 tabular-nums">
                  {overview.activeInvite.usesCount}
                </span>{' '}
                {t.admin.timesLabel}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyInviteLink()}
                className="futuristic-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
              >
                {linkCopied ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{t.admin.linkCopied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>{t.admin.copyLink}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleRotateInvite()}
                disabled={inviteBusy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-800 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${inviteBusy ? 'animate-spin' : ''}`} />
                <span>{t.admin.generateNewLink}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <input
              type="text"
              readOnly
              aria-label="Shareable student invite link"
              value={`${window.location.origin}/?invite=${overview.activeInvite.code}`}
              onFocus={(e) => e.currentTarget.select()}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-600"
            />

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer shrink-0 select-none">
              <input
                type="checkbox"
                checked={overview.requireInvite}
                disabled={inviteBusy}
                onChange={(e) => void handleToggleRequireInvite(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600 cursor-pointer"
              />
              <span>{t.admin.requireInviteLabel}</span>
            </label>
          </div>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="interactive-card bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>{t.admin.registeredStudents}</span>
            <Users className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{totalStudents}</div>
          <div className="text-xs text-slate-500">{t.admin.studentAccountsDesc}</div>
        </div>

        <div className="interactive-card bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
          <div className="text-xs font-semibold text-slate-500">{t.admin.totalAttempts}</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{totalAttempts}</div>
          <div className="text-xs text-slate-500">{t.admin.codingRunsDesc}</div>
        </div>

        <div className="interactive-card bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
          <div className="text-xs font-semibold text-slate-500">{t.admin.acceptedSolutions}</div>
          <div className="text-2xl font-bold text-emerald-700 tabular-nums">
            {acceptedSubmissions}
          </div>
          <div className="text-xs text-slate-500">
            {totalAttempts > 0
              ? `${Math.round((acceptedSubmissions / totalAttempts) * 100)}% ${t.admin.acceptanceRateSuffix}`
              : t.admin.noSubmissionsYet}
          </div>
        </div>

        <div className="interactive-card bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
          <div className="text-xs font-semibold text-slate-500">{t.admin.activeLearners}</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{activeLearners}</div>
          <div className="text-xs text-slate-500">{t.admin.trackedProfilesDesc}</div>
        </div>
      </div>

      {/* Tabs & Search Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Admin data views"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'results'}
              onClick={() => setActiveTab('results')}
              className={`px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                activeTab === 'results'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.admin.tabResults} ({filteredSubmissions.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'students'}
              onClick={() => setActiveTab('students')}
              className={`px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                activeTab === 'students'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.admin.tabStudents} ({filteredStudents.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'progress'}
              onClick={() => setActiveTab('progress')}
              className={`px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                activeTab === 'progress'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.admin.tabProgress} ({filteredProgress.length})
            </button>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.admin.searchPlaceholder}
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
          </div>
        </div>

        {overviewLoading && !overview ? (
          <div className="p-10 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{t.admin.loadingRecords}</span>
          </div>
        ) : activeTab === 'results' ? (
          filteredSubmissions.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              {t.admin.noMatchingAttempts}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">{t.admin.colStudent}</th>
                    <th className="py-3 px-4">{t.admin.colQuestion}</th>
                    <th className="py-3 px-4">{t.admin.colLanguage}</th>
                    <th className="py-3 px-4">{t.admin.colMode}</th>
                    <th className="py-3 px-4">{t.admin.colVerdict}</th>
                    <th className="py-3 px-4">{t.admin.colScore}</th>
                    <th className="py-3 px-4">{t.admin.colAttemptedAt}</th>
                    <th className="py-3 px-4 text-right">{t.admin.colSolution}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSubmissions.map((sub) => {
                    const isAccepted = sub.verdict === 'Accepted';
                    const isExpanded = expandedSubmissionId === sub.id;
                    return (
                      <Fragment key={sub.id}>
                        <tr className="hover:bg-slate-50/70">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900">{sub.userName}</div>
                            <div className="text-xs text-slate-500">
                              {sub.userEmail || sub.userId}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-800">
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
                              onClick={() =>
                                setExpandedSubmissionId(isExpanded ? null : sub.id)
                              }
                              className="text-xs font-semibold text-sky-700 hover:text-sky-900 cursor-pointer"
                            >
                              {isExpanded ? t.admin.hideCode : t.admin.viewCode}
                            </button>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-[#070b1a]">
                            <td colSpan={8} className="p-4">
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
          )
        ) : activeTab === 'students' ? (
          filteredStudents.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              {t.admin.noStudentsFound}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">{t.admin.colStudentName}</th>
                    <th className="py-3 px-4">{t.admin.colEmail}</th>
                    <th className="py-3 px-4">{t.admin.colUserId}</th>
                    <th className="py-3 px-4">{t.admin.colAttempts}</th>
                    <th className="py-3 px-4">{t.admin.colAccepted}</th>
                    <th className="py-3 px-4">{t.admin.colMcqAnswered}</th>
                    <th className="py-3 px-4">{t.admin.colLessonsDone}</th>
                    <th className="py-3 px-4">{t.admin.colJoined}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((student) => {
                    const studentSubs =
                      overview?.submissions.filter((s) => s.userId === student.id) ?? [];
                    const studentAccepted = studentSubs.filter(
                      (s) => s.verdict === 'Accepted'
                    ).length;
                    const studentProg = overview?.progressRecords.find(
                      (p) => p.userId === student.id
                    );
                    const quizCount = studentProg
                      ? Object.keys(studentProg.quizAnswers).length
                      : 0;
                    const lessonCount = studentProg ? studentProg.completedLessons.length : 0;

                    return (
                      <tr key={student.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-semibold text-slate-900">{student.name}</td>
                        <td className="py-3 px-4 text-slate-700">{student.email}</td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-500">{student.id}</td>
                        <td className="py-3 px-4 tabular-nums font-semibold text-slate-800">
                          {studentSubs.length}
                        </td>
                        <td className="py-3 px-4 tabular-nums font-semibold text-emerald-700">
                          {studentAccepted}
                        </td>
                        <td className="py-3 px-4 tabular-nums text-slate-700">{quizCount}</td>
                        <td className="py-3 px-4 tabular-nums text-slate-700">{lessonCount}</td>
                        <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                          {formatDateTime(student.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : filteredProgress.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            {t.admin.noProgressFound}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">{t.admin.colLearner}</th>
                  <th className="py-3 px-4">{t.admin.colLessonsDone}</th>
                  <th className="py-3 px-4">{t.admin.colMcqScore}</th>
                  <th className="py-3 px-4">{t.admin.colCodeLabRuns}</th>
                  <th className="py-3 px-4">{t.admin.colTutorQuestions}</th>
                  <th className="py-3 px-4">{t.admin.colLastTrack}</th>
                  <th className="py-3 px-4">{t.admin.colUpdated}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProgress.map((rec) => {
                  const answeredIds = Object.keys(rec.quizAnswers);
                  const correctCount = QUIZ_QUESTIONS.filter(
                    (q) => rec.quizAnswers[q.id] === q.correctIndex
                  ).length;
                  return (
                    <tr key={rec.userId} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{rec.userName}</div>
                        <div className="text-xs text-slate-500">
                          {rec.userEmail || rec.userId}
                        </div>
                      </td>
                      <td className="py-3 px-4 tabular-nums font-semibold text-slate-800">
                        {rec.completedLessons.length}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-slate-800">
                        {correctCount}/{answeredIds.length} {t.admin.answeredSuffix}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-slate-700">{rec.codeRuns}</td>
                      <td className="py-3 px-4 tabular-nums text-slate-700">
                        {rec.tutorQuestions}
                      </td>
                      <td className="py-3 px-4 uppercase text-xs font-mono text-slate-700">
                        {rec.lastVisitedLanguage}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTime(rec.updatedAt)}
                      </td>
                    </tr>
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
