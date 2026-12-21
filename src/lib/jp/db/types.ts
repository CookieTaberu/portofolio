/**
 * Shared TypeScript types & interfaces for the canonical SQLite database,
 * learner database, curriculum modules, and API DTOs.
 *
 * Strictly zero audio / listening / speaking types.
 */

// ---------------------------------------------------------------------------
// Core Domain Enums & Literals
// ---------------------------------------------------------------------------

export type CourseId = "foundations" | "n5" | "n4" | "n3" | "n2" | "n1";
export type JlptLevel = "N5" | "N4" | "N3" | "N2" | "N1";
export type HistoricalJlpt4Level = 1 | 2 | 3 | 4;

export type ValidationStatus =
  | "verified"
  | "draft_original"
  | "needs_review"
  | "deprecated";

export type MasteryState =
  | "not_started"
  | "introduced"
  | "learning"
  | "developing"
  | "proficient"
  | "mastered"
  | "needs_review";

export type FsrsCardState = "new" | "learning" | "review" | "relearning";

/** FSRS rating scale: 1=Again, 2=Hard, 3=Good, 4=Easy */
export type FsrsRating = 1 | 2 | 3 | 4;

export type StudyMode = "guided" | "practice" | "review" | "exam" | "reference";

export type ReviewDirection =
  | "recognition"
  | "recall"
  | "reading"
  | "meaning"
  | "context"
  | "conjugation";

export type ExerciseType =
  | "multiple_choice"
  | "typed_answer"
  | "kana_recognition"
  | "kanji_meaning"
  | "kanji_reading"
  | "vocab_recall"
  | "reverse_vocab_recall"
  | "grammar_completion"
  | "particle_selection"
  | "verb_conjugation"
  | "sentence_completion"
  | "sentence_rearrangement"
  | "matching"
  | "error_identification"
  | "reading_comprehension"
  | "stroke_order_practice";

export type TargetType =
  | "kana"
  | "radical"
  | "kanji"
  | "vocab"
  | "grammar"
  | "comparison"
  | "reading";

export type KanjiReadingType = "on" | "kun" | "nanori";

export type ComponentKind =
  | "formal_radical"
  | "visual_component"
  | "phonetic_hint"
  | "semantic_hint";

export type VerbClass =
  | "ichidan"
  | "godan-u"
  | "godan-ku"
  | "godan-gu"
  | "godan-su"
  | "godan-tsu"
  | "godan-nu"
  | "godan-bu"
  | "godan-mu"
  | "godan-ru"
  | "godan-iku"
  | "suru"
  | "kuru"
  | "adj-i"
  | "adj-ix"
  | "adj-na"
  | "copula";

export type KanaScript = "hiragana" | "katakana";
export type KanaCategory =
  | "basic"
  | "dakuten"
  | "handakuten"
  | "yoon"
  | "sokuon"
  | "long_vowel"
  | "extended";

export type RadicalPositionCategory =
  | "hen"
  | "tsukuri"
  | "kanmuri"
  | "ashi"
  | "kamae"
  | "tare"
  | "nyo"
  | "independent"
  | "other";

export type LessonType =
  | "kana"
  | "radical"
  | "kanji"
  | "vocabulary"
  | "grammar"
  | "grammar_comparison"
  | "reading"
  | "practice"
  | "checkpoint"
  | "review";

export type SkillDomain =
  | "kana"
  | "radical"
  | "kanji"
  | "vocabulary"
  | "grammar"
  | "reading"
  | "orthography"
  | "conjugation";

export type ReadingTextType =
  | "notice"
  | "message"
  | "email"
  | "diary"
  | "dialogue"
  | "essay"
  | "article"
  | "editorial"
  | "announcement"
  | "story";

export type AssessmentType =
  | "diagnostic"
  | "unit_checkpoint"
  | "foundations_exit"
  | "practice_quiz"
  | "mock_exam";

export type AssessmentSkillGroup =
  | "kana_foundations"
  | "vocabulary"
  | "kanji"
  | "grammar"
  | "reading"
  | "grammar_and_reading"
  | "language_knowledge_and_reading";

