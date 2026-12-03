import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { AdminPanelSection } from './components/AdminPanelSection';
import { AiTutorSection } from './components/AiTutorSection';
import { CodeDebuggerSection } from './components/CodeDebuggerSection';
import { CodeLabSection } from './components/CodeLabSection';
import { CodingPracticeSection } from './components/CodingPracticeSection';
import { DashboardSection } from './components/DashboardSection';
import { HomeSection } from './components/HomeSection';
import { LearnSection } from './components/LearnSection';
import { Navbar } from './components/Navbar';
import { PracticeSection } from './components/PracticeSection';
import { StudentPanelSection } from './components/StudentPanelSection';
import { TheorySection } from './components/TheorySection';
import { useAuth } from './context/AuthContext';
import { usePreferences } from './context/PreferencesContext';
import { useToast } from './context/ToastContext';
import { useProgress } from './hooks/useProgress';
import type { LanguageId, SectionId } from './types';
import { computeAchievements } from './utils/achievements';

const SECTION_TO_PATH: Record<SectionId, string> = {
  home: '/',
  dashboard: '/dashboard',
  learn: '/learn',
  theory: '/theory',
  tutor: '/tutor',
  lab: '/lab',
  practice: '/practice',
  'coding-practice': '/coding-practice',
  debugger: '/debugger',
  student: '/student',
  admin: '/admin',
};

function pathToSection(pathname: string): SectionId {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  const match = (Object.entries(SECTION_TO_PATH) as Array<[SectionId, string]>).find(
    ([, path]) => path === normalized
  );
  return match ? match[0] : 'home';
}

