-- =============================================================================
-- Canonical Japanese Learning Platform Database Schema (SQLite / node:sqlite)
-- =============================================================================
-- Compatible with Node.js v24 built-in `node:sqlite` (`DatabaseSync`) & FTS5.
-- Strict separation: Learner & assessment attempt tables live in a separate
-- database (see `src/lib/jp/db/learner-schema.ts`) so canonical dictionary
-- rebuilds NEVER overwrite learner progress.
--
-- Scope: Text-focused Japanese learning and partial JLPT preparation.
-- Strictly ZERO audio, listening, TTS, STT, or speaking tables.
-- =============================================================================

PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- =============================================================================
-- 1. PROVENANCE & LICENSING (defined early for FK clarity)
-- =============================================================================

CREATE TABLE IF NOT EXISTS source_licenses (
  id TEXT PRIMARY KEY,
  spdx_id TEXT NOT NULL,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  share_alike INTEGER NOT NULL DEFAULT 0 CHECK (share_alike IN (0, 1)),
  attribution_required INTEGER NOT NULL DEFAULT 1 CHECK (attribution_required IN (0, 1)),
  attribution_text TEXT NOT NULL,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS data_sources (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  homepage_url TEXT,
  description TEXT NOT NULL,
  license_id TEXT NOT NULL REFERENCES source_licenses(id),
  is_original INTEGER NOT NULL DEFAULT 0 CHECK (is_original IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS dataset_versions (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL REFERENCES data_sources(id),
  version_label TEXT NOT NULL,
  commit_hash TEXT,
  release_date TEXT,
  checksum_sha256 TEXT,
  byte_size INTEGER,
  record_count INTEGER,
  metadata_json TEXT,
  ingested_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (source_id, version_label)
);

CREATE TABLE IF NOT EXISTS classification_sources (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  system TEXT NOT NULL CHECK (system IN ('modern_5level', 'historical_4level', 'curriculum_consensus', 'heuristic', 'manual')),
  source_id TEXT REFERENCES data_sources(id),
  description TEXT NOT NULL,
  is_official INTEGER NOT NULL DEFAULT 0 CHECK (is_official IN (0, 1)),
  url TEXT
);

CREATE TABLE IF NOT EXISTS import_jobs (
  id TEXT PRIMARY KEY,
  pipeline_version TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'running', 'succeeded', 'failed', 'partial')),
  started_at TEXT NOT NULL,
  finished_at TEXT,
  summary_json TEXT,
  error_message TEXT
);

CREATE TABLE IF NOT EXISTS import_issues (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id TEXT NOT NULL REFERENCES import_jobs(id) ON DELETE CASCADE,
  source_id TEXT REFERENCES data_sources(id),
  entity_type TEXT NOT NULL,
  entity_key TEXT,
  severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'error')),
  code TEXT NOT NULL,
  message TEXT NOT NULL,
  payload_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_import_issues_job ON import_issues(job_id, severity);
CREATE INDEX IF NOT EXISTS idx_import_issues_entity ON import_issues(entity_type, entity_key);

-- =============================================================================
-- 2. LINGUISTIC CORE
-- =============================================================================

CREATE TABLE IF NOT EXISTS kana_entries (
  id TEXT PRIMARY KEY,
  character TEXT NOT NULL,
  script TEXT NOT NULL CHECK (script IN ('hiragana', 'katakana')),
  category TEXT NOT NULL CHECK (category IN ('basic', 'dakuten', 'handakuten', 'yoon', 'sokuon', 'long_vowel', 'extended')),
  row_label TEXT NOT NULL,
  column_label TEXT NOT NULL,
  romaji_hepburn TEXT NOT NULL,
  romaji_kunrei TEXT,
  mora_count INTEGER NOT NULL DEFAULT 1 CHECK (mora_count >= 0),
  stroke_count INTEGER,
  pronunciation_note TEXT,
  confusable_with_json TEXT NOT NULL DEFAULT '[]',
  example_word TEXT,
  example_reading TEXT,
  example_meaning TEXT,
  sort_order INTEGER NOT NULL,
  source_id TEXT REFERENCES data_sources(id),
  stroke_asset_key TEXT
);

