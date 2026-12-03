import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import supabaseConfig from './supabase-config.json' with { type: 'json' };

let cachedClient: SupabaseClient | null = null;

function getSupabaseServerClient(): SupabaseClient | null {
  if (cachedClient) return cachedClient;

  const url = process.env.SUPABASE_URL || supabaseConfig.url;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    supabaseConfig.publishableKey;

  if (!url || !key) return null;

  cachedClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return cachedClient;
}

function normalizeUserId(userId?: unknown): string {
  if (typeof userId === 'string' && userId.trim().length > 0) {
    return userId.trim().slice(0, 128);
  }
  return 'guest';
}

function normalizeEmail(userEmail?: unknown): string | null {
  if (typeof userEmail === 'string' && userEmail.trim().length > 0) {
    return userEmail.trim().slice(0, 256);
  }
  return null;
}

function normalizeUserName(userName?: unknown): string {
  if (typeof userName === 'string' && userName.trim().length > 0) {
    return userName.trim().slice(0, 128);
  }
  return 'Guest';
}

export async function savePortalUser(user: {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'student';
  createdAt: string;
}): Promise<void> {
  const client = getSupabaseServerClient();
  if (!client) return;

  try {
    const { error } = await client.from('portal_users').insert({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      created_at: user.createdAt,
    });
    if (error) {
      console.warn('Supabase portal_users insert skipped:', error.message);
    }
  } catch (err) {
    console.warn('Supabase portal_users insert error:', err);
  }
}

export async function saveCodingSubmission(entry: {
  userId?: unknown;
  userName?: unknown;
  userEmail?: unknown;
  problemId: string;
  problemTitle: string;
  language: string;
  mode: string;
  code: string;
  verdict: string;
  passedCount: number;
  totalCount: number;
}): Promise<void> {
  const client = getSupabaseServerClient();
  if (!client) return;

  try {
    const { error } = await client.from('coding_submissions').insert({
      user_id: normalizeUserId(entry.userId),
      user_name: normalizeUserName(entry.userName),
      user_email: normalizeEmail(entry.userEmail),
      problem_id: entry.problemId,
      problem_title: entry.problemTitle,
      language: entry.language,
      mode: entry.mode,
      code: entry.code,
      verdict: entry.verdict,
      passed_count: entry.passedCount,
      total_count: entry.totalCount,
    });
    if (error) {
      console.warn('Supabase coding_submissions insert skipped:', error.message);
    }
  } catch (err) {
    console.warn('Supabase coding_submissions insert error:', err);
  }
}

export async function saveCodeLabRun(entry: {
  userId?: unknown;
  userEmail?: unknown;
  language: string;
  code: string;
  stdout: string;
  hasError: boolean;
}): Promise<void> {
  const client = getSupabaseServerClient();
  if (!client) return;

  try {
    const { error } = await client.from('code_lab_runs').insert({
      user_id: normalizeUserId(entry.userId),
      user_email: normalizeEmail(entry.userEmail),
      language: entry.language,
      code: entry.code,
      stdout: entry.stdout,
      has_error: entry.hasError,
    });
    if (error) {
      console.warn('Supabase code_lab_runs insert skipped:', error.message);
    }
  } catch (err) {
    console.warn('Supabase code_lab_runs insert error:', err);
  }
}

export async function saveCodeDebugLog(entry: {
  userId?: unknown;
  userEmail?: unknown;
  language: string;
  code: string;
  hasErrors: boolean;
  errorCount: number;
  summary: string;
}): Promise<void> {
  const client = getSupabaseServerClient();
  if (!client) return;

  try {
    const { error } = await client.from('code_debug_logs').insert({
      user_id: normalizeUserId(entry.userId),
      user_email: normalizeEmail(entry.userEmail),
      language: entry.language,
      code: entry.code,
      has_errors: entry.hasErrors,
      error_count: entry.errorCount,
      summary: entry.summary,
    });
    if (error) {
      console.warn('Supabase code_debug_logs insert skipped:', error.message);
    }
  } catch (err) {
    console.warn('Supabase code_debug_logs insert error:', err);
  }
}

