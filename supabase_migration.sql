-- ============================================================
-- Habitat App — Supabase PostgreSQL Migration
-- Run this in: Supabase Dashboard → SQL Editor
-- ============================================================

-- Habits table
CREATE TABLE IF NOT EXISTS habits (
  habit_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  habit_name TEXT NOT NULL,
  start_date DATE NOT NULL,
  frequency_type TEXT NOT NULL CHECK(frequency_type IN ('daily', 'weekly', 'monthly', 'custom')),
  custom_days JSONB NOT NULL DEFAULT '[]',
  current_streak INTEGER NOT NULL DEFAULT 0,
  max_streak INTEGER NOT NULL DEFAULT 0,
  xp_per_completion INTEGER NOT NULL DEFAULT 10,
  total_xp_earned INTEGER NOT NULL DEFAULT 0,
  base_timeframe_start TEXT,
  base_timeframe_end TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  tags JSONB NOT NULL DEFAULT '[]',
  color TEXT NOT NULL DEFAULT '#6C5CE7',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Habit weekday timeframes
CREATE TABLE IF NOT EXISTS habit_weekday_timeframes (
  timeframe_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id UUID NOT NULL REFERENCES habits(habit_id) ON DELETE CASCADE,
  weekday TEXT NOT NULL CHECK(weekday IN ('Mon','Tue','Wed','Thu','Fri','Sat','Sun')),
  timeframe_start TEXT NOT NULL,
  timeframe_end TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Habit completions (unique per habit per day)
CREATE TABLE IF NOT EXISTS habit_completions (
  completion_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id UUID NOT NULL REFERENCES habits(habit_id) ON DELETE CASCADE,
  completion_date DATE NOT NULL,
  was_scheduled BOOLEAN NOT NULL DEFAULT TRUE,
  xp_earned INTEGER NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(habit_id, completion_date)
);

-- Todos
CREATE TABLE IF NOT EXISTS todos (
  todo_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  task_name TEXT NOT NULL,
  due_date DATE NOT NULL,
  xp INTEGER NOT NULL DEFAULT 10,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  timeframe_start TEXT,
  timeframe_end TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  tags JSONB NOT NULL DEFAULT '[]',
  color TEXT NOT NULL DEFAULT '#FF9F43',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Daily todos (ephemeral, cleared at EOD)
CREATE TABLE IF NOT EXISTS daily_todos (
  daily_todo_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  task_name TEXT NOT NULL,
  scheduled_date DATE NOT NULL,
  xp INTEGER NOT NULL DEFAULT 10,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  timeframe_start TEXT,
  timeframe_end TEXT,
  tags JSONB NOT NULL DEFAULT '[]',
  color TEXT NOT NULL DEFAULT '#0984E3',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- Row Level Security (RLS) — users can ONLY access their data
-- ============================================================

ALTER TABLE habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE habit_weekday_timeframes ENABLE ROW LEVEL SECURITY;
ALTER TABLE habit_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE todos ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_todos ENABLE ROW LEVEL SECURITY;

-- habits: full CRUD for own records
CREATE POLICY "Users manage own habits"
  ON habits FOR ALL
  USING (auth.uid() = user_id);

-- habit_weekday_timeframes: access via habit ownership
CREATE POLICY "Users manage timeframes for own habits"
  ON habit_weekday_timeframes FOR ALL
  USING (
    habit_id IN (SELECT habit_id FROM habits WHERE user_id = auth.uid())
  );

-- habit_completions: access via habit ownership
CREATE POLICY "Users manage completions for own habits"
  ON habit_completions FOR ALL
  USING (
    habit_id IN (SELECT habit_id FROM habits WHERE user_id = auth.uid())
  );

-- todos: full CRUD for own records
CREATE POLICY "Users manage own todos"
  ON todos FOR ALL
  USING (auth.uid() = user_id);

-- daily_todos: full CRUD for own records
CREATE POLICY "Users manage own daily todos"
  ON daily_todos FOR ALL
  USING (auth.uid() = user_id);