CREATE INDEX IF NOT EXISTS idx_kana_script_cat ON kana_entries(script, category, sort_order);
CREATE INDEX IF NOT EXISTS idx_kana_char ON kana_entries(character);

CREATE TABLE IF NOT EXISTS radicals (
  id TEXT PRIMARY KEY,
  number INTEGER,
  character TEXT NOT NULL,
  variant_forms_json TEXT NOT NULL DEFAULT '[]',
  name_ja TEXT NOT NULL,
  name_en TEXT NOT NULL,
  meaning TEXT NOT NULL,
  stroke_count INTEGER NOT NULL,
  position_category TEXT CHECK (position_category IN ('hen', 'tsukuri', 'kanmuri', 'ashi', 'kamae', 'tare', 'nyo', 'independent', 'other')),
  is_kangxi INTEGER NOT NULL DEFAULT 1 CHECK (is_kangxi IN (0, 1)),
  is_core_curriculum INTEGER NOT NULL DEFAULT 0 CHECK (is_core_curriculum IN (0, 1)),
  core_rank INTEGER,
  example_kanji_json TEXT NOT NULL DEFAULT '[]',
  mnemonic_hint TEXT,
  source_id TEXT REFERENCES data_sources(id)
);

CREATE INDEX IF NOT EXISTS idx_radicals_char ON radicals(character);
CREATE INDEX IF NOT EXISTS idx_radicals_core ON radicals(is_core_curriculum, core_rank);

CREATE TABLE IF NOT EXISTS kanji_entries (
  id TEXT PRIMARY KEY,
  character TEXT NOT NULL UNIQUE,
  unicode_hex TEXT NOT NULL,
  jlpt_level TEXT CHECK (jlpt_level IN ('N5', 'N4', 'N3', 'N2', 'N1')),
  historical_jlpt_4level INTEGER CHECK (historical_jlpt_4level IN (1, 2, 3, 4)),
  is_supplementary INTEGER NOT NULL DEFAULT 0 CHECK (is_supplementary IN (0, 1)),
  stroke_count INTEGER NOT NULL,
  grade INTEGER,
  frequency_rank INTEGER,
  classical_radical_number INTEGER,
  classical_radical_char TEXT,
  kangxi_radical_id TEXT REFERENCES radicals(id),
  primary_on_reading TEXT,
  primary_kun_reading TEXT,
  primary_meaning_en TEXT,
  meaning_id TEXT,
  codepoints_json TEXT,
  dict_refs_json TEXT,
  mnemonic_hint TEXT,
  classification_source_id TEXT REFERENCES classification_sources(id),
  source_id TEXT REFERENCES data_sources(id),
  validation_status TEXT NOT NULL DEFAULT 'verified' CHECK (validation_status IN ('verified', 'draft_original', 'needs_review', 'deprecated'))
);

CREATE INDEX IF NOT EXISTS idx_kanji_jlpt ON kanji_entries(jlpt_level, frequency_rank);
CREATE INDEX IF NOT EXISTS idx_kanji_hist_jlpt ON kanji_entries(historical_jlpt_4level);
CREATE INDEX IF NOT EXISTS idx_kanji_strokes ON kanji_entries(stroke_count);
CREATE INDEX IF NOT EXISTS idx_kanji_grade ON kanji_entries(grade);

CREATE TABLE IF NOT EXISTS kanji_readings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kanji_id TEXT NOT NULL REFERENCES kanji_entries(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('on', 'kun', 'nanori')),
  reading TEXT NOT NULL,
  romaji TEXT,
  okurigana_stem TEXT,
  is_primary INTEGER NOT NULL DEFAULT 0 CHECK (is_primary IN (0, 1)),
  is_common INTEGER NOT NULL DEFAULT 1 CHECK (is_common IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  source_id TEXT REFERENCES data_sources(id),
  UNIQUE (kanji_id, type, reading)
);

CREATE INDEX IF NOT EXISTS idx_kanji_readings_kanji ON kanji_readings(kanji_id, type);
CREATE INDEX IF NOT EXISTS idx_kanji_readings_reading ON kanji_readings(reading);

