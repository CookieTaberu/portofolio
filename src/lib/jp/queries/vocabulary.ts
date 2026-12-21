/**
 * Vocabulary queries, JMdict sense hydration, 16-form conjugations,
 * and fast lookup callback for `analyzeJapaneseText`.
 */

import { getCanonicalDb } from "../db/sqlite";
import type {
  ExampleSentenceRow,
  JlptLevel,
  KanjiEntryRow,
  ValidationStatus,
  VerbClass,
  VocabularyEntryRow,
  VocabularyReadingRow,
  VocabularySenseRow,
  VocabularyWrittenFormRow,
} from "../db/types";
import type { ConjugatedForm, VocabMatch } from "../engine";
import {
  INDONESIAN_GLOSSES_AVAILABLE,
  buildFtsPrefixQuery,
  clampInt,
  describePos,
  escapeLike,
  getCumulativeLevels,
  normalizeCourseId,
  normalizeJlptLevel,
  parseJsonArray,
  safeConjugate,
  sqlPlaceholders,
  COURSE_TO_LEVEL,
} from "./shared";

export interface VocabularySummaryDto {
  id: string;
  jmdictId: number | null;
  openjlptId: string | null;
  isSyntheticId: boolean;
  headword: string;
  primaryReading: string;
  romaji: string | null;
  primaryGlossEn: string;
  /** Always null while JMdict 2025-03-29 provides 0 Indonesian glosses. */
  primaryGlossId: string | null;
  jlptLevel: JlptLevel | null;
  isJlptCore: boolean;
  isCuratedJlpt: boolean;
  isCommon: boolean;
  priorityScore: number;
  primaryPos: string | null;
  pos: string[];
  verbClass: VerbClass | null;
  transitivity: string | null;
  validationStatus: ValidationStatus;
}