export type ClassificationSystem =
  | "modern_5level"
  | "historical_4level"
  | "curriculum_consensus"
  | "heuristic"
  | "manual";

export type ClassificationConfidence =
  | "high"
  | "medium"
  | "low"
  | "community_standard";

export type MistakeCategory =
  | "particle_confusion"
  | "kana_confusion"
  | "kanji_reading"
  | "conjugation_error"
  | "grammar_confusion"
  | "vocab_recall"
  | "other";

export type ReadinessBand =
  | "needs_foundation"
  | "developing"
  | "approaching_ready"
  | "solid_text_practice";

// ---------------------------------------------------------------------------
// Stroke & Component Tree Shapes
// ---------------------------------------------------------------------------

export interface StrokePath {
  d: string;
  type?: string;
  numX?: number;
  numY?: number;
}

export interface ComponentTreeNode {
  element?: string;
  original?: string;
  position?: string;
  radical?: string;
  phon?: string;
  part?: number;
  strokeIndices?: number[];
  children?: ComponentTreeNode[];
}

// ---------------------------------------------------------------------------
// 1. Provenance & Licensing Table Rows
// ---------------------------------------------------------------------------

export interface SourceLicenseRow {
  id: string;
  spdx_id: string;
  name: string;
  url: string;
  share_alike: 0 | 1;
  attribution_required: 0 | 1;
  attribution_text: string;
  notes: string | null;
}

export interface DataSourceRow {
  id: string;
  name: string;
  short_name: string;
  homepage_url: string | null;
  description: string;
  license_id: string;
  is_original: 0 | 1;
  created_at: string;
}

export interface DatasetVersionRow {
  id: string;
  source_id: string;
  version_label: string;
  commit_hash: string | null;
  release_date: string | null;
  checksum_sha256: string | null;
  byte_size: number | null;
  record_count: number | null;
  metadata_json: string | null;
  ingested_at: string;
}

export interface ClassificationSourceRow {
  id: string;
  name: string;
  system: ClassificationSystem;
  source_id: string | null;
  description: string;
  is_official: 0 | 1;
  url: string | null;
}

export interface ImportJobRow {
  id: string;
  pipeline_version: string;
  status: "pending" | "running" | "succeeded" | "failed" | "partial";
  started_at: string;
  finished_at: string | null;
  summary_json: string | null;
  error_message: string | null;
}

export interface ImportIssueRow {
  id: number;
  job_id: string;
  source_id: string | null;
  entity_type: string;
  entity_key: string | null;
  severity: "info" | "warning" | "error";
  code: string;
  message: string;
  payload_json: string | null;
  created_at: string;
}

// ---------------------------------------------------------------------------
// 2. Linguistic Core Table Rows
// ---------------------------------------------------------------------------

export interface KanaEntryRow {
  id: string;
  character: string;
  script: KanaScript;
  category: KanaCategory;
  row_label: string;
  column_label: string;
  romaji_hepburn: string;
  romaji_kunrei: string | null;
  mora_count: number;
  stroke_count: number | null;
  pronunciation_note: string | null;
  confusable_with_json: string;
  example_word: string | null;
  example_reading: string | null;
  example_meaning: string | null;
  sort_order: number;
  source_id: string | null;
  stroke_asset_key: string | null;
}

export interface RadicalRow {
  id: string;
  number: number | null;
  character: string;
  variant_forms_json: string;
  name_ja: string;
  name_en: string;
  meaning: string;
  stroke_count: number;
  position_category: RadicalPositionCategory | null;
  is_kangxi: 0 | 1;
  is_core_curriculum: 0 | 1;
  core_rank: number | null;
  example_kanji_json: string;
  mnemonic_hint: string | null;
  source_id: string | null;
}

export interface KanjiEntryRow {
  id: string;
  character: string;
  unicode_hex: string;
  jlpt_level: JlptLevel | null;
  /** Legacy pre-2010 4-level KANJIDIC2 <jlpt> field. NEVER mixed with modern jlpt_level. */
  historical_jlpt_4level: HistoricalJlpt4Level | null;
  is_supplementary: 0 | 1;
  stroke_count: number;
  grade: number | null;
  frequency_rank: number | null;
  classical_radical_number: number | null;
  classical_radical_char: string | null;
  kangxi_radical_id: string | null;
  primary_on_reading: string | null;
  primary_kun_reading: string | null;
  primary_meaning_en: string | null;
  meaning_id: string | null;
  codepoints_json: string | null;
  dict_refs_json: string | null;
  mnemonic_hint: string | null;
  classification_source_id: string | null;
  source_id: string | null;
  validation_status: ValidationStatus;
}