CREATE TABLE IF NOT EXISTS kanji_meanings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kanji_id TEXT NOT NULL REFERENCES kanji_entries(id) ON DELETE CASCADE,
  language TEXT NOT NULL DEFAULT 'en',
  meaning TEXT NOT NULL,
  is_primary INTEGER NOT NULL DEFAULT 0 CHECK (is_primary IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  source_id TEXT REFERENCES data_sources(id),
  UNIQUE (kanji_id, language, meaning)
);

CREATE INDEX IF NOT EXISTS idx_kanji_meanings_kanji ON kanji_meanings(kanji_id, language);

CREATE TABLE IF NOT EXISTS kanji_components (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kanji_id TEXT NOT NULL REFERENCES kanji_entries(id) ON DELETE CASCADE,
  component_char TEXT NOT NULL,
  radical_id TEXT REFERENCES radicals(id),
  component_kind TEXT NOT NULL CHECK (component_kind IN ('formal_radical', 'visual_component', 'phonetic_hint', 'semantic_hint')),
  is_formal_radical INTEGER NOT NULL DEFAULT 0 CHECK (is_formal_radical IN (0, 1)),
  is_primary_radical INTEGER NOT NULL DEFAULT 0 CHECK (is_primary_radical IN (0, 1)),
  position TEXT,
  kanjivg_element TEXT,
  stroke_indices_json TEXT,
  depth INTEGER NOT NULL DEFAULT 1,
  source_id TEXT REFERENCES data_sources(id)
);

CREATE INDEX IF NOT EXISTS idx_kanji_components_kanji ON kanji_components(kanji_id, is_formal_radical);
CREATE INDEX IF NOT EXISTS idx_kanji_components_char ON kanji_components(component_char);

CREATE TABLE IF NOT EXISTS kanji_stroke_assets (
  asset_key TEXT PRIMARY KEY,
  character TEXT NOT NULL,
  unicode_hex TEXT NOT NULL,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('kanji', 'hiragana', 'katakana', 'radical', 'component')),
  kanji_id TEXT REFERENCES kanji_entries(id) ON DELETE SET NULL,
  variant_label TEXT,
  stroke_count INTEGER NOT NULL,
  view_box TEXT NOT NULL DEFAULT '0 0 109 109',
  strokes_json TEXT NOT NULL,
  sanitized_svg TEXT DEFAULT NULL,
  component_tree_json TEXT,
  license_id TEXT NOT NULL REFERENCES source_licenses(id),
  source_id TEXT NOT NULL REFERENCES data_sources(id)
);

CREATE INDEX IF NOT EXISTS idx_stroke_assets_char ON kanji_stroke_assets(character, entity_type);
CREATE INDEX IF NOT EXISTS idx_stroke_assets_kanji ON kanji_stroke_assets(kanji_id);

CREATE TABLE IF NOT EXISTS vocabulary_entries (
  id TEXT PRIMARY KEY,
  jmdict_id INTEGER UNIQUE,
  is_synthetic_id INTEGER NOT NULL DEFAULT 0 CHECK (is_synthetic_id IN (0, 1)),
  openjlpt_id TEXT,
  headword TEXT NOT NULL,
  primary_reading TEXT NOT NULL,
  romaji TEXT,
  primary_gloss_en TEXT NOT NULL,
  primary_gloss_id TEXT,
  jlpt_level TEXT CHECK (jlpt_level IN ('N5', 'N4', 'N3', 'N2', 'N1')),
  is_jlpt_core INTEGER NOT NULL DEFAULT 0 CHECK (is_jlpt_core IN (0, 1)),
  is_common INTEGER NOT NULL DEFAULT 0 CHECK (is_common IN (0, 1)),
  priority_score INTEGER NOT NULL DEFAULT 0,
  primary_pos TEXT,
  pos_json TEXT NOT NULL DEFAULT '[]',
  verb_class TEXT CHECK (verb_class IN (
    'ichidan',
    'godan-u', 'godan-ku', 'godan-gu', 'godan-su', 'godan-tsu',
    'godan-nu', 'godan-bu', 'godan-mu', 'godan-ru', 'godan-iku',
    'suru', 'kuru',
    'adj-i', 'adj-ix', 'adj-na', 'copula'
  )),
  transitivity TEXT CHECK (transitivity IN ('transitive', 'intransitive', 'both', 'none')),
  register_note TEXT,
  classification_source_id TEXT REFERENCES classification_sources(id),
  source_id TEXT REFERENCES data_sources(id),
  validation_status TEXT NOT NULL DEFAULT 'verified' CHECK (validation_status IN ('verified', 'draft_original', 'needs_review', 'deprecated'))
);

