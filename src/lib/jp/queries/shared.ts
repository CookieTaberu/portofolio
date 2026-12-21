/**
 * Shared helpers, types, and constants for `src/lib/jp/queries/`.
 * Strictly server-side. Zero audio/listening fields.
 */

import { conjugate, type ConjugatedForm, type VerbClass as EngineVerbClass } from "../engine";
import type { CourseId, JlptLevel, VerbClass as DbVerbClass } from "../db/types";

export const JLPT_LEVEL_ORDER: readonly JlptLevel[] = ["N5", "N4", "N3", "N2", "N1"] as const;

export const COURSE_ORDER: readonly CourseId[] = [
  "foundations",
  "n5",
  "n4",
  "n3",
  "n2",
  "n1",
] as const;

export const COURSE_TO_LEVEL: Record<CourseId, JlptLevel | null> = {
  foundations: null,
  n5: "N5",
  n4: "N4",
  n3: "N3",
  n2: "N2",
  n1: "N1",
};

export const LEVEL_TO_COURSE: Record<JlptLevel, CourseId> = {
  N5: "n5",
  N4: "n4",
  N3: "n3",
  N2: "n2",
  N1: "n1",
};

export const INDONESIAN_GLOSSES_AVAILABLE = false;

export const PARTIAL_SIMULATION_DISCLAIMER =
  "Text-only practice simulation (vocabulary, kanji, grammar, and reading). Official JLPT listening sections are excluded, so scores cannot predict an official pass/fail result.";

export function isJlptLevel(val: string | null | undefined): val is JlptLevel {
  if (!val) return false;
  return (JLPT_LEVEL_ORDER as readonly string[]).includes(val.toUpperCase());
}

export function normalizeJlptLevel(val: string | null | undefined): JlptLevel | null {
  if (!val) return null;
  const upper = val.trim().toUpperCase();
  return isJlptLevel(upper) ? upper : null;
}

export function isCourseId(val: string | null | undefined): val is CourseId {
  if (!val) return false;
  return (COURSE_ORDER as readonly string[]).includes(val.toLowerCase());
}

export function normalizeCourseId(val: string | null | undefined): CourseId | null {
  if (!val) return null;
  const lower = val.trim().toLowerCase();
  return isCourseId(lower) ? lower : null;
}

export function getCumulativeLevels(level: JlptLevel): JlptLevel[] {
  const idx = JLPT_LEVEL_ORDER.indexOf(level);
  if (idx < 0) return [level];
  return JLPT_LEVEL_ORDER.slice(0, idx + 1);
}

/**
 * Safely parse a JSON array column that may be NULL, empty, or malformed.
 * Always returns an array.
 */
export function parseJsonArray<T = string>(val: string | null | undefined): T[] {
  if (!val) return [];
  try {
    const parsed = JSON.parse(val);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

/**
 * Safely parse a nullable JSON object column.
 */
export function parseJsonObject<T>(val: string | null | undefined): T | null {
  if (!val) return null;
  try {
    const parsed = JSON.parse(val);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as T) : null;
  } catch {
    return null;
  }
}

/**
 * Safely parse any JSON value with a typed fallback.
 */
export function parseJsonValue<T>(val: string | null | undefined, fallback: T): T {
  if (!val) return fallback;
  try {
    return JSON.parse(val) as T;
  } catch {
    return fallback;
  }
}

export function clampInt(
  raw: string | number | null | undefined,
  min: number,
  max: number,
  fallback: number
): number {
  if (raw === null || raw === undefined || raw === "") return fallback;
  const n = typeof raw === "number" ? raw : Number.parseInt(String(raw), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.trunc(n)));
}