export interface KanjiReadingRow {
  id: number;
  kanji_id: string;
  type: KanjiReadingType;
  reading: string;
  romaji: string | null;
  okurigana_stem: string | null;
  is_primary: 0 | 1;
  is_common: 0 | 1;
  sort_order: number;
  source_id: string | null;
}

export interface KanjiMeaningRow {
  id: number;
  kanji_id: string;
  language: string;
  meaning: string;
  is_primary: 0 | 1;
  sort_order: number;
  source_id: string | null;
}

export interface KanjiComponentRow {
  id: number;
  kanji_id: string;
  component_char: string;
  radical_id: string | null;
  component_kind: ComponentKind;
  is_formal_radical: 0 | 1;
  is_primary_radical: 0 | 1;
  position: string | null;
  kanjivg_element: string | null;
  stroke_indices_json: string | null;
  depth: number;
  source_id: string | null;
}

export interface KanjiStrokeAssetRow {
  asset_key: string;
  character: string;
  unicode_hex: string;
  entity_type: "kanji" | "hiragana" | "katakana" | "radical" | "component";
  kanji_id: string | null;
  variant_label: string | null;
  stroke_count: number;
  view_box: string;
  strokes_json: string;
  sanitized_svg: string;
  component_tree_json: string | null;
  license_id: string;
  source_id: string;
}

export interface VocabularyEntryRow {
  id: string;
  jmdict_id: number | null;
  is_synthetic_id: 0 | 1;
  openjlpt_id: string | null;
  headword: string;
  primary_reading: string;
  romaji: string | null;
  primary_gloss_en: string;
  primary_gloss_id: string | null;
  jlpt_level: JlptLevel | null;
  is_jlpt_core: 0 | 1;
  is_common: 0 | 1;
  priority_score: number;
  primary_pos: string | null;
  pos_json: string;
  verb_class: VerbClass | null;
  transitivity: "transitive" | "intransitive" | "both" | "none" | null;
  register_note: string | null;
  classification_source_id: string | null;
  source_id: string | null;
  validation_status: ValidationStatus;
}

export interface VocabularyWrittenFormRow {
  id: number;
  vocab_id: string;
  written_form: string;
  is_primary: 0 | 1;
  info_json: string;
  priority_json: string;
  sort_order: number;
}

export interface VocabularyReadingRow {
  id: number;
  vocab_id: string;
  reading: string;
  romaji: string | null;
  is_primary: 0 | 1;
  no_kanji: 0 | 1;
  restrict_json: string;
  info_json: string;
  priority_json: string;
  sort_order: number;
}

export interface VocabularySenseRow {
  id: number;
  vocab_id: string;
  sense_index: number;
  pos_json: string;
  misc_json: string;
  field_json: string;
  dial_json: string;
  glosses_en_json: string;
  glosses_id_json: string;
  xref_json: string;
  ant_json: string;
  stagk_json: string;
  stagr_json: string;
  info_note: string | null;
  is_curriculum_sense: 0 | 1;
}

export interface VocabularyKanjiRelationRow {
  vocab_id: string;
  kanji_id: string;
  position_index: number;
  is_ateji: 0 | 1;
}

export interface GrammarPatternRow {
  id: string;
  slug: string;
  pattern: string;
  reading: string | null;
  romaji: string | null;
  jlpt_level: JlptLevel;
  category: string | null;
  short_meaning: string;
  meaning_id: string | null;
  explanation_en: string;
  explanation_id: string | null;
  nuance_notes: string | null;
  register_note: string | null;
  common_mistakes_json: string;
  related_pattern_ids_json: string;
  sort_order: number;
  classification_source_id: string | null;
  source_id: string | null;
  validation_status: ValidationStatus;
}

