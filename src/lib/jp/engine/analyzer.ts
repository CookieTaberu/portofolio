/**
 * Pure Japanese Text Tokenizer & Analyzer.
 *
 * Uses `Intl.Segmenter("ja", { granularity: "word" })` with longest-match window
 * merging and reverse `deinflect()` fallback to resolve conjugated verbs/adjectives
 * to canonical dictionary lemmas.
 *
 * Accepts lookup callbacks so the analyzer remains 100% decoupled from SQLite/network.
 */

import { deinflect } from './conjugation';

export type AnalyzerJlptLevel = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';

export interface VocabMatch {
  id: string;
  lemma: string;
  reading: string;
  pos?: string[];
  jlptLevel?: AnalyzerJlptLevel | null;
  glossEn?: string;
}

export interface KanjiMatch {
  id: string;
  character: string;
  jlptLevel?: AnalyzerJlptLevel | null;
  meanings?: string[];
  onyomi?: string[];
  kunyomi?: string[];
  strokeCount?: number;
}

export interface AnalyzerOptions {
  /** Learner's known vocabulary IDs or lemmas. */
  knownVocabIds?: ReadonlySet<string>;
  /** Learner's known kanji characters. */
  knownKanjiChars?: ReadonlySet<string>;
  /** Maximum consecutive word segments to merge for longest-match lookup. Default: 7. */
  maxMergeTokens?: number;
  /** Coverage threshold for heuristic text level estimation. Default: 0.85 (85%). */
  heuristicCoverageThreshold?: number;
}

export interface AnalyzedToken {
  surface: string;
  lemma: string;
  reading: string | null;
  pos: string[];
  jlptLevel: AnalyzerJlptLevel | null;
  vocabId: string | null;
  glossEn: string | null;
  isWordLike: boolean;
  isKnown: boolean;
  isMatched: boolean;
  matchedVia: 'exact' | 'deinflect' | 'none';
  deinflectionChain: string[];
  startIndex: number;
  endIndex: number;
}

export interface AnalyzedKanji {
  character: string;
  occurrences: number;
  jlptLevel: AnalyzerJlptLevel | null;
  meanings: string[];
  isKnown: boolean;
  isMatched: boolean;
}

export interface LevelDistributionBucket {
  count: number;
  uniqueCount: number;
  pct: number;
}

export interface HeuristicTextLevel {
  level: AnalyzerJlptLevel | null;
  cumulativeCoveragePct: number;
  thresholdPct: number;
  isHeuristic: true;
  note: string;
}

export interface AnalysisResult {
  text: string;
  tokens: AnalyzedToken[];
  kanji: AnalyzedKanji[];
  stats: {
    totalWordTokens: number;
    uniqueVocabCount: number;
    matchedUniqueVocabCount: number;
    knownUniqueVocabCount: number;
    unknownUniqueVocabCount: number;
    dictionaryMatchPct: number;
    vocabCoveragePct: number;
    uniqueKanjiCount: number;
    knownKanjiCount: number;
    kanjiCoveragePct: number;
  };
  levelDistribution: Record<AnalyzerJlptLevel | 'unknown', LevelDistributionBucket>;
  heuristicTextLevel: HeuristicTextLevel;
}

const JLPT_ORDER: readonly AnalyzerJlptLevel[] = ['N5', 'N4', 'N3', 'N2', 'N1'] as const;
const KANJI_REGEX = /[\u4e00-\u9faf\u3400-\u4dbf]/;
const JP_CHAR_REGEX = /[\u3040-\u30ff\u4e00-\u9faf\u3400-\u4dbf]/;

interface RawSegment {
  segment: string;
  index: number;
  isWordLike: boolean;
}

function segmentJapanese(text: string): RawSegment[] {
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter('ja', { granularity: 'word' });
    const result: RawSegment[] = [];
    for (const part of segmenter.segment(text)) {
      result.push({
        segment: part.segment,
        index: part.index,
        isWordLike: Boolean(part.isWordLike),
      });
    }
    return result;
  }

  // Fallback regex segmentation if running in an older JS engine without Intl.Segmenter.
  const result: RawSegment[] = [];
  const regex = /[\u4e00-\u9faf\u3400-\u4dbf]+|[\u3040-\u309f]+|[\u30a0-\u30ff]+|[a-zA-Z0-9]+|./gs;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const seg = match[0];
    result.push({
      segment: seg,
      index: match.index,
      isWordLike: JP_CHAR_REGEX.test(seg) || /[a-zA-Z0-9]/.test(seg),
    });
  }
  return result;
}