export interface VocabularySenseDto {
  senseIndex: number;
  pos: string[];
  posDescriptions: string[];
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

export interface VocabularyDetailDto extends VocabularySummaryDto {
  registerNote: string | null;
  classificationSourceId: string | null;
  indonesianGlossesAvailable: boolean;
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
  senses: VocabularySenseDto[];
  posDescriptions: string[];
  conjugations: ConjugatedForm[];
  linkedKanji: Array<{
    id: string;
    character: string;
    jlptLevel: JlptLevel | null;
    primaryMeaningEn: string | null;
    primaryOnReading: string | null;
    primaryKunReading: string | null;
    strokeCount: number;
    hasStrokeData: boolean;
    isAteji: boolean;
  }>;
  examples: Array<{
    id: string;
    japaneseText: string;
    furiganaText: string | null;
    englishText: string;
    indonesianText: string | null;
    tatoebaId: number | null;
    jlptLevel: JlptLevel | null;
  }>;
  masteryTarget: {
    targetId: string;
    primaryCourseId: string | null;
    jlptLevel: JlptLevel | null;
    assignments: Array<{
      courseId: string;
      unitId: string | null;
      lessonId: string | null;
      role: string;
    }>;
  } | null;
}

function mapVocabSummary(r: VocabularyEntryRow): VocabularySummaryDto {
  const pos = parseJsonArray<string>(r.pos_json);
  return {
    id: r.id,
    jmdictId: r.jmdict_id,
    openjlptId: r.openjlpt_id,
    isSyntheticId: r.is_synthetic_id === 1,
    headword: r.headword,
    primaryReading: r.primary_reading,
    romaji: r.romaji,
    primaryGlossEn: r.primary_gloss_en,
    primaryGlossId: r.primary_gloss_id,
    jlptLevel: r.jlpt_level,
    isJlptCore: r.is_jlpt_core === 1,
    isCuratedJlpt: r.is_jlpt_core === 1,
    isCommon: r.is_common === 1,
    priorityScore: r.priority_score,
    primaryPos: r.primary_pos,
    pos,
    verbClass: r.verb_class,
    transitivity: r.transitivity,
    validationStatus: r.validation_status,
  };
}

export function listVocabulary(params?: {
  level?: string | null;
  courseId?: string | null;
  mode?: string | null;
  q?: string | null;
  pos?: string | null;
  commonOnly?: boolean;
  curatedOnly?: boolean;
  limit?: string | number | null;
  offset?: string | number | null;
}): {
  items: VocabularySummaryDto[];
  total: number;
  limit: number;
  offset: number;
  indonesianGlossesAvailable: boolean;
} {
  const db = getCanonicalDb();
  const limit = clampInt(params?.limit, 1, 100, 40);
  const offset = clampInt(params?.offset, 0, 250000, 0);
  const mode = params?.mode === "cumulative" ? "cumulative" : "current";

  let level = normalizeJlptLevel(params?.level);
  if (!level && params?.courseId) {
    const cid = normalizeCourseId(params.courseId);
    if (cid) level = COURSE_TO_LEVEL[cid];
  }

  const clauses: string[] = [];
  const args: Array<string | number> = [];
  let useFts = false;
  let ftsQuery: string | null = null;

  if (level) {
    if (mode === "cumulative") {
      const levels = getCumulativeLevels(level);
      clauses.push(`v.jlpt_level IN (${sqlPlaceholders(levels.length)})`);
      args.push(...levels);
    } else {
      clauses.push(`v.jlpt_level = ?`);
      args.push(level);
    }
    if (params?.curatedOnly !== false) {
      clauses.push(`v.is_jlpt_core = 1`);
    }
  } else if (params?.curatedOnly) {
    clauses.push(`v.is_jlpt_core = 1`);
  }

  if (params?.commonOnly) {
    clauses.push(`v.is_common = 1`);
  }

  const pos = params?.pos?.trim();
  if (pos && pos !== "all") {
    const likePos = `%"${escapeLike(pos)}"%`;
    clauses.push(`(v.primary_pos = ? OR v.pos_json LIKE ? ESCAPE '\\')`);
    args.push(pos, likePos);
  }

  const q = params?.q?.trim() || "";
  if (q) {
    ftsQuery = buildFtsPrefixQuery(q);
    if (ftsQuery) {
      useFts = true;
    } else {
      const like = `%${escapeLike(q)}%`;
      clauses.push(
        `(v.headword LIKE ? ESCAPE '\\' OR v.primary_reading LIKE ? ESCAPE '\\' OR v.primary_gloss_en LIKE ? ESCAPE '\\')`
      );
      args.push(like, like, like);
    }
  }

  const where = clauses.length > 0 ? `AND ${clauses.join(" AND ")}` : "";
  const wherePlain = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";

  let rows: VocabularyEntryRow[] = [];
  let total = 0;

  if (useFts && ftsQuery) {
    try {
      const countRow = db
        .prepare(
          `SELECT COUNT(*) AS c
           FROM vocabulary_fts f
           JOIN vocabulary_entries v ON v.rowid = f.rowid
           WHERE vocabulary_fts MATCH ? ${where}`
        )
        .get(ftsQuery, ...args) as { c: number };
      total = countRow.c;

      rows = db
        .prepare(
          `SELECT v.*
           FROM vocabulary_fts f
           JOIN vocabulary_entries v ON v.rowid = f.rowid
           WHERE vocabulary_fts MATCH ? ${where}
           ORDER BY
             CASE WHEN v.headword = ? OR v.primary_reading = ? THEN 0 ELSE 1 END,
             v.is_jlpt_core DESC,
             v.is_common DESC,
             v.priority_score DESC,
             v.id ASC
           LIMIT ? OFFSET ?`
        )
        .all(ftsQuery, ...args, q, q, limit, offset) as unknown as VocabularyEntryRow[];
    } catch {
      useFts = false;
    }
  }

  if (!useFts) {
    const countRow = db
      .prepare(`SELECT COUNT(*) AS c FROM vocabulary_entries v ${wherePlain}`)
      .get(...args) as { c: number };
    total = countRow.c;

    rows = db
      .prepare(
        `SELECT v.*
         FROM vocabulary_entries v
         ${wherePlain}
         ORDER BY
           v.is_jlpt_core DESC,
           CASE v.jlpt_level WHEN 'N5' THEN 1 WHEN 'N4' THEN 2 WHEN 'N3' THEN 3 WHEN 'N2' THEN 4 WHEN 'N1' THEN 5 ELSE 6 END,
           v.is_common DESC,
           v.priority_score DESC,
           v.headword ASC
         LIMIT ? OFFSET ?`
      )
      .all(...args, limit, offset) as unknown as VocabularyEntryRow[];
  }

  return {
    items: rows.map(mapVocabSummary),
    total,
    limit,
    offset,
    indonesianGlossesAvailable: INDONESIAN_GLOSSES_AVAILABLE,
  };
}

export function getVocabularyDetail(idOrJmdictId: string): VocabularyDetailDto | null {
  const db = getCanonicalDb();
  const key = idOrJmdictId.trim();
  if (!key) return null;

  let row: VocabularyEntryRow | undefined;
  if (/^\d+$/.test(key)) {
    const jmNum = Number.parseInt(key, 10);
    row = db
      .prepare(`SELECT * FROM vocabulary_entries WHERE jmdict_id = ? OR id = ? OR openjlpt_id = ? LIMIT 1`)
      .get(jmNum, key, key) as unknown as VocabularyEntryRow | undefined;
  } else {
    row = db
      .prepare(`SELECT * FROM vocabulary_entries WHERE id = ? OR openjlpt_id = ? LIMIT 1`)
      .get(key, key) as unknown as VocabularyEntryRow | undefined;
  }

  if (!row) return null;

  const writtenForms = (
    db
      .prepare(
        `SELECT * FROM vocabulary_written_forms WHERE vocab_id = ? ORDER BY is_primary DESC, sort_order ASC`
      )
      .all(row.id) as unknown as VocabularyWrittenFormRow[]
  ).map((w) => ({
    writtenForm: w.written_form,
    isPrimary: w.is_primary === 1,
    info: parseJsonArray<string>(w.info_json),
    priority: parseJsonArray<string>(w.priority_json),
  }));

  const readings = (
    db
      .prepare(
        `SELECT * FROM vocabulary_readings WHERE vocab_id = ? ORDER BY is_primary DESC, sort_order ASC`
      )
      .all(row.id) as unknown as VocabularyReadingRow[]
  ).map((r) => ({
    reading: r.reading,
    romaji: r.romaji,
    isPrimary: r.is_primary === 1,
    noKanji: r.no_kanji === 1,
    restrict: parseJsonArray<string>(r.restrict_json),
    info: parseJsonArray<string>(r.info_json),
    priority: parseJsonArray<string>(r.priority_json),
  }));

  const senses: VocabularySenseDto[] = (
    db
      .prepare(`SELECT * FROM vocabulary_senses WHERE vocab_id = ? ORDER BY sense_index ASC`)
      .all(row.id) as unknown as VocabularySenseRow[]
  ).map((s) => {
    const pos = parseJsonArray<string>(s.pos_json);
    return {
      senseIndex: s.sense_index,
      pos,
      posDescriptions: pos.map(describePos),
      misc: parseJsonArray<string>(s.misc_json),
      field: parseJsonArray<string>(s.field_json),
      dial: parseJsonArray<string>(s.dial_json),
      glossesEn: parseJsonArray<string>(s.glosses_en_json),
      // Honest empty array when JMdict has no Indonesian glosses
      glossesId: parseJsonArray<string>(s.glosses_id_json),
      xref: parseJsonArray<string>(s.xref_json),
      ant: parseJsonArray<string>(s.ant_json),
      stagk: parseJsonArray<string>(s.stagk_json),
      stagr: parseJsonArray<string>(s.stagr_json),
      infoNote: s.info_note,
      isCurriculumSense: s.is_curriculum_sense === 1,
    };
  });

  const conjugations = safeConjugate(row.headword, row.primary_reading, row.verb_class);

  const linkedKanjiRows = db
    .prepare(
      `SELECT k.*, vkr.is_ateji, vkr.position_index,
              CASE WHEN EXISTS (SELECT 1 FROM kanji_stroke_assets sa WHERE sa.character = k.character) THEN 1 ELSE 0 END AS has_stroke
       FROM vocabulary_kanji_relations vkr
       JOIN kanji_entries k ON k.id = vkr.kanji_id
       WHERE vkr.vocab_id = ?
       ORDER BY vkr.position_index ASC`
    )
    .all(row.id) as unknown as Array<
    KanjiEntryRow & { is_ateji: 0 | 1; has_stroke: number }
  >;

  const seenKanji = new Set<string>();
  const linkedKanji: VocabularyDetailDto["linkedKanji"] = [];
  for (const k of linkedKanjiRows) {
    if (seenKanji.has(k.character)) continue;
    seenKanji.add(k.character);
    linkedKanji.push({
      id: k.id,
      character: k.character,
      jlptLevel: k.jlpt_level,
      primaryMeaningEn: k.primary_meaning_en,
      primaryOnReading: k.primary_on_reading,
      primaryKunReading: k.primary_kun_reading,
      strokeCount: k.stroke_count,
      hasStrokeData: k.has_stroke > 0,
      isAteji: k.is_ateji === 1,
    });
  }

  const examples = (
    db
      .prepare(
        `SELECT * FROM example_sentences
         WHERE entity_type = 'vocab' AND entity_id = ?
         ORDER BY sort_order ASC, id ASC`
      )
      .all(row.id) as unknown as ExampleSentenceRow[]
  ).map((e) => ({
    id: e.id,
    japaneseText: e.japanese_text,
    furiganaText: e.furigana_text,
    englishText: e.english_text,
    indonesianText: e.indonesian_text,
    tatoebaId: e.tatoeba_id,
    jlptLevel: e.jlpt_level,
  }));

  const targetRow = db
    .prepare(
      `SELECT id, primary_course_id, jlpt_level FROM learning_targets WHERE target_type = 'vocab' AND entity_id = ? LIMIT 1`
    )
    .get(row.id) as
    | { id: string; primary_course_id: string | null; jlpt_level: JlptLevel | null }
    | undefined;

  let masteryTarget: VocabularyDetailDto["masteryTarget"] = null;
  if (targetRow) {
    const assignments = db
      .prepare(
        `SELECT course_id, unit_id, lesson_id, role FROM curriculum_assignments WHERE target_id = ? ORDER BY sort_order ASC`
      )
      .all(targetRow.id) as Array<{
      course_id: string;
      unit_id: string | null;
      lesson_id: string | null;
      role: string;
    }>;
    masteryTarget = {
      targetId: targetRow.id,
      primaryCourseId: targetRow.primary_course_id,
      jlptLevel: targetRow.jlpt_level,
      assignments: assignments.map((a) => ({
        courseId: a.course_id,
        unitId: a.unit_id,
        lessonId: a.lesson_id,
        role: a.role,
      })),
    };
  }

  const summary = mapVocabSummary(row);
  return {
    ...summary,
    registerNote: row.register_note,
    classificationSourceId: row.classification_source_id,
    indonesianGlossesAvailable: INDONESIAN_GLOSSES_AVAILABLE,
    writtenForms,
    readings,
    senses,
    posDescriptions: summary.pos.map(describePos),
    conjugations,
    linkedKanji,
    examples,
    masteryTarget,
  };
}

/**
 * Create a cached lookup function for `analyzeJapaneseText` backed by live SQLite.
 */
export function createAnalyzerVocabLookup(): (surface: string) => VocabMatch | null {
  const db = getCanonicalDb();
  const cache = new Map<string, VocabMatch | null>();

  const exactHeadwordStmt = db.prepare(
    `SELECT id, headword, primary_reading, pos_json, jlpt_level, primary_gloss_en
     FROM vocabulary_entries
     WHERE headword = ?
     ORDER BY is_jlpt_core DESC, is_common DESC, priority_score DESC
     LIMIT 1`
  );
  const altWrittenStmt = db.prepare(
    `SELECT v.id, v.headword, v.primary_reading, v.pos_json, v.jlpt_level, v.primary_gloss_en
     FROM vocabulary_written_forms wf
     JOIN vocabulary_entries v ON v.id = wf.vocab_id
     WHERE wf.written_form = ?
     ORDER BY v.is_jlpt_core DESC, v.is_common DESC, v.priority_score DESC
     LIMIT 1`
  );
  const exactReadingStmt = db.prepare(
    `SELECT id, headword, primary_reading, pos_json, jlpt_level, primary_gloss_en
     FROM vocabulary_entries
     WHERE primary_reading = ?
     ORDER BY is_jlpt_core DESC, is_common DESC, priority_score DESC
     LIMIT 1`
  );

  return (surface: string): VocabMatch | null => {
    const key = surface.trim();
    if (!key) return null;
    if (cache.has(key)) return cache.get(key) ?? null;

    let row = exactHeadwordStmt.get(key) as
      | {
          id: string;
          headword: string;
          primary_reading: string;
          pos_json: string;
          jlpt_level: JlptLevel | null;
          primary_gloss_en: string;
        }
      | undefined;

    if (!row) {
      row = altWrittenStmt.get(key) as typeof row;
    }
    if (!row) {
      row = exactReadingStmt.get(key) as typeof row;
    }

    const match: VocabMatch | null = row
      ? {
          id: row.id,
          lemma: row.headword,
          reading: row.primary_reading,
          pos: parseJsonArray<string>(row.pos_json),
          jlptLevel: row.jlpt_level,
          glossEn: row.primary_gloss_en,
        }
      : null;

    cache.set(key, match);
    return match;
  };
}

export function createAnalyzerKanjiLookup() {
  const db = getCanonicalDb();
  const cache = new Map<
    string,
    {
      id: string;
      character: string;
      jlptLevel: JlptLevel | null;
      meanings: string[];
      onyomi: string[];
      kunyomi: string[];
      strokeCount: number;
    } | null
  >();

  const kanjiStmt = db.prepare(
    `SELECT id, character, jlpt_level, primary_meaning_en, primary_on_reading, primary_kun_reading, stroke_count
     FROM kanji_entries
     WHERE character = ?
     LIMIT 1`
  );

  return (char: string) => {
    if (cache.has(char)) return cache.get(char) ?? null;
    const row = kanjiStmt.get(char) as
      | {
          id: string;
          character: string;
          jlpt_level: JlptLevel | null;
          primary_meaning_en: string | null;
          primary_on_reading: string | null;
          primary_kun_reading: string | null;
          stroke_count: number;
        }
      | undefined;

    const match = row
      ? {
          id: row.id,
          character: row.character,
          jlptLevel: row.jlpt_level,
          meanings: row.primary_meaning_en ? [row.primary_meaning_en] : [],
          onyomi: row.primary_on_reading ? [row.primary_on_reading] : [],
          kunyomi: row.primary_kun_reading ? [row.primary_kun_reading] : [],
          strokeCount: row.stroke_count,
        }
      : null;

    cache.set(char, match);
    return match;
  };
}