export interface GrammarFormationRow {
  id: number;
  grammar_id: string;
  attachment_type: string;
  structure: string;
  example_form: string | null;
  notes: string | null;
  sort_order: number;
}

export interface GrammarComparisonRow {
  id: string;
  slug: string;
  title: string;
  jlpt_level: JlptLevel;
  pattern_labels_json: string;
  grammar_ids_json: string;
  summary: string;
  core_contrast_json: string;
  decision_rules_json: string;
  examples_json: string;
  common_mistakes_json: string;
  mini_quiz_json: string;
  sort_order: number;
  source_id: string | null;
  validation_status: ValidationStatus;
}

export interface ExampleSentenceRow {
  id: string;
  entity_type: "vocab" | "kanji" | "grammar" | "kana" | "reading" | "comparison";
  entity_id: string;
  japanese_text: string;
  furigana_text: string | null;
  english_text: string;
  indonesian_text: string | null;
  tatoeba_id: number | null;
  jlpt_level: JlptLevel | null;
  is_verified: 0 | 1;
  sort_order: number;
  license_id: string | null;
  source_id: string | null;
}

// ---------------------------------------------------------------------------
// 3. Curriculum Table Rows
// ---------------------------------------------------------------------------

export interface JlptLevelRow {
  id: JlptLevel;
  rank: number;
  label: string;
  description: string;
  vocab_section_minutes: number | null;
  grammar_reading_section_minutes: number | null;
  combined_section_minutes: number | null;
  total_text_minutes: number;
  target_kanji_count: number;
  target_vocab_count: number;
  target_grammar_count: number;
}

export interface CourseRow {
  id: CourseId;
  jlpt_level: JlptLevel | null;
  title: string;
  subtitle: string;
  description: string;
  accent_hex: string;
  sort_order: number;
  estimated_hours: number | null;
  is_active: 0 | 1;
}

export interface UnitRow {
  id: string;
  course_id: CourseId;
  unit_number: number;
  slug: string;
  title: string;
  title_ja: string | null;
  description: string;
  focus_tags_json: string;
  estimated_minutes: number;
  sort_order: number;
}

export interface LessonRow {
  id: string;
  unit_id: string;
  course_id: CourseId;
  lesson_number: number;
  slug: string;
  title: string;
  lesson_type: LessonType;
  summary: string;
  content_json: string | null;
  estimated_minutes: number;
  sort_order: number;
  validation_status: ValidationStatus;
}

export interface LearningObjectiveRow {
  id: string;
  lesson_id: string | null;
  unit_id: string | null;
  code: string;
  statement: string;
  skill_domain: SkillDomain;
  sort_order: number;
}

export interface LearningTargetRow {
  id: string;
  target_type: TargetType;
  entity_id: string;
  canonical_label: string;
  primary_course_id: CourseId | null;
  jlpt_level: JlptLevel | null;
}

export interface CurriculumAssignmentRow {
  id: number;
  target_id: string;
  course_id: CourseId;
  unit_id: string | null;
  lesson_id: string | null;
  role: "core" | "review" | "reinforcement" | "optional";
  sort_order: number;
}

export interface PrerequisiteRelationRow {
  id: number;
  from_node_type: "course" | "unit" | "lesson" | "target";
  from_node_id: string;
  to_node_type: "course" | "unit" | "lesson" | "target";
  to_node_id: string;
  relation_type: "requires" | "recommended" | "builds_on";
  rationale: string | null;
}

export interface JlptClassificationRow {
  id: number;
  entity_type: "kanji" | "vocab" | "grammar" | "reading";
  entity_id: string;
  assigned_level: JlptLevel | "hist_4" | "hist_3" | "hist_2" | "hist_1";
  classification_source_id: string;
  confidence: ClassificationConfidence;
  is_primary: 0 | 1;
  notes: string | null;
}

// ---------------------------------------------------------------------------
// 4. Educational Content Table Rows
// ---------------------------------------------------------------------------

