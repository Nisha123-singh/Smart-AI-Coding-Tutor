import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'tutor.db');
const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'student')),
    created_at TEXT NOT NULL
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_single_admin
    ON users(role)
    WHERE role = 'admin';

  CREATE TABLE IF NOT EXISTS coding_submissions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL DEFAULT 'Guest',
    user_email TEXT,
    problem_id TEXT NOT NULL,
    problem_title TEXT NOT NULL,
    language TEXT NOT NULL,
    mode TEXT NOT NULL,
    code TEXT NOT NULL,
    verdict TEXT NOT NULL,
    passed_count INTEGER NOT NULL DEFAULT 0,
    total_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS learner_progress (
    user_id TEXT PRIMARY KEY,
    user_name TEXT NOT NULL DEFAULT 'Guest',
    user_email TEXT,
    completed_lessons TEXT NOT NULL DEFAULT '[]',
    quiz_answers TEXT NOT NULL DEFAULT '{}',
    code_runs INTEGER NOT NULL DEFAULT 0,
    tutor_questions INTEGER NOT NULL DEFAULT 0,
    last_visited_language TEXT NOT NULL DEFAULT 'python',
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS student_invites (
    code TEXT PRIMARY KEY,
    created_by TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1,
    uses_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS portal_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS code_snippets (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    language TEXT NOT NULL,
    code TEXT NOT NULL,
    stdin TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_snippets_user_updated
    ON code_snippets(user_id, updated_at DESC);

  CREATE TABLE IF NOT EXISTS student_achievements (
    user_id TEXT NOT NULL,
    badge_id TEXT NOT NULL,
    unlocked_at TEXT NOT NULL,
    PRIMARY KEY (user_id, badge_id)
  );

  CREATE TABLE IF NOT EXISTS learning_activity (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    activity_date TEXT NOT NULL,
    activity_type TEXT NOT NULL,
    detail TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_activity_user_date
    ON learning_activity(user_id, activity_date DESC);
`);

function ensureColumnExists(tableName: string, columnName: string, definitionSql: string): void {
  const columns = db.prepare(`PRAGMA table_info(${tableName})`).all() as Array<{ name: string }>;
  if (!columns.some((c) => c.name === columnName)) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definitionSql}`);
  }
}

ensureColumnExists('learner_progress', 'lesson_completed_at', "TEXT NOT NULL DEFAULT '{}'");
ensureColumnExists('learner_progress', 'solved_problems', "TEXT NOT NULL DEFAULT '[]'");
ensureColumnExists('learner_progress', 'solved_debug_challenges', "TEXT NOT NULL DEFAULT '[]'");
ensureColumnExists('learner_progress', 'daily_activity', "TEXT NOT NULL DEFAULT '{}'");
ensureColumnExists('learner_progress', 'unlocked_achievements', "TEXT NOT NULL DEFAULT '{}'");

export interface StudentInviteInfo {
  code: string;
  isActive: boolean;
  usesCount: number;
  createdAt: string;
}

export interface PublicPortalUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'student';
  createdAt: string;
}

interface StoredUserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: 'admin' | 'student';
  created_at: string;
}

export interface SubmissionRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string | null;
  problemId: string;
  problemTitle: string;
  language: string;
  mode: string;
  code: string;
  verdict: string;
  passedCount: number;
  totalCount: number;
  createdAt: string;
}

export interface DailyActivityEntry {
  lessons: number;
  codeRuns: number;
  challenges: number;
  debugs: number;
}

export interface ProgressRecord {
  userId: string;
  userName: string;
  userEmail: string | null;
  completedLessons: string[];
  lessonCompletedAt: Record<string, string>;
  quizAnswers: Record<string, number>;
  codeRuns: number;
  tutorQuestions: number;
  solvedProblems: string[];
  solvedDebugChallenges: string[];
  dailyActivity: Record<string, DailyActivityEntry>;
  unlockedAchievements: Record<string, string>;
  lastVisitedLanguage: string;
  updatedAt: string;
}

export interface CodeSnippetRecord {
  id: string;
  userId: string;
  title: string;
  language: string;
  code: string;
  stdin: string;
  createdAt: string;
  updatedAt: string;
}

