/**
 * Kanji dictionary, curriculum kanji, component, and KanjiVG stroke queries.
 */

import { getCanonicalDb, renderSvgFromStrokes } from "../db/sqlite";
import type {
  ComponentTreeNode,
  HistoricalJlpt4Level,
  JlptLevel,
  KanjiComponentRow,
  KanjiEntryRow,
  KanjiMeaningRow,
  KanjiReadingRow,
  KanjiStrokeAssetRow,
  RadicalRow,
  StrokePath,
  ValidationStatus,
} from "../db/types";
import {
  buildFtsPrefixQuery,
  clampInt,
  escapeLike,
  isSingleCharCjk,
  normalizeJlptLevel,
  parseJsonArray,
  parseJsonObject,
  parseOptionalInt,
  sqlPlaceholders,
} from "./shared";

export interface KanjiSummaryDto {
  id: string;
  character: string;
  unicodeHex: string;
  jlptLevel: JlptLevel | null;
  /** Isolated legacy pre-2010 4-level KANJIDIC2 field. NEVER conflated with modern jlptLevel. */
  historicalJlpt4Level: HistoricalJlpt4Level | null;
  isCuratedJlpt: boolean;
  isSupplementary: boolean;
  strokeCount: number;
  grade: number | null;
  frequencyRank: number | null;
  classicalRadicalNumber: number | null;
  classicalRadicalChar: string | null;
  primaryOnReading: string | null;
  primaryKunReading: string | null;
  primaryMeaningEn: string | null;
  hasStrokeData: boolean;
  validationStatus: ValidationStatus;
}

export interface StrokeAssetResponse {
  available: true;
  character: string;
  assetKey: string;
  entityType: string;
  strokeCount: number;
  viewBox: string;
  strokes: StrokePath[];
  components: Array<{
    componentChar: string;
    radicalId: string | null;
    componentKind: string;
    isFormalRadical: boolean;
    isPrimaryRadical: boolean;
    position: string | null;
    kanjivgElement: string | null;
    strokeIndices: number[];
    depth: number;
  }>;
  componentTree: ComponentTreeNode | null;
  svg: string;
}

export interface StrokeAssetUnavailableResponse {
  available: false;
  character: string;
  reason: string;
}

