import { useCallback, useEffect, useRef, useState } from 'react';
import { doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { usePortalAuth } from '../context/PortalAuthContext';
import { TUTORIAL_LESSONS } from '../data/tutorials';
import { OperationType, db, handleFirestoreError } from '../firebase';
import { syncUnlockedAchievements } from '../utils/achievements';
import { getJson, postJson } from '../utils/api';
import type {
  DailyActivityEntry,
  LanguageId,
  PortalUser,
  ProgressRecord,
  ProgressState,
  SubmissionRecord,
} from '../types';

const STORAGE_KEY = 'smart_ai_coding_tutor_progress_v1';

export interface MilestoneEvent {
  id: string;
  titleEn: string;
  titleHi: string;
  detailEn: string;
  detailHi: string;
}

const DEFAULT_PROGRESS: ProgressState = {
  completedLessons: [],
  lessonCompletedAt: {},
  quizAnswers: {},
  codeRuns: 0,
  tutorQuestions: 0,
  solvedProblems: [],
  solvedDebugChallenges: [],
  dailyActivity: {},
  unlockedAchievements: {},
  lastVisitedLanguage: 'java',
};

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function sanitizeLanguage(value: unknown): LanguageId {
  if (value === 'python' || value === 'cpp' || value === 'sql') {
    return value;
  }
  return 'java';
}

function sanitizeStringArray(arr: unknown, maxLen = 100): string[] {
  if (!Array.isArray(arr)) return [];
  const unique = new Set<string>();
  for (const item of arr) {
    if (typeof item === 'string' && item.trim().length > 0 && item.length <= 64) {
      unique.add(item.trim());
      if (unique.size >= maxLen) break;
    }
  }
  return Array.from(unique);
}

function sanitizeStringRecord(obj: unknown, maxLen = 100): Record<string, string> {
  const out: Record<string, string> = {};
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
  for (const [k, v] of Object.entries(obj).slice(0, maxLen)) {
    if (typeof v === 'string' && v.length > 0 && v.length <= 64) {
      out[k] = v;
    }
  }
  return out;
}

function clampCounter(n: unknown): number {
  return typeof n === 'number' && Number.isFinite(n)
    ? Math.max(0, Math.min(100000, Math.floor(n)))
    : 0;
}

function sanitizeDailyActivity(obj: unknown): Record<string, DailyActivityEntry> {
  const out: Record<string, DailyActivityEntry> = {};
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
  for (const [dateKey, rawEntry] of Object.entries(obj).slice(-90)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !rawEntry || typeof rawEntry !== 'object') {
      continue;
    }
    const entry = rawEntry as Partial<DailyActivityEntry>;
    out[dateKey] = {
      lessons: clampCounter(entry.lessons),
      codeRuns: clampCounter(entry.codeRuns),
      challenges: clampCounter(entry.challenges),
      debugs: clampCounter(entry.debugs),
      quizzes: clampCounter(entry.quizzes),
    };
  }
  return out;
}

function sanitizeProgress(raw: Partial<ProgressState>): ProgressState {
  const completedLessons = sanitizeStringArray(raw.completedLessons, 50);
  const lessonCompletedAt = sanitizeStringRecord(raw.lessonCompletedAt, 50);

  const quizAnswers: Record<string, number> = {};
  if (raw.quizAnswers && typeof raw.quizAnswers === 'object') {
    for (const [k, v] of Object.entries(raw.quizAnswers).slice(0, 50)) {
      if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 10) {
        quizAnswers[k] = v;
      }
    }
  }

  return {
    completedLessons,
    lessonCompletedAt,
    quizAnswers,
    codeRuns: clampCounter(raw.codeRuns),
    tutorQuestions: clampCounter(raw.tutorQuestions),
    solvedProblems: sanitizeStringArray(raw.solvedProblems, 100),
    solvedDebugChallenges: sanitizeStringArray(raw.solvedDebugChallenges, 50),
    dailyActivity: sanitizeDailyActivity(raw.dailyActivity),
    unlockedAchievements: sanitizeStringRecord(raw.unlockedAchievements, 30),
    lastVisitedLanguage: sanitizeLanguage(raw.lastVisitedLanguage),
  };
}

