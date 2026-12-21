/**
 * Unified server-side dictionary search across ALL 211,308 vocabulary entries,
 * 13,108 kanji entries, and 526 grammar patterns.
 *
 * - Runs reverse `deinflect(q)` and returns matched base dictionary entries.
 * - Uses safe FTS5 prefix queries with `vocabulary_fts` JOIN pattern and
 *   clean indexed `LIKE` fallback for punctuation or 1-char CJK queries.
 * - Clearly tags `isCuratedJlpt: boolean`.
 * - Never fabricates Indonesian glosses (`indonesianGlossesAvailable: false`).
 */

import { getCanonicalDb } from "../db/sqlite";
import type {
  GrammarPatternRow,
  HistoricalJlpt4Level,
  JlptLevel,
  KanjiEntryRow,
  VocabularyEntryRow,
} from "../db/types";
import { deinflect } from "../engine";
import {
  INDONESIAN_GLOSSES_AVAILABLE,
  buildFtsPrefixQuery,
  clampInt,
  describePos,
  escapeLike,
  isSingleCharCjk,
  normalizeJlptLevel,
  parseJsonArray,
  parseOptionalInt,
  sqlPlaceholders,
} from "./shared";

export type DictionarySearchType = "all" | "vocab" | "kanji" | "grammar";

export interface DictionaryVocabHit {
  id: string;
  jmdictId: number | null;
  headword: string;
  primaryReading: string;
  romaji: string | null;
  primaryGlossEn: string;
  primaryGlossId: string | null;
  jlptLevel: JlptLevel | null;
  isCuratedJlpt: boolean;
  isCommon: boolean;
  priorityScore: number;
  primaryPos: string | null;
  pos: string[];
  posDescriptions: string[];
  verbClass: string | null;
}

export interface DictionaryKanjiHit {
  id: string;
  character: string;
  jlptLevel: JlptLevel | null;
  historicalJlpt4Level: HistoricalJlpt4Level | null;
  isCuratedJlpt: boolean;
  strokeCount: number;
  grade: number | null;
  frequencyRank: number | null;
  classicalRadicalNumber: number | null;
  classicalRadicalChar: string | null;
  primaryOnReading: string | null;
  primaryKunReading: string | null;
  primaryMeaningEn: string | null;
  hasStrokeData: boolean;
}

export interface DictionaryGrammarHit {
  id: string;
  slug: string;
  pattern: string;
  reading: string | null;
  romaji: string | null;
  jlptLevel: JlptLevel;
  isCuratedJlpt: true;
  category: string | null;
  shortMeaning: string;
}

export interface DeinflectionMatchDto {
  lemma: string;
  chain: string[];
  confidence: number;
  readingHint?: string;
  entries: DictionaryVocabHit[];
}

export interface DictionarySearchResult {
  query: string;
  type: DictionarySearchType;
  level: JlptLevel | "all";
  page: number;
  pageSize: number;
  totals: {
    vocab: number;
    kanji: number;
    grammar: number;
  };
  deinflections: DeinflectionMatchDto[];
  vocab: DictionaryVocabHit[];
  kanji: DictionaryKanjiHit[];
  grammar: DictionaryGrammarHit[];
  meta: {
    indonesianGlossesAvailable: false;
    modernJlptSource: string;
    historicalJlptIsolated: true;
    fallbackUsed: boolean;
    totalVocabIndexed: number;
    totalKanjiIndexed: number;
    totalGrammarIndexed: number;
  };
}

function mapVocabHit(r: VocabularyEntryRow): DictionaryVocabHit {
  const pos = parseJsonArray<string>(r.pos_json);
  return {
    id: r.id,
    jmdictId: r.jmdict_id,
    headword: r.headword,
    primaryReading: r.primary_reading,
    romaji: r.romaji,
    primaryGlossEn: r.primary_gloss_en,
    primaryGlossId: r.primary_gloss_id,
    jlptLevel: r.jlpt_level,
    isCuratedJlpt: r.is_jlpt_core === 1,
    isCommon: r.is_common === 1,
    priorityScore: r.priority_score,
    primaryPos: r.primary_pos,
    pos,
    posDescriptions: pos.map(describePos),
    verbClass: r.verb_class,
  };
}