const SESSION_SECRET =
  process.env.AUTH_SESSION_SECRET && process.env.AUTH_SESSION_SECRET.length >= 16
    ? process.env.AUTH_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const expectedBuf = Buffer.from(keyHex, 'hex');
  const actualBuf = crypto.scryptSync(password, salt, 64);
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export interface TokenPayload {
  sub: string;
  role: 'admin' | 'student';
  exp: number;
}

export function issueAuthToken(user: PublicPortalUser): string {
  const payload: TokenPayload = {
    sub: user.id,
    role: user.role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifyAuthToken(token: string): PublicPortalUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBufA = Buffer.from(providedSig, 'utf8');
  const sigBufB = Buffer.from(expectedSig, 'utf8');
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload?.sub || !payload?.exp || Date.now() > payload.exp) {
      return null;
    }
    const row = db
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ? AND role = ?')
      .get(payload.sub, payload.role) as Omit<StoredUserRow, 'password_hash'> | undefined;
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      createdAt: row.created_at,
    };
  } catch {
    return null;
  }
}

export function adminAccountExists(): boolean {
  const row = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get() as
    | { id: string }
    | undefined;
  return Boolean(row);
}

export function createAdminAccount(
  name: string,
  email: string,
  password: string
): { ok: true; user: PublicPortalUser } | { ok: false; status: number; error: string } {
  const normalizedEmail = email.trim().toLowerCase();
  const trimmedName = name.trim();
  const passwordHash = hashPassword(password);
  const id = `admin-${crypto.randomUUID()}`;
  const createdAt = new Date().toISOString();

  try {
    db.exec('BEGIN IMMEDIATE');
    const existingAdmin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
    if (existingAdmin) {
      db.exec('ROLLBACK');
      return {
        ok: false,
        status: 403,
        error: 'An admin account already exists. Additional admin signups are permanently disabled.',
      };
    }

    const emailInUse = db
      .prepare('SELECT id FROM users WHERE email = ? LIMIT 1')
      .get(normalizedEmail);
    if (emailInUse) {
      db.exec('ROLLBACK');
      return {
        ok: false,
        status: 409,
        error: 'This email is already registered.',
      };
    }

    db.prepare(
      'INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, trimmedName, normalizedEmail, passwordHash, 'admin', createdAt);
    db.exec('COMMIT');

    return {
      ok: true,
      user: {
        id,
        name: trimmedName,
        email: normalizedEmail,
        role: 'admin',
        createdAt,
      },
    };
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore rollback if not in transaction
    }
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('idx_single_admin') || msg.includes('UNIQUE constraint failed: users.role')) {
      return {
        ok: false,
        status: 403,
        error: 'An admin account already exists. Additional admin signups are permanently disabled.',
      };
    }
    return {
      ok: false,
      status: 500,
      error: 'Unable to create admin account right now.',
    };
  }
}

export function createStudentAccount(
  name: string,
  email: string,
  password: string
): { ok: true; user: PublicPortalUser } | { ok: false; status: number; error: string } {
  const normalizedEmail = email.trim().toLowerCase();
  const trimmedName = name.trim();
  const passwordHash = hashPassword(password);
  const id = `student-${crypto.randomUUID()}`;
  const createdAt = new Date().toISOString();

  try {
    const existing = db
      .prepare('SELECT id FROM users WHERE email = ? LIMIT 1')
      .get(normalizedEmail);
    if (existing) {
      return {
        ok: false,
        status: 409,
        error: 'An account with this email already exists. Please sign in instead.',
      };
    }

    db.prepare(
      'INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, trimmedName, normalizedEmail, passwordHash, 'student', createdAt);

    return {
      ok: true,
      user: {
        id,
        name: trimmedName,
        email: normalizedEmail,
        role: 'student',
        createdAt,
      },
    };
  } catch {
    return {
      ok: false,
      status: 500,
      error: 'Unable to create student account right now.',
    };
  }
}

export function authenticatePortalUser(
  email: string,
  password: string,
  expectedRole: 'admin' | 'student'
): PublicPortalUser | null {
  const normalizedEmail = email.trim().toLowerCase();
  const row = db
    .prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ? AND role = ? LIMIT 1'
    )
    .get(normalizedEmail, expectedRole) as StoredUserRow | undefined;

  if (!row) return null;
  if (!verifyPassword(password, row.password_hash)) return null;

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
  };
}

