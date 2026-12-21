/**
 * Separate Learner & Assessment Attempt SQLite Schema.
 *
 * Kept strictly independent from `data/processed/japanese.sqlite` (`schema.sql`)
 * so canonical dictionary / curriculum rebuilds NEVER overwrite, truncate, or
 * invalidate learner progress, FSRS history, mistakes, bookmarks, or exams.
 *
 * Zero audio / listening tables.
 */

export const LEARNER_SCHEMA_VERSION = "1.0.0";

export const LEARNER_SCHEMA_SQL = /* sql */ `
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL DEFAULT 'Learner',
  locale TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'id', 'ja')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  active_course_id TEXT NOT NULL DEFAULT 'foundations' CHECK (active_course_id IN ('foundations', 'n5', 'n4', 'n3', 'n2', 'n1')),
  daily_goal_minutes INTEGER NOT NULL DEFAULT 20 CHECK (daily_goal_minutes BETWEEN 5 AND 240),
  daily_new_cards_limit INTEGER NOT NULL DEFAULT 20 CHECK (daily_new_cards_limit BETWEEN 1 AND 200),
  daily_review_limit INTEGER NOT NULL DEFAULT 100 CHECK (daily_review_limit BETWEEN 5 AND 1000),
  show_furigana INTEGER NOT NULL DEFAULT 1 CHECK (show_furigana IN (0, 1)),
  show_romaji INTEGER NOT NULL DEFAULT 0 CHECK (show_romaji IN (0, 1)),
  preferred_gloss_lang TEXT NOT NULL DEFAULT 'en' CHECK (preferred_gloss_lang IN ('en', 'id', 'both')),
  study_mode TEXT NOT NULL DEFAULT 'guided' CHECK (study_mode IN ('guided', 'practice', 'review', 'exam', 'reference')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS user_course_progress (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL CHECK (course_id IN ('foundations', 'n5', 'n4', 'n3', 'n2', 'n1')),
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  started_at TEXT,
  last_studied_at TEXT,
  completed_at TEXT,
  total_study_minutes INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, course_id)
);

CREATE TABLE IF NOT EXISTS user_lesson_progress (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL,
  course_id TEXT NOT NULL CHECK (course_id IN ('foundations', 'n5', 'n4', 'n3', 'n2', 'n1')),
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  score_pct REAL,
  attempts_count INTEGER NOT NULL DEFAULT 0,
  started_at TEXT,
  completed_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_user_lesson_course ON user_lesson_progress(user_id, course_id, status);

CREATE TABLE IF NOT EXISTS user_mastery (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_id TEXT NOT NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('kana', 'radical', 'kanji', 'vocab', 'grammar', 'comparison', 'reading')),
  state TEXT NOT NULL DEFAULT 'not_started' CHECK (state IN ('not_started', 'introduced', 'learning', 'developing', 'proficient', 'mastered', 'needs_review')),
  exposure_count INTEGER NOT NULL DEFAULT 0,
  recognition_correct INTEGER NOT NULL DEFAULT 0,
  recognition_total INTEGER NOT NULL DEFAULT 0,
  recall_correct INTEGER NOT NULL DEFAULT 0,
  recall_total INTEGER NOT NULL DEFAULT 0,
  context_correct INTEGER NOT NULL DEFAULT 0,
  context_total INTEGER NOT NULL DEFAULT 0,
  consecutive_correct INTEGER NOT NULL DEFAULT 0,
  consecutive_incorrect INTEGER NOT NULL DEFAULT 0,
  fsrs_stability REAL NOT NULL DEFAULT 0,
  lapses INTEGER NOT NULL DEFAULT 0,
  last_reviewed_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, target_id)
);

CREATE INDEX IF NOT EXISTS idx_user_mastery_state ON user_mastery(user_id, state, target_type);

CREATE TABLE IF NOT EXISTS review_cards (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_id TEXT NOT NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('kana', 'radical', 'kanji', 'vocab', 'grammar', 'comparison', 'reading')),
  course_id TEXT CHECK (course_id IN ('foundations', 'n5', 'n4', 'n3', 'n2', 'n1')),
  direction TEXT NOT NULL DEFAULT 'recognition' CHECK (direction IN ('recognition', 'recall', 'reading', 'meaning', 'context', 'conjugation')),
  state TEXT NOT NULL DEFAULT 'new' CHECK (state IN ('new', 'learning', 'review', 'relearning')),
  stability REAL NOT NULL DEFAULT 0,
  difficulty REAL NOT NULL DEFAULT 5.0,
  elapsed_days REAL NOT NULL DEFAULT 0,
  scheduled_days REAL NOT NULL DEFAULT 0,
  reps INTEGER NOT NULL DEFAULT 0,
  lapses INTEGER NOT NULL DEFAULT 0,
  is_suspended INTEGER NOT NULL DEFAULT 0 CHECK (is_suspended IN (0, 1)),
  last_review TEXT,
  due TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, target_id, direction)
);

CREATE INDEX IF NOT EXISTS idx_review_cards_due ON review_cards(user_id, is_suspended, due);
CREATE INDEX IF NOT EXISTS idx_review_cards_course ON review_cards(user_id, course_id, due);

CREATE TABLE IF NOT EXISTS review_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_id TEXT NOT NULL REFERENCES review_cards(id) ON DELETE CASCADE,
  target_id TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating IN (1, 2, 3, 4)),
  state_before TEXT NOT NULL CHECK (state_before IN ('new', 'learning', 'review', 'relearning')),
  state_after TEXT NOT NULL CHECK (state_after IN ('new', 'learning', 'review', 'relearning')),
  stability_before REAL NOT NULL,
  stability_after REAL NOT NULL,
  difficulty_before REAL NOT NULL,
  difficulty_after REAL NOT NULL,
  elapsed_days REAL NOT NULL,
  scheduled_days REAL NOT NULL,
  response_time_ms INTEGER,
  reviewed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_review_history_user_time ON review_history(user_id, reviewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_review_history_card ON review_history(card_id, reviewed_at DESC);

CREATE TABLE IF NOT EXISTS mistake_records (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_id TEXT,
  target_type TEXT CHECK (target_type IN ('kana', 'radical', 'kanji', 'vocab', 'grammar', 'comparison', 'reading')),
  question_id TEXT,
  exercise_type TEXT,
  course_id TEXT CHECK (course_id IN ('foundations', 'n5', 'n4', 'n3', 'n2', 'n1')),
  category TEXT NOT NULL CHECK (category IN ('particle_confusion', 'kana_confusion', 'kanji_reading', 'conjugation_error', 'grammar_confusion', 'vocab_recall', 'other')),
  user_response TEXT NOT NULL,
  expected_response TEXT NOT NULL,
  hint_shown TEXT,
  occurrence_count INTEGER NOT NULL DEFAULT 1,
  resolved INTEGER NOT NULL DEFAULT 0 CHECK (resolved IN (0, 1)),
  first_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_seen_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_mistakes_user_open ON mistake_records(user_id, resolved, category, last_seen_at DESC);

CREATE TABLE IF NOT EXISTS bookmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('kana', 'radical', 'kanji', 'vocab', 'grammar', 'comparison', 'reading', 'lesson')),
  entity_id TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, entity_type, entity_id)
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON bookmarks(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS study_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT CHECK (course_id IN ('foundations', 'n5', 'n4', 'n3', 'n2', 'n1')),
  study_mode TEXT NOT NULL CHECK (study_mode IN ('guided', 'practice', 'review', 'exam', 'reference')),
  started_at TEXT NOT NULL,
  ended_at TEXT,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  items_reviewed INTEGER NOT NULL DEFAULT 0,
  items_correct INTEGER NOT NULL DEFAULT 0,
  summary_json TEXT
);

CREATE INDEX IF NOT EXISTS idx_study_sessions_user ON study_sessions(user_id, started_at DESC);

CREATE TABLE IF NOT EXISTS assessment_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assessment_id TEXT NOT NULL,
  course_id TEXT NOT NULL CHECK (course_id IN ('foundations', 'n5', 'n4', 'n3', 'n2', 'n1')),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'abandoned')),
  started_at TEXT NOT NULL,
  submitted_at TEXT,
  elapsed_seconds INTEGER NOT NULL DEFAULT 0,
  current_section_number INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_attempts_user ON assessment_attempts(user_id, assessment_id, started_at DESC);

CREATE TABLE IF NOT EXISTS user_answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attempt_id TEXT NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  section_id TEXT,
  submitted_answer TEXT NOT NULL,
  is_correct INTEGER NOT NULL CHECK (is_correct IN (0, 1)),
  score REAL NOT NULL DEFAULT 0,
  max_score REAL NOT NULL DEFAULT 1,
  response_time_ms INTEGER,
  feedback TEXT,
  answered_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (attempt_id, question_id)
);

CREATE TABLE IF NOT EXISTS assessment_results (
  attempt_id TEXT PRIMARY KEY REFERENCES assessment_attempts(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assessment_id TEXT NOT NULL,
  total_correct INTEGER NOT NULL,
  total_questions INTEGER NOT NULL,
  accuracy_pct REAL NOT NULL,
  section_scores_json TEXT NOT NULL,
  weak_targets_json TEXT NOT NULL DEFAULT '[]',
  readiness_band TEXT NOT NULL CHECK (readiness_band IN ('needs_foundation', 'developing', 'approaching_ready', 'solid_text_practice')),
  disclaimer TEXT NOT NULL,
  computed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS readiness_reports (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL CHECK (course_id IN ('foundations', 'n5', 'n4', 'n3', 'n2', 'n1')),
  coverage_pct REAL NOT NULL,
  mastered_pct REAL NOT NULL,
  retention_pct REAL NOT NULL,
  recent_mock_accuracy_pct REAL,
  weak_areas_json TEXT NOT NULL DEFAULT '[]',
  recommendations_json TEXT NOT NULL DEFAULT '[]',
  disclaimer TEXT NOT NULL,
  generated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_readiness_user_course ON readiness_reports(user_id, course_id, generated_at DESC);
`;