export async function saveTutorInteraction(entry: {
  userId?: unknown;
  userEmail?: unknown;
  language: string;
  question: string;
  reply: string;
}): Promise<void> {
  const client = getSupabaseServerClient();
  if (!client) return;

  try {
    const { error } = await client.from('tutor_interactions').insert({
      user_id: normalizeUserId(entry.userId),
      user_email: normalizeEmail(entry.userEmail),
      language: entry.language,
      question: entry.question,
      reply: entry.reply,
    });
    if (error) {
      console.warn('Supabase tutor_interactions insert skipped:', error.message);
    }
  } catch (err) {
    console.warn('Supabase tutor_interactions insert error:', err);
  }
}

export async function saveCodeSnippet(entry: {
  id: string;
  userId: string;
  title: string;
  language: string;
  code: string;
  stdin: string;
  createdAt: string;
  updatedAt: string;
}): Promise<void> {
  const client = getSupabaseServerClient();
  if (!client) return;

  try {
    const { error } = await client.from('code_snippets').upsert(
      {
        id: entry.id,
        user_id: normalizeUserId(entry.userId),
        title: entry.title,
        language: entry.language,
        code: entry.code,
        stdin: entry.stdin,
        created_at: entry.createdAt,
        updated_at: entry.updatedAt,
      },
      { onConflict: 'id' }
    );
    if (error) {
      console.warn('Supabase code_snippets upsert skipped:', error.message);
    }
  } catch (err) {
    console.warn('Supabase code_snippets upsert error:', err);
  }
}

export async function deleteCodeSnippet(id: string, userId: string): Promise<void> {
  const client = getSupabaseServerClient();
  if (!client) return;

  try {
    const { error } = await client
      .from('code_snippets')
      .delete()
      .eq('id', id)
      .eq('user_id', normalizeUserId(userId));
    if (error) {
      console.warn('Supabase code_snippets delete skipped:', error.message);
    }
  } catch (err) {
    console.warn('Supabase code_snippets delete error:', err);
  }
}

export async function saveStudentAchievements(
  userId: string,
  unlockedAchievements: Record<string, string>
): Promise<void> {
  const client = getSupabaseServerClient();
  if (!client) return;

  const entries = Object.entries(unlockedAchievements);
  if (entries.length === 0) return;

  try {
    const rows = entries.map(([badgeId, unlockedAt]) => ({
      user_id: normalizeUserId(userId),
      badge_id: badgeId,
      unlocked_at: unlockedAt,
    }));
    const { error } = await client
      .from('student_achievements')
      .upsert(rows, { onConflict: 'user_id,badge_id' });
    if (error) {
      console.warn('Supabase student_achievements upsert skipped:', error.message);
    }
  } catch (err) {
    console.warn('Supabase student_achievements upsert error:', err);
  }
}

export async function saveLearnerProgress(entry: {
  userId?: unknown;
  userName?: unknown;
  userEmail?: unknown;
  completedLessons: string[];
  lessonCompletedAt?: Record<string, string>;
  quizAnswers: Record<string, number>;
  codeRuns: number;
  tutorQuestions: number;
  solvedProblems?: string[];
  solvedDebugChallenges?: string[];
  dailyActivity?: Record<string, unknown>;
  unlockedAchievements?: Record<string, string>;
  lastVisitedLanguage: string;
}): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseServerClient();
  if (!client) return { ok: false, error: 'Supabase client is not configured.' };

  try {
    const normalizedUser = normalizeUserId(entry.userId);
    const { error } = await client.from('learner_progress').upsert(
      {
        user_id: normalizedUser,
        user_name: normalizeUserName(entry.userName),
        user_email: normalizeEmail(entry.userEmail),
        completed_lessons: entry.completedLessons,
        lesson_completed_at: entry.lessonCompletedAt ?? {},
        quiz_answers: entry.quizAnswers,
        code_runs: entry.codeRuns,
        tutor_questions: entry.tutorQuestions,
        solved_problems: entry.solvedProblems ?? [],
        solved_debug_challenges: entry.solvedDebugChallenges ?? [],
        daily_activity: entry.dailyActivity ?? {},
        unlocked_achievements: entry.unlockedAchievements ?? {},
        last_visited_language: entry.lastVisitedLanguage,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
    if (error) {
      console.warn('Supabase learner_progress upsert skipped:', error.message);
      return { ok: false, error: error.message };
    }
    if (entry.unlockedAchievements) {
      void saveStudentAchievements(normalizedUser, entry.unlockedAchievements);
    }
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Supabase progress sync error';
    console.warn('Supabase learner_progress upsert error:', msg);
    return { ok: false, error: msg };
  }
}