export interface ReadingPassageRow {
  id: string;
  slug: string;
  title: string;
  title_furigana: string;
  jlpt_level: JlptLevel;
  unit_id: string | null;
  text_type: ReadingTextType;
  difficulty_score: number | null;
  character_count: number;
  estimated_minutes: number;
  body_plain: string;
  body_furigana: string;
  sentences_json: string;
  translation_en: string;
  vocabulary_refs_json: string;
  grammar_refs_json: string;
  kanji_density_ratio: number | null;
  source_id: string | null;
  validation_status: ValidationStatus;
}

export interface QuestionRow {
  id: string;
  exercise_type: ExerciseType;
  jlpt_level: JlptLevel | null;
  course_id: CourseId | null;
  reading_passage_id: string | null;
  prompt: string;
  prompt_furigana: string | null;
  context_text: string | null;
  hint: string | null;
  explanation: string;
  difficulty: number;
  metadata_json: string | null;
  source_id: string | null;
  validation_status: ValidationStatus;
}

export interface QuestionOptionRow {
  id: number;
  question_id: string;
  option_key: string;
  label: string;
  label_furigana: string | null;
  is_correct: 0 | 1;
  feedback: string | null;
  sort_order: number;
}

export interface AcceptedAnswerRow {
  id: number;
  question_id: string;
  answer_text: string;
  answer_kind: "exact" | "kana_only" | "kanji" | "english" | "rearranged_order";
  is_primary: 0 | 1;
  allow_kana_swap: 0 | 1;
  notes: string | null;
}

export interface QuestionLearningTargetRow {
  question_id: string;
  target_id: string;
  weight: number;
}

// ---------------------------------------------------------------------------
// 5. Assessments Table Rows
// ---------------------------------------------------------------------------

export interface AssessmentRow {
  id: string;
  slug: string;
  course_id: CourseId;
  jlpt_level: JlptLevel | null;
  assessment_type: AssessmentType;
  title: string;
  description: string;
  total_minutes: number;
  is_official_timing: 0 | 1;
  disclaimer: string;
  validation_status: ValidationStatus;
}

export interface AssessmentSectionRow {
  id: string;
  assessment_id: string;
  section_number: number;
  title: string;
  title_ja: string | null;
  skill_group: AssessmentSkillGroup;
  duration_minutes: number;
  question_count_target: number;
  description: string | null;
  task_breakdown_json: string | null;
}

export interface AssessmentQuestionRow {
  assessment_id: string;
  section_id: string;
  question_id: string;
  sort_order: number;
  points: number;
}

// ---------------------------------------------------------------------------
// 6. Learner Database Table Rows
// ---------------------------------------------------------------------------

export interface UserRow {
  id: string;
  display_name: string;
  locale: "en" | "id" | "ja";
  created_at: string;
  updated_at: string;
}

export interface UserPreferencesRow {
  user_id: string;
  active_course_id: CourseId;
  daily_goal_minutes: number;
  daily_new_cards_limit: number;
  daily_review_limit: number;
  show_furigana: 0 | 1;
  show_romaji: 0 | 1;
  preferred_gloss_lang: "en" | "id" | "both";
  study_mode: StudyMode;
  updated_at: string;
}

export interface UserCourseProgressRow {
  user_id: string;
  course_id: CourseId;
  status: "not_started" | "in_progress" | "completed";
  started_at: string | null;
  last_studied_at: string | null;
  completed_at: string | null;
  total_study_minutes: number;
}

export interface UserLessonProgressRow {
  user_id: string;
  lesson_id: string;
  course_id: CourseId;
  status: "not_started" | "in_progress" | "completed";
  score_pct: number | null;
  attempts_count: number;
  started_at: string | null;
  completed_at: string | null;
  updated_at: string;
}

export interface UserMasteryRow {
  user_id: string;
  target_id: string;
  target_type: TargetType;
  state: MasteryState;
  exposure_count: number;
  recognition_correct: number;
  recognition_total: number;
  recall_correct: number;
  recall_total: number;
  context_correct: number;
  context_total: number;
  consecutive_correct: number;
  consecutive_incorrect: number;
  fsrs_stability: number;
  lapses: number;
  last_reviewed_at: string | null;
  updated_at: string;
}

