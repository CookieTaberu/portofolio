# 12 — Database Schema & Entity-Relationship Design

> **Engine:** SQLite via Node.js `v24.12.0` built-in `node:sqlite` (`DatabaseSync`) + FTS5
> **Two-Database Isolation:**
> 1. **Canonical Read-Only DB:** `data/processed/japanese.sqlite` (`src/lib/jp/db/schema.sql`) — Linguistic, Curriculum, Educational, Assessments, Provenance + FTS5
> 2. **Learner Mutable Store:** `data/learner/learner.sqlite` (`LEARNER_SCHEMA_SQL` in `src/lib/jp/db/learner-schema.ts`) + IndexedDB mirror on Vercel serverless — Learner & Assessment Attempt tables
>
> **Strict Exclusion:** Zero audio, listening, TTS, STT, or speaking tables exist anywhere in either schema.

---

## 1. High-Level Entity-Relationship Diagram

```mermaid
erDiagram
  %% Linguistic Group
  kanji_entries ||--o{ kanji_readings : has
  kanji_entries ||--o{ kanji_meanings : has
  kanji_entries ||--o{ kanji_components : decomposes_into
  radicals ||--o{ kanji_components : referenced_by
  kanji_entries ||--o| kanji_stroke_assets : stroke_svg
  vocabulary_entries ||--o{ vocabulary_written_forms : forms
  vocabulary_entries ||--o{ vocabulary_readings : readings
  vocabulary_entries ||--o{ vocabulary_senses : senses
  vocabulary_entries ||--o{ vocabulary_kanji_relations : contains
  kanji_entries ||--o{ vocabulary_kanji_relations : appears_in
  grammar_patterns ||--o{ grammar_formations : formations
  grammar_patterns ||--o{ example_sentences : illustrates
  vocabulary_entries ||--o{ example_sentences : illustrates

  %% Curriculum & Educational Groups
  courses ||--o{ units : contains
  jlpt_levels ||--o{ curriculum_assignments : levels
  units ||--o{ lessons : contains
  lessons ||--o{ learning_objectives : defines
  lessons ||--o{ curriculum_assignments : assigns
  learning_targets ||--o{ curriculum_assignments : mapped_to
  learning_targets ||--o{ prerequisite_relations : requires
  jlpt_levels ||--o{ reading_passages : grades
  reading_passages ||--o{ questions : asks
  questions ||--o{ question_options : options
  questions ||--o{ accepted_answers : accepts
  questions ||--o{ question_learning_targets : tests
  learning_targets ||--o{ question_learning_targets : tested_by

  %% Assessments Group
  assessments ||--o{ assessment_sections : divides_into
  assessment_sections ||--o{ assessment_questions : includes
  questions ||--o{ assessment_questions : used_in

  %% Provenance Group
  data_sources ||--o{ dataset_versions : versions
  dataset_versions ||--o{ import_jobs : runs
  import_jobs ||--o{ import_issues : logs
  data_sources ||--o{ source_licenses : governed_by
  classification_sources ||--o{ jlpt_classifications : cites

  %% Learner Group (Separate DB / IndexedDB)
  users ||--o| user_preferences : configures
  users ||--o{ user_course_progress : tracks_course
  users ||--o{ user_lesson_progress : tracks_lesson
  users ||--o{ user_mastery : mastery_of
  users ||--o{ review_cards : schedules
  review_cards ||--o{ review_history : records
  users ||--o{ mistake_records : logs
  users ||--o{ bookmarks : saves
  users ||--o{ study_sessions : logs_time
  users ||--o{ assessment_attempts : attempts
  assessment_attempts ||--o{ user_answers : answers
  assessment_attempts ||--o| assessment_results : scores
  users ||--o{ readiness_reports : summarizes
```

---

## 2. Group 1 — Linguistic Entities (`japanese.sqlite`)

