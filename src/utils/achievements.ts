import { CODING_PROBLEMS } from '../data/codingProblems';
import { DEBUG_CHALLENGES } from '../data/debugChallenges';
import { TUTORIAL_LESSONS } from '../data/tutorials';
import type { UiLanguage } from '../data/translations';
import type { ProgressState } from '../types';

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: string;
  current: number;
  target: number;
}

const JAVA_LESSON_IDS = TUTORIAL_LESSONS.filter((l) => l.language === 'java').map((l) => l.id);

export function computeAchievements(
  progress: Pick<
    ProgressState,
    | 'completedLessons'
    | 'quizAnswers'
    | 'codeRuns'
    | 'tutorQuestions'
    | 'solvedProblems'
    | 'solvedDebugChallenges'
    | 'dailyActivity'
    | 'unlockedAchievements'
  >,
  extraSolvedProblemsCount: number,
  uiLang: UiLanguage
): AchievementBadge[] {
  const completedCount = progress.completedLessons.length;
  const uniqueSolvedSet = new Set([
    ...(progress.solvedProblems ?? []),
  ]);
  const solvedProblemsCount = Math.max(uniqueSolvedSet.size, extraSolvedProblemsCount);

  const javaCompletedCount = JAVA_LESSON_IDS.filter((id) =>
    progress.completedLessons.includes(id)
  ).length;
  const javaTarget = JAVA_LESSON_IDS.length;

  const debugSolvedCount = (progress.solvedDebugChallenges ?? []).length;
  const debugTarget = Math.min(5, DEBUG_CHALLENGES.length);

  const codingExercisesCompleted = progress.codeRuns + solvedProblemsCount;
  const studyDaysCount = Object.keys(progress.dailyActivity ?? {}).length;
  const unlockedMap = progress.unlockedAchievements ?? {};

  const isHi = uiLang === 'hi';
  const totalLessonsTarget = Math.min(20, TUTORIAL_LESSONS.length);
  const totalProblemsTarget = Math.min(10, CODING_PROBLEMS.length);

  const definitions: Array<Omit<AchievementBadge, 'unlockedAt'>> = [
    {
      id: 'first-step',
      title: isHi ? 'पहला कदम' : 'First Step',
      description: isHi ? 'अपना पहला कोडिंग पाठ पूरा करें' : 'Complete your first lesson',
      unlocked: completedCount >= 1,
      current: Math.min(completedCount, 1),
      target: 1,
    },
    {
      id: 'code-beginner',
      title: isHi ? 'कोड बिगिनर' : 'Code Beginner',
      description: isHi
        ? 'प्लेग्राउंड या प्रैक्टिस में 5 कोडिंग अभ्यास चलाएं'
        : 'Complete 5 coding exercises',
      unlocked: codingExercisesCompleted >= 5,
      current: Math.min(codingExercisesCompleted, 5),
      target: 5,
    },
    {
      id: 'problem-solver',
      title: isHi ? 'प्रॉब्लम सॉल्वर' : 'Problem Solver',
      description: isHi
        ? '10 कोडिंग प्रश्न सफलतापूर्वक हल करें'
        : 'Successfully solve 10 coding questions',
      unlocked: solvedProblemsCount >= totalProblemsTarget,
      current: Math.min(solvedProblemsCount, totalProblemsTarget),
      target: totalProblemsTarget,
    },
    {
      id: 'java-explorer',
      title: isHi ? 'Java एक्सप्लोरर' : 'Java Explorer',
      description: isHi
        ? 'Java फंडामेंटल्स मॉड्यूल पूरा करें'
        : 'Complete the Java fundamentals module',
      unlocked: javaCompletedCount >= javaTarget,
      current: Math.min(javaCompletedCount, javaTarget),
      target: javaTarget,
    },
    {
      id: 'debugging-expert',
      title: isHi ? 'डीबगिंग एक्सपर्ट' : 'Debugging Expert',
      description: isHi
        ? '5 डीबगिंग चुनौतियाँ सफलतापूर्वक हल करें'
        : 'Successfully solve 5 debugging challenges',
      unlocked: debugSolvedCount >= debugTarget,
      current: Math.min(debugSolvedCount, debugTarget),
      target: debugTarget,
    },
    {
      id: 'learning-champion',
      title: isHi ? 'लर्निंग चैंपियन' : 'Learning Champion',
      description: isHi
        ? '20 कोडिंग पाठ पूरे करें'
        : 'Complete 20 lessons',
      unlocked: completedCount >= totalLessonsTarget,
      current: Math.min(completedCount, totalLessonsTarget),
      target: totalLessonsTarget,
    },
    {
      id: 'consistent-learner',
      title: isHi ? 'नियमित शिक्षार्थी' : 'Consistent Learner',
      description: isHi
        ? '7 अलग-अलग दिनों में अध्ययन करें'
        : 'Study on 7 different days',
      unlocked: studyDaysCount >= 7,
      current: Math.min(studyDaysCount, 7),
      target: 7,
    },
  ];

  return definitions.map((badge) => ({
    ...badge,
    unlocked: badge.unlocked || Boolean(unlockedMap[badge.id]),
    unlockedAt: unlockedMap[badge.id],
  }));
}

export function syncUnlockedAchievements(
  progress: ProgressState,
  extraSolvedProblemsCount = 0
): { nextMap: Record<string, string>; newlyUnlockedIds: string[] } {
  const existing = { ...(progress.unlockedAchievements ?? {}) };
  const evaluated = computeAchievements(progress, extraSolvedProblemsCount, 'en');
  const nowIso = new Date().toISOString();
  const newlyUnlockedIds: string[] = [];

  for (const badge of evaluated) {
    if (badge.unlocked && !existing[badge.id]) {
      existing[badge.id] = nowIso;
      newlyUnlockedIds.push(badge.id);
    }
  }

  return { nextMap: existing, newlyUnlockedIds };
}
