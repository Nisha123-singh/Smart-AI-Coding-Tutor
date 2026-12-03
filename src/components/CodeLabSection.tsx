import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Clock,
  Copy,
  FolderOpen,
  Loader2,
  MessageSquare,
  Play,
  RotateCcw,
  Save,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePortalAuth } from '../context/PortalAuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useToast } from '../context/ToastContext';
import { PLAYGROUND_SAMPLES } from '../data/playgroundSamples';
import { LANGUAGE_META } from '../data/tutorials';
import type { CodeSnippetRecord, LanguageId } from '../types';
import { deleteJson, getJson, postJson } from '../utils/api';
import { SyntaxCodeEditor } from './SyntaxCodeEditor';

interface CodeLabSectionProps {
  initialLanguage: LanguageId;
  externalCode: { language: LanguageId; code: string } | null;
  onConsumeExternalCode: () => void;
  onCodeRun: () => void;
  onAskTutorWithCode: (language: LanguageId, code: string) => void;
}

interface PlaygroundRunResult {
  stdout: string;
  stderr: string;
  compileError: string | null;
  hasError: boolean;
  errorType: 'compile' | 'runtime' | 'timeout' | null;
  executionTimeMs: number;
  engine: string;
}

const GUEST_SNIPPETS_KEY = 'smart_ai_coding_tutor_guest_snippets_v1';

const LANGUAGE_OPTIONS: Array<{ id: LanguageId; badge: string }> = [
  { id: 'java', badge: 'Primary' },
  { id: 'python', badge: 'Python 3' },
  { id: 'cpp', badge: 'C++17' },
  { id: 'sql', badge: 'SQLite' },
];