function mapKanjiHit(r: KanjiEntryRow & { has_stroke?: number }): DictionaryKanjiHit {
  return {
    id: r.id,
    character: r.character,
    jlptLevel: r.jlpt_level,
    historicalJlpt4Level: r.historical_jlpt_4level,
    isCuratedJlpt: r.jlpt_level !== null,
    strokeCount: r.stroke_count,
    grade: r.grade,
    frequencyRank: r.frequency_rank,
    classicalRadicalNumber: r.classical_radical_number,
    classicalRadicalChar: r.classical_radical_char,
    primaryOnReading: r.primary_on_reading,
    primaryKunReading: r.primary_kun_reading,
    primaryMeaningEn: r.primary_meaning_en,
    hasStrokeData: (r.has_stroke ?? 0) > 0,
  };
}

function mapGrammarHit(r: GrammarPatternRow): DictionaryGrammarHit {
  return {
    id: r.id,
    slug: r.slug,
    pattern: r.pattern,
    reading: r.reading,
    romaji: r.romaji,
    jlptLevel: r.jlpt_level,
    isCuratedJlpt: true,
    category: r.category,
    shortMeaning: r.short_meaning,
  };
}

export function searchDictionary(params: {
  q?: string | null;
  type?: string | null;
  level?: string | null;
  radical?: string | null;
  minStrokes?: string | number | null;
  maxStrokes?: string | number | null;
  pos?: string | null;
  page?: string | number | null;
  pageSize?: string | number | null;
}): DictionarySearchResult {
  const db = getCanonicalDb();
  const q = (params.q ?? "").normalize("NFC").trim();
  const typeRaw = (params.type ?? "all").trim().toLowerCase();
  const type: DictionarySearchType =
    typeRaw === "vocab" || typeRaw === "kanji" || typeRaw === "grammar" ? typeRaw : "all";
  const levelParam = params.level?.trim() ?? "all";
  const level: JlptLevel | "all" =
    levelParam.toLowerCase() === "all" ? "all" : normalizeJlptLevel(levelParam) ?? "all";

  const page = clampInt(params.page, 1, 10000, 1);
  const pageSize = clampInt(params.pageSize, 1, 50, 20);
  const offset = (page - 1) * pageSize;

  const radical = params.radical?.trim() || null;
  const minStrokes = parseOptionalInt(params.minStrokes);
  const maxStrokes = parseOptionalInt(params.maxStrokes);
  const pos = params.pos?.trim() || null;

  let fallbackUsed = false;

  // --- De-inflection lookup for conjugated Japanese input ---
  const deinflections: DeinflectionMatchDto[] = [];
  if (q && (type === "all" || type === "vocab") && /[\u3040-\u30ff\u4e00-\u9faf]/.test(q)) {
    const candidates = deinflect(q).filter((c) => c.chain.length > 0 && c.lemma !== q);
    if (candidates.length > 0) {
      const uniqueLemmas = Array.from(new Set(candidates.map((c) => c.lemma))).slice(0, 16);
      const lemmaStmt = db.prepare(
        `SELECT * FROM vocabulary_entries
         WHERE headword = ? OR primary_reading = ?
         ORDER BY is_jlpt_core DESC, is_common DESC, priority_score DESC
         LIMIT 3`
      );
      const matchedLemmaSet = new Set<string>();
      for (const cand of candidates) {
        if (!uniqueLemmas.includes(cand.lemma)) continue;
        if (matchedLemmaSet.has(cand.lemma)) continue;
        const rows = lemmaStmt.all(cand.lemma, cand.lemma) as unknown as VocabularyEntryRow[];
        if (rows.length > 0) {
          matchedLemmaSet.add(cand.lemma);
          deinflections.push({
            lemma: cand.lemma,
            chain: cand.chain,
            confidence: cand.confidence,
            ...(cand.readingHint ? { readingHint: cand.readingHint } : {}),
            entries: rows.map(mapVocabHit),
          });
        }
        if (deinflections.length >= 6) break;
      }
    }
  }

  const ftsQuery = q ? buildFtsPrefixQuery(q) : null;

  // --- 1. Vocabulary Search ---
  let vocab: DictionaryVocabHit[] = [];
  let vocabTotal = 0;

  if (type === "all" || type === "vocab") {
    const vClauses: string[] = [];
    const vArgs: Array<string | number> = [];

    if (level !== "all") {
      vClauses.push(`v.jlpt_level = ?`);
      vArgs.push(level);
    }
    if (pos && pos !== "all") {
      vClauses.push(`(v.primary_pos = ? OR v.pos_json LIKE ? ESCAPE '\\')`);
      vArgs.push(pos, `%"${escapeLike(pos)}"%`);
    }

    const vWhereAnd = vClauses.length > 0 ? `AND ${vClauses.join(" AND ")}` : "";
    const vWherePlain = vClauses.length > 0 ? `WHERE ${vClauses.join(" AND ")}` : "";

    let didVocabFts = false;
    if (q && ftsQuery) {
      try {
        vocabTotal = (
          db
            .prepare(
              `SELECT COUNT(*) AS c
               FROM vocabulary_fts f
               JOIN vocabulary_entries v ON v.rowid = f.rowid
               WHERE vocabulary_fts MATCH ? ${vWhereAnd}`
            )
            .get(ftsQuery, ...vArgs) as { c: number }
        ).c;

        const rows = db
          .prepare(
            `SELECT v.*
             FROM vocabulary_fts f
             JOIN vocabulary_entries v ON v.rowid = f.rowid
             WHERE vocabulary_fts MATCH ? ${vWhereAnd}
             ORDER BY
               CASE WHEN v.headword = ? OR v.primary_reading = ? THEN 0 ELSE 1 END,
               v.is_jlpt_core DESC,
               v.is_common DESC,
               v.priority_score DESC,
               length(v.headword) ASC
             LIMIT ? OFFSET ?`
          )
          .all(ftsQuery, ...vArgs, q, q, pageSize, offset) as unknown as VocabularyEntryRow[];

        vocab = rows.map(mapVocabHit);
        didVocabFts = true;
      } catch {
        didVocabFts = false;
        fallbackUsed = true;
      }
    }

    if (!didVocabFts) {
      if (q) {
        fallbackUsed = true;
        const like = `%${escapeLike(q)}%`;
        const qClauses = [
          ...vClauses,
          `(v.headword LIKE ? ESCAPE '\\' OR v.primary_reading LIKE ? ESCAPE '\\' OR v.primary_gloss_en LIKE ? ESCAPE '\\' OR COALESCE(v.romaji, '') LIKE ? ESCAPE '\\')`,
        ];
        const qArgs = [...vArgs, like, like, like, like];
        const qWhere = `WHERE ${qClauses.join(" AND ")}`;

        vocabTotal = (
          db.prepare(`SELECT COUNT(*) AS c FROM vocabulary_entries v ${qWhere}`).get(...qArgs) as {
            c: number;
          }
        ).c;

        const rows = db
          .prepare(
            `SELECT v.* FROM vocabulary_entries v
             ${qWhere}
             ORDER BY
               CASE WHEN v.headword = ? OR v.primary_reading = ? THEN 0 ELSE 1 END,
               v.is_jlpt_core DESC,
               v.is_common DESC,
               v.priority_score DESC,
               length(v.headword) ASC
             LIMIT ? OFFSET ?`
          )
          .all(...qArgs, q, q, pageSize, offset) as unknown as VocabularyEntryRow[];

        vocab = rows.map(mapVocabHit);
      } else {
        vocabTotal = (
          db.prepare(`SELECT COUNT(*) AS c FROM vocabulary_entries v ${vWherePlain}`).get(...vArgs) as {
            c: number;
          }
        ).c;

        const rows = db
          .prepare(
            `SELECT v.* FROM vocabulary_entries v
             ${vWherePlain}
             ORDER BY
               v.is_jlpt_core DESC,
               CASE v.jlpt_level WHEN 'N5' THEN 1 WHEN 'N4' THEN 2 WHEN 'N3' THEN 3 WHEN 'N2' THEN 4 WHEN 'N1' THEN 5 ELSE 6 END,
               v.is_common DESC,
               v.priority_score DESC
             LIMIT ? OFFSET ?`
          )
          .all(...vArgs, pageSize, offset) as unknown as VocabularyEntryRow[];

        vocab = rows.map(mapVocabHit);
      }
    }

    // If no direct hits but deinflections matched, surface exact base lemmas count note naturally in deinflections[]
  }

  // --- 2. Kanji Search ---
  let kanji: DictionaryKanjiHit[] = [];
  let kanjiTotal = 0;

  if (type === "all" || type === "kanji") {
    const kClauses: string[] = [];
    const kArgs: Array<string | number> = [];

    if (level !== "all") {
      kClauses.push(`k.jlpt_level = ?`);
      kArgs.push(level);
    }
    if (radical) {
      const radNum = parseOptionalInt(radical);
      if (radNum !== null && String(radNum) === radical) {
        kClauses.push(`k.classical_radical_number = ?`);
        kArgs.push(radNum);
      } else if (radical.startsWith("rad_")) {
        kClauses.push(
          `(k.kangxi_radical_id = ? OR EXISTS (SELECT 1 FROM kanji_components kc WHERE kc.kanji_id = k.id AND kc.radical_id = ?))`
        );
        kArgs.push(radical, radical);
      } else {
        kClauses.push(
          `(k.classical_radical_char = ? OR EXISTS (SELECT 1 FROM kanji_components kc WHERE kc.kanji_id = k.id AND kc.component_char = ?))`
        );
        kArgs.push(radical, radical);
      }
    }
    if (minStrokes !== null) {
      kClauses.push(`k.stroke_count >= ?`);
      kArgs.push(minStrokes);
    }
    if (maxStrokes !== null) {
      kClauses.push(`k.stroke_count <= ?`);
      kArgs.push(maxStrokes);
    }

    if (q) {
      if (isSingleCharCjk(q)) {
        const like = `%${escapeLike(q)}%`;
        kClauses.push(
          `(k.character = ? OR COALESCE(k.primary_on_reading, '') LIKE ? ESCAPE '\\' OR COALESCE(k.primary_kun_reading, '') LIKE ? ESCAPE '\\' OR EXISTS (SELECT 1 FROM kanji_readings kr WHERE kr.kanji_id = k.id AND kr.reading LIKE ? ESCAPE '\\'))`
        );
        kArgs.push(q, like, like, like);
      } else {
        let ftsIds: string[] | null = null;
        if (ftsQuery) {
          try {
            const hits = db
              .prepare(`SELECT entry_id FROM kanji_fts WHERE kanji_fts MATCH ? LIMIT 400`)
              .all(ftsQuery) as Array<{ entry_id: string }>;
            ftsIds = hits.map((h) => h.entry_id);
          } catch {
            ftsIds = null;
            fallbackUsed = true;
          }
        }
        // Also allow matching any individual kanji character appearing inside a multi-char query
        const queryKanjiChars = Array.from(q).filter((ch) =>
          /[\u3400-\u4dbf\u4e00-\u9faf]/.test(ch)
        );
        if (ftsIds && ftsIds.length > 0) {
          if (queryKanjiChars.length > 0) {
            kClauses.push(
              `(k.id IN (${sqlPlaceholders(ftsIds.length)}) OR k.character IN (${sqlPlaceholders(queryKanjiChars.length)}))`
            );
            kArgs.push(...ftsIds, ...queryKanjiChars);
          } else {
            kClauses.push(`k.id IN (${sqlPlaceholders(ftsIds.length)})`);
            kArgs.push(...ftsIds);
          }
        } else if (queryKanjiChars.length > 0) {
          kClauses.push(`k.character IN (${sqlPlaceholders(queryKanjiChars.length)})`);
          kArgs.push(...queryKanjiChars);
        } else {
          const like = `%${escapeLike(q)}%`;
          kClauses.push(
            `(k.character = ? OR COALESCE(k.primary_meaning_en, '') LIKE ? ESCAPE '\\' OR COALESCE(k.primary_on_reading, '') LIKE ? ESCAPE '\\' OR COALESCE(k.primary_kun_reading, '') LIKE ? ESCAPE '\\')`
          );
          kArgs.push(q, like, like, like);
        }
      }
    }

    const kWhere = kClauses.length > 0 ? `WHERE ${kClauses.join(" AND ")}` : "";
    kanjiTotal = (
      db.prepare(`SELECT COUNT(*) AS c FROM kanji_entries k ${kWhere}`).get(...kArgs) as { c: number }
    ).c;

    const kRows = db
      .prepare(
        `SELECT k.*,
                CASE WHEN EXISTS (SELECT 1 FROM kanji_stroke_assets sa WHERE sa.character = k.character) THEN 1 ELSE 0 END AS has_stroke
         FROM kanji_entries k
         ${kWhere}
         ORDER BY
           CASE WHEN k.character = ? THEN 0 ELSE 1 END,
           CASE WHEN k.jlpt_level IS NOT NULL THEN 0 ELSE 1 END,
           CASE k.jlpt_level WHEN 'N5' THEN 1 WHEN 'N4' THEN 2 WHEN 'N3' THEN 3 WHEN 'N2' THEN 4 WHEN 'N1' THEN 5 ELSE 6 END,
           COALESCE(k.frequency_rank, 999999) ASC,
           k.stroke_count ASC
         LIMIT ? OFFSET ?`
      )
      .all(...kArgs, q, pageSize, offset) as unknown as Array<KanjiEntryRow & { has_stroke: number }>;

    kanji = kRows.map(mapKanjiHit);
  }

  // --- 3. Grammar Search ---
  let grammar: DictionaryGrammarHit[] = [];
  let grammarTotal = 0;

  if (type === "all" || type === "grammar") {
    const gClauses: string[] = [];
    const gArgs: Array<string | number> = [];

    if (level !== "all") {
      gClauses.push(`g.jlpt_level = ?`);
      gArgs.push(level);
    }

    if (q) {
      let gIds: string[] | null = null;
      if (ftsQuery) {
        try {
          const hits = db
            .prepare(`SELECT entry_id FROM grammar_fts WHERE grammar_fts MATCH ? LIMIT 200`)
            .all(ftsQuery) as Array<{ entry_id: string }>;
          gIds = hits.map((h) => h.entry_id);
        } catch {
          gIds = null;
          fallbackUsed = true;
        }
      }
      if (gIds && gIds.length > 0) {
        gClauses.push(`g.id IN (${sqlPlaceholders(gIds.length)})`);
        gArgs.push(...gIds);
      } else {
        const like = `%${escapeLike(q)}%`;
        gClauses.push(
          `(g.pattern LIKE ? ESCAPE '\\' OR COALESCE(g.reading, '') LIKE ? ESCAPE '\\' OR COALESCE(g.romaji, '') LIKE ? ESCAPE '\\' OR g.short_meaning LIKE ? ESCAPE '\\')`
        );
        gArgs.push(like, like, like, like);
      }
    }

    const gWhere = gClauses.length > 0 ? `WHERE ${gClauses.join(" AND ")}` : "";
    grammarTotal = (
      db.prepare(`SELECT COUNT(*) AS c FROM grammar_patterns g ${gWhere}`).get(...gArgs) as {
        c: number;
      }
    ).c;

    const gRows = db
      .prepare(
        `SELECT g.* FROM grammar_patterns g
         ${gWhere}
         ORDER BY
           CASE g.jlpt_level WHEN 'N5' THEN 1 WHEN 'N4' THEN 2 WHEN 'N3' THEN 3 WHEN 'N2' THEN 4 WHEN 'N1' THEN 5 END,
           g.sort_order ASC
         LIMIT ? OFFSET ?`
      )
      .all(...gArgs, pageSize, offset) as unknown as GrammarPatternRow[];

    grammar = gRows.map(mapGrammarHit);
  }

  return {
    query: q,
    type,
    level,
    page,
    pageSize,
    totals: {
      vocab: vocabTotal,
      kanji: kanjiTotal,
      grammar: grammarTotal,
    },
    deinflections,
    vocab,
    kanji,
    grammar,
    meta: {
      indonesianGlossesAvailable: INDONESIAN_GLOSSES_AVAILABLE,
      modernJlptSource: "OpenJLPT v0.3.0 (community-compiled 5-level N5–N1)",
      historicalJlptIsolated: true,
      fallbackUsed,
      totalVocabIndexed: 211308,
      totalKanjiIndexed: 13108,
      totalGrammarIndexed: 526,
    },
  };
}