export function insertLocalSubmission(entry: {
  userId: string;
  userName: string;
  userEmail: string | null;
  problemId: string;
  problemTitle: string;
  language: string;
  mode: string;
  code: string;
  verdict: string;
  passedCount: number;
  totalCount: number;
}): void {
  const id = `sub-${crypto.randomUUID()}`;
  const createdAt = new Date().toISOString();
  db.prepare(
    `INSERT INTO coding_submissions
      (id, user_id, user_name, user_email, problem_id, problem_title, language, mode, code, verdict, passed_count, total_count, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    entry.userId,
    entry.userName,
    entry.userEmail,
    entry.problemId,
    entry.problemTitle,
    entry.language,
    entry.mode,
    entry.code,
    entry.verdict,
    entry.passedCount,
    entry.totalCount,
    createdAt
  );
}

export function upsertLocalProgress(entry: {
  userId: string;
  userName: string;
  userEmail: string | null;
  completedLessons: string[];
  lessonCompletedAt?: Record<string, string>;
  quizAnswers: Record<string, number>;
  codeRuns: number;
  tutorQuestions: number;
  solvedProblems?: string[];
  solvedDebugChallenges?: string[];
  dailyActivity?: Record<string, DailyActivityEntry>;
  unlockedAchievements?: Record<string, string>;
  lastVisitedLanguage: string;
}): void {
  const updatedAt = new Date().toISOString();
  const lessonCompletedAt = entry.lessonCompletedAt ?? {};
  const solvedProblems = entry.solvedProblems ?? [];
  const solvedDebugChallenges = entry.solvedDebugChallenges ?? [];
  const dailyActivity = entry.dailyActivity ?? {};
  const unlockedAchievements = entry.unlockedAchievements ?? {};

  db.prepare(
    `INSERT INTO learner_progress
      (user_id, user_name, user_email, completed_lessons, lesson_completed_at, quiz_answers, code_runs, tutor_questions, solved_problems, solved_debug_challenges, daily_activity, unlocked_achievements, last_visited_language, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       user_name = excluded.user_name,
       user_email = COALESCE(excluded.user_email, learner_progress.user_email),
       completed_lessons = excluded.completed_lessons,
       lesson_completed_at = excluded.lesson_completed_at,
       quiz_answers = excluded.quiz_answers,
       code_runs = excluded.code_runs,
       tutor_questions = excluded.tutor_questions,
       solved_problems = excluded.solved_problems,
       solved_debug_challenges = excluded.solved_debug_challenges,
       daily_activity = excluded.daily_activity,
       unlocked_achievements = excluded.unlocked_achievements,
       last_visited_language = excluded.last_visited_language,
       updated_at = excluded.updated_at`
  ).run(
    entry.userId,
    entry.userName,
    entry.userEmail,
    JSON.stringify(entry.completedLessons),
    JSON.stringify(lessonCompletedAt),
    JSON.stringify(entry.quizAnswers),
    entry.codeRuns,
    entry.tutorQuestions,
    JSON.stringify(solvedProblems),
    JSON.stringify(solvedDebugChallenges),
    JSON.stringify(dailyActivity),
    JSON.stringify(unlockedAchievements),
    entry.lastVisitedLanguage,
    updatedAt
  );

  for (const [badgeId, unlockedAt] of Object.entries(unlockedAchievements)) {
    db.prepare(
      `INSERT INTO student_achievements (user_id, badge_id, unlocked_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id, badge_id) DO NOTHING`
    ).run(entry.userId, badgeId, unlockedAt);
  }
}

export function recordSolvedProblemInProgress(params: {
  userId: string;
  userName: string;
  userEmail: string | null;
  problemId: string;
}): void {
  const existing = getProgressByUser(params.userId);
  const dateKey = new Date().toISOString().slice(0, 10);
  const solvedProblems = Array.from(new Set([...(existing?.solvedProblems ?? []), params.problemId]));
  const dailyActivity = { ...(existing?.dailyActivity ?? {}) };
  const today = dailyActivity[dateKey] ?? { lessons: 0, codeRuns: 0, challenges: 0, debugs: 0 };
  dailyActivity[dateKey] = { ...today, challenges: today.challenges + 1 };

  upsertLocalProgress({
    userId: params.userId,
    userName: existing?.userName || params.userName,
    userEmail: existing?.userEmail ?? params.userEmail,
    completedLessons: existing?.completedLessons ?? [],
    lessonCompletedAt: existing?.lessonCompletedAt ?? {},
    quizAnswers: existing?.quizAnswers ?? {},
    codeRuns: existing?.codeRuns ?? 0,
    tutorQuestions: existing?.tutorQuestions ?? 0,
    solvedProblems,
    solvedDebugChallenges: existing?.solvedDebugChallenges ?? [],
    dailyActivity,
    unlockedAchievements: existing?.unlockedAchievements ?? {},
    lastVisitedLanguage: existing?.lastVisitedLanguage ?? 'java',
  });
}

export function listSnippetsByUser(userId: string): CodeSnippetRecord[] {
  const rows = db
    .prepare(
      `SELECT id, user_id, title, language, code, stdin, created_at, updated_at
       FROM code_snippets
       WHERE user_id = ?
       ORDER BY updated_at DESC
       LIMIT 50`
    )
    .all(userId) as Array<{
    id: string;
    user_id: string;
    title: string;
    language: string;
    code: string;
    stdin: string;
    created_at: string;
    updated_at: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    title: r.title,
    language: r.language,
    code: r.code,
    stdin: r.stdin,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}

export function saveSnippetForUser(entry: {
  id?: string;
  userId: string;
  title: string;
  language: string;
  code: string;
  stdin: string;
}): CodeSnippetRecord {
  const now = new Date().toISOString();
  const snippetId = entry.id && entry.id.trim() ? entry.id.trim() : `snip-${crypto.randomUUID()}`;

  if (entry.id) {
    const existing = db
      .prepare('SELECT id, created_at FROM code_snippets WHERE id = ? AND user_id = ? LIMIT 1')
      .get(snippetId, entry.userId) as { id: string; created_at: string } | undefined;

    if (existing) {
      db.prepare(
        `UPDATE code_snippets
         SET title = ?, language = ?, code = ?, stdin = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`
      ).run(entry.title, entry.language, entry.code, entry.stdin, now, snippetId, entry.userId);

      return {
        id: snippetId,
        userId: entry.userId,
        title: entry.title,
        language: entry.language,
        code: entry.code,
        stdin: entry.stdin,
        createdAt: existing.created_at,
        updatedAt: now,
      };
    }
  }

  db.prepare(
    `INSERT INTO code_snippets (id, user_id, title, language, code, stdin, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(snippetId, entry.userId, entry.title, entry.language, entry.code, entry.stdin, now, now);

  return {
    id: snippetId,
    userId: entry.userId,
    title: entry.title,
    language: entry.language,
    code: entry.code,
    stdin: entry.stdin,
    createdAt: now,
    updatedAt: now,
  };
}

export function deleteSnippetForUser(snippetId: string, userId: string): boolean {
  const res = db
    .prepare('DELETE FROM code_snippets WHERE id = ? AND user_id = ?')
    .run(snippetId, userId);
  return Number(res.changes) > 0;
}

export function listSubmissionsByUser(userId: string): SubmissionRecord[] {
  const rows = db
    .prepare(
      `SELECT id, user_id, user_name, user_email, problem_id, problem_title, language, mode, code, verdict, passed_count, total_count, created_at
       FROM coding_submissions
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 100`
    )
    .all(userId) as Array<{
    id: string;
    user_id: string;
    user_name: string;
    user_email: string | null;
    problem_id: string;
    problem_title: string;
    language: string;
    mode: string;
    code: string;
    verdict: string;
    passed_count: number;
    total_count: number;
    created_at: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    userName: r.user_name,
    userEmail: r.user_email,
    problemId: r.problem_id,
    problemTitle: r.problem_title,
    language: r.language,
    mode: r.mode,
    code: r.code,
    verdict: r.verdict,
    passedCount: r.passed_count,
    totalCount: r.total_count,
    createdAt: r.created_at,
  }));
}

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getProgressByUser(userId: string): ProgressRecord | null {
  const r = db
    .prepare(
      `SELECT user_id, user_name, user_email, completed_lessons, lesson_completed_at, quiz_answers, code_runs, tutor_questions, solved_problems, solved_debug_challenges, daily_activity, unlocked_achievements, last_visited_language, updated_at
       FROM learner_progress
       WHERE user_id = ?
       LIMIT 1`
    )
    .get(userId) as
    | {
        user_id: string;
        user_name: string;
        user_email: string | null;
        completed_lessons: string;
        lesson_completed_at: string;
        quiz_answers: string;
        code_runs: number;
        tutor_questions: number;
        solved_problems: string;
        solved_debug_challenges: string;
        daily_activity: string;
        unlocked_achievements: string;
        last_visited_language: string;
        updated_at: string;
      }
    | undefined;

  if (!r) return null;
  return {
    userId: r.user_id,
    userName: r.user_name,
    userEmail: r.user_email,
    completedLessons: safeParseJson<string[]>(r.completed_lessons, []),
    lessonCompletedAt: safeParseJson<Record<string, string>>(r.lesson_completed_at, {}),
    quizAnswers: safeParseJson<Record<string, number>>(r.quiz_answers, {}),
    codeRuns: r.code_runs,
    tutorQuestions: r.tutor_questions,
    solvedProblems: safeParseJson<string[]>(r.solved_problems, []),
    solvedDebugChallenges: safeParseJson<string[]>(r.solved_debug_challenges, []),
    dailyActivity: safeParseJson<Record<string, DailyActivityEntry>>(r.daily_activity, {}),
    unlockedAchievements: safeParseJson<Record<string, string>>(r.unlocked_achievements, {}),
    lastVisitedLanguage: r.last_visited_language,
    updatedAt: r.updated_at,
  };
}

export function getRequireStudentInvite(): boolean {
  const row = db
    .prepare("SELECT value FROM portal_settings WHERE key = 'require_student_invite' LIMIT 1")
    .get() as { value: string } | undefined;
  return row?.value === '1';
}

export function setRequireStudentInvite(required: boolean): boolean {
  db.prepare(
    `INSERT INTO portal_settings (key, value)
     VALUES ('require_student_invite', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(required ? '1' : '0');
  return required;
}

export function getOrCreateActiveInvite(adminId: string): StudentInviteInfo {
  const existing = db
    .prepare(
      `SELECT code, is_active, uses_count, created_at
       FROM student_invites
       WHERE is_active = 1
       ORDER BY created_at DESC
       LIMIT 1`
    )
    .get() as
    | { code: string; is_active: number; uses_count: number; created_at: string }
    | undefined;

  if (existing) {
    return {
      code: existing.code,
      isActive: existing.is_active === 1,
      usesCount: existing.uses_count,
      createdAt: existing.created_at,
    };
  }

  const code = crypto.randomBytes(12).toString('base64url');
  const createdAt = new Date().toISOString();
  db.prepare(
    'INSERT INTO student_invites (code, created_by, is_active, uses_count, created_at) VALUES (?, ?, 1, 0, ?)'
  ).run(code, adminId, createdAt);

  return {
    code,
    isActive: true,
    usesCount: 0,
    createdAt,
  };
}

export function rotateStudentInvite(adminId: string): StudentInviteInfo {
  const code = crypto.randomBytes(12).toString('base64url');
  const createdAt = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('UPDATE student_invites SET is_active = 0 WHERE is_active = 1').run();
    db.prepare(
      'INSERT INTO student_invites (code, created_by, is_active, uses_count, created_at) VALUES (?, ?, 1, 0, ?)'
    ).run(code, adminId, createdAt);
    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    throw err;
  }

  return {
    code,
    isActive: true,
    usesCount: 0,
    createdAt,
  };
}

export function verifyStudentInviteCode(code: string): boolean {
  const trimmed = code.trim();
  if (!trimmed) return false;
  const row = db
    .prepare('SELECT code FROM student_invites WHERE code = ? AND is_active = 1 LIMIT 1')
    .get(trimmed) as { code: string } | undefined;
  return Boolean(row);
}

export function incrementStudentInviteUse(code: string): void {
  const trimmed = code.trim();
  if (!trimmed) return;
  db.prepare('UPDATE student_invites SET uses_count = uses_count + 1 WHERE code = ? AND is_active = 1').run(
    trimmed
  );
}

export function getAdminOverview(adminId?: string) {
  const students = db
    .prepare(
      `SELECT id, name, email, role, created_at
       FROM users
       WHERE role = 'student'
       ORDER BY created_at DESC`
    )
    .all() as Array<Omit<StoredUserRow, 'password_hash'>>;

  const submissions = db
    .prepare(
      `SELECT id, user_id, user_name, user_email, problem_id, problem_title, language, mode, code, verdict, passed_count, total_count, created_at
       FROM coding_submissions
       ORDER BY created_at DESC
       LIMIT 250`
    )
    .all() as Array<{
    id: string;
    user_id: string;
    user_name: string;
    user_email: string | null;
    problem_id: string;
    problem_title: string;
    language: string;
    mode: string;
    code: string;
    verdict: string;
    passed_count: number;
    total_count: number;
    created_at: string;
  }>;

  const progressRows = db
    .prepare(
      `SELECT user_id, user_name, user_email, completed_lessons, lesson_completed_at, quiz_answers, code_runs, tutor_questions, solved_problems, solved_debug_challenges, daily_activity, unlocked_achievements, last_visited_language, updated_at
       FROM learner_progress
       ORDER BY updated_at DESC
       LIMIT 200`
    )
    .all() as Array<{
    user_id: string;
    user_name: string;
    user_email: string | null;
    completed_lessons: string;
    lesson_completed_at: string;
    quiz_answers: string;
    code_runs: number;
    tutor_questions: number;
    solved_problems: string;
    solved_debug_challenges: string;
    daily_activity: string;
    unlocked_achievements: string;
    last_visited_language: string;
    updated_at: string;
  }>;

  const activeInvite = getOrCreateActiveInvite(adminId || 'admin');
  const requireInvite = getRequireStudentInvite();

  return {
    students: students.map((s) => ({
      id: s.id,
      name: s.name,
      email: s.email,
      role: s.role,
      createdAt: s.created_at,
    })),
    submissions: submissions.map((r) => ({
      id: r.id,
      userId: r.user_id,
      userName: r.user_name,
      userEmail: r.user_email,
      problemId: r.problem_id,
      problemTitle: r.problem_title,
      language: r.language,
      mode: r.mode,
      code: r.code,
      verdict: r.verdict,
      passedCount: r.passed_count,
      totalCount: r.total_count,
      createdAt: r.created_at,
    })),
    progressRecords: progressRows.map((r) => ({
      userId: r.user_id,
      userName: r.user_name,
      userEmail: r.user_email,
      completedLessons: safeParseJson<string[]>(r.completed_lessons, []),
      lessonCompletedAt: safeParseJson<Record<string, string>>(r.lesson_completed_at, {}),
      quizAnswers: safeParseJson<Record<string, number>>(r.quiz_answers, {}),
      codeRuns: r.code_runs,
      tutorQuestions: r.tutor_questions,
      solvedProblems: safeParseJson<string[]>(r.solved_problems, []),
      solvedDebugChallenges: safeParseJson<string[]>(r.solved_debug_challenges, []),
      dailyActivity: safeParseJson<Record<string, DailyActivityEntry>>(r.daily_activity, {}),
      unlockedAchievements: safeParseJson<Record<string, string>>(r.unlocked_achievements, {}),
      lastVisitedLanguage: r.last_visited_language,
      updatedAt: r.updated_at,
    })),
    activeInvite,
    requireInvite,
  };
}