function mergeProgressStates(local: ProgressState, remote: Partial<ProgressRecord>): ProgressState {
  const cleanRemote = sanitizeProgress({
    completedLessons: remote.completedLessons,
    lessonCompletedAt: remote.lessonCompletedAt,
    quizAnswers: remote.quizAnswers,
    codeRuns: remote.codeRuns,
    tutorQuestions: remote.tutorQuestions,
    solvedProblems: remote.solvedProblems,
    solvedDebugChallenges: remote.solvedDebugChallenges,
    dailyActivity: remote.dailyActivity,
    unlockedAchievements: remote.unlockedAchievements,
    lastVisitedLanguage: sanitizeLanguage(remote.lastVisitedLanguage),
  });

  const mergedLessons = Array.from(
    new Set([...cleanRemote.completedLessons, ...local.completedLessons])
  );
  const mergedLessonDates: Record<string, string> = {
    ...local.lessonCompletedAt,
    ...cleanRemote.lessonCompletedAt,
  };
  const mergedSolvedProblems = Array.from(
    new Set([...cleanRemote.solvedProblems, ...local.solvedProblems])
  );
  const mergedDebugs = Array.from(
    new Set([...cleanRemote.solvedDebugChallenges, ...local.solvedDebugChallenges])
  );

  const mergedDaily: Record<string, DailyActivityEntry> = { ...local.dailyActivity };
  for (const [dateKey, entry] of Object.entries(cleanRemote.dailyActivity)) {
    const prev = mergedDaily[dateKey];
    mergedDaily[dateKey] = prev
      ? {
          lessons: Math.max(prev.lessons, entry.lessons),
          codeRuns: Math.max(prev.codeRuns, entry.codeRuns),
          challenges: Math.max(prev.challenges, entry.challenges),
          debugs: Math.max(prev.debugs, entry.debugs),
          quizzes: Math.max(prev.quizzes ?? 0, entry.quizzes ?? 0),
        }
      : entry;
  }

  const mergedUnlocked: Record<string, string> = {
    ...local.unlockedAchievements,
    ...cleanRemote.unlockedAchievements,
  };

  const merged: ProgressState = {
    completedLessons: mergedLessons,
    lessonCompletedAt: mergedLessonDates,
    quizAnswers: { ...cleanRemote.quizAnswers, ...local.quizAnswers },
    codeRuns: Math.max(cleanRemote.codeRuns, local.codeRuns),
    tutorQuestions: Math.max(cleanRemote.tutorQuestions, local.tutorQuestions),
    solvedProblems: mergedSolvedProblems,
    solvedDebugChallenges: mergedDebugs,
    dailyActivity: mergedDaily,
    unlockedAchievements: mergedUnlocked,
    lastVisitedLanguage: cleanRemote.lastVisitedLanguage || local.lastVisitedLanguage,
  };

  const { nextMap } = syncUnlockedAchievements(merged);
  return {
    ...merged,
    unlockedAchievements: nextMap,
  };
}

function loadLocalProgress(): ProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = sanitizeProgress(JSON.parse(raw) as Partial<ProgressState>);
    const { nextMap } = syncUnlockedAchievements(parsed);
    return { ...parsed, unlockedAchievements: nextMap };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function bumpDailyActivity(
  dailyActivity: Record<string, DailyActivityEntry>,
  field: keyof DailyActivityEntry
): Record<string, DailyActivityEntry> {
  const today = getTodayDateKey();
  const current = dailyActivity[today] ?? {
    lessons: 0,
    codeRuns: 0,
    challenges: 0,
    debugs: 0,
    quizzes: 0,
  };
  return {
    ...dailyActivity,
    [today]: {
      ...current,
      [field]: (current[field] ?? 0) + 1,
    },
  };
}

