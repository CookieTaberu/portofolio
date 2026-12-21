/**
 * Grammar pattern and grammar comparison queries.
 */

import { getCanonicalDb } from "../db/sqlite";
import type {
  ExampleSentenceRow,
  GrammarComparisonRow,
  GrammarFormationRow,
  GrammarPatternRow,
  JlptLevel,
  PrerequisiteRelationRow,
  ValidationStatus,
} from "../db/types";
import {
  buildFtsPrefixQuery,
  clampInt,
  escapeLike,
  getCumulativeLevels,
  normalizeJlptLevel,
  parseJsonArray,
  sqlPlaceholders,
} from "./shared";

export interface GrammarSummaryDto {
  id: string;
  slug: string;
  pattern: string;
  reading: string | null;
  romaji: string | null;
  jlptLevel: JlptLevel;
  category: string | null;
  shortMeaning: string;
  meaningId: string | null;
  sortOrder: number;
  validationStatus: ValidationStatus;
}

export interface GrammarComparisonDto {
  id: string;
  slug: string;
  title: string;
  jlptLevel: JlptLevel;
  patternLabels: string[];
  grammarIds: string[];
  summary: string;
  coreContrast: unknown[];
  decisionRules: unknown[];
  examples: unknown[];
  commonMistakes: unknown[];
  miniQuiz: unknown[];
  validationStatus: ValidationStatus;
}

export interface GrammarDetailDto extends GrammarSummaryDto {
  explanationEn: string;
  explanationId: string | null;
  nuanceNotes: string | null;
  registerNote: string | null;
  commonMistakes: unknown[];
  relatedPatternIds: string[];
  relatedPatterns: GrammarSummaryDto[];
  formations: Array<{
    id: number;
    attachmentType: string;
    structure: string;
    exampleForm: string | null;
    notes: string | null;
  }>;
  examples: Array<{
    id: string;
    japaneseText: string;
    furiganaText: string | null;
    englishText: string;
    indonesianText: string | null;
    jlptLevel: JlptLevel | null;
  }>;
  prerequisites: Array<{
    direction: "incoming" | "outgoing";
    nodeType: string;
    nodeId: string;
    relationType: string;
    rationale: string | null;
  }>;
  comparisons: GrammarComparisonDto[];
  targetId: string | null;
}

function mapGrammarSummary(r: GrammarPatternRow): GrammarSummaryDto {
  return {
    id: r.id,
    slug: r.slug,
    pattern: r.pattern,
    reading: r.reading,
    romaji: r.romaji,
    jlptLevel: r.jlpt_level,
    category: r.category,
    shortMeaning: r.short_meaning,
    meaningId: r.meaning_id,
    sortOrder: r.sort_order,
    validationStatus: r.validation_status,
  };
}

function mapComparison(r: GrammarComparisonRow): GrammarComparisonDto {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    jlptLevel: r.jlpt_level,
    patternLabels: parseJsonArray<string>(r.pattern_labels_json),
    grammarIds: parseJsonArray<string>(r.grammar_ids_json),
    summary: r.summary,
    coreContrast: parseJsonArray<unknown>(r.core_contrast_json),
    decisionRules: parseJsonArray<unknown>(r.decision_rules_json),
    examples: parseJsonArray<unknown>(r.examples_json),
    commonMistakes: parseJsonArray<unknown>(r.common_mistakes_json),
    miniQuiz: parseJsonArray<unknown>(r.mini_quiz_json),
    validationStatus: r.validation_status,
  };
}