function loadGuestSnippets(): CodeSnippetRecord[] {
  try {
    const raw = window.localStorage.getItem(GUEST_SNIPPETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveGuestSnippets(list: CodeSnippetRecord[]) {
  try {
    window.localStorage.setItem(GUEST_SNIPPETS_KEY, JSON.stringify(list.slice(0, 40)));
  } catch {
    // Ignore storage quota issues
  }
}

function formatSnippetDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export function CodeLabSection({
  initialLanguage,
  externalCode,
  onConsumeExternalCode,
  onCodeRun,
  onAskTutorWithCode,
}: CodeLabSectionProps) {
  const { user } = useAuth();
  const { studentSession, adminSession } = usePortalAuth();
  const { t, uiLang } = usePreferences();
  const { showToast } = useToast();

  const authToken = studentSession?.token ?? adminSession?.token ?? null;

  const [language, setLanguage] = useState<LanguageId>(initialLanguage || 'java');
  const [codeByLang, setCodeByLang] = useState<Record<LanguageId, string>>({
    java: PLAYGROUND_SAMPLES.find((s) => s.id === 'java-hello')?.code ?? LANGUAGE_META.java.starterCode,
    python: LANGUAGE_META.python.starterCode,
    cpp: LANGUAGE_META.cpp.starterCode,
    sql: LANGUAGE_META.sql.starterCode,
  });
  const [selectedSampleId, setSelectedSampleId] = useState<string>('');
  const [stdinText, setStdinText] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<PlaygroundRunResult | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pasteHint, setPasteHint] = useState<string | null>(null);

  // Save & Load Snippets Drawer State
  const [snippetsOpen, setSnippetsOpen] = useState(false);
  const [snippetTitle, setSnippetTitle] = useState('');
  const [savedSnippets, setSavedSnippets] = useState<CodeSnippetRecord[]>(loadGuestSnippets);
  const [snippetsLoading, setSnippetsLoading] = useState(false);
  const [savingSnippet, setSavingSnippet] = useState(false);
  const [editorAnimTrigger, setEditorAnimTrigger] = useState(0);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  const loadSnippets = useCallback(async () => {
    if (!authToken) {
      setSavedSnippets(loadGuestSnippets());
      return;
    }
    setSnippetsLoading(true);
    try {
      const res = await getJson<{ snippets: CodeSnippetRecord[] }>('/api/snippets', authToken);
      setSavedSnippets(Array.isArray(res.snippets) ? res.snippets : []);
    } catch {
      // Keep existing list on transient fetch failure
    } finally {
      setSnippetsLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    void loadSnippets();
  }, [loadSnippets]);

  useEffect(() => {
    if (externalCode) {
      setLanguage(externalCode.language);
      setCodeByLang((prev) => ({
        ...prev,
        [externalCode.language]: externalCode.code,
      }));
      setSelectedSampleId('');
      setResult(null);
      setApiError(null);
      setEditorAnimTrigger((n) => n + 1);
      onConsumeExternalCode();
    }
  }, [externalCode, onConsumeExternalCode]);

  const currentCode = codeByLang[language];
  const samplesForLanguage = useMemo(
    () => PLAYGROUND_SAMPLES.filter((s) => s.language === language),
    [language]
  );

  const handleCodeChange = (nextCode: string) => {
    setCodeByLang((prev) => ({
      ...prev,
      [language]: nextCode,
    }));
  };

  const handleSelectLanguage = (nextLang: LanguageId) => {
    setLanguage(nextLang);
    setSelectedSampleId('');
    setResult(null);
    setApiError(null);
    setEditorAnimTrigger((n) => n + 1);
  };

  const handleLoadSample = (sampleId: string) => {
    setSelectedSampleId(sampleId);
    if (!sampleId) return;
    const found = PLAYGROUND_SAMPLES.find((s) => s.id === sampleId);
    if (!found) return;
    setLanguage(found.language);
    setCodeByLang((prev) => ({
      ...prev,
      [found.language]: found.code,
    }));
    setStdinText(found.stdin);
    setResult(null);
    setApiError(null);
    setEditorAnimTrigger((n) => n + 1);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(currentCode);
      setCopied(true);
      showToast(t.lab.copiedToast, 'success');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setPasteHint('Select the code and press Ctrl+C / Cmd+C to copy.');
      setTimeout(() => setPasteHint(null), 2600);
    }
  };

  const handlePasteCode = async () => {
    try {
      const clipboardText = await navigator.clipboard.readText();
      if (clipboardText.trim()) {
        handleCodeChange(clipboardText);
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
      setTimeout(() => setPasteHint(null), 3000);
    }
  };

  const handleClearEditor = () => {
    handleCodeChange('');
    setSelectedSampleId('');
    setResult(null);
    setApiError(null);
    showToast(t.lab.clearedToast, 'info');
    editorRef.current?.focus();
  };

  const handleResetStarter = () => {
    handleCodeChange(LANGUAGE_META[language].starterCode);
    setSelectedSampleId('');
    setStdinText('');
    setResult(null);
    setApiError(null);
    setEditorAnimTrigger((n) => n + 1);
    showToast(t.lab.resetToast, 'info');
  };

  const handleSaveSnippet = async (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = snippetTitle.trim();
    if (!cleanTitle || !currentCode.trim() || savingSnippet) return;

    setSavingSnippet(true);
    try {
      if (authToken) {
        const res = await postJson<{ snippet: CodeSnippetRecord }>(
          '/api/snippets',
          {
            title: cleanTitle,
            language,
            code: currentCode,
            stdin: stdinText,
          },
          authToken
        );
        setSavedSnippets((prev) => [
          res.snippet,
          ...prev.filter((item) => item.id !== res.snippet.id),
        ]);
      } else {
        const now = new Date().toISOString();
        const guestSnippet: CodeSnippetRecord = {
          id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          userId: 'guest',
          title: cleanTitle,
          language,
          code: currentCode,
          stdin: stdinText,
          createdAt: now,
          updatedAt: now,
        };
        const updated = [guestSnippet, ...loadGuestSnippets()];
        saveGuestSnippets(updated);
        setSavedSnippets(updated);
      }
      setSnippetTitle('');
      showToast(t.lab.savedToast, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save snippet.', 'error');
    } finally {
      setSavingSnippet(false);
    }
  };

  const handleLoadSnippet = (snippet: CodeSnippetRecord) => {
    setLanguage(snippet.language);
    setCodeByLang((prev) => ({
      ...prev,
      [snippet.language]: snippet.code,
    }));
    setStdinText(snippet.stdin ?? '');
    setSelectedSampleId('');
    setResult(null);
    setApiError(null);
    setSnippetsOpen(false);
    setEditorAnimTrigger((n) => n + 1);
    showToast(t.lab.loadedToast, 'success');
  };

  const handleDeleteSnippet = async (snippetId: string) => {
    try {
      if (authToken) {
        await deleteJson<{ ok: boolean }>(
          `/api/snippets/${encodeURIComponent(snippetId)}`,
          authToken
        );
        setSavedSnippets((prev) => prev.filter((item) => item.id !== snippetId));
      } else {
        const updated = loadGuestSnippets().filter((item) => item.id !== snippetId);
        saveGuestSnippets(updated);
        setSavedSnippets(updated);
      }
      showToast(t.lab.deletedToast, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to remove snippet.', 'error');
    }
  };

  const handleRunCode = async () => {
    if (!currentCode.trim() || running) return;
    setRunning(true);
    setApiError(null);

    try {
      const data = await postJson<Partial<PlaygroundRunResult>>(
        '/api/lab/run',
        {
          language,
          code: currentCode,
          stdin: stdinText,
          uiLanguage: uiLang,
          userId: studentSession?.user.id ?? user?.uid ?? 'guest',
          userEmail: studentSession?.user.email ?? user?.email ?? null,
        },
        authToken
      );

      const nextResult: PlaygroundRunResult = {
        stdout: data.stdout ?? '',
        stderr: data.stderr ?? '',
        compileError: data.compileError ?? null,
        hasError: Boolean(data.hasError),
        errorType: data.errorType ?? null,
        executionTimeMs: typeof data.executionTimeMs === 'number' ? data.executionTimeMs : 0,
        engine: data.engine ?? LANGUAGE_META[language].name,
      };

      setResult(nextResult);
      onCodeRun();
      showToast(
        nextResult.hasError ? t.lab.errorFound : t.lab.runSuccessToast,
        nextResult.hasError ? 'error' : 'success'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to execute code right now.';
      setApiError(msg);
      showToast(msg, 'error');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {t.lab.title}
          </h1>
          <p className="text-sm text-slate-600">{t.lab.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Language Dropdown */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="playground-language-select"
              className="text-xs font-semibold text-slate-600 whitespace-nowrap"
            >
              {t.lab.languageLabel}
            </label>
            <select
              id="playground-language-select"
              value={language}
              onChange={(e) => handleSelectLanguage(e.target.value as LanguageId)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600 cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {LANGUAGE_META[opt.id].name} ({opt.badge})
                </option>
              ))}
            </select>
          </div>

          {/* Beginner Sample Programs Dropdown */}
          <div className="flex items-center gap-2">
            <label htmlFor="playground-sample-select" className="sr-only">
              {t.lab.samplesLabel}
            </label>
            <select
              id="playground-sample-select"
              value={selectedSampleId}
              onChange={(e) => handleLoadSample(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-600 cursor-pointer max-w-[210px]"
            >
              <option value="">{t.lab.selectSample}</option>
              {samplesForLanguage.map((sample) => (
                <option key={sample.id} value={sample.id}>
                  {sample.title}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleResetStarter}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            {t.lab.reset}
          </button>

          <button
            type="button"
            onClick={() => setSnippetsOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-xl border active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap ${
              snippetsOpen
                ? 'bg-sky-50 border-sky-300 text-sky-900'
                : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
            }`}
          >
            <FolderOpen className="w-4 h-4 text-sky-600" />
            <span>
              {t.lab.saveCode} / {t.lab.loadCode} ({savedSnippets.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => onAskTutorWithCode(language, currentCode)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <MessageSquare className="w-4 h-4 text-sky-600" />
            {t.lab.askAiTutor}
          </button>

          <button
            type="button"
            onClick={handleRunCode}
            disabled={running || !currentCode.trim()}
            className="futuristic-btn-primary inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            {running ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {t.lab.analyzing}
              </>
            ) : (
              <>
                <Play className="w-4 h-4 icon-glow" />
                {t.lab.runAndExplain}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Save & Load Snippets Drawer */}
      {snippetsOpen && (
        <section
          aria-label={t.lab.savedSnippetsTitle}
          className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-md drawer-enter"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-sky-600" />
              <h2 className="text-sm font-bold text-slate-900">{t.lab.savedSnippetsTitle}</h2>
            </div>
            <button
              type="button"
              onClick={() => setSnippetsOpen(false)}
              aria-label="Close snippets panel"
              className="p-1 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSaveSnippet} className="flex flex-col sm:flex-row gap-2.5">
            <label htmlFor="snippet-title-input" className="sr-only">
              {t.lab.snippetTitlePlaceholder}
            </label>
            <input
              id="snippet-title-input"
              type="text"
              maxLength={100}
              required
              value={snippetTitle}
              onChange={(e) => setSnippetTitle(e.target.value)}
              placeholder={t.lab.snippetTitlePlaceholder}
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
            <button
              type="submit"
              disabled={savingSnippet || !snippetTitle.trim() || !currentCode.trim()}
              className="futuristic-btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {savingSnippet ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{t.lab.saveNow}</span>
            </button>
          </form>

          {snippetsLoading ? (
            <div className="flex items-center gap-2 text-xs text-slate-500 py-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading saved snippets...</span>
            </div>
          ) : savedSnippets.length === 0 ? (
            <p className="text-xs text-slate-500 py-1">{t.lab.noSavedSnippets}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {savedSnippets.map((snippet) => (
                <div
                  key={snippet.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3 interactive-card"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {snippet.title}
                      </span>
                      <span className="font-mono text-[11px] font-semibold uppercase text-sky-700 shrink-0">
                        {snippet.language}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {formatSnippetDate(snippet.updatedAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleLoadSnippet(snippet)}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-sky-600" />
                      {t.lab.loadBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteSnippet(snippet.id)}
                      className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-red-50 hover:border-red-200 text-xs font-semibold text-red-700 cursor-pointer"
                      aria-label={`${t.lab.deleteBtn} ${snippet.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Split Workspace: Syntax Editor + stdin | Output Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Syntax-Highlighted Code Editor & Custom Input */}
        <div className="lg:col-span-7 bg-[#070b1a] rounded-2xl border border-indigo-500/30 shadow-lg overflow-hidden flex flex-col min-h-[500px] reveal-up">
          <div className="px-4 py-2.5 bg-[#0d1530] border-b border-indigo-500/20 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <span className="font-mono font-semibold text-cyan-300">{LANGUAGE_META[language].fileExtension}</span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePasteCode}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#162044] hover:bg-[#1e2c5c] text-slate-200 transition-colors cursor-pointer"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                {t.lab.paste}
              </button>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#162044] hover:bg-[#1e2c5c] text-slate-200 transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    {t.lab.copied}
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    {t.lab.copy}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleClearEditor}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#162044] hover:bg-[#1e2c5c] text-slate-200 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t.lab.clear}
              </button>
            </div>
          </div>

          {pasteHint && (
            <div className="px-4 py-1.5 bg-indigo-950/90 text-cyan-200 text-xs border-b border-indigo-500/30">
              {pasteHint}
            </div>
          )}

          <SyntaxCodeEditor
            id="code-lab-editor"
            ariaLabel="Live coding playground editor"
            value={currentCode}
            language={language}
            placeholder={t.lab.placeholder}
            onChange={handleCodeChange}
            textareaRef={editorRef}
            animateKey={`${language}:${editorAnimTrigger}`}
            minHeightClass="min-h-[320px]"
            maxHeightClass="max-h-[420px]"
          />

          {/* Program Input (stdin) Panel */}
          <div className="border-t border-indigo-500/20 bg-[#0b1228] px-4 py-3 space-y-1.5">
            <label
              htmlFor="code-lab-stdin"
              className="block text-xs font-semibold text-slate-300"
            >
              {t.lab.stdinLabel}
            </label>
            <textarea
              id="code-lab-stdin"
              rows={3}
              value={stdinText}
              onChange={(e) => setStdinText(e.target.value)}
              placeholder={t.lab.stdinPlaceholder}
              spellCheck={false}
              className="w-full rounded-xl border border-indigo-500/25 bg-[#070b1a] px-3 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500 resize-y"
            />
          </div>
        </div>

        {/* Right: Real Output Console */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl flex flex-col min-h-[500px] shadow-sm reveal-up reveal-delay-1">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Terminal className="w-4 h-4 text-sky-600 icon-glow" />
              <span>{t.lab.tabOutput}</span>
            </div>

            {result && (
              <div className="flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1 text-slate-500 tabular-nums">
                  <Clock className="w-3.5 h-3.5" />
                  {result.executionTimeMs}ms
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 font-semibold ${
                    result.hasError ? 'text-red-700' : 'text-emerald-700'
                  }`}
                >
                  {result.hasError ? (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {result.errorType === 'compile'
                        ? t.lab.compileErrorLabel
                        : result.errorType === 'timeout'
                          ? t.lab.timeoutErrorLabel
                          : t.lab.runtimeErrorLabel}
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t.lab.ranCleanly}
                    </>
                  )}
                </span>
              </div>
            )}
          </div>

          <div className="flex-1 p-5 flex flex-col justify-between gap-5 overflow-y-auto">
            {running ? (
              <div className="space-y-4 py-2" aria-busy="true">
                <div className="flex items-center gap-2 text-xs font-semibold text-sky-700">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t.lab.analyzing}</span>
                </div>
                <div className="loading-shimmer-track">
                  <div className="loading-shimmer-bar" />
                </div>
                <div className="space-y-3 animate-pulse">
                  <div className="h-36 rounded-xl bg-slate-100 border border-slate-200" />
                  <div className="h-14 rounded-xl bg-slate-50 border border-slate-200" />
                </div>
              </div>
            ) : apiError ? (
              <div
                role="alert"
                className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 space-y-1"
              >
                <div className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  {t.lab.requestFailed}
                </div>
                <p>{apiError}</p>
              </div>
            ) : !result ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-2 text-slate-500">
                <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 mb-1">
                  <Play className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-slate-700">{t.lab.emptyTitle}</p>
                <p className="text-xs text-slate-500 max-w-xs">{t.lab.emptyDesc}</p>
              </div>
            ) : (
              <div className="space-y-4 drawer-enter">
                {result.compileError && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-red-700 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{t.lab.compileErrorLabel}</span>
                    </div>
                    <pre className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 font-mono text-xs whitespace-pre-wrap overflow-x-auto leading-relaxed">
                      {result.compileError}
                    </pre>
                  </div>
                )}

                {(!result.compileError || result.stdout) && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                      <span>stdout</span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {t.lab.engineLabel}: {result.engine}
                      </span>
                    </div>
                    <pre className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 font-mono text-xs sm:text-sm whitespace-pre-wrap overflow-x-auto leading-relaxed min-h-[140px]">
                      {result.stdout || t.lab.noStdout}
                    </pre>
                  </div>
                )}

                {result.stderr && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-red-700 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>
                        {result.errorType === 'timeout'
                          ? t.lab.timeoutErrorLabel
                          : t.lab.runtimeErrorLabel}
                      </span>
                    </div>
                    <pre className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 font-mono text-xs whitespace-pre-wrap overflow-x-auto leading-relaxed">
                      {result.stderr}
                    </pre>
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span>
                    {t.lab.engineLabel}:{' '}
                    <strong className="text-slate-900">{result.engine}</strong>
                  </span>
                  <span className="tabular-nums">
                    {result.hasError ? t.lab.errorFound : t.lab.ranCleanly} ({result.executionTimeMs}
                    ms)
                  </span>
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 text-xs text-slate-500">
              {t.lab.tip}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