export interface ReviewCardRow {
  id: string;
  user_id: string;
  target_id: string;
  target_type: TargetType;
  course_id: CourseId | null;
  direction: ReviewDirection;
  state: FsrsCardState;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  reps: number;
  lapses: number;
  is_suspended: 0 | 1;
  last_review: string | null;
  due: string;
  created_at: string;
}

export interface ReviewHistoryRow {
  id: number;
  user_id: string;
  card_id: string;
  target_id: string;
  rating: FsrsRating;
  state_before: FsrsCardState;
  state_after: FsrsCardState;
  stability_before: number;
  stability_after: number;
  difficulty_before: number;
  difficulty_after: number;
  elapsed_days: number;
  scheduled_days: number;
  response_time_ms: number | null;
  reviewed_at: string;
}

export interface MistakeRecordRow {
  id: string;
  user_id: string;
  target_id: string | null;
  target_type: TargetType | null;
  question_id: string | null;
  exercise_type: ExerciseType | null;
  course_id: CourseId | null;
  category: MistakeCategory;
  user_response: string;
  expected_response: string;
  hint_shown: string | null;
  occurrence_count: number;
  resolved: 0 | 1;
  first_seen_at: string;
  last_seen_at: string;
}

export interface BookmarkRow {
  id: number;
  user_id: string;
  entity_type: TargetType | "lesson";
  entity_id: string;
  note: string | null;
  created_at: string;
}

export interface StudySessionRow {
  id: string;
  user_id: string;
  course_id: CourseId | null;
  study_mode: StudyMode;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number;
  items_reviewed: number;
  items_correct: number;
  summary_json: string | null;
}

export interface AssessmentAttemptRow {
  id: string;
  user_id: string;
  assessment_id: string;
  course_id: CourseId;
  status: "in_progress" | "submitted" | "abandoned";
  started_at: string;
  submitted_at: string | null;
  elapsed_seconds: number;
  current_section_number: number;
}

export interface UserAnswerRow {
  id: number;
  attempt_id: string;
  question_id: string;
  section_id: string | null;
  submitted_answer: string;
  is_correct: 0 | 1;
  score: number;
  max_score: number;
  response_time_ms: number | null;
  feedback: string | null;
  answered_at: string;
}

export interface AssessmentResultRow {
  attempt_id: string;
  user_id: string;
  assessment_id: string;
  total_correct: number;
  total_questions: number;
  accuracy_pct: number;
  section_scores_json: string;
  weak_targets_json: string;
  readiness_band: ReadinessBand;
  disclaimer: string;
  computed_at: string;
}

export interface ReadinessReportRow {
  id: string;
  user_id: string;
  course_id: CourseId;
  coverage_pct: number;
  mastered_pct: number;
  retention_pct: number;
  recent_mock_accuracy_pct: number | null;
  weak_areas_json: string;
  recommendations_json: string;
  disclaimer: string;
  generated_at: string;
}

// ---------------------------------------------------------------------------
// 7. API DTOs (Hydrated JSON Shapes)
// ---------------------------------------------------------------------------

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface VocabularySummaryDTO {
  id: string;
  jmdictId: number | null;
  isSyntheticId: boolean;
  headword: string;
  primaryReading: string;
  romaji: string | null;
  primaryGlossEn: string;
  primaryGlossId: string | null;
  jlptLevel: JlptLevel | null;
  isJlptCore: boolean;
  isCommon: boolean;
  pos: string[];
  verbClass: VerbClass | null;
}

export interface VocabularySenseDTO {
  senseIndex: number;
  pos: string[];
  misc: string[];
  field: string[];
  dial: string[];
  glossesEn: string[];
  glossesId: string[];
  xref: string[];
  ant: string[];
  stagk: string[];
  stagr: string[];
  infoNote: string | null;
  isCurriculumSense: boolean;
}

export interface ExampleSentenceDTO {
  id: string;
  japaneseText: string;
  furiganaText: string | null;
  englishText: string;
  indonesianText: string | null;
  tatoebaId: number | null;
  jlptLevel: JlptLevel | null;
  sourceId: string | null;
}