function tryLookupWithDeinflect(
  surface: string,
  lookupVocab: (surface: string) => VocabMatch | null
): { match: VocabMatch; matchedVia: 'exact' | 'deinflect'; chain: string[] } | null {
  const exact = lookupVocab(surface);
  if (exact) {
    return { match: exact, matchedVia: 'exact', chain: [] };
  }

  const candidates = deinflect(surface);
  for (const cand of candidates) {
    if (cand.chain.length === 0 || cand.lemma === surface) continue;
    const hit = lookupVocab(cand.lemma);
    if (hit) {
      return { match: hit, matchedVia: 'deinflect', chain: cand.chain };
    }
  }

  return null;
}

/**
 * Analyze Japanese text using `Intl.Segmenter("ja")` + longest-match + `deinflect()`.
 */
export function analyzeJapaneseText(
  text: string,
  lookupVocab: (surface: string) => VocabMatch | null,
  lookupKanji?: (char: string) => KanjiMatch | null,
  options: AnalyzerOptions = {}
): AnalysisResult {
  const normalized = text.normalize('NFC');
  const maxMerge = Math.max(1, options.maxMergeTokens ?? 7);
  const threshold = options.heuristicCoverageThreshold ?? 0.85;
  const knownVocab = options.knownVocabIds;
  const knownKanji = options.knownKanjiChars;

  const rawSegments = segmentJapanese(normalized);
  const tokens: AnalyzedToken[] = [];

  let i = 0;
  while (i < rawSegments.length) {
    const seg = rawSegments[i];

    // Non-word punctuation/whitespace emits directly.
    if (!seg.isWordLike && !JP_CHAR_REGEX.test(seg.segment)) {
      tokens.push({
        surface: seg.segment,
        lemma: seg.segment,
        reading: null,
        pos: [],
        jlptLevel: null,
        vocabId: null,
        glossEn: null,
        isWordLike: false,
        isKnown: false,
        isMatched: false,
        matchedVia: 'none',
        deinflectionChain: [],
        startIndex: seg.index,
        endIndex: seg.index + seg.segment.length,
      });
      i += 1;
      continue;
    }

    // Attempt longest-match window merge (stops at whitespace/punctuation boundaries).
    let bestSpan = 1;
    let bestResult: { match: VocabMatch; matchedVia: 'exact' | 'deinflect'; chain: string[] } | null = null;
    let combined = '';

    const upper = Math.min(rawSegments.length, i + maxMerge);
    for (let j = i; j < upper; j++) {
      const part = rawSegments[j];
      if (j > i && !part.isWordLike && !JP_CHAR_REGEX.test(part.segment)) {
        break;
      }
      combined += part.segment;
      const found = tryLookupWithDeinflect(combined, lookupVocab);
      if (found) {
        bestSpan = j - i + 1;
        bestResult = found;
      }
    }

    const endSeg = rawSegments[i + bestSpan - 1];
    const spanSurface = normalized.slice(seg.index, endSeg.index + endSeg.segment.length);

    if (bestResult) {
      const m = bestResult.match;
      const isKnown = Boolean(knownVocab && (knownVocab.has(m.id) || knownVocab.has(m.lemma)));
      tokens.push({
        surface: spanSurface,
        lemma: m.lemma,
        reading: m.reading ?? null,
        pos: m.pos ?? [],
        jlptLevel: m.jlptLevel ?? null,
        vocabId: m.id,
        glossEn: m.glossEn ?? null,
        isWordLike: true,
        isKnown,
        isMatched: true,
        matchedVia: bestResult.matchedVia,
        deinflectionChain: bestResult.chain,
        startIndex: seg.index,
        endIndex: endSeg.index + endSeg.segment.length,
      });
    } else {
      const fallbackDeinflect = deinflect(spanSurface).find((c) => c.chain.length > 0);
      tokens.push({
        surface: spanSurface,
        lemma: fallbackDeinflect?.lemma ?? spanSurface,
        reading: fallbackDeinflect?.readingHint ?? null,
        pos: [],
        jlptLevel: null,
        vocabId: null,
        glossEn: null,
        isWordLike: seg.isWordLike,
        isKnown: Boolean(knownVocab && knownVocab.has(spanSurface)),
        isMatched: false,
        matchedVia: 'none',
        deinflectionChain: fallbackDeinflect?.chain ?? [],
        startIndex: seg.index,
        endIndex: seg.index + spanSurface.length,
      });
    }

    i += bestSpan;
  }

  // Extract kanji frequencies & lookup metadata.
  const kanjiCounts = new Map<string, number>();
  for (const ch of normalized) {
    if (KANJI_REGEX.test(ch)) {
      kanjiCounts.set(ch, (kanjiCounts.get(ch) ?? 0) + 1);
    }
  }

  const kanji: AnalyzedKanji[] = [];
  let knownKanjiCount = 0;
  for (const [char, occurrences] of kanjiCounts.entries()) {
    const kMatch = lookupKanji ? lookupKanji(char) : null;
    const isKnown = Boolean(knownKanji && knownKanji.has(char));
    if (isKnown) knownKanjiCount += 1;

    kanji.push({
      character: char,
      occurrences,
      jlptLevel: kMatch?.jlptLevel ?? null,
      meanings: kMatch?.meanings ?? [],
      isKnown,
      isMatched: Boolean(kMatch),
    });
  }

  // Compute unique vocab stats & JLPT distribution.
  const wordTokens = tokens.filter((t) => t.isWordLike);
  const uniqueByKey = new Map<string, AnalyzedToken>();
  const levelTokenCounts: Record<AnalyzerJlptLevel | 'unknown', number> = {
    N5: 0, N4: 0, N3: 0, N2: 0, N1: 0, unknown: 0,
  };
  const levelUniqueSets: Record<AnalyzerJlptLevel | 'unknown', Set<string>> = {
    N5: new Set(), N4: new Set(), N3: new Set(), N2: new Set(), N1: new Set(), unknown: new Set(),
  };

  for (const token of wordTokens) {
    const key = token.vocabId ?? token.lemma;
    const bucket: AnalyzerJlptLevel | 'unknown' = token.jlptLevel ?? 'unknown';
    levelTokenCounts[bucket] += 1;
    levelUniqueSets[bucket].add(key);

    if (!uniqueByKey.has(key)) {
      uniqueByKey.set(key, token);
    }
  }

  const uniqueTokens = Array.from(uniqueByKey.values());
  const uniqueVocabCount = uniqueTokens.length;
  const matchedUniqueVocabCount = uniqueTokens.filter((t) => t.isMatched).length;
  const knownUniqueVocabCount = uniqueTokens.filter((t) => t.isKnown).length;
  const unknownUniqueVocabCount = Math.max(0, uniqueVocabCount - knownUniqueVocabCount);

  const pct = (num: number, den: number) =>
    den > 0 ? Math.round((num / den) * 1000) / 10 : 0;

  const levelDistribution = {} as Record<AnalyzerJlptLevel | 'unknown', LevelDistributionBucket>;
  for (const lvl of [...JLPT_ORDER, 'unknown'] as const) {
    const uniqueCount = levelUniqueSets[lvl].size;
    levelDistribution[lvl] = {
      count: levelTokenCounts[lvl],
      uniqueCount,
      pct: pct(uniqueCount, uniqueVocabCount),
    };
  }

  // Heuristic text level: smallest JLPT level covering >= threshold (default 85%) of classified unique tokens.
  const classifiedUniqueTotal = JLPT_ORDER.reduce(
    (sum, lvl) => sum + levelUniqueSets[lvl].size,
    0
  );
  let cumulative = 0;
  let heuristicLevel: AnalyzerJlptLevel | null = null;
  let cumulativePct = 0;

  if (classifiedUniqueTotal > 0) {
    for (const lvl of JLPT_ORDER) {
      cumulative += levelUniqueSets[lvl].size;
      const cov = cumulative / classifiedUniqueTotal;
      if (cov >= threshold) {
        heuristicLevel = lvl;
        cumulativePct = Math.round(cov * 1000) / 10;
        break;
      }
    }
    if (!heuristicLevel) {
      heuristicLevel = 'N1';
      cumulativePct = Math.round((cumulative / classifiedUniqueTotal) * 1000) / 10;
    }
  }

  const thresholdPct = Math.round(threshold * 100);

  return {
    text: normalized,
    tokens,
    kanji,
    stats: {
      totalWordTokens: wordTokens.length,
      uniqueVocabCount,
      matchedUniqueVocabCount,
      knownUniqueVocabCount,
      unknownUniqueVocabCount,
      dictionaryMatchPct: pct(matchedUniqueVocabCount, uniqueVocabCount),
      vocabCoveragePct: pct(knownUniqueVocabCount, uniqueVocabCount),
      uniqueKanjiCount: kanji.length,
      knownKanjiCount,
      kanjiCoveragePct: pct(knownKanjiCount, kanji.length),
    },
    levelDistribution,
    heuristicTextLevel: {
      level: heuristicLevel,
      cumulativeCoveragePct: cumulativePct,
      thresholdPct,
      isHeuristic: true,
      note: heuristicLevel
        ? `Heuristic estimate only: ${heuristicLevel} is the lowest level covering at least ${thresholdPct}% (${cumulativePct}%) of classified unique tokens.`
        : 'Heuristic estimate unavailable: no JLPT-classified tokens found in text.',
    },
  };
}