export function parseOptionalInt(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = typeof raw === "number" ? raw : Number.parseInt(String(raw), 10);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

export function escapeLike(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

const CJK_REGEX = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9faf\uf900-\ufaff]/;

export function hasCjkOrKana(text: string): boolean {
  return CJK_REGEX.test(text);
}

export function isSingleCharCjk(text: string): boolean {
  const trimmed = text.trim();
  return Array.from(trimmed).length === 1 && hasCjkOrKana(trimmed);
}

/**
 * Build a sanitized FTS5 prefix query (`tok1* tok2*`) safe for `vocabulary_fts`
 * (`detail='none', columnsize=0`), `kanji_fts`, and `grammar_fts`.
 * Strips quotes, wildcards, operators, and punctuation so FTS5 syntax never errors.
 * Returns `null` when no safe searchable tokens remain.
 */
export function buildFtsPrefixQuery(raw: string): string | null {
  const normalized = raw.normalize("NFC").trim();
  if (!normalized) return null;

  // Replace FTS5 special syntax & common punctuation with spaces
  const cleaned = normalized
    .replace(/["'()*^:~+\-\\/<>{}\[\]|&!,.;?。、・「」『』（）〜～]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return null;

  const tokens = cleaned
    .split(" ")
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
    .filter((t) => {
      const upper = t.toUpperCase();
      return upper !== "AND" && upper !== "OR" && upper !== "NOT" && upper !== "NEAR";
    })
    .slice(0, 8);

  if (tokens.length === 0) return null;

  // 1-char CJK token queries often miss or under-match with unicode61 tokenizer; caller should use LIKE.
  if (tokens.length === 1 && isSingleCharCjk(tokens[0])) {
    return null;
  }

  return tokens.map((t) => `${t}*`).join(" ");
}

/**
 * Map SQLite `verb_class` (which includes `adj-ix`) to the conjugation engine's `VerbClass`.
 */
export function mapVerbClassForConjugation(verbClass: DbVerbClass | null | undefined): EngineVerbClass | null {
  if (!verbClass) return null;
  if (verbClass === "adj-ix") return "adj-i";
  return verbClass;
}

export function safeConjugate(
  headword: string,
  reading: string,
  verbClass: DbVerbClass | null | undefined
): ConjugatedForm[] {
  const engineClass = mapVerbClassForConjugation(verbClass);
  if (!engineClass) return [];
  try {
    return conjugate(headword, reading || headword, engineClass);
  } catch {
    return [];
  }
}

export function sqlPlaceholders(count: number): string {
  return Array.from({ length: count }, () => "?").join(", ");
}

export const POS_DESCRIPTIONS: Record<string, string> = {
  n: "Noun",
  "n-adv": "Adverbial noun",
  "n-pref": "Noun used as a prefix",
  "n-suf": "Noun used as a suffix",
  "n-t": "Temporal noun",
  "n-pr": "Proper noun",
  pn: "Pronoun",
  num: "Numeric",
  ctr: "Counter",
  v1: "Ichidan verb (Group 2)",
  "v1-s": "Ichidan verb (kureru special class)",
  v5u: "Godan verb ending in -u",
  "v5u-s": "Godan verb ending in -u (special class)",
  v5k: "Godan verb ending in -ku",
  "v5k-s": "Godan verb (iku/yuku special class)",
  v5g: "Godan verb ending in -gu",
  v5s: "Godan verb ending in -su",
  v5t: "Godan verb ending in -tsu",
  v5n: "Godan verb ending in -nu",
  v5b: "Godan verb ending in -bu",
  v5m: "Godan verb ending in -mu",
  v5r: "Godan verb ending in -ru",
  "v5r-i": "Godan verb ending in -ru (irregular)",
  vs: "Suru noun / verb",
  "vs-s": "Suru verb (special class)",
  "vs-i": "Suru verb (included)",
  "vs-c": "Su verb (precursor to modern suru)",
  vk: "Kuru verb (special class)",
  vt: "Transitive verb",
  vi: "Intransitive verb",
  "v-unspec": "Verb (unspecified)",
  "adj-i": "I-adjective (keiyoushi)",
  "adj-ix": "I-adjective (yoi/ii irregular class)",
  "adj-na": "Na-adjective (keiyoudoushi)",
  "adj-no": "No-adjective (noun modifying with の)",
  "adj-pn": "Pre-noun adjectival (rentaishi)",
  "adj-t": "Taru-adjective",
  "adj-f": "Noun/verb acting prenominally",
  adv: "Adverb (fukushi)",
  "adv-to": "Adverb taking the と particle",
  aux: "Auxiliary",
  "aux-v": "Auxiliary verb",
  "aux-adj": "Auxiliary adjective",
  conj: "Conjunction",
  cop: "Copula",
  exp: "Expression / set phrase",
  int: "Interjection",
  prt: "Particle",
  pref: "Prefix",
  suf: "Suffix",
  unc: "Unclassified",
};

export function describePos(code: string): string {
  return POS_DESCRIPTIONS[code] ?? code;
}

export function decodeCharParam(raw: string): string {
  try {
    return decodeURIComponent(raw).normalize("NFC").trim();
  } catch {
    return raw.normalize("NFC").trim();
  }
}

export function firstKanjiChar(text: string): string | null {
  for (const ch of text) {
    if (/[\u3400-\u4dbf\u4e00-\u9faf\uf900-\ufaff]/.test(ch)) {
      return ch;
    }
  }
  return null;
}

export function isKanjiChar(ch: string): boolean {
  return /[\u3400-\u4dbf\u4e00-\u9faf\uf900-\ufaff]/.test(ch);
}

export function formatUtcDateOnly(iso: string | null | undefined): string | null {
  if (!iso) return null;
  return iso.slice(0, 10);
}