export function useProgress() {
  const { user, authReady } = useAuth();
  const { studentSession } = usePortalAuth();
  const [progress, setProgress] = useState<ProgressState>(loadLocalProgress);
  const [newlyUnlockedBadges, setNewlyUnlockedBadges] = useState<string[]>([]);
  const [recentMilestone, setRecentMilestone] = useState<MilestoneEvent | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const progressRef = useRef<ProgressState>(progress);
  const remoteInitializedRef = useRef<boolean>(false);

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    progressRef.current = progress;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [progress]);

  // Hydrate and merge student progress from backend SQLite + submissions when signed in
  useEffect(() => {
    if (!studentSession?.token) return;
    let cancelled = false;

    void getJson<{
      user: PortalUser;
      submissions: SubmissionRecord[];
      progress: ProgressRecord | null;
    }>('/api/student/me/results', studentSession.token)
      .then((res) => {
        if (cancelled) return;
        const acceptedProblemIds = Array.from(
          new Set(
            (res.submissions ?? [])
              .filter((s) => s.verdict === 'Accepted')
              .map((s) => s.problemId)
          )
        );
        const remoteRecord: Partial<ProgressRecord> = {
          ...(res.progress ?? {}),
          solvedProblems: Array.from(
            new Set([...(res.progress?.solvedProblems ?? []), ...acceptedProblemIds])
          ),
        };
        const merged = mergeProgressStates(progressRef.current, remoteRecord);
        progressRef.current = merged;
        setProgress(merged);
      })
      .catch(() => {
        // Non-blocking hydration
      });

    return () => {
      cancelled = true;
    };
  }, [studentSession?.token]);

  // Sync with Firestore when authenticated with a verified email
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      remoteInitializedRef.current = false;
      return;
    }

    const docPath = `userProgress/${user.uid}`;
    const docRef = doc(db, 'userProgress', user.uid);

    const unsubscribe = onSnapshot(
      docRef,
      async (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data() as Partial<ProgressState>;
          const clean = sanitizeProgress(data);
          remoteInitializedRef.current = true;
          setProgress(clean);
        } else if (!remoteInitializedRef.current) {
          remoteInitializedRef.current = true;
          const seed = sanitizeProgress(progressRef.current);
          try {
            await setDoc(docRef, {
              userId: user.uid,
              completedLessons: seed.completedLessons,
              quizAnswers: seed.quizAnswers,
              codeRuns: seed.codeRuns,
              tutorQuestions: seed.tutorQuestions,
              lastVisitedLanguage: seed.lastVisitedLanguage,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (error) {
            try {
              handleFirestoreError(error, OperationType.CREATE, docPath);
            } catch (wrapped) {
              setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
            }
          }
        }
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, docPath);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    return unsubscribe;
  }, [authReady, user]);

  const applyUpdate = useCallback(
    (updater: (prev: ProgressState) => ProgressState, skipAchievementCheck = false) => {
      const candidate = sanitizeProgress(updater(progressRef.current));
      let next = candidate;

      if (!skipAchievementCheck) {
        const { nextMap, newlyUnlockedIds } = syncUnlockedAchievements(candidate);
        next = {
          ...candidate,
          unlockedAchievements: nextMap,
        };
        if (newlyUnlockedIds.length > 0) {
          setNewlyUnlockedBadges((prev) => Array.from(new Set([...prev, ...newlyUnlockedIds])));
        }
      }

      progressRef.current = next;
      setProgress(next);

      if (authReady && user && user.emailVerified && remoteInitializedRef.current) {
        const docPath = `userProgress/${user.uid}`;
        const docRef = doc(db, 'userProgress', user.uid);
        void updateDoc(docRef, {
          completedLessons: next.completedLessons,
          quizAnswers: next.quizAnswers,
          codeRuns: next.codeRuns,
          tutorQuestions: next.tutorQuestions,
          lastVisitedLanguage: next.lastVisitedLanguage,
          updatedAt: serverTimestamp(),
        }).catch((error) => {
          try {
            handleFirestoreError(error, OperationType.UPDATE, docPath);
          } catch (wrapped) {
            setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
          }
        });
      }

      void postJson(
        '/api/supabase/progress',
        {
          userId: studentSession?.user.id ?? user?.uid ?? 'guest',
          userName: studentSession?.user.name ?? user?.displayName ?? undefined,
          userEmail: studentSession?.user.email ?? user?.email ?? null,
          progress: next,
        },
        studentSession?.token
      ).catch(() => {
        // Non-blocking sync to backend
      });
    },
    [authReady, user, studentSession]
  );

  const toggleLessonComplete = useCallback(
    (lessonId: string) => {
      const lessonMeta = TUTORIAL_LESSONS.find((l) => l.id === lessonId);
      const alreadyDone = progressRef.current.completedLessons.includes(lessonId);

      applyUpdate((prev) => {
        const exists = prev.completedLessons.includes(lessonId);
        if (exists) {
          const nextDates = { ...prev.lessonCompletedAt };
          delete nextDates[lessonId];
          return {
            ...prev,
            completedLessons: prev.completedLessons.filter((id) => id !== lessonId),
            lessonCompletedAt: nextDates,
          };
        }

        const nextCompleted = [...prev.completedLessons, lessonId];
        return {
          ...prev,
          completedLessons: nextCompleted,
          lessonCompletedAt: {
            ...prev.lessonCompletedAt,
            [lessonId]: new Date().toISOString(),
          },
          dailyActivity: bumpDailyActivity(prev.dailyActivity, 'lessons'),
        };
      });

      if (!alreadyDone) {
        const updatedCompleted = progressRef.current.completedLessons;
        const count = updatedCompleted.length;
        const langId = lessonMeta?.language;
        const langLessons = langId
          ? TUTORIAL_LESSONS.filter((l) => l.language === langId)
          : [];
        const completedLangTrack =
          langId &&
          langLessons.length > 0 &&
          langLessons.every((l) => updatedCompleted.includes(l.id));

        if (completedLangTrack && langId) {
          const langLabel =
            langId === 'java'
              ? 'Java'
              : langId === 'python'
                ? 'Python'
                : langId === 'cpp'
                  ? 'C++'
                  : 'SQL';
          setRecentMilestone({
            id: `track-${langId}-${count}`,
            titleEn: `${langLabel} Fundamentals Complete!`,
            titleHi: `${langLabel} फंडामेंटल्स मॉड्यूल पूर्ण!`,
            detailEn: `You finished all ${langLessons.length} lessons in ${langLabel}.`,
            detailHi: `आपने ${langLabel} के सभी ${langLessons.length} पाठ पूरे कर लिए हैं।`,
          });
        } else if (count === 1 || count === 5 || count === 10 || count === 15 || count === 20) {
          setRecentMilestone({
            id: `lessons-${count}`,
            titleEn:
              count === 1
                ? 'First Lesson Complete!'
                : `${count} Lessons Milestone Reached!`,
            titleHi:
              count === 1
                ? 'पहला पाठ पूरा हुआ!'
                : `${count} पाठों का मील का पत्थर पूरा!`,
            detailEn:
              count === 20
                ? 'You have completed every single lesson in the curriculum!'
                : `You have now completed ${count} of ${TUTORIAL_LESSONS.length} guided lessons.`,
            detailHi:
              count === 20
                ? 'आपने पाठ्यक्रम के सभी पाठ सफलतापूर्वक पूरे कर लिए हैं!'
                : `आपने अब तक ${TUTORIAL_LESSONS.length} में से ${count} पाठ पूरे कर लिए हैं।`,
          });
        }
      }
    },
    [applyUpdate]
  );

  const recordQuizAnswer = useCallback(
    (questionId: string, optionIndex: number) => {
      applyUpdate((prev) => ({
        ...prev,
        quizAnswers: {
          ...prev.quizAnswers,
          [questionId]: optionIndex,
        },
        dailyActivity: bumpDailyActivity(prev.dailyActivity, 'quizzes'),
      }));
    },
    [applyUpdate]
  );

  const clearQuizAnswers = useCallback(
    (questionIds?: string[]) => {
      applyUpdate((prev) => {
        if (!questionIds) {
          return { ...prev, quizAnswers: {} };
        }
        const nextAnswers = { ...prev.quizAnswers };
        for (const id of questionIds) {
          delete nextAnswers[id];
        }
        return { ...prev, quizAnswers: nextAnswers };
      });
    },
    [applyUpdate]
  );

  const incrementCodeRuns = useCallback(() => {
    applyUpdate((prev) => ({
      ...prev,
      codeRuns: prev.codeRuns + 1,
      dailyActivity: bumpDailyActivity(prev.dailyActivity, 'codeRuns'),
    }));
  }, [applyUpdate]);

  const incrementTutorQuestions = useCallback(() => {
    applyUpdate((prev) => ({ ...prev, tutorQuestions: prev.tutorQuestions + 1 }));
  }, [applyUpdate]);

  const recordSolvedProblem = useCallback(
    (problemId: string) => {
      if (!problemId) return;
      applyUpdate((prev) => {
        const alreadySolved = prev.solvedProblems.includes(problemId);
        return {
          ...prev,
          solvedProblems: alreadySolved ? prev.solvedProblems : [...prev.solvedProblems, problemId],
          dailyActivity: bumpDailyActivity(prev.dailyActivity, 'challenges'),
        };
      });
    },
    [applyUpdate]
  );

  const recordSolvedDebugChallenge = useCallback(
    (challengeId: string) => {
      if (!challengeId) return;
      applyUpdate((prev) => {
        const alreadySolved = prev.solvedDebugChallenges.includes(challengeId);
        return {
          ...prev,
          solvedDebugChallenges: alreadySolved
            ? prev.solvedDebugChallenges
            : [...prev.solvedDebugChallenges, challengeId],
          dailyActivity: bumpDailyActivity(prev.dailyActivity, 'debugs'),
        };
      });
    },
    [applyUpdate]
  );

  const setLastLanguage = useCallback(
    (language: LanguageId) => {
      applyUpdate((prev) => ({ ...prev, lastVisitedLanguage: language }), true);
    },
    [applyUpdate]
  );

  const resetAllProgress = useCallback(() => {
    setRecentMilestone(null);
    setNewlyUnlockedBadges([]);
    applyUpdate(() => DEFAULT_PROGRESS, true);
  }, [applyUpdate]);

  const clearNewlyUnlockedBadges = useCallback(() => {
    setNewlyUnlockedBadges([]);
  }, []);

  const clearMilestone = useCallback(() => {
    setRecentMilestone(null);
  }, []);

  return {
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
  };
}