CREATE INDEX IF NOT EXISTS idx_vocab_jlpt ON vocabulary_entries(jlpt_level, is_common, priority_score DESC);
CREATE INDEX IF NOT EXISTS idx_vocab_headword ON vocabulary_entries(headword);
CREATE INDEX IF NOT EXISTS idx_vocab_reading ON vocabulary_entries(primary_reading);
CREATE INDEX IF NOT EXISTS idx_vocab_core ON vocabulary_entries(is_jlpt_core, jlpt_level);

CREATE TABLE IF NOT EXISTS vocabulary_written_forms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vocab_id TEXT NOT NULL REFERENCES vocabulary_entries(id) ON DELETE CASCADE,
  written_form TEXT NOT NULL,
  is_primary INTEGER NOT NULL DEFAULT 0 CHECK (is_primary IN (0, 1)),
  info_json TEXT,
  priority_json TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE (vocab_id, written_form)
);

CREATE INDEX IF NOT EXISTS idx_vocab_written_form ON vocabulary_written_forms(written_form);

CREATE TABLE IF NOT EXISTS vocabulary_readings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vocab_id TEXT NOT NULL REFERENCES vocabulary_entries(id) ON DELETE CASCADE,
  reading TEXT NOT NULL,
  romaji TEXT,
  is_primary INTEGER NOT NULL DEFAULT 0 CHECK (is_primary IN (0, 1)),
  no_kanji INTEGER NOT NULL DEFAULT 0 CHECK (no_kanji IN (0, 1)),
  restrict_json TEXT,
  info_json TEXT,
  priority_json TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE (vocab_id, reading)
);

CREATE INDEX IF NOT EXISTS idx_vocab_readings_text ON vocabulary_readings(reading);

CREATE TABLE IF NOT EXISTS vocabulary_senses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vocab_id TEXT NOT NULL REFERENCES vocabulary_entries(id) ON DELETE CASCADE,
  sense_index INTEGER NOT NULL,
  pos_json TEXT,
  misc_json TEXT,
  field_json TEXT,
  dial_json TEXT,
  glosses_en_json TEXT NOT NULL,
  glosses_id_json TEXT,
  xref_json TEXT,
  ant_json TEXT,
  stagk_json TEXT,
  stagr_json TEXT,
  info_note TEXT,
  is_curriculum_sense INTEGER NOT NULL DEFAULT 0 CHECK (is_curriculum_sense IN (0, 1)),
  UNIQUE (vocab_id, sense_index)
);

CREATE TABLE IF NOT EXISTS vocabulary_kanji_relations (
  vocab_id TEXT NOT NULL REFERENCES vocabulary_entries(id) ON DELETE CASCADE,
  kanji_id TEXT NOT NULL REFERENCES kanji_entries(id) ON DELETE CASCADE,
  position_index INTEGER NOT NULL DEFAULT 0,
  is_ateji INTEGER NOT NULL DEFAULT 0 CHECK (is_ateji IN (0, 1)),
  PRIMARY KEY (vocab_id, kanji_id, position_index)
);

CREATE INDEX IF NOT EXISTS idx_vocab_kanji_kanji ON vocabulary_kanji_relations(kanji_id);

CREATE TABLE IF NOT EXISTS grammar_patterns (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  pattern TEXT NOT NULL,
  reading TEXT,
  romaji TEXT,
  jlpt_level TEXT NOT NULL CHECK (jlpt_level IN ('N5', 'N4', 'N3', 'N2', 'N1')),
  category TEXT,
  short_meaning TEXT NOT NULL,
  meaning_id TEXT,
  explanation_en TEXT NOT NULL,
  explanation_id TEXT,
  nuance_notes TEXT,
  register_note TEXT,
  common_mistakes_json TEXT NOT NULL DEFAULT '[]',
  related_pattern_ids_json TEXT NOT NULL DEFAULT '[]',
  sort_order INTEGER NOT NULL DEFAULT 0,
  classification_source_id TEXT REFERENCES classification_sources(id),
  source_id TEXT REFERENCES data_sources(id),
  validation_status TEXT NOT NULL DEFAULT 'verified' CHECK (validation_status IN ('verified', 'draft_original', 'needs_review', 'deprecated'))
);

