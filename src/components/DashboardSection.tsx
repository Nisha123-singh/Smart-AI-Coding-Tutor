import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  LogOut,
  RotateCcw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { usePortalAuth } from '../context/PortalAuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { QUIZ_QUESTIONS } from '../data/quizzes';
import { LANGUAGE_META, TUTORIAL_LESSONS } from '../data/tutorials';
import type { MilestoneEvent } from '../hooks/useProgress';
import type { LanguageId, ProgressState, SectionId } from '../types';
import { AchievementsPanel } from './AchievementsPanel';
import { LearningRoadmapPanel } from './LearningRoadmapPanel';
import { ProgressAnalyticsPanel } from './ProgressAnalyticsPanel';
import { SolvedQuestionsPanel } from './SolvedQuestionsPanel';

interface DashboardSectionProps {
  progress: ProgressState;
  onNavigate: (section: SectionId) => void;
  onContinueTrack: (language: LanguageId) => void;
  onOpenLesson: (language: LanguageId, lessonId: string) => void;
  recentMilestone?: MilestoneEvent | null;
  onDismissMilestone?: () => void;
  onResetProgress: () => void;
}

const LANGUAGES: LanguageId[] = ['python', 'java', 'cpp', 'sql'];

export function DashboardSection({
  progress,
  onNavigate,
  onContinueTrack,
  onOpenLesson,
  recentMilestone,
  onDismissMilestone,
  onResetProgress,
}: DashboardSectionProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [animateReady, setAnimateReady] = useState(false);
  const { studentSession, adminSession, clearStudentSession, clearAdminSession } = usePortalAuth();
  const { t } = usePreferences();

  useEffect(() => {
    const id = requestAnimationFrame(() => setAnimateReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const totalLessons = TUTORIAL_LESSONS.length;
  const completedLessonsCount = progress.completedLessons.length;
  const lessonCompletionPct = Math.round((completedLessonsCount / totalLessons) * 100);

  const totalQuizQuestions = QUIZ_QUESTIONS.length;
  const answeredQuizIds = Object.keys(progress.quizAnswers);
  const correctQuizCount = QUIZ_QUESTIONS.filter(
    (q) => progress.quizAnswers[q.id] === q.correctIndex
  ).length;
  const quizAccuracyPct =
    answeredQuizIds.length > 0
      ? Math.round((correctQuizCount / answeredQuizIds.length) * 100)
      : 0;

  const nextLesson =
    TUTORIAL_LESSONS.find((l) => !progress.completedLessons.includes(l.id)) ??
    TUTORIAL_LESSONS[0];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {t.dashboard.title}
          </h1>
          <p className="text-sm text-slate-600">{t.dashboard.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t.dashboard.backToHome}
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.dashboard.resetProgress}
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.dashboard.confirmReset}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.dashboard.cancel}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Account & Portal Access Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm reveal-up">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-sky-50 border border-sky-200 text-sky-600 shrink-0">
            <UserCheck className="w-5 h-5 icon-glow" />
          </div>
          <div className="space-y-0.5">
            <div className="text-sm font-semibold text-slate-900">
              {adminSession
                ? `${t.dashboard.signedInAdmin} (${adminSession.user.name})`
                : studentSession
                  ? `${t.dashboard.signedInStudent} (${studentSession.user.name})`
                  : t.dashboard.portalAccess}
            </div>
            <p className="text-xs text-slate-600">
              {adminSession
                ? `${adminSession.user.email} · ${t.dashboard.adminDescSuffix}`
                : studentSession
                  ? `${studentSession.user.email} · ${t.dashboard.studentDescSuffix}`
                  : t.dashboard.guestAccessDesc}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:items-end gap-2 shrink-0">
          {adminSession ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="futuristic-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="w-4 h-4 icon-glow" />
                {t.dashboard.openAdminPanel}
              </button>
              <button
                type="button"
                onClick={clearAdminSession}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" />
                {t.dashboard.signOut}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="futuristic-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 icon-glow" />
              {t.dashboard.adminSignIn}
            </button>
          )}

          {studentSession ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('student')}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200 rounded-xl hover:bg-sky-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                {t.dashboard.studentPanel}
              </button>
              <button
                type="button"
                onClick={clearStudentSession}
                className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                {t.dashboard.studentOut}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('student')}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              {t.dashboard.studentPanelSignIn}
            </button>
          )}
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 reveal-up reveal-delay-1">
        <div className="interactive-card bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
          <div className="text-xs font-medium text-slate-500">{t.dashboard.lessonsCompleted}</div>
          <div className="text-3xl font-bold text-slate-900 tabular-nums">
            {completedLessonsCount}/{totalLessons}
          </div>
          <div className="text-xs text-slate-600 tabular-nums">
            {lessonCompletionPct}% {t.dashboard.curriculumPctSuffix}
          </div>
        </div>

        <div className="interactive-card bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
          <div className="text-xs font-medium text-slate-500">{t.dashboard.quizAccuracy}</div>
          <div className="text-3xl font-bold text-slate-900 tabular-nums">{quizAccuracyPct}%</div>
          <div className="text-xs text-slate-600 tabular-nums">
            {correctQuizCount} {t.dashboard.correctOutOf} {answeredQuizIds.length}/{totalQuizQuestions}{' '}
            {t.dashboard.answeredSuffix}
          </div>
        </div>

        <div className="interactive-card bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
          <div className="text-xs font-medium text-slate-500">{t.dashboard.codeLabRuns}</div>
          <div className="text-3xl font-bold text-slate-900 tabular-nums">{progress.codeRuns}</div>
          <div className="text-xs text-slate-600">{t.dashboard.programsTested}</div>
        </div>

        <div className="interactive-card bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
          <div className="text-xs font-medium text-slate-500">{t.dashboard.tutorQuestions}</div>
          <div className="text-3xl font-bold text-slate-900 tabular-nums">
            {progress.tutorQuestions}
          </div>
          <div className="text-xs text-slate-600">{t.dashboard.questionsAsked}</div>
        </div>
      </div>

      {/* Animated Learning Progress, XP, Streak & Weekly Activity */}
      <ProgressAnalyticsPanel
        progress={progress}
        recentMilestone={recentMilestone}
        onDismissMilestone={onDismissMilestone}
        onOpenLesson={onOpenLesson}
      />

      {/* Personalized Learning Roadmap */}
      <LearningRoadmapPanel
        progress={progress}
        onNavigate={onNavigate}
        onOpenLesson={onOpenLesson}
      />

      {/* Solved Coding Questions & Debugging Challenges */}
      <SolvedQuestionsPanel progress={progress} onNavigate={onNavigate} />

      {/* Achievement & Badge System */}
      <AchievementsPanel progress={progress} />

      {/* Recommended Next Step */}
      <div className="float-card interactive-card bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm reveal-up reveal-delay-2">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-sky-700">{t.dashboard.nextStepEyebrow}</div>
          <h2 className="text-lg font-bold text-slate-900">
            {completedLessonsCount === totalLessons
              ? t.dashboard.allDoneTitle
              : `${LANGUAGE_META[nextLesson.language].name} ${t.learn.lessonLabel} ${nextLesson.number}: ${nextLesson.title}`}
          </h2>
          <p className="text-sm text-slate-600">{nextLesson.summary}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onContinueTrack(nextLesson.language)}
            className="futuristic-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 icon-glow" />
            {completedLessonsCount === totalLessons
              ? t.dashboard.reviewLessons
              : t.dashboard.continueLesson}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('practice')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-300 text-slate-800 text-sm font-semibold rounded-xl hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            {t.dashboard.openPractice}
          </button>
        </div>
      </div>

      {/* Per-Language Progress Breakdown */}
      <section className="space-y-4 reveal-up reveal-delay-3">
        <h2 className="text-lg font-bold text-slate-900">{t.dashboard.progressByLang}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {LANGUAGES.map((lang) => {
            const meta = LANGUAGE_META[lang];
            const langLessons = TUTORIAL_LESSONS.filter((l) => l.language === lang);
            const langDone = langLessons.filter((l) =>
              progress.completedLessons.includes(l.id)
            ).length;
            const lessonPct = Math.round((langDone / langLessons.length) * 100);

            const langQuizzes = QUIZ_QUESTIONS.filter((q) => q.language === lang);
            const langQuizCorrect = langQuizzes.filter(
              (q) => progress.quizAnswers[q.id] === q.correctIndex
            ).length;

            return (
              <div
                key={lang}
                className="interactive-card bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-900">{meta.name}</h3>
                    {langDone === langLessons.length && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        {t.dashboard.trackComplete}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span>{t.dashboard.tutorialsLabel}</span>
                      <span className="font-semibold tabular-nums">
                        {langDone}/{langLessons.length} ({lessonPct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full futuristic-progress-fill rounded-full transition-all duration-700 ease-out"
                        style={{ width: `${animateReady ? lessonPct : 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                    <span>{t.dashboard.quizScoreLabel}</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {langQuizCorrect}/{langQuizzes.length} {t.dashboard.correctUnit}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onContinueTrack(lang)}
                  className="futuristic-btn-primary w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl cursor-pointer"
                >
                  {t.dashboard.studyPrefix} {meta.name}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