| Table | Primary Key | Key Columns & Semantics |
|---|---|---|
| `kana_entries` | `id` | `script` (`hiragana`/`katakana`), `char`, `romaji`, `category` (`basic`/`dakuten`/`handakuten`/`yoon`/`sokuon`/`extended`), `row_label`, `col_label`, `sort_order`, `notes`, `stroke_svg_key`. |
| `radicals` | `id` | `character`, `variant_forms_json`, `stroke_count`, `meaning`, `category`, `kangxi_number` (nullable), `is_foundations_core`, `sort_order`, `notes`. |
| `kanji_entries` | `id` | `character` (unique), `codepoint_hex`, `stroke_count`, `grade`, `frequency`, `kangxi_radical_num`, `jlpt_level` (modern unofficial N5–N1, nullable), **`historical_jlpt_4level`** (strictly separate pre-2010 1–4 tag), `is_supplementary` (172 OpenJLPT flags), `meanings_summary`. |
| `kanji_readings` | `id` | `kanji_id` FK, `type` (`'on'\|'kun'\|'nanori'`), `reading`, `romaji`, `is_primary`. |
| `kanji_meanings` | `id` | `kanji_id` FK, `lang` (`'en'`), `meaning`, `sort_order`. |
| `kanji_components` | `id` | `kanji_id` FK, `radical_id` FK (nullable), `component_char`, `position`, `is_dictionary_radical` (distinguishes formal radical vs. pedagogical visual component). |
| `kanji_stroke_assets` | `codepoint_hex` | `character`, `kanji_id` FK (nullable), `stroke_count`, `strokes_json` (sanitized `{d, type?, numX?, numY?}[]`), `svg_sanitized`, `component_tree_json`. Covers kanji, hiragana, and katakana. |
| `vocabulary_entries` | `id` | `jmdict_id` (nullable unique for 7,800 linked; synthetic ID for 11 unlinked), `primary_word`, `primary_reading`, `romaji`, `jlpt_level` (modern unofficial), `verb_class` (for conjugation engine), `is_common`, `source_origin`. |
| `vocabulary_written_forms` | `id` | `vocab_id` FK, `written_form`, `info_tags_json`, `priority_tags_json`, `sort_order`. |
| `vocabulary_readings` | `id` | `vocab_id` FK, `reading`, `no_kanji`, `restricted_to_json`, `info_tags_json`, `priority_tags_json`, `sort_order`. |
| `vocabulary_senses` | `id` | `vocab_id` FK, `sense_order`, `pos_json`, `misc_json`, `field_json`, `dial_json`, **`glosses_en_json`**, **`glosses_id_json`** (Indonesian `xml:lang="ind"`), `xref_json`, `ant_json`, `stagk_json`, `stagr_json`, `is_curriculum_sense`. |
| `vocabulary_kanji_relations` | `(vocab_id, kanji_id)` | Junction mapping written-form kanji occurrences (`position_index`) back to canonical `kanji_entries`. |
| `grammar_patterns` | `id` | `pattern`, `reading`, `romaji`, `jlpt_level`, `meaning_en`, `explanation`, `register_note`, `nuance_note`, `sort_order`. |
| `grammar_formations` | `id` | `grammar_id` FK, `rule_text`, `example_form`, `sort_order`. |
| `grammar_comparisons` | `id` | `slug` (unique), `title`, `level_range`, `summary`, `patterns_json` (the 8 dedicated contrast pairs), `contrast_table_json`, `common_mistakes_json`, `examples_json`, `mini_quiz_json`. |
| `example_sentences` | `id` | `vocab_id` FK (nullable), `grammar_id` FK (nullable), `japanese_text`, `furigana_markup` (`{漢字|かんじ}`), `english_translation`, `tatoeba_id` (nullable, CC BY 2.0 FR attribution), `source_label`. |

---

## 3. Group 2 — Curriculum Entities (`japanese.sqlite`)

