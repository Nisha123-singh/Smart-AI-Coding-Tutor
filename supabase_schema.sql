-- Run this script once in your Supabase Dashboard -> SQL Editor
-- Project ID: ihizqouylqwqibpglktr

CREATE TABLE IF NOT EXISTS public.portal_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'student')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.coding_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'guest',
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.code_lab_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'guest',
  user_email TEXT,
  language TEXT NOT NULL,
  code TEXT NOT NULL,
  stdout TEXT NOT NULL DEFAULT '',
  has_error BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.code_debug_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'guest',
  user_email TEXT,
  language TEXT NOT NULL,
  code TEXT NOT NULL,
  has_errors BOOLEAN NOT NULL DEFAULT FALSE,
  error_count INTEGER NOT NULL DEFAULT 0,
  summary TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.tutor_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'guest',
  user_email TEXT,
  language TEXT NOT NULL,
  question TEXT NOT NULL,
  reply TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.learner_progress (
  user_id TEXT PRIMARY KEY,
  user_name TEXT NOT NULL DEFAULT 'Guest',
  user_email TEXT,
  completed_lessons JSONB NOT NULL DEFAULT '[]'::jsonb,
  lesson_completed_at JSONB NOT NULL DEFAULT '{}'::jsonb,
  quiz_answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  code_runs INTEGER NOT NULL DEFAULT 0,
  tutor_questions INTEGER NOT NULL DEFAULT 0,
  solved_problems JSONB NOT NULL DEFAULT '[]'::jsonb,
  solved_debug_challenges JSONB NOT NULL DEFAULT '[]'::jsonb,
  daily_activity JSONB NOT NULL DEFAULT '{}'::jsonb,
  unlocked_achievements JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_visited_language TEXT NOT NULL DEFAULT 'java',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.code_snippets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  language TEXT NOT NULL,
  code TEXT NOT NULL,
  stdin TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.student_achievements (
  user_id TEXT NOT NULL,
  badge_id TEXT NOT NULL,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, badge_id)
);

-- Enable Row Level Security on all tables
ALTER TABLE public.portal_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coding_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.code_lab_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.code_debug_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutor_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learner_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.code_snippets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_achievements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow app insert portal_users" ON public.portal_users;
CREATE POLICY "Allow app insert portal_users"
  ON public.portal_users FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow app insert coding_submissions" ON public.coding_submissions;
CREATE POLICY "Allow app insert coding_submissions"
  ON public.coding_submissions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow app insert code_lab_runs" ON public.code_lab_runs;
CREATE POLICY "Allow app insert code_lab_runs"
  ON public.code_lab_runs FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow app insert code_debug_logs" ON public.code_debug_logs;
CREATE POLICY "Allow app insert code_debug_logs"
  ON public.code_debug_logs FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow app insert tutor_interactions" ON public.tutor_interactions;
CREATE POLICY "Allow app insert tutor_interactions"
  ON public.tutor_interactions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow app insert learner_progress" ON public.learner_progress;
CREATE POLICY "Allow app insert learner_progress"
  ON public.learner_progress FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow app update learner_progress" ON public.learner_progress;
CREATE POLICY "Allow app update learner_progress"
  ON public.learner_progress FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- User-scoped policies when Supabase Auth JWT is active, plus backend service role access
DROP POLICY IF EXISTS "Users manage own code snippets" ON public.code_snippets;
CREATE POLICY "Users manage own code snippets"
  ON public.code_snippets FOR ALL
  TO authenticated
  USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Users view own achievements" ON public.student_achievements;
CREATE POLICY "Users view own achievements"
  ON public.student_achievements FOR SELECT
  TO authenticated
  USING (auth.uid()::text = user_id);