export interface KanjiDetailDto extends KanjiSummaryDto {
  meaningId: string | null;
  codepoints: Record<string, string> | null;
  dictRefs: Record<string, string> | null;
  mnemonicHint: string | null;
  classificationSourceId: string | null;
  classificationNote: string;
  readings: {
    on: Array<{ reading: string; romaji: string | null; isPrimary: boolean; isCommon: boolean }>;
    kun: Array<{
      reading: string;
      romaji: string | null;
      okuriganaStem: string | null;
      isPrimary: boolean;
      isCommon: boolean;
    }>;
    nanori: Array<{ reading: string; romaji: string | null }>;
  };
  meanings: Array<{ language: string; meaning: string; isPrimary: boolean }>;
  radical: {
    id: string;
    number: number | null;
    character: string;
    nameJa: string;
    nameEn: string;
    meaning: string;
    strokeCount: number;
    positionCategory: string | null;
    mnemonicHint: string | null;
  } | null;
  strokeData: StrokeAssetResponse | StrokeAssetUnavailableResponse;
  components: StrokeAssetResponse["components"];
  linkedVocabulary: Array<{
    id: string;
    jmdictId: number | null;
    headword: string;
    primaryReading: string;
    primaryGlossEn: string;
    jlptLevel: JlptLevel | null;
    isJlptCore: boolean;
    isCommon: boolean;
    isAteji: boolean;
  }>;
  similarKanji: {
    sameRadical: KanjiSummaryDto[];
    sameStrokeCount: KanjiSummaryDto[];
  };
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

function mapKanjiSummary(r: KanjiEntryRow & { has_stroke?: number }): KanjiSummaryDto {
  return {
    id: r.id,
    character: r.character,
    unicodeHex: r.unicode_hex,
    jlptLevel: r.jlpt_level,
    historicalJlpt4Level: r.historical_jlpt_4level,
    isCuratedJlpt: r.jlpt_level !== null,
    isSupplementary: r.is_supplementary === 1,
    strokeCount: r.stroke_count,
    grade: r.grade,
    frequencyRank: r.frequency_rank,
    classicalRadicalNumber: r.classical_radical_number,
    classicalRadicalChar: r.classical_radical_char,
    primaryOnReading: r.primary_on_reading,
    primaryKunReading: r.primary_kun_reading,
    primaryMeaningEn: r.primary_meaning_en,
    hasStrokeData: (r.has_stroke ?? 0) > 0,
    validationStatus: r.validation_status,
  };
}

export function getStrokeAsset(
  char: string,
  opts?: { showNumbers?: boolean; strokeColor?: string; strokeWidth?: number }
): StrokeAssetResponse | StrokeAssetUnavailableResponse {
  const db = getCanonicalDb();
  const normalized = char.normalize("NFC").trim();
  const firstChar = Array.from(normalized)[0] ?? "";
  if (!firstChar) {
    return {
      available: false,
      character: char,
      reason: "No valid character provided.",
    };
  }

  const asset = db
    .prepare(
      `SELECT * FROM kanji_stroke_assets
       WHERE character = ?
       ORDER BY
         CASE entity_type WHEN 'kanji' THEN 1 WHEN 'hiragana' THEN 2 WHEN 'katakana' THEN 3 WHEN 'radical' THEN 4 ELSE 5 END,
         asset_key ASC
       LIMIT 1`
    )
    .get(firstChar) as unknown as KanjiStrokeAssetRow | undefined;

  if (!asset) {
    return {
      available: false,
      character: firstChar,
      reason: `KanjiVG does not include stroke-order data for "${firstChar}".`,
    };
  }

  const strokes = parseJsonArray<StrokePath>(asset.strokes_json);
  const componentTree = parseJsonObject<ComponentTreeNode>(asset.component_tree_json);

  // Synthesize SVG on demand (sanitized_svg is intentionally NULL in canonical SQLite)
  const svg = renderSvgFromStrokes(strokes, {
    viewBox: asset.view_box || "0 0 109 109",
    showNumbers: opts?.showNumbers ?? true,
    strokeColor: opts?.strokeColor ?? "currentColor",
    strokeWidth: opts?.strokeWidth ?? 3,
  });

  let components: StrokeAssetResponse["components"] = [];
  if (asset.kanji_id) {
    const compRows = db
      .prepare(
        `SELECT * FROM kanji_components
         WHERE kanji_id = ?
         ORDER BY is_primary_radical DESC, depth ASC, id ASC`
      )
      .all(asset.kanji_id) as unknown as KanjiComponentRow[];

    components = compRows.map((c) => ({
      componentChar: c.component_char,
      radicalId: c.radical_id,
      componentKind: c.component_kind,
      isFormalRadical: c.is_formal_radical === 1,
      isPrimaryRadical: c.is_primary_radical === 1,
      position: c.position,
      kanjivgElement: c.kanjivg_element,
      strokeIndices: parseJsonArray<number>(c.stroke_indices_json),
      depth: c.depth,
    }));
  }

  return {
    available: true,
    character: asset.character,
    assetKey: asset.asset_key,
    entityType: asset.entity_type,
    strokeCount: asset.stroke_count,
    viewBox: asset.view_box || "0 0 109 109",
    strokes,
    components,
    componentTree,
    svg,
  };
}

export function listKanji(params?: {
  level?: string | null;
  radical?: string | null;
  minStrokes?: string | number | null;
  maxStrokes?: string | number | null;
  grade?: string | number | null;
  q?: string | null;
  limit?: string | number | null;
  offset?: string | number | null;
}): {
  items: KanjiSummaryDto[];
  total: number;
  limit: number;
  offset: number;
} {
  const db = getCanonicalDb();
  const limit = clampInt(params?.limit, 1, 100, 40);
  const offset = clampInt(params?.offset, 0, 20000, 0);

  const clauses: string[] = [];
  const args: Array<string | number> = [];

  const levelRaw = params?.level?.trim().toLowerCase();
  if (levelRaw && levelRaw !== "all") {
    const lvl = normalizeJlptLevel(levelRaw);
    if (lvl) {
      clauses.push(`k.jlpt_level = ?`);
      args.push(lvl);
    } else if (levelRaw === "non_jlpt" || levelRaw === "unclassified") {
      clauses.push(`k.jlpt_level IS NULL`);
    }
  }

  const radical = params?.radical?.trim();
  if (radical) {
    const radNum = parseOptionalInt(radical);
    if (radNum !== null && String(radNum) === radical) {
      clauses.push(`k.classical_radical_number = ?`);
      args.push(radNum);
    } else if (radical.startsWith("rad_")) {
      clauses.push(
        `(k.kangxi_radical_id = ? OR EXISTS (SELECT 1 FROM kanji_components kc WHERE kc.kanji_id = k.id AND kc.radical_id = ?))`
      );
      args.push(radical, radical);
    } else {
      clauses.push(
        `(k.classical_radical_char = ? OR EXISTS (SELECT 1 FROM kanji_components kc WHERE kc.kanji_id = k.id AND kc.component_char = ?))`
      );
      args.push(radical, radical);
    }
  }

  const minStrokes = parseOptionalInt(params?.minStrokes);
  if (minStrokes !== null) {
    clauses.push(`k.stroke_count >= ?`);
    args.push(minStrokes);
  }

  const maxStrokes = parseOptionalInt(params?.maxStrokes);
  if (maxStrokes !== null) {
    clauses.push(`k.stroke_count <= ?`);
    args.push(maxStrokes);
  }

  const grade = parseOptionalInt(params?.grade);
  if (grade !== null) {
    clauses.push(`k.grade = ?`);
    args.push(grade);
  }

  const q = params?.q?.trim() || "";
  if (q) {
    if (isSingleCharCjk(q)) {
      const like = `%${escapeLike(q)}%`;
      clauses.push(
        `(k.character = ? OR COALESCE(k.primary_on_reading, '') LIKE ? ESCAPE '\\' OR COALESCE(k.primary_kun_reading, '') LIKE ? ESCAPE '\\' OR EXISTS (SELECT 1 FROM kanji_readings kr WHERE kr.kanji_id = k.id AND kr.reading LIKE ? ESCAPE '\\'))`
      );
      args.push(q, like, like, like);
    } else {
      const ftsQuery = buildFtsPrefixQuery(q);
      let ftsIds: string[] | null = null;
      if (ftsQuery) {
        try {
          const hits = db
            .prepare(`SELECT entry_id FROM kanji_fts WHERE kanji_fts MATCH ? LIMIT 500`)
            .all(ftsQuery) as Array<{ entry_id: string }>;
          ftsIds = hits.map((h) => h.entry_id);
        } catch {
          ftsIds = null;
        }
      }
      if (ftsIds && ftsIds.length > 0) {
        clauses.push(`k.id IN (${sqlPlaceholders(ftsIds.length)})`);
        args.push(...ftsIds);
      } else {
        const like = `%${escapeLike(q)}%`;
        clauses.push(
          `(k.character = ? OR COALESCE(k.primary_meaning_en, '') LIKE ? ESCAPE '\\' OR COALESCE(k.primary_on_reading, '') LIKE ? ESCAPE '\\' OR COALESCE(k.primary_kun_reading, '') LIKE ? ESCAPE '\\')`
        );
        args.push(q, like, like, like);
      }
    }
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";

  const totalRow = db
    .prepare(`SELECT COUNT(*) AS c FROM kanji_entries k ${where}`)
    .get(...args) as { c: number };

  const rows = db
    .prepare(
      `SELECT k.*,
              CASE WHEN EXISTS (SELECT 1 FROM kanji_stroke_assets sa WHERE sa.character = k.character) THEN 1 ELSE 0 END AS has_stroke
       FROM kanji_entries k
       ${where}
       ORDER BY
         CASE WHEN k.jlpt_level IS NOT NULL THEN 0 ELSE 1 END,
         CASE k.jlpt_level WHEN 'N5' THEN 1 WHEN 'N4' THEN 2 WHEN 'N3' THEN 3 WHEN 'N2' THEN 4 WHEN 'N1' THEN 5 ELSE 6 END,
         COALESCE(k.frequency_rank, 999999) ASC,
         k.stroke_count ASC,
         k.unicode_hex ASC
       LIMIT ? OFFSET ?`
    )
    .all(...args, limit, offset) as unknown as Array<KanjiEntryRow & { has_stroke: number }>;

  return {
    items: rows.map(mapKanjiSummary),
    total: totalRow.c,
    limit,
    offset,
  };
}

export function getKanjiDetail(charOrId: string): KanjiDetailDto | null {
  const db = getCanonicalDb();
  const key = charOrId.normalize("NFC").trim();
  if (!key) return null;

  const row = db
    .prepare(`SELECT * FROM kanji_entries WHERE character = ? OR id = ? LIMIT 1`)
    .get(key, key) as unknown as KanjiEntryRow | undefined;

  if (!row) return null;

  const readingRows = db
    .prepare(`SELECT * FROM kanji_readings WHERE kanji_id = ? ORDER BY type ASC, is_primary DESC, sort_order ASC`)
    .all(row.id) as unknown as KanjiReadingRow[];

  const readings: KanjiDetailDto["readings"] = { on: [], kun: [], nanori: [] };
  for (const r of readingRows) {
    if (r.type === "on") {
      readings.on.push({
        reading: r.reading,
        romaji: r.romaji,
        isPrimary: r.is_primary === 1,
        isCommon: r.is_common === 1,
      });
    } else if (r.type === "kun") {
      readings.kun.push({
        reading: r.reading,
        romaji: r.romaji,
        okuriganaStem: r.okurigana_stem,
        isPrimary: r.is_primary === 1,
        isCommon: r.is_common === 1,
      });
    } else {
      readings.nanori.push({
        reading: r.reading,
        romaji: r.romaji,
      });
    }
  }

  const meanings = (
    db
      .prepare(`SELECT * FROM kanji_meanings WHERE kanji_id = ? ORDER BY language ASC, is_primary DESC, sort_order ASC`)
      .all(row.id) as unknown as KanjiMeaningRow[]
  ).map((m) => ({
    language: m.language,
    meaning: m.meaning,
    isPrimary: m.is_primary === 1,
  }));

  let radical: KanjiDetailDto["radical"] = null;
  if (row.kangxi_radical_id) {
    const rad = db
      .prepare(`SELECT * FROM radicals WHERE id = ? LIMIT 1`)
      .get(row.kangxi_radical_id) as unknown as RadicalRow | undefined;
    if (rad) {
      radical = {
        id: rad.id,
        number: rad.number,
        character: rad.character,
        nameJa: rad.name_ja,
        nameEn: rad.name_en,
        meaning: rad.meaning,
        strokeCount: rad.stroke_count,
        positionCategory: rad.position_category,
        mnemonicHint: rad.mnemonic_hint,
      };
    }
  }

  const strokeData = getStrokeAsset(row.character);

  // Also load components even if strokeData isn't present
  let components: StrokeAssetResponse["components"] = strokeData.available ? strokeData.components : [];
  if (components.length === 0) {
    const compRows = db
      .prepare(
        `SELECT * FROM kanji_components
         WHERE kanji_id = ?
         ORDER BY is_primary_radical DESC, depth ASC, id ASC`
      )
      .all(row.id) as unknown as KanjiComponentRow[];
    components = compRows.map((c) => ({
      componentChar: c.component_char,
      radicalId: c.radical_id,
      componentKind: c.component_kind,
      isFormalRadical: c.is_formal_radical === 1,
      isPrimaryRadical: c.is_primary_radical === 1,
      position: c.position,
      kanjivgElement: c.kanjivg_element,
      strokeIndices: parseJsonArray<number>(c.stroke_indices_json),
      depth: c.depth,
    }));
  }

  // Linked curriculum vocabulary across ALL levels (plus top common dictionary words containing this kanji)
  const linkedVocabRows = db
    .prepare(
      `SELECT DISTINCT v.id, v.jmdict_id, v.headword, v.primary_reading, v.primary_gloss_en,
              v.jlpt_level, v.is_jlpt_core, v.is_common, v.priority_score, vkr.is_ateji
       FROM vocabulary_kanji_relations vkr
       JOIN vocabulary_entries v ON v.id = vkr.vocab_id
       WHERE vkr.kanji_id = ?
       ORDER BY
         v.is_jlpt_core DESC,
         CASE v.jlpt_level WHEN 'N5' THEN 1 WHEN 'N4' THEN 2 WHEN 'N3' THEN 3 WHEN 'N2' THEN 4 WHEN 'N1' THEN 5 ELSE 6 END,
         v.is_common DESC,
         v.priority_score DESC
       LIMIT 40`
    )
    .all(row.id) as Array<{
    id: string;
    jmdict_id: number | null;
    headword: string;
    primary_reading: string;
    primary_gloss_en: string;
    jlpt_level: JlptLevel | null;
    is_jlpt_core: 0 | 1;
    is_common: 0 | 1;
    is_ateji: 0 | 1;
  }>;

  const linkedVocabulary = linkedVocabRows.map((v) => ({
    id: v.id,
    jmdictId: v.jmdict_id,
    headword: v.headword,
    primaryReading: v.primary_reading,
    primaryGlossEn: v.primary_gloss_en,
    jlptLevel: v.jlpt_level,
    isJlptCore: v.is_jlpt_core === 1,
    isCommon: v.is_common === 1,
    isAteji: v.is_ateji === 1,
  }));

  const sameRadicalRows =
    row.classical_radical_number !== null
      ? (db
          .prepare(
            `SELECT k.*,
                    CASE WHEN EXISTS (SELECT 1 FROM kanji_stroke_assets sa WHERE sa.character = k.character) THEN 1 ELSE 0 END AS has_stroke
             FROM kanji_entries k
             WHERE k.classical_radical_number = ? AND k.id != ?
             ORDER BY
               CASE WHEN k.jlpt_level IS NOT NULL THEN 0 ELSE 1 END,
               COALESCE(k.frequency_rank, 999999) ASC,
               k.stroke_count ASC
             LIMIT 12`
          )
          .all(row.classical_radical_number, row.id) as unknown as Array<
          KanjiEntryRow & { has_stroke: number }
        >)
      : [];

  const sameStrokeRows = db
    .prepare(
      `SELECT k.*,
              CASE WHEN EXISTS (SELECT 1 FROM kanji_stroke_assets sa WHERE sa.character = k.character) THEN 1 ELSE 0 END AS has_stroke
       FROM kanji_entries k
       WHERE k.stroke_count = ? AND k.id != ? AND k.jlpt_level IS NOT NULL
       ORDER BY
         CASE k.jlpt_level WHEN 'N5' THEN 1 WHEN 'N4' THEN 2 WHEN 'N3' THEN 3 WHEN 'N2' THEN 4 WHEN 'N1' THEN 5 END,
         COALESCE(k.frequency_rank, 999999) ASC
       LIMIT 12`
    )
    .all(row.stroke_count, row.id) as unknown as Array<KanjiEntryRow & { has_stroke: number }>;

  const targetRow = db
    .prepare(
      `SELECT id, primary_course_id, jlpt_level FROM learning_targets WHERE target_type = 'kanji' AND entity_id = ? LIMIT 1`
    )
    .get(row.id) as
    | { id: string; primary_course_id: string | null; jlpt_level: JlptLevel | null }
    | undefined;

  let masteryTarget: KanjiDetailDto["masteryTarget"] = null;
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

  return {
    ...mapKanjiSummary({ ...row, has_stroke: strokeData.available ? 1 : 0 }),
    meaningId: row.meaning_id,
    codepoints: parseJsonObject<Record<string, string>>(row.codepoints_json),
    dictRefs: parseJsonObject<Record<string, string>>(row.dict_refs_json),
    mnemonicHint: row.mnemonic_hint,
    classificationSourceId: row.classification_source_id,
    classificationNote:
      "Modern JLPT level (N5–N1) comes from OpenJLPT v0.3.0 (community-compiled). Legacy pre-2010 4-level KANJIDIC2 ratings are stored separately in historicalJlpt4Level and are never mixed.",
    readings,
    meanings,
    radical,
    strokeData,
    components,
    linkedVocabulary,
    similarKanji: {
      sameRadical: sameRadicalRows.map(mapKanjiSummary),
      sameStrokeCount: sameStrokeRows.map(mapKanjiSummary),
    },
    masteryTarget,
  };
}