export interface VocabularyDetailDTO extends VocabularySummaryDTO {
  writtenForms: Array<{
    writtenForm: string;
    isPrimary: boolean;
    info: string[];
    priority: string[];
  }>;
  readings: Array<{
    reading: string;
    romaji: string | null;
    isPrimary: boolean;
    noKanji: boolean;
    restrict: string[];
    info: string[];
    priority: string[];
  }>;
  senses: VocabularySenseDTO[];
  kanji: Array<{
    id: string;
    character: string;
    primaryMeaningEn: string | null;
    jlptLevel: JlptLevel | null;
  }>;
  examples: ExampleSentenceDTO[];
  transitivity: "transitive" | "intransitive" | "both" | "none" | null;
  registerNote: string | null;
  validationStatus: ValidationStatus;
}

export interface KanjiSummaryDTO {
  id: string;
  character: string;
  unicodeHex: string;
  jlptLevel: JlptLevel | null;
  historicalJlpt4Level: HistoricalJlpt4Level | null;
  isSupplementary: boolean;
  strokeCount: number;
  grade: number | null;
  frequencyRank: number | null;
  primaryOnReading: string | null;
  primaryKunReading: string | null;
  primaryMeaningEn: string | null;
  meaningId: string | null;
}

export interface KanjiStrokeAssetDTO {
  assetKey: string;
  character: string;
  unicodeHex: string;
  strokeCount: number;
  viewBox: string;
  strokes: StrokePath[];
  sanitizedSvg: string;
  componentTree: ComponentTreeNode | null;
  licenseId: string;
}

export interface KanjiDetailDTO extends KanjiSummaryDTO {
  classicalRadicalNumber: number | null;
  classicalRadicalChar: string | null;
  mnemonicHint: string | null;
  readings: Array<{
    type: KanjiReadingType;
    reading: string;
    romaji: string | null;
    isPrimary: boolean;
    isCommon: boolean;
  }>;
  meanings: Array<{
    language: string;
    meaning: string;
    isPrimary: boolean;
  }>;
  components: Array<{
    componentChar: string;
    radicalId: string | null;
    componentKind: ComponentKind;
    isFormalRadical: boolean;
    isPrimaryRadical: boolean;
    position: string | null;
    kanjivgElement: string | null;
  }>;
  strokeAsset: KanjiStrokeAssetDTO | null;
  relatedVocab: VocabularySummaryDTO[];
  examples: ExampleSentenceDTO[];
  validationStatus: ValidationStatus;
}

export interface GrammarSummaryDTO {
  id: string;
  slug: string;
  pattern: string;
  reading: string | null;
  romaji: string | null;
  jlptLevel: JlptLevel;
  category: string | null;
  shortMeaning: string;
  meaningId: string | null;
}

export interface GrammarDetailDTO extends GrammarSummaryDTO {
  explanationEn: string;
  explanationId: string | null;
  nuanceNotes: string | null;
  registerNote: string | null;
  formations: Array<{
    attachmentType: string;
    structure: string;
    exampleForm: string | null;
    notes: string | null;
  }>;
  commonMistakes: string[];
  relatedPatternIds: string[];
  examples: ExampleSentenceDTO[];
  validationStatus: ValidationStatus;
}

export interface CourseOverviewDTO {
  id: CourseId;
  jlptLevel: JlptLevel | null;
  title: string;
  subtitle: string;
  description: string;
  accentHex: string;
  estimatedHours: number | null;
  unitCount: number;
  lessonCount: number;
  kanjiCount: number;
  vocabCount: number;
  grammarCount: number;
  readingCount: number;
}

export interface DatasetProvenanceDTO {
  sources: Array<{
    id: string;
    name: string;
    shortName: string;
    homepageUrl: string | null;
    description: string;
    licenseSpdx: string;
    licenseName: string;
    licenseUrl: string;
    shareAlike: boolean;
    attributionText: string;
    latestVersion: string | null;
    commitHash: string | null;
    releaseDate: string | null;
    recordCount: number | null;
  }>;
  totals: {
    kana: number;
    radicals: number;
    kanji: number;
    strokeAssets: number;
    vocabulary: number;
    vocabularyJlptCore: number;
    grammar: number;
    grammarComparisons: number;
    readingPassages: number;
    examples: number;
  };
}