CREATE INDEX IF NOT EXISTS idx_grammar_jlpt ON grammar_patterns(jlpt_level, sort_order);
CREATE INDEX IF NOT EXISTS idx_grammar_pattern ON grammar_patterns(pattern);

CREATE TABLE IF NOT EXISTS grammar_formations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  grammar_id TEXT NOT NULL REFERENCES grammar_patterns(id) ON DELETE CASCADE,
  attachment_type TEXT NOT NULL,
  structure TEXT NOT NULL,
  example_form TEXT,
  notes TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_grammar_formations_grammar ON grammar_formations(grammar_id);

CREATE TABLE IF NOT EXISTS grammar_comparisons (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  jlpt_level TEXT NOT NULL CHECK (jlpt_level IN ('N5', 'N4', 'N3', 'N2', 'N1')),
  pattern_labels_json TEXT NOT NULL,
  grammar_ids_json TEXT NOT NULL DEFAULT '[]',
  summary TEXT NOT NULL,
  core_contrast_json TEXT NOT NULL,
  decision_rules_json TEXT NOT NULL,
  examples_json TEXT NOT NULL,
  common_mistakes_json TEXT NOT NULL,
  mini_quiz_json TEXT NOT NULL DEFAULT '[]',
  sort_order INTEGER NOT NULL DEFAULT 0,
  source_id TEXT REFERENCES data_sources(id),
  validation_status TEXT NOT NULL DEFAULT 'draft_original' CHECK (validation_status IN ('verified', 'draft_original', 'needs_review', 'deprecated'))
);

CREATE TABLE IF NOT EXISTS example_sentences (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('vocab', 'kanji', 'grammar', 'kana', 'reading', 'comparison')),
  entity_id TEXT NOT NULL,
  japanese_text TEXT NOT NULL,
  furigana_text TEXT,
  english_text TEXT NOT NULL,
  indonesian_text TEXT,
  tatoeba_id INTEGER,
  jlpt_level TEXT CHECK (jlpt_level IN ('N5', 'N4', 'N3', 'N2', 'N1')),
  is_verified INTEGER NOT NULL DEFAULT 1 CHECK (is_verified IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  license_id TEXT REFERENCES source_licenses(id),
  source_id TEXT REFERENCES data_sources(id)
);