export default function App() {
  const { authError, clearAuthError } = useAuth();
  const { t, uiLang } = usePreferences();
  const { showToast } = useToast();
  const {
    progress,
    newlyUnlockedBadges,
    clearNewlyUnlockedBadges,
    recentMilestone,
    clearMilestone,
    toggleLessonComplete,
    recordQuizAnswer,
    clearQuizAnswers,
    incrementCodeRuns,
    incrementTutorQuestions,
    recordSolvedProblem,
    recordSolvedDebugChallenge,
    setLastLanguage,
    resetAllProgress,
  } = useProgress();

  const [activeSection, setActiveSection] = useState<SectionId>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('invite')) return 'student';
    return pathToSection(window.location.pathname);
  });
  const [inviteCode] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('invite')?.trim() || null;
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('invite')) {
      window.history.replaceState({ section: 'student' }, '', SECTION_TO_PATH.student);
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setActiveSection(pathToSection(window.location.pathname));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Show congratulatory notifications automatically whenever new badges unlock
  useEffect(() => {
    if (newlyUnlockedBadges.length === 0) return;
    const allBadges = computeAchievements(progress, 0, uiLang);
    for (const badgeId of newlyUnlockedBadges) {
      const badge = allBadges.find((b) => b.id === badgeId);
      if (badge) {
        const msg =
          uiLang === 'hi'
            ? `बधाई! नया बैज अर्जित किया: ${badge.title}`
            : `Achievement Unlocked: ${badge.title} — ${badge.description}`;
        showToast(msg, 'success');
      }
    }
    clearNewlyUnlockedBadges();
  }, [newlyUnlockedBadges, progress, uiLang, showToast, clearNewlyUnlockedBadges]);

  const [selectedLanguage, setSelectedLanguage] = useState<LanguageId>(
    progress.lastVisitedLanguage
  );
  const [labPreload, setLabPreload] = useState<{ language: LanguageId; code: string } | null>(
    null
  );
  const [lessonJump, setLessonJump] = useState<{ language: LanguageId; lessonId: string } | null>(
    null
  );
  const [tutorCodeContext, setTutorCodeContext] = useState<{
    language: LanguageId;
    code: string;
  } | null>(null);

  const handleNavigate = useCallback((section: SectionId) => {
    setActiveSection(section);
    const targetPath = SECTION_TO_PATH[section];
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ section }, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectLanguage = useCallback(
    (language: LanguageId) => {
      setSelectedLanguage(language);
      setLastLanguage(language);
    },
    [setLastLanguage]
  );

  const handleSelectLanguageTrack = useCallback(
    (language: LanguageId) => {
      handleSelectLanguage(language);
      handleNavigate('learn');
    },
    [handleSelectLanguage, handleNavigate]
  );

  const handleOpenLesson = useCallback(
    (language: LanguageId, lessonId: string) => {
      handleSelectLanguage(language);
      setLessonJump({ language, lessonId });
      handleNavigate('learn');
    },
    [handleSelectLanguage, handleNavigate]
  );

  const handleToggleLessonComplete = useCallback(
    (lessonId: string) => {
      const wasCompleted = progress.completedLessons.includes(lessonId);
      toggleLessonComplete(lessonId);
      showToast(
        wasCompleted ? t.learn.lessonUnmarkedToast : t.learn.lessonCompletedToast,
        wasCompleted ? 'info' : 'success'
      );
    },
    [progress.completedLessons, toggleLessonComplete, showToast, t.learn]
  );

  const handleResetProgress = useCallback(() => {
    resetAllProgress();
    showToast(t.dashboard.resetToast, 'info');
  }, [resetAllProgress, showToast, t.dashboard.resetToast]);

  const handleOpenInCodeLab = useCallback(
    (language: LanguageId, code: string) => {
      handleSelectLanguage(language);
      setLabPreload({ language, code });
      handleNavigate('lab');
    },
    [handleSelectLanguage, handleNavigate]
  );

  const handleAskTutorWithCode = useCallback(
    (language: LanguageId, code: string) => {
      setTutorCodeContext({ language, code });
      handleNavigate('tutor');
    },
    [handleNavigate]
  );

  return (
    <div className="futuristic-shell min-h-screen flex flex-col overflow-x-hidden">
      {/* Subtle GPU-composited ambient gradient glows */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="animated-gradient-aura absolute inset-0" />
        <div className="ambient-orb-1 absolute -top-28 -left-24 w-[420px] h-[420px] rounded-full opacity-75" />
        <div className="ambient-orb-2 absolute top-1/3 -right-28 w-[460px] h-[460px] rounded-full opacity-70" />
      </div>

      <Navbar activeSection={activeSection} onNavigate={handleNavigate} />

      {authError && (
        <div
          role="alert"
          className="bg-red-50 border-b border-red-200 px-4 sm:px-6 py-2.5 text-sm text-red-800"
        >
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{authError}</span>
            </div>
            <button
              type="button"
              onClick={clearAuthError}
              aria-label="Dismiss sign-in error"
              className="p-1 text-red-700 hover:text-red-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        <div key={activeSection} className="section-enter">
          {activeSection === 'home' && <HomeSection onNavigate={handleNavigate} />}

          {activeSection === 'learn' && (
            <LearnSection
              selectedLanguage={selectedLanguage}
              onSelectLanguage={handleSelectLanguage}
              progress={progress}
              onToggleComplete={handleToggleLessonComplete}
              onOpenInCodeLab={handleOpenInCodeLab}
              requestedLesson={lessonJump}
              onConsumeRequestedLesson={() => setLessonJump(null)}
            />
          )}

          {activeSection === 'theory' && (
            <TheorySection
              selectedLanguage={selectedLanguage}
              onSelectLanguage={handleSelectLanguage}
              onOpenInCodeLab={handleOpenInCodeLab}
              onAskTutorWithCode={handleAskTutorWithCode}
            />
          )}

          {activeSection === 'tutor' && (
            <AiTutorSection
              pendingCodeContext={tutorCodeContext}
              onClearCodeContext={() => setTutorCodeContext(null)}
              onQuestionAsked={incrementTutorQuestions}
              onOpenInCodeLab={handleOpenInCodeLab}
            />
          )}

          {activeSection === 'lab' && (
            <CodeLabSection
              initialLanguage={selectedLanguage}
              externalCode={labPreload}
              onConsumeExternalCode={() => setLabPreload(null)}
              onCodeRun={incrementCodeRuns}
              onAskTutorWithCode={handleAskTutorWithCode}
            />
          )}

          {activeSection === 'practice' && (
            <PracticeSection
              progress={progress}
              onAnswerQuestion={recordQuizAnswer}
              onResetQuiz={clearQuizAnswers}
            />
          )}

          {activeSection === 'coding-practice' && (
            <CodingPracticeSection
              solvedProblems={progress.solvedProblems}
              onProblemSolved={recordSolvedProblem}
            />
          )}

          {activeSection === 'debugger' && (
            <CodeDebuggerSection
              solvedChallenges={progress.solvedDebugChallenges}
              onChallengeSolved={recordSolvedDebugChallenge}
            />
          )}

          {activeSection === 'student' && (
            <StudentPanelSection
              progress={progress}
              onNavigate={handleNavigate}
              onOpenLesson={handleOpenLesson}
              initialInviteCode={inviteCode}
              recentMilestone={recentMilestone}
              onDismissMilestone={clearMilestone}
            />
          )}

          {activeSection === 'admin' && <AdminPanelSection />}

          {activeSection === 'dashboard' && (
            <DashboardSection
              progress={progress}
              onNavigate={handleNavigate}
              onContinueTrack={handleSelectLanguageTrack}
              onOpenLesson={handleOpenLesson}
              recentMilestone={recentMilestone}
              onDismissMilestone={clearMilestone}
              onResetProgress={handleResetProgress}
            />
          )}
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white/95 backdrop-blur-md mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>{t.footer.tagline}</span>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-5">
            {activeSection !== 'home' && (
              <>
                <button
                  type="button"
                  onClick={() => handleNavigate('learn')}
                  className="hover:text-sky-700 transition-colors cursor-pointer"
                >
                  {t.footer.tutorials}
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('theory')}
                  className="hover:text-sky-700 transition-colors cursor-pointer"
                >
                  {t.footer.theory}
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('tutor')}
                  className="hover:text-sky-700 transition-colors cursor-pointer"
                >
                  {t.footer.tutor}
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('lab')}
                  className="hover:text-sky-700 transition-colors cursor-pointer"
                >
                  {t.footer.lab}
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('practice')}
                  className="hover:text-sky-700 transition-colors cursor-pointer"
                >
                  {t.footer.practice}
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('student')}
                  className="hover:text-sky-700 transition-colors cursor-pointer"
                >
                  {t.footer.student}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => handleNavigate('admin')}
              className="font-semibold text-sky-700 hover:text-sky-900 transition-colors cursor-pointer"
            >
              {t.footer.adminLogin}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
