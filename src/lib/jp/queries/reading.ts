/**
 * Graded reading passage queries.
 */

import { getCanonicalDb } from "../db/sqlite";
import type {
  JlptLevel,
  QuestionOptionRow,
  QuestionRow,
  ReadingPassageRow,
  ReadingTextType,
  ValidationStatus,
} from "../db/types";
import { normalizeJlptLevel, parseJsonArray } from "./shared";

export interface ReadingSentenceDto {
  index: number;
  japanese: string;
  furigana: string;
  english: string;
  grammarNote?: string;
}

export interface ReadingVocabRefDto {
  word: string;
  reading?: string;
  meaning?: string;
  vocabId?: string | null;
  jlptLevel?: JlptLevel | null;
}

export interface ReadingSummaryDto {
  id: string;
  slug: string;
  title: string;
  titleFurigana: string;
  jlptLevel: JlptLevel;
  unitId: string | null;
  textType: ReadingTextType;
  difficultyScore: number | null;
  characterCount: number;
  estimatedMinutes: number;
  kanjiDensityRatio: number | null;
  questionCount: number;
  validationStatus: ValidationStatus;
}

export interface ReadingQuestionDto {
  id: string;
  exerciseType: string;
  jlptLevel: JlptLevel | null;
  prompt: string;
  promptFurigana: string | null;
  contextText: string | null;
  hint: string | null;
  explanation: string;
  difficulty: number;
  options: Array<{
    key: string;
    label: string;
    labelFurigana: string | null;
    isCorrect: boolean;
    feedback: string | null;
  }>;
  correctOptionKey: string | null;
}

export interface ReadingDetailDto extends ReadingSummaryDto {
  bodyPlain: string;
  bodyFurigana: string;
  translationEn: string;
  sentences: ReadingSentenceDto[];
  vocabularyRefs: ReadingVocabRefDto[];
  grammarRefs: string[];
  questions: ReadingQuestionDto[];
}

export function listReadingPassages(params?: {
  level?: string | null;
  textType?: string | null;
  unitId?: string | null;
}): { items: ReadingSummaryDto[]; total: number } {
  const db = getCanonicalDb();
  const clauses: string[] = [];
  const args: Array<string> = [];

  const level = normalizeJlptLevel(params?.level);
  if (level) {
    clauses.push("rp.jlpt_level = ?");
    args.push(level);
  }
  if (params?.textType) {
    clauses.push("rp.text_type = ?");
    args.push(params.textType.trim().toLowerCase());
  }
  if (params?.unitId) {
    clauses.push("rp.unit_id = ?");
    args.push(params.unitId.trim());
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";

  const rows = db
    .prepare(
      `SELECT rp.*,
              (SELECT COUNT(*) FROM questions q WHERE q.reading_passage_id = rp.id) AS question_count
       FROM reading_passages rp
       ${where}
       ORDER BY
         CASE rp.jlpt_level WHEN 'N5' THEN 1 WHEN 'N4' THEN 2 WHEN 'N3' THEN 3 WHEN 'N2' THEN 4 WHEN 'N1' THEN 5 END,
         rp.slug ASC`
    )
    .all(...args) as unknown as Array<ReadingPassageRow & { question_count: number }>;

  const items: ReadingSummaryDto[] = rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    titleFurigana: r.title_furigana,
    jlptLevel: r.jlpt_level,
    unitId: r.unit_id,
    textType: r.text_type,
    difficultyScore: r.difficulty_score,
    characterCount: r.character_count,
    estimatedMinutes: r.estimated_minutes,
    kanjiDensityRatio: r.kanji_density_ratio,
    questionCount: r.question_count ?? 0,
    validationStatus: r.validation_status,
  }));

  return { items, total: items.length };
}

export function getReadingPassageDetail(slugOrId: string): ReadingDetailDto | null {
  const db = getCanonicalDb();
  const key = slugOrId.trim();
  if (!key) return null;

  const row = db
    .prepare(`SELECT * FROM reading_passages WHERE slug = ? OR id = ? LIMIT 1`)
    .get(key, key) as unknown as ReadingPassageRow | undefined;

  if (!row) return null;

  const sentences = parseJsonArray<ReadingSentenceDto>(row.sentences_json);
  const rawVocabRefs = parseJsonArray<ReadingVocabRefDto | string>(row.vocabulary_refs_json);
  const grammarRefs = parseJsonArray<string>(row.grammar_refs_json);

  // Hydrate vocab refs with canonical DB ids when exact headword matches exist
  const vocabLookupStmt = db.prepare(
    `SELECT id, jlpt_level FROM vocabulary_entries
     WHERE headword = ?
     ORDER BY is_jlpt_core DESC, is_common DESC, priority_score DESC
     LIMIT 1`
  );

  const vocabularyRefs: ReadingVocabRefDto[] = rawVocabRefs.map((ref) => {
    if (typeof ref === "string") {
      const hit = vocabLookupStmt.get(ref) as { id: string; jlpt_level: JlptLevel | null } | undefined;
      return {
        word: ref,
        vocabId: hit?.id ?? null,
        jlptLevel: hit?.jlpt_level ?? null,
      };
    }
    const hit = ref.word
      ? (vocabLookupStmt.get(ref.word) as { id: string; jlpt_level: JlptLevel | null } | undefined)
      : undefined;
    return {
      word: ref.word,
      reading: ref.reading,
      meaning: ref.meaning,
      vocabId: hit?.id ?? null,
      jlptLevel: hit?.jlpt_level ?? null,
    };
  });

  const qRows = db
    .prepare(
      `SELECT * FROM questions
       WHERE reading_passage_id = ?
       ORDER BY id ASC`
    )
    .all(row.id) as unknown as QuestionRow[];

  const optStmt = db.prepare(
    `SELECT * FROM question_options
     WHERE question_id = ?
     ORDER BY sort_order ASC, option_key ASC`
  );

  const questions: ReadingQuestionDto[] = qRows.map((q) => {
    const opts = optStmt.all(q.id) as unknown as QuestionOptionRow[];
    const mappedOpts = opts.map((o) => ({
      key: o.option_key,
      label: o.label,
      labelFurigana: o.label_furigana,
      isCorrect: o.is_correct === 1,
      feedback: o.feedback,
    }));
    const correctOpt = mappedOpts.find((o) => o.isCorrect);
    return {
      id: q.id,
      exerciseType: q.exercise_type,
      jlptLevel: q.jlpt_level,
      prompt: q.prompt,
      promptFurigana: q.prompt_furigana,
      contextText: q.context_text,
      hint: q.hint,
      explanation: q.explanation,
      difficulty: q.difficulty,
      options: mappedOpts,
      correctOptionKey: correctOpt?.key ?? null,
    };
  });

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    titleFurigana: row.title_furigana,
    jlptLevel: row.jlpt_level,
    unitId: row.unit_id,
    textType: row.text_type,
    difficultyScore: row.difficulty_score,
    characterCount: row.character_count,
    estimatedMinutes: row.estimated_minutes,
    kanjiDensityRatio: row.kanji_density_ratio,
    questionCount: questions.length,
    validationStatus: row.validation_status,
    bodyPlain: row.body_plain,
    bodyFurigana: row.body_furigana,
    translationEn: row.translation_en,
    sentences,
    vocabularyRefs,
    grammarRefs,
    questions,
  };
}