export function listGrammar(params?: {
  level?: string | null;
  mode?: string | null;
  category?: string | null;
  q?: string | null;
  limit?: number;
  offset?: number;
}): {
  items: GrammarSummaryDto[];
  total: number;
  limit: number;
  offset: number;
  comparisons: GrammarComparisonDto[];
  categories: string[];
} {
  const db = getCanonicalDb();
  const limit = clampInt(params?.limit, 1, 200, 100);
  const offset = clampInt(params?.offset, 0, 10000, 0);
  const mode = params?.mode === "cumulative" ? "cumulative" : "current";
  const level = normalizeJlptLevel(params?.level);
  const category = params?.category?.trim() || null;
  const q = params?.q?.trim() || "";

  const clauses: string[] = [];
  const args: Array<string | number> = [];

  if (level) {
    if (mode === "cumulative") {
      const levels = getCumulativeLevels(level);
      clauses.push(`g.jlpt_level IN (${sqlPlaceholders(levels.length)})`);
      args.push(...levels);
    } else {
      clauses.push(`g.jlpt_level = ?`);
      args.push(level);
    }
  }

  if (category && category !== "all") {
    clauses.push(`g.category = ?`);
    args.push(category);
  }

  let matchedIds: string[] | null = null;
  if (q) {
    const ftsQuery = buildFtsPrefixQuery(q);
    if (ftsQuery) {
      try {
        const ftsRows = db
          .prepare(`SELECT entry_id FROM grammar_fts WHERE grammar_fts MATCH ? LIMIT 200`)
          .all(ftsQuery) as Array<{ entry_id: string }>;
        matchedIds = ftsRows.map((r) => r.entry_id);
      } catch {
        matchedIds = null;
      }
    }
    if (matchedIds && matchedIds.length > 0) {
      clauses.push(`g.id IN (${sqlPlaceholders(matchedIds.length)})`);
      args.push(...matchedIds);
    } else {
      const like = `%${escapeLike(q)}%`;
      clauses.push(
        `(g.pattern LIKE ? ESCAPE '\\' OR COALESCE(g.reading, '') LIKE ? ESCAPE '\\' OR COALESCE(g.romaji, '') LIKE ? ESCAPE '\\' OR g.short_meaning LIKE ? ESCAPE '\\' OR g.explanation_en LIKE ? ESCAPE '\\')`
      );
      args.push(like, like, like, like, like);
    }
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";

  const totalRow = db
    .prepare(`SELECT COUNT(*) AS c FROM grammar_patterns g ${where}`)
    .get(...args) as { c: number };

  const rows = db
    .prepare(
      `SELECT g.* FROM grammar_patterns g
       ${where}
       ORDER BY
         CASE g.jlpt_level WHEN 'N5' THEN 1 WHEN 'N4' THEN 2 WHEN 'N3' THEN 3 WHEN 'N2' THEN 4 WHEN 'N1' THEN 5 END,
         g.sort_order ASC,
         g.pattern ASC
       LIMIT ? OFFSET ?`
    )
    .all(...args, limit, offset) as unknown as GrammarPatternRow[];

  // Include level-scoped comparisons
  let comparisonRows: GrammarComparisonRow[];
  if (level) {
    const compLevels = mode === "cumulative" ? getCumulativeLevels(level) : [level];
    comparisonRows = db
      .prepare(
        `SELECT * FROM grammar_comparisons
         WHERE jlpt_level IN (${sqlPlaceholders(compLevels.length)})
         ORDER BY sort_order ASC`
      )
      .all(...compLevels) as unknown as GrammarComparisonRow[];
  } else {
    comparisonRows = db
      .prepare(`SELECT * FROM grammar_comparisons ORDER BY sort_order ASC`)
      .all() as unknown as GrammarComparisonRow[];
  }

  if (q) {
    const ql = q.toLowerCase();
    comparisonRows = comparisonRows.filter(
      (c) =>
        c.title.toLowerCase().includes(ql) ||
        c.summary.toLowerCase().includes(ql) ||
        c.pattern_labels_json.toLowerCase().includes(ql)
    );
  }

  const categoryRows = db
    .prepare(
      `SELECT DISTINCT category FROM grammar_patterns
       WHERE category IS NOT NULL AND category != ''
       ORDER BY category ASC`
    )
    .all() as Array<{ category: string }>;

  return {
    items: rows.map(mapGrammarSummary),
    total: totalRow.c,
    limit,
    offset,
    comparisons: comparisonRows.map(mapComparison),
    categories: categoryRows.map((c) => c.category),
  };
}

export function getGrammarDetail(idOrSlug: string): GrammarDetailDto | null {
  const db = getCanonicalDb();
  const key = idOrSlug.trim();
  if (!key) return null;

  const row = db
    .prepare(`SELECT * FROM grammar_patterns WHERE id = ? OR slug = ? LIMIT 1`)
    .get(key, key) as unknown as GrammarPatternRow | undefined;

  if (!row) return null;

  const formations = (
    db
      .prepare(`SELECT * FROM grammar_formations WHERE grammar_id = ? ORDER BY sort_order ASC, id ASC`)
      .all(row.id) as unknown as GrammarFormationRow[]
  ).map((f) => ({
    id: f.id,
    attachmentType: f.attachment_type,
    structure: f.structure,
    exampleForm: f.example_form,
    notes: f.notes,
  }));

  const examples = (
    db
      .prepare(
        `SELECT * FROM example_sentences
         WHERE entity_type = 'grammar' AND entity_id = ?
         ORDER BY sort_order ASC, id ASC`
      )
      .all(row.id) as unknown as ExampleSentenceRow[]
  ).map((e) => ({
    id: e.id,
    japaneseText: e.japanese_text,
    furiganaText: e.furigana_text,
    englishText: e.english_text,
    indonesianText: e.indonesian_text,
    jlptLevel: e.jlpt_level,
  }));

  const relatedIds = parseJsonArray<string>(row.related_pattern_ids_json);
  const relatedPatterns =
    relatedIds.length > 0
      ? (
          db
            .prepare(
              `SELECT * FROM grammar_patterns WHERE id IN (${sqlPlaceholders(relatedIds.length)})`
            )
            .all(...relatedIds) as unknown as GrammarPatternRow[]
        ).map(mapGrammarSummary)
      : [];

  const targetRow = db
    .prepare(`SELECT id FROM learning_targets WHERE target_type = 'grammar' AND entity_id = ? LIMIT 1`)
    .get(row.id) as { id: string } | undefined;

  const prereqRows = db
    .prepare(
      `SELECT * FROM prerequisite_relations
       WHERE (to_node_type = 'target' AND to_node_id = ?)
          OR (from_node_type = 'target' AND from_node_id = ?)`
    )
    .all(targetRow?.id ?? row.id, targetRow?.id ?? row.id) as unknown as PrerequisiteRelationRow[];

  const prerequisites = prereqRows.map((p) => {
    const isIncoming = p.to_node_id === (targetRow?.id ?? row.id);
    return {
      direction: (isIncoming ? "incoming" : "outgoing") as "incoming" | "outgoing",
      nodeType: isIncoming ? p.from_node_type : p.to_node_type,
      nodeId: isIncoming ? p.from_node_id : p.to_node_id,
      relationType: p.relation_type,
      rationale: p.rationale,
    };
  });

  // Match comparisons by explicit grammar_ids_json OR matching normalized pattern label
  const strippedPattern = row.pattern.replace(/^[〜～]+/, "").replace(/（.*?）/g, "").trim();
  const allComparisons = db
    .prepare(`SELECT * FROM grammar_comparisons ORDER BY sort_order ASC`)
    .all() as unknown as GrammarComparisonRow[];

  const linkedComparisons = allComparisons
    .filter((c) => {
      const ids = parseJsonArray<string>(c.grammar_ids_json);
      if (ids.includes(row.id)) return true;
      if (!strippedPattern) return false;
      const labels = parseJsonArray<string>(c.pattern_labels_json);
      return labels.some((l) => {
        const clean = l.replace(/^[〜～]+/, "").trim();
        return clean === strippedPattern || l.includes(strippedPattern);
      });
    })
    .map(mapComparison);

  return {
    ...mapGrammarSummary(row),
    explanationEn: row.explanation_en,
    explanationId: row.explanation_id,
    nuanceNotes: row.nuance_notes,
    registerNote: row.register_note,
    commonMistakes: parseJsonArray<unknown>(row.common_mistakes_json),
    relatedPatternIds: relatedIds,
    relatedPatterns,
    formations,
    examples,
    prerequisites,
    comparisons: linkedComparisons,
    targetId: targetRow?.id ?? null,
  };
}