| Table | Primary Key | Key Columns & Semantics |
|---|---|---|
| `courses` | `id` | `'foundations'`, `'n5'`, `'n4'`, `'n3'`, `'n2'`, `'n1'`; `title`, `subtitle`, `accent_hex`, `sort_order`, `is_jlpt`. |
| `jlpt_levels` | `code` | `'N5'`..`'N1'`; `description`, `official_text_minutes`, `section_summary`, `unofficial_list_note`. |
| `units` | `id` | `course_id` FK, `unit_code` (`F-01`..`N1-25`), `title`, `description`, `sort_order` (`99` total units). |
| `lessons` | `id` | `unit_id` FK, `lesson_type`, `title`, `summary`, `sort_order`, `estimated_minutes`. |
| `learning_objectives` | `id` | `lesson_id` FK, `objective_text`, `sort_order`. |
| `learning_targets` | `id` | Canonical ID bridging curriculum to entities: `entity_type` (`'kana'\|'radical'\|'kanji'\|'vocab'\|'grammar'\|'comparison'`), `entity_id`, `canonical_key` (unique — prevents duplicate global progress!). |
| `curriculum_assignments` | `id` | `lesson_id` FK, `target_id` FK, `jlpt_level` (nullable), `assignment_role` (`core`/`reinforce`/`supplementary`), `sort_order`. |
| `prerequisite_relations` | `(target_id, prereq_target_id)` | Acyclic DAG edges validated by `detectCycles()`, `strength` (`'recommended'\|'core'`), `reason`. |
| `jlpt_classifications` | `id` | `entity_type`, `entity_id`, `jlpt_level`, `source_id` FK (`classification_sources`), `confidence_note`, `is_primary`. |

---

## 4. Group 3 — Educational Entities (`japanese.sqlite`)

| Table | Primary Key | Key Columns & Semantics |
|---|---|---|
| `reading_passages` | `id` | `slug` (unique), `jlpt_level`, `title`, `format` (`notice`/`email`/`essay`/`diary`/`commentary`/`policy`), `content_markup` (`{漢字|かんじ}`), `breakdown_json`, `translation_en`, `vocab_refs_json`, `grammar_refs_json`, `strategy_tip`, `validation_status` (`'draft_original'`). |
| `questions` | `id` | `exercise_type` (16 non-audio types), `jlpt_level` (nullable), `passage_id` FK (nullable), `prompt`, `sentence_markup`, `explanation`, `difficulty`, `validation_status`. |
| `question_options` | `id` | `question_id` FK, `option_index`, `label`, `is_correct`. |
| `accepted_answers` | `id` | `question_id` FK, `answer_text`, `match_mode` (`exact`/`kana_strict`/`normalized_en`), `allow_kana_script_swap`. |
| `question_learning_targets` | `(question_id, target_id)` | Maps assessment items back to canonical learning targets for mastery & remediation updates. |

---

## 5. Group 4 — Assessments Blueprints (`japanese.sqlite`)

| Table | Primary Key | Key Columns & Semantics |
|---|---|---|
| `assessments` | `id` | `course_id` FK, `jlpt_level` (nullable), `title`, `assessment_type` (`unit_check`/`foundations_exit`/`mock_exam`), `total_minutes`, `disclaimer`. |
| `assessment_sections` | `id` | `assessment_id` FK, `section_order`, `title`, `duration_minutes` (N5 `20+40`, N4 `25+55`, N3 `30+70`, N2 `105`, N1 `110`), `skill_focus`. |
| `assessment_questions` | `(section_id, question_id)` | `question_order`, `weight`. |

---

## 6. Group 5 — Provenance Entities (`japanese.sqlite`)

| Table | Primary Key | Key Columns & Semantics |
|---|---|---|
| `data_sources` | `id` | `name`, `homepage_url`, `description`, `attribution_text`. |
| `dataset_versions` | `id` | `source_id` FK, `version_label`, `commit_or_date`, `file_size_bytes`, `sha256`, `record_count`, `notes` (tracks OpenJLPT internal snapshot vs. standalone archive deltas). |
| `import_jobs` | `id` | `started_at`, `finished_at`, `status`, `schema_version`, `summary_json`. |
| `import_issues` | `id` | `job_id` FK, `severity` (`info`/`warn`/`error`), `source_id`, `entity_ref`, `issue_code`, `detail` (e.g., 11 unlinked OpenJLPT vocab items). |
| `classification_sources` | `id` | `name` (e.g. `Jonathan Waller / OpenJLPT 0.3.0`), `url`, `license`, `is_official` (`0`). |
| `source_licenses` | `id` | `source_id` FK, `spdx_or_name` (`CC-BY-SA-4.0`, `CC-BY-SA-3.0`, `CC-BY`, `CC-BY-2.0-FR`), `license_url`, `share_alike_required`. |

