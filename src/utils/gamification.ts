import { QUIZ_QUESTIONS } from '../data/quizzes';
import type { UiLanguage } from '../data/translations';
import type { ProgressState } from '../types';

export interface GamificationStats {
  xp: number;
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  levelProgressPct: number;
  rankTitle: string;
  currentStreak: number;
  longestStreak: number;
  activeDaysCount: number;
  solvedQuestionsCount: number;
  correctQuizCount: number;
  xpBreakdown: {
    lessonsXp: number;
    problemsXp: number;
    debugXp: number;
    quizXp: number;
    runsXp: number;
    badgesXp: number;
  };
}

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateKeyToUtcMidnight(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function getRankTitle(level: number, uiLang: UiLanguage): string {
  const isHi = uiLang === 'hi';
  if (level >= 10) return isHi ? 'कोडिंग ग्रैंडमास्टर' : 'Code Architect';
  if (level >= 7) return isHi ? 'एल्गोरिद्म बिल्डर' : 'Algorithm Builder';
  if (level >= 4) return isHi ? 'प्रॉब्लम सॉल्वर' : 'Problem Solver';
  if (level >= 2) return isHi ? 'कोड एक्सप्लोरर' : 'Code Explorer';
  return isHi ? 'कोडिंग प्रारंभकर्ता' : 'Code Starter';
}

export function computeGamificationStats(
  progress: ProgressState,
  extraSolvedProblemsCount = 0,
  uiLang: UiLanguage = 'en'
): GamificationStats {
  const solvedProblemsCount = Math.max(
    (progress.solvedProblems ?? []).length,
    extraSolvedProblemsCount
  );
  const debugCount = (progress.solvedDebugChallenges ?? []).length;
  const correctQuizCount = QUIZ_QUESTIONS.filter(
    (q) => progress.quizAnswers[q.id] === q.correctIndex
  ).length;
  const unlockedBadgesCount = Object.keys(progress.unlockedAchievements ?? {}).length;

  const lessonsXp = progress.completedLessons.length * 50;
  const problemsXp = solvedProblemsCount * 100;
  const debugXp = debugCount * 60;
  const quizXp = correctQuizCount * 20;
  const runsXp = progress.codeRuns * 10;
  const badgesXp = unlockedBadgesCount * 75;

  const xp = lessonsXp + problemsXp + debugXp + quizXp + runsXp + badgesXp;
  const xpForNextLevel = 250;
  const level = Math.floor(xp / xpForNextLevel) + 1;
  const xpIntoLevel = xp % xpForNextLevel;
  const levelProgressPct = Math.round((xpIntoLevel / xpForNextLevel) * 100);

  // Collect all unique active study dates from dailyActivity & lessonCompletedAt
  const activeDatesSet = new Set<string>();
  for (const [dateKey, entry] of Object.entries(progress.dailyActivity ?? {})) {
    const actions =
      (entry.lessons ?? 0) +
      (entry.codeRuns ?? 0) +
      (entry.challenges ?? 0) +
      (entry.debugs ?? 0) +
      (entry.quizzes ?? 0);
    if (actions > 0 && /^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      activeDatesSet.add(dateKey);
    }
  }
  for (const iso of Object.values(progress.lessonCompletedAt ?? {})) {
    const dt = new Date(iso);
    if (!Number.isNaN(dt.getTime())) {
      activeDatesSet.add(toLocalDateKey(dt));
    }
  }

  const sortedDates = Array.from(activeDatesSet).sort();
  const activeDaysCount = sortedDates.length;

  // Compute longest streak
  let longestStreak = 0;
  let running = 0;
  let prevUtc = 0;
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;

  for (const dateKey of sortedDates) {
    const utc = parseDateKeyToUtcMidnight(dateKey);
    if (prevUtc > 0 && utc - prevUtc === ONE_DAY_MS) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prevUtc = utc;
  }

  // Compute current streak ending today or yesterday
  const today = new Date();
  const todayKey = toLocalDateKey(today);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yesterdayKey = toLocalDateKey(yesterday);

  let currentStreak = 0;
  let cursorDate: Date | null = null;
  if (activeDatesSet.has(todayKey)) {
    cursorDate = new Date(today);
  } else if (activeDatesSet.has(yesterdayKey)) {
    cursorDate = new Date(yesterday);
  }

  while (cursorDate) {
    const key = toLocalDateKey(cursorDate);
    if (!activeDatesSet.has(key)) break;
    currentStreak += 1;
    cursorDate.setDate(cursorDate.getDate() - 1);
  }

  return {
    xp,
    level,
    xpIntoLevel,
    xpForNextLevel,
    levelProgressPct,
    rankTitle: getRankTitle(level, uiLang),
    currentStreak,
    longestStreak,
    activeDaysCount,
    solvedQuestionsCount: solvedProblemsCount + debugCount,
    correctQuizCount,
    xpBreakdown: {
      lessonsXp,
      problemsXp,
      debugXp,
      quizXp,
      runsXp,
      badgesXp,
    },
  };
}
