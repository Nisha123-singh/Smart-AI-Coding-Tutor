import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Bug,
  CheckCircle2,
  Code2,
  Flame,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { CODING_PROBLEMS } from '../data/codingProblems';
import { DEBUG_CHALLENGES } from '../data/debugChallenges';
import { LANGUAGE_META, TUTORIAL_LESSONS } from '../data/tutorials';
import type { MilestoneEvent } from '../hooks/useProgress';
import type { LanguageId, ProgressState } from '../types';
import { computeGamificationStats } from '../utils/gamification';

interface ProgressAnalyticsPanelProps {
  progress: ProgressState;
  extraSolvedCount?: number;
  recentMilestone?: MilestoneEvent | null;
  onDismissMilestone?: () => void;
  onOpenLesson: (language: LanguageId, lessonId: string) => void;
}

const LANGUAGES: LanguageId[] = ['java', 'python', 'cpp', 'sql'];

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function ProgressAnalyticsPanel({
  progress,
  extraSolvedCount = 0,
  recentMilestone,
  onDismissMilestone,
  onOpenLesson,
}: ProgressAnalyticsPanelProps) {
  const { t, uiLang } = usePreferences();
  const isHi = uiLang === 'hi';
  const [animateReady, setAnimateReady] = useState(false);

  const gamification = useMemo(
    () => computeGamificationStats(progress, extraSolvedCount, uiLang),
    [progress, extraSolvedCount, uiLang]
  );

  useEffect(() => {
    const id = requestAnimationFrame(() => setAnimateReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const totalLessons = TUTORIAL_LESSONS.length;
  const completedLessonsCount = progress.completedLessons.length;
  const totalChallenges = CODING_PROBLEMS.length;
  const solvedChallengesCount = Math.max(progress.solvedProblems.length, extraSolvedCount);
  const totalDebugChallenges = DEBUG_CHALLENGES.length;
  const solvedDebugCount = progress.solvedDebugChallenges.length;

  const totalCurriculumItems = totalLessons + totalChallenges + totalDebugChallenges;
  const completedCurriculumItems =
    Math.min(completedLessonsCount, totalLessons) +
    Math.min(solvedChallengesCount, totalChallenges) +
    Math.min(solvedDebugCount, totalDebugChallenges);
  const overallPct =
    totalCurriculumItems > 0
      ? Math.round((completedCurriculumItems / totalCurriculumItems) * 100)
      : 0;

  const nextLesson =
    TUTORIAL_LESSONS.find((l) => !progress.completedLessons.includes(l.id)) ?? TUTORIAL_LESSONS[0];

  // SVG Ring geometry
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (overallPct / 100) * circumference;
  const ringOffset = animateReady ? targetOffset : circumference;

  // Topics currently in progress (0 < done < total)
  const trackSummaries = useMemo(() => {
    return LANGUAGES.map((lang) => {
      const langLessons = TUTORIAL_LESSONS.filter((l) => l.language === lang);
      const doneCount = langLessons.filter((l) => progress.completedLessons.includes(l.id)).length;
      const pct = Math.round((doneCount / langLessons.length) * 100);
      const nextTrackLesson =
        langLessons.find((l) => !progress.completedLessons.includes(l.id)) ?? langLessons[0];
      return {
        lang,
        name: LANGUAGE_META[lang].name,
        doneCount,
        totalCount: langLessons.length,
        pct,
        nextLesson: nextTrackLesson,
      };
    });
  }, [progress.completedLessons]);

  const inProgressTracks = useMemo(
    () => trackSummaries.filter((item) => item.doneCount > 0 && item.doneCount < item.totalCount),
    [trackSummaries]
  );

  // Recently completed lessons ordered descending by completion timestamp
  const completedLessonsList = useMemo(() => {
    const completed = TUTORIAL_LESSONS.filter((l) => progress.completedLessons.includes(l.id));
    return [...completed].sort((a, b) => {
      const timeA = progress.lessonCompletedAt?.[a.id] ?? '';
      const timeB = progress.lessonCompletedAt?.[b.id] ?? '';
      return timeB.localeCompare(timeA);
    });
  }, [progress.completedLessons, progress.lessonCompletedAt]);

  // Real last-7-days activity bars
  const weeklyDays = useMemo(() => {
    const days: Array<{
      dateKey: string;
      label: string;
      total: number;
    }> = [];
    const today = new Date();
    for (let offset = 6; offset >= 0; offset--) {
      const dt = new Date(today);
      dt.setDate(today.getDate() - offset);
      const key = toLocalDateKey(dt);
      const entry = progress.dailyActivity?.[key];
      const total = entry
        ? entry.lessons +
          entry.codeRuns +
          entry.challenges +
          entry.debugs +
          (entry.quizzes ?? 0)
        : 0;
      const label = dt.toLocaleDateString(uiLang === 'hi' ? 'hi-IN' : 'en-US', {
        weekday: 'short',
      });
      days.push({ dateKey: key, label, total });
    }
    return days;
  }, [progress.dailyActivity, uiLang]);

  const maxDailyTotal = Math.max(1, ...weeklyDays.map((d) => d.total));

  return (
    <section aria-label={t.student.overallProgressTitle} className="space-y-6">
      {/* Animated Milestone Celebration Banner */}
      {recentMilestone && (
        <div
          role="status"
          className="milestone-enter bg-emerald-50 border border-emerald-200 rounded-xl p-4 sm:p-5 flex items-start sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-white border border-emerald-200 text-emerald-700 shrink-0">
              <Sparkles className="w-5 h-5 icon-glow" />
            </div>
            <div className="space-y-0.5">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                {t.student.milestoneReachedTitle}
              </div>
              <div className="text-base font-bold text-slate-900">
                {uiLang === 'hi' ? recentMilestone.titleHi : recentMilestone.titleEn}
              </div>
              <p className="text-xs sm:text-sm text-slate-700">
                {uiLang === 'hi' ? recentMilestone.detailHi : recentMilestone.detailEn}
              </p>
            </div>
          </div>
          {onDismissMilestone && (
            <button
              type="button"
              onClick={onDismissMilestone}
              aria-label={t.student.dismissLabel}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white/80 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* XP Points, Learner Level & Learning Streak Strip */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 reveal-up">
        <div className="md:col-span-7 float-card interactive-card bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-600 shrink-0">
                <Zap className="w-5 h-5 icon-glow" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">
                  {isHi ? `स्तर ${gamification.level} · ${gamification.rankTitle}` : `Level ${gamification.level} · ${gamification.rankTitle}`}
                </div>
                <div className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
                  {gamification.xp.toLocaleString()} XP
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-600 tabular-nums text-right">
              {gamification.xpIntoLevel}/{gamification.xpForNextLevel} XP{' '}
              {isHi ? 'अगले स्तर तक' : 'to next level'}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full futuristic-progress-fill rounded-full transition-all duration-700"
                style={{ width: `${animateReady ? gamification.levelProgressPct : 0}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>
                {isHi
                  ? 'पाठ +50 XP · प्रश्न +100 XP · डीबग +60 XP · क्विज़ +20 XP'
                  : 'Lesson +50 XP · Problem +100 XP · Debug +60 XP · Quiz +20 XP'}
              </span>
              <span className="font-semibold text-sky-700 tabular-nums">
                {gamification.levelProgressPct}%
              </span>
            </div>
          </div>
        </div>

        <div className="md:col-span-5 float-card-delayed interactive-card bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 shrink-0">
              <Flame className="w-5 h-5 icon-glow" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">
                {isHi ? 'लर्निंग स्ट्रीक' : 'Learning Streak'}
              </div>
              <div className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
                {gamification.currentStreak}{' '}
                {isHi ? 'दिन' : gamification.currentStreak === 1 ? 'Day' : 'Days'}
              </div>
              <div className="text-xs text-slate-600 tabular-nums">
                {isHi
                  ? `सर्वश्रेष्ठ: ${gamification.longestStreak} दिन · कुल सक्रिय दिन: ${gamification.activeDaysCount}`
                  : `Best: ${gamification.longestStreak}d · Active days: ${gamification.activeDaysCount}`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Animated Overview + Weekly Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 reveal-up reveal-delay-1">
        {/* Left: Circular Progress Ring + Counters + Continue Learning */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            {/* Animated SVG Circular Progress Indicator */}
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 112 112" aria-hidden="true">
                <defs>
                  <linearGradient id="progressRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#8b5cf6" />
                    <stop offset="55%" stopColor="#3b82f6" />
                    <stop offset="100%" stopColor="#38bdf8" />
                  </linearGradient>
                </defs>
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  fill="none"
                  strokeWidth="10"
                  className="stroke-slate-200"
                />
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  fill="none"
                  stroke="url(#progressRingGrad)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={ringOffset}
                  className="progress-ring-circle"
                  style={{ filter: 'drop-shadow(0 0 6px rgba(56, 189, 248, 0.4))' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-slate-900 tabular-nums">
                  {overallPct}%
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {t.student.overallProgressTitle}
                </h2>
                <p className="text-xs text-slate-600">
                  {t.student.overallCurriculumLabel} ({completedCurriculumItems}/
                  {totalCurriculumItems})
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-0.5">
                  <div className="text-slate-500 flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5 text-sky-600" />
                    <span>{t.student.lessonsCompleted}</span>
                  </div>
                  <div className="text-base font-bold text-slate-900 tabular-nums">
                    {completedLessonsCount}/{totalLessons}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-0.5">
                  <div className="text-slate-500 flex items-center gap-1">
                    <Code2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{t.student.codingChallengesLabel.replace(':', '')}</span>
                  </div>
                  <div className="text-base font-bold text-slate-900 tabular-nums">
                    {solvedChallengesCount}/{totalChallenges}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-0.5">
                  <div className="text-slate-500 flex items-center gap-1">
                    <Bug className="w-3.5 h-3.5 text-amber-600" />
                    <span>{t.student.debugChallengesLabel.replace(':', '')}</span>
                  </div>
                  <div className="text-base font-bold text-slate-900 tabular-nums">
                    {solvedDebugCount}/{totalDebugChallenges}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Animated Horizontal Language Track Progress Bars */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {trackSummaries.map((track) => (
                <div key={track.lang} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{track.name}</span>
                    <span className="tabular-nums text-slate-600">
                      {track.doneCount}/{track.totalCount} ({track.pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full futuristic-progress-fill rounded-full transition-all duration-700 ease-out"
                      style={{ width: `${animateReady ? track.pct : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="text-xs text-slate-600">
              <span className="font-semibold text-slate-800">
                {LANGUAGE_META[nextLesson.language].name} · {nextLesson.number}:{' '}
              </span>
              {nextLesson.title}
            </div>
            <button
              type="button"
              onClick={() => onOpenLesson(nextLesson.language, nextLesson.id)}
              className="futuristic-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              <span>{t.student.continueLearningBtn}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right: Weekly Learning Activity Chart */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-5 shadow-sm">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <BarChart3 className="w-4 h-4 text-sky-600 icon-glow" />
              <h2>{t.student.weeklyActivityTitle}</h2>
            </div>
            <p className="text-xs text-slate-600">{t.student.weeklyActivitySubtitle}</p>
          </div>

          <div
            role="img"
            aria-label={t.student.weeklyActivityTitle}
            className="grid grid-cols-7 gap-2 items-end h-40 pt-4 pb-1 px-1 bg-slate-50 border border-slate-200 rounded-xl"
          >
            {weeklyDays.map((day) => {
              const heightPct =
                day.total === 0 ? 6 : Math.max(18, Math.round((day.total / maxDailyTotal) * 100));
              return (
                <div
                  key={day.dateKey}
                  className="flex flex-col items-center justify-end h-full gap-1.5"
                >
                  <span className="text-[11px] font-semibold text-slate-700 tabular-nums">
                    {day.total}
                  </span>
                  <div className="w-full max-w-[28px] flex-1 flex items-end justify-center">
                    <div
                      title={`${day.dateKey}: ${day.total} ${t.student.activityCountUnit}`}
                      className={`w-full rounded-t-md transition-all duration-700 ease-out ${
                        day.total > 0
                          ? 'bg-gradient-to-t from-violet-600 via-blue-500 to-cyan-400'
                          : 'bg-slate-200'
                      }`}
                      style={{ height: `${animateReady ? heightPct : 6}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 pb-1">{day.label}</span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>
              {t.student.codeLabRunsLabel}{' '}
              <strong className="text-slate-900 tabular-nums">{progress.codeRuns}</strong>
            </span>
            <span>
              {t.dashboard.tutorQuestions}:{' '}
              <strong className="text-slate-900 tabular-nums">{progress.tutorQuestions}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Topics In Progress + Recently Completed Lessons */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 reveal-up reveal-delay-2">
        {/* Topics Currently in Progress */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Award className="w-4 h-4 text-sky-600" />
            <h2>{t.student.topicsInProgressTitle}</h2>
          </div>

          {inProgressTracks.length === 0 ? (
            <p className="text-xs sm:text-sm text-slate-600">{t.student.noTopicsInProgress}</p>
          ) : (
            <div className="space-y-3">
              {inProgressTracks.map((track) => (
                <div
                  key={track.lang}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3"
                >
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-900">{track.name}</span>
                      <span className="tabular-nums text-slate-600">
                        {track.doneCount}/{track.totalCount}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full futuristic-progress-fill rounded-full transition-all duration-700"
                        style={{ width: `${animateReady ? track.pct : 0}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenLesson(track.lang, track.nextLesson.id)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer shrink-0"
                  >
                    {t.student.continueLearningBtn}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recently Completed Lessons */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <h2>{t.student.recentlyCompletedTitle}</h2>
            </div>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              {completedLessonsList.length}/{totalLessons}
            </span>
          </div>

          {completedLessonsList.length === 0 ? (
            <div className="space-y-3">
              <p className="text-xs sm:text-sm text-slate-600">{t.student.noCompletedLessons}</p>
              <button
                type="button"
                onClick={() => onOpenLesson(nextLesson.language, nextLesson.id)}
                className="futuristic-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{t.student.startFirstLesson}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {completedLessonsList.slice(0, 6).map((lesson) => (
                <div
                  key={lesson.id}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-mono text-emerald-700 font-semibold">
                      {LANGUAGE_META[lesson.language].name} · {lesson.number}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {lesson.title}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenLesson(lesson.language, lesson.id)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer shrink-0"
                  >
                    {t.student.reviewLesson}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