---

## 7. Group 6 — Learner & Attempt Entities (`LEARNER_SCHEMA_SQL` — Separate Store)

Stored in `data/learner/learner.sqlite` (writable Node hosts) and mirrored in browser **IndexedDB / localStorage** with JSON backup/restore (Vercel read-only serverless).

| Table | Primary Key | Purpose |
|---|---|---|
| `users` | `id` | Local/anonymous learner profile (`'local-default'` in single-user mode). |
| `user_preferences` | `user_id` | Active course, theme (`night`/`day`), furigana default, gloss language (`en`/`id`/`both`), daily review goal. |
| `user_course_progress` | `(user_id, course_id)` | Cached rollup metrics per course (always rebuildable from canonical mastery). |
| `user_lesson_progress` | `(user_id, lesson_id)` | `status`, `completed_at`, `last_visited_at`. |
| `user_mastery` | `(user_id, target_id)` | 7-state mastery (`not_started`, `introduced`, `learning`, `developing`, `proficient`, `mastered`, `needs_review`), `exposure_count`, `recognition/recall/context` correct & total counters, `fsrs_stability`, `lapses`. |
| `review_cards` | `id` | FSRS v4.5/v5 card state (`target_id`, `direction`, `state`, `stability`, `difficulty`, `elapsed_days`, `scheduled_days`, `reps`, `lapses`, `last_review`, `due`). |
| `review_history` | `id` | Append-only review log (`card_id`, `rating`, `reviewed_at`, `elapsed_ms`, `prev_stability`, `next_stability`). |
| `mistake_records` | `id` | Error log classified by pattern (`particle_confusion`, `kana_confusion`, `kanji_reading`, `conjugation_error`, `grammar_confusion`, `vocab_recall`, `other`), `submitted_answer`, `expected_answer`, `resolved`. |
| `bookmarks` | `(user_id, entity_type, entity_id)` | Saved kanji, vocab, grammar, and reading passages. |
| `study_sessions` | `id` | Session start/end, active route, items reviewed, duration seconds. |
| `assessment_attempts` | `id` | Timed exam/drill attempt metadata (`assessment_id`, `started_at`, `submitted_at`, `status`). |
| `user_answers` | `id` | Per-question submitted answer, `is_correct`, `score`, `feedback`. |
| `assessment_results` | `attempt_id` | Raw section scores, accuracy %, completion time, diagnostic summary (no fake scaled score). |
| `readiness_reports` | `id` | Periodic snapshot summarizing deduplicated mastery, weak mistake categories, and text-only exam readiness. |

---

## 8. FTS5 Full-Text Search Indexes (`japanese.sqlite`)

```sql
CREATE VIRTUAL TABLE vocabulary_fts USING fts5(
  vocab_id UNINDEXED,
  word,
  readings,
  glosses_en,
  glosses_id,
  romaji,
  tokenize = 'unicode61'
);

CREATE VIRTUAL TABLE kanji_fts USING fts5(
  kanji_id UNINDEXED,
  character,
  meanings,
  onyomi,
  kunyomi,
  tokenize = 'unicode61'
);

CREATE VIRTUAL TABLE grammar_fts USING fts5(
  grammar_id UNINDEXED,
  pattern,
  reading,
  romaji,
  meaning,
  notes,
  tokenize = 'unicode61'
);
```

### Query Strategy Notes
- Exact/prefix Japanese queries (`食`, `たべ`, `食べ`) use indexed `LIKE` / equality on `vocabulary_written_forms` and `vocabulary_readings` **alongside** `vocabulary_fts`, because SQLite's `unicode61` tokenizer splits on whitespace/punctuation rather than Japanese morphemes.
- English and Indonesian gloss searches hit `vocabulary_fts` directly for sub-20ms full-text ranking across `211,297` JMdict entries.
- Pagination (`LIMIT`/`OFFSET` or cursor) is enforced on every `/api/jp/*` endpoint so full dictionary tables are never dumped to the client.