CREATE INDEX IF NOT EXISTS idx_examples_entity ON example_sentences(entity_type, entity_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_examples_tatoeba ON example_sentences(tatoeba_id);

-- =============================================================================
-- 3. CURRICULUM STRUCTURE
-- =============================================================================

CREATE TABLE IF NOT EXISTS jlpt_levels (
  id TEXT PRIMARY KEY CHECK (id IN ('N5', 'N4', 'N3', 'N2', 'N1')),
  rank INTEGER NOT NULL UNIQUE CHECK (rank BETWEEN 1 AND 5),
  label TEXT NOT NULL,
  description TEXT NOT NULL,
  vocab_section_minutes INTEGER,
  grammar_reading_section_minutes INTEGER,
  combined_section_minutes INTEGER,
  total_text_minutes INTEGER NOT NULL,
  target_kanji_count INTEGER NOT NULL DEFAULT 0,
  target_vocab_count INTEGER NOT NULL DEFAULT 0,
  target_grammar_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS courses (
  id TEXT PRIMARY KEY CHECK (id IN ('foundations', 'n5', 'n4', 'n3', 'n2', 'n1')),
  jlpt_level TEXT REFERENCES jlpt_levels(id),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  description TEXT NOT NULL,
  accent_hex TEXT NOT NULL,
  sort_order INTEGER NOT NULL UNIQUE,
  estimated_hours INTEGER,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

CREATE TABLE IF NOT EXISTS units (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  unit_number INTEGER NOT NULL,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  title_ja TEXT,
  description TEXT NOT NULL,
  focus_tags_json TEXT NOT NULL DEFAULT '[]',
  estimated_minutes INTEGER NOT NULL DEFAULT 60,
  sort_order INTEGER NOT NULL,
  UNIQUE (course_id, unit_number),
  UNIQUE (course_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_units_course ON units(course_id, sort_order);

CREATE TABLE IF NOT EXISTS lessons (
  id TEXT PRIMARY KEY,
  unit_id TEXT NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  lesson_number INTEGER NOT NULL,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  lesson_type TEXT NOT NULL CHECK (lesson_type IN (
    'kana', 'radical', 'kanji', 'vocabulary', 'grammar',
    'grammar_comparison', 'reading', 'practice', 'checkpoint', 'review'
  )),
  summary TEXT NOT NULL,
  content_json TEXT,
  estimated_minutes INTEGER NOT NULL DEFAULT 15,
  sort_order INTEGER NOT NULL,
  validation_status TEXT NOT NULL DEFAULT 'draft_original' CHECK (validation_status IN ('verified', 'draft_original', 'needs_review', 'deprecated')),
  UNIQUE (unit_id, lesson_number)
);

CREATE INDEX IF NOT EXISTS idx_lessons_unit ON lessons(unit_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_lessons_course ON lessons(course_id, sort_order);

CREATE TABLE IF NOT EXISTS learning_objectives (
  id TEXT PRIMARY KEY,
  lesson_id TEXT REFERENCES lessons(id) ON DELETE CASCADE,
  unit_id TEXT REFERENCES units(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  statement TEXT NOT NULL,
  skill_domain TEXT NOT NULL CHECK (skill_domain IN ('kana', 'radical', 'kanji', 'vocabulary', 'grammar', 'reading', 'orthography', 'conjugation')),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_objectives_lesson ON learning_objectives(lesson_id);

CREATE TABLE IF NOT EXISTS learning_targets (
  id TEXT PRIMARY KEY,
  target_type TEXT NOT NULL CHECK (target_type IN ('kana', 'radical', 'kanji', 'vocab', 'grammar', 'comparison', 'reading')),
  entity_id TEXT NOT NULL,
  canonical_label TEXT NOT NULL,
  primary_course_id TEXT REFERENCES courses(id),
  jlpt_level TEXT CHECK (jlpt_level IN ('N5', 'N4', 'N3', 'N2', 'N1')),
  UNIQUE (target_type, entity_id)
);

CREATE INDEX IF NOT EXISTS idx_targets_type_level ON learning_targets(target_type, jlpt_level);
CREATE INDEX IF NOT EXISTS idx_targets_course ON learning_targets(primary_course_id);

CREATE TABLE IF NOT EXISTS curriculum_assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  target_id TEXT NOT NULL REFERENCES learning_targets(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  unit_id TEXT REFERENCES units(id) ON DELETE SET NULL,
  lesson_id TEXT REFERENCES lessons(id) ON DELETE SET NULL,
  role TEXT NOT NULL DEFAULT 'core' CHECK (role IN ('core', 'review', 'reinforcement', 'optional')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE (target_id, course_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_assignments_lesson ON curriculum_assignments(lesson_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_assignments_unit ON curriculum_assignments(unit_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_assignments_course ON curriculum_assignments(course_id, role);

CREATE TABLE IF NOT EXISTS prerequisite_relations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  from_node_type TEXT NOT NULL CHECK (from_node_type IN ('course', 'unit', 'lesson', 'target')),
  from_node_id TEXT NOT NULL,
  to_node_type TEXT NOT NULL CHECK (to_node_type IN ('course', 'unit', 'lesson', 'target')),
  to_node_id TEXT NOT NULL,
  relation_type TEXT NOT NULL DEFAULT 'requires' CHECK (relation_type IN ('requires', 'recommended', 'builds_on')),
  rationale TEXT,
  UNIQUE (from_node_type, from_node_id, to_node_type, to_node_id)
);

CREATE INDEX IF NOT EXISTS idx_prereq_to ON prerequisite_relations(to_node_type, to_node_id);
CREATE INDEX IF NOT EXISTS idx_prereq_from ON prerequisite_relations(from_node_type, from_node_id);

CREATE TABLE IF NOT EXISTS jlpt_classifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('kanji', 'vocab', 'grammar', 'reading')),
  entity_id TEXT NOT NULL,
  assigned_level TEXT NOT NULL CHECK (assigned_level IN ('N5', 'N4', 'N3', 'N2', 'N1', 'hist_4', 'hist_3', 'hist_2', 'hist_1')),
  classification_source_id TEXT NOT NULL REFERENCES classification_sources(id),
  confidence TEXT NOT NULL DEFAULT 'medium' CHECK (confidence IN ('high', 'medium', 'low', 'community_standard')),
  is_primary INTEGER NOT NULL DEFAULT 1 CHECK (is_primary IN (0, 1)),
  notes TEXT,
  UNIQUE (entity_type, entity_id, classification_source_id, assigned_level)
);

CREATE INDEX IF NOT EXISTS idx_jlpt_class_entity ON jlpt_classifications(entity_type, entity_id);

-- =============================================================================
-- 4. EDUCATIONAL CONTENT (READING PASSAGES & QUESTIONS)
-- =============================================================================

CREATE TABLE IF NOT EXISTS reading_passages (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  title_furigana TEXT NOT NULL,
  jlpt_level TEXT NOT NULL CHECK (jlpt_level IN ('N5', 'N4', 'N3', 'N2', 'N1')),
  unit_id TEXT REFERENCES units(id) ON DELETE SET NULL,
  text_type TEXT NOT NULL CHECK (text_type IN ('notice', 'message', 'email', 'diary', 'dialogue', 'essay', 'article', 'editorial', 'announcement', 'story')),
  difficulty_score REAL,
  character_count INTEGER NOT NULL,
  estimated_minutes INTEGER NOT NULL,
  body_plain TEXT NOT NULL,
  body_furigana TEXT NOT NULL,
  sentences_json TEXT NOT NULL,
  translation_en TEXT NOT NULL,
  vocabulary_refs_json TEXT NOT NULL DEFAULT '[]',
  grammar_refs_json TEXT NOT NULL DEFAULT '[]',
  kanji_density_ratio REAL,
  source_id TEXT REFERENCES data_sources(id),
  validation_status TEXT NOT NULL DEFAULT 'draft_original' CHECK (validation_status IN ('verified', 'draft_original', 'needs_review', 'deprecated'))
);

CREATE INDEX IF NOT EXISTS idx_reading_jlpt ON reading_passages(jlpt_level, slug);

CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  exercise_type TEXT NOT NULL CHECK (exercise_type IN (
    'multiple_choice',
    'typed_answer',
    'kana_recognition',
    'kanji_meaning',
    'kanji_reading',
    'vocab_recall',
    'reverse_vocab_recall',
    'grammar_completion',
    'particle_selection',
    'verb_conjugation',
    'sentence_completion',
    'sentence_rearrangement',
    'matching',
    'error_identification',
    'reading_comprehension',
    'stroke_order_practice'
  )),
  jlpt_level TEXT CHECK (jlpt_level IN ('N5', 'N4', 'N3', 'N2', 'N1')),
  course_id TEXT REFERENCES courses(id),
  reading_passage_id TEXT REFERENCES reading_passages(id) ON DELETE CASCADE,
  prompt TEXT NOT NULL,
  prompt_furigana TEXT,
  context_text TEXT,
  hint TEXT,
  explanation TEXT NOT NULL,
  difficulty REAL NOT NULL DEFAULT 1.0,
  metadata_json TEXT,
  source_id TEXT REFERENCES data_sources(id),
  validation_status TEXT NOT NULL DEFAULT 'draft_original' CHECK (validation_status IN ('verified', 'draft_original', 'needs_review', 'deprecated'))
);

CREATE INDEX IF NOT EXISTS idx_questions_type_level ON questions(exercise_type, jlpt_level);
CREATE INDEX IF NOT EXISTS idx_questions_passage ON questions(reading_passage_id);

CREATE TABLE IF NOT EXISTS question_options (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  option_key TEXT NOT NULL,
  label TEXT NOT NULL,
  label_furigana TEXT,
  is_correct INTEGER NOT NULL DEFAULT 0 CHECK (is_correct IN (0, 1)),
  feedback TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE (question_id, option_key)
);

CREATE INDEX IF NOT EXISTS idx_qoptions_question ON question_options(question_id, sort_order);

CREATE TABLE IF NOT EXISTS accepted_answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  answer_text TEXT NOT NULL,
  answer_kind TEXT NOT NULL DEFAULT 'exact' CHECK (answer_kind IN ('exact', 'kana_only', 'kanji', 'english', 'rearranged_order')),
  is_primary INTEGER NOT NULL DEFAULT 0 CHECK (is_primary IN (0, 1)),
  allow_kana_swap INTEGER NOT NULL DEFAULT 0 CHECK (allow_kana_swap IN (0, 1)),
  notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_accepted_answers_q ON accepted_answers(question_id);

CREATE TABLE IF NOT EXISTS question_learning_targets (
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  target_id TEXT NOT NULL REFERENCES learning_targets(id) ON DELETE CASCADE,
  weight REAL NOT NULL DEFAULT 1.0,
  PRIMARY KEY (question_id, target_id)
);

-- =============================================================================
-- 5. ASSESSMENTS & MOCK EXAM BLUEPRINTS (TEXT-ONLY; NO LISTENING SECTIONS)
-- =============================================================================

CREATE TABLE IF NOT EXISTS assessments (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  course_id TEXT NOT NULL REFERENCES courses(id),
  jlpt_level TEXT CHECK (jlpt_level IN ('N5', 'N4', 'N3', 'N2', 'N1')),
  assessment_type TEXT NOT NULL CHECK (assessment_type IN ('diagnostic', 'unit_checkpoint', 'foundations_exit', 'practice_quiz', 'mock_exam')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  total_minutes INTEGER NOT NULL,
  is_official_timing INTEGER NOT NULL DEFAULT 0 CHECK (is_official_timing IN (0, 1)),
  disclaimer TEXT NOT NULL,
  validation_status TEXT NOT NULL DEFAULT 'draft_original' CHECK (validation_status IN ('verified', 'draft_original', 'needs_review', 'deprecated'))
);

CREATE INDEX IF NOT EXISTS idx_assessments_course ON assessments(course_id, assessment_type);

CREATE TABLE IF NOT EXISTS assessment_sections (
  id TEXT PRIMARY KEY,
  assessment_id TEXT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  section_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  title_ja TEXT,
  skill_group TEXT NOT NULL CHECK (skill_group IN ('kana_foundations', 'vocabulary', 'kanji', 'grammar', 'reading', 'grammar_and_reading', 'language_knowledge_and_reading')),
  duration_minutes INTEGER NOT NULL,
  question_count_target INTEGER NOT NULL,
  description TEXT,
  task_breakdown_json TEXT,
  UNIQUE (assessment_id, section_number)
);

CREATE TABLE IF NOT EXISTS assessment_questions (
  assessment_id TEXT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  section_id TEXT NOT NULL REFERENCES assessment_sections(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL,
  points REAL NOT NULL DEFAULT 1.0,
  PRIMARY KEY (assessment_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_assessment_q_section ON assessment_questions(section_id, sort_order);

-- =============================================================================
-- 6. FULL-TEXT SEARCH INDEXES (FTS5)
-- =============================================================================

CREATE VIRTUAL TABLE IF NOT EXISTS vocabulary_fts USING fts5(
  headword,
  primary_reading,
  primary_gloss_en,
  primary_gloss_id,
  romaji,
  content = 'vocabulary_entries',
  content_rowid = 'rowid',
  tokenize = 'unicode61',
  detail = 'none',
  columnsize = 0
);

CREATE VIRTUAL TABLE IF NOT EXISTS kanji_fts USING fts5(
  entry_id UNINDEXED,
  character,
  meanings,
  onyomi,
  kunyomi,
  tokenize = 'unicode61'
);

CREATE VIRTUAL TABLE IF NOT EXISTS grammar_fts USING fts5(
  entry_id UNINDEXED,
  pattern,
  reading,
  romaji,
  meaning,
  notes,
  tokenize = 'unicode61'
);
