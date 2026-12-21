/**
 * Mistake Notebook Normalization, Classification & Grouping Engine.
 *
 * Classifies recurring error patterns into actionable categories and builds
 * human-readable summaries for targeted remediation.
 */

import type { ExerciseType } from './exercises';

export const MISTAKE_CATEGORIES = [
  'particle_confusion',
  'kana_confusion',
  'kanji_reading',
  'conjugation_error',
  'grammar_confusion',
  'vocab_recall',
  'other',
] as const;

export type MistakeCategory = (typeof MISTAKE_CATEGORIES)[number];

export interface RawMistakeRecord {
  id: string;
  targetId?: string;
  exerciseType?: ExerciseType;
  userAnswer: string;
  expectedAnswer: string;
  prompt?: string;
  mismatchHint?: string;
  tags?: string[];
  timestamp?: string;
}

export interface NormalizedMistake extends RawMistakeRecord {
  category: MistakeCategory;
  signature: string;
  normalizedUserAnswer: string;
  normalizedExpectedAnswer: string;
}

export interface MistakeGroup {
  category: MistakeCategory;
  label: string;
  count: number;
  uniqueTargets: string[];
  topConfusions: Array<{
    userAnswer: string;
    expectedAnswer: string;
    count: number;
  }>;
  latestTimestamp: string | null;
  summary: string;
  items: NormalizedMistake[];
}

export const MISTAKE_CATEGORY_LABELS: Record<MistakeCategory, string> = {
  particle_confusion: 'Particle Confusion',
  kana_confusion: 'Kana & Orthography Confusion',
  kanji_reading: 'Kanji Reading',
  conjugation_error: 'Conjugation Error',
  grammar_confusion: 'Grammar Pattern Confusion',
  vocab_recall: 'Vocabulary Recall',
  other: 'Other Errors',
};

const PARTICLES = new Set(['は', 'が', 'を', 'に', 'で', 'へ', 'と', 'も', 'の', 'や', 'か', 'ね', 'よ', 'から', 'まで', 'より']);

export function normalizeMistakeText(text: string): string {
  return text.normalize('NFC').replace(/\s+/g, ' ').trim();
}

/**
 * Infer the most specific error pattern category for a learner mistake.
 */
export function classifyMistakeCategory(input: RawMistakeRecord): MistakeCategory {
  const tags = (input.tags ?? []).map((t) => t.toLowerCase());
  const hint = (input.mismatchHint ?? '').toLowerCase();
  const userNorm = normalizeMistakeText(input.userAnswer);
  const expNorm = normalizeMistakeText(input.expectedAnswer);

  if (
    input.exerciseType === 'particle_selection' ||
    tags.some((t) => t.includes('particle') || t === '助詞') ||
    (PARTICLES.has(userNorm) && PARTICLES.has(expNorm))
  ) {
    return 'particle_confusion';
  }

  if (
    input.exerciseType === 'kana_recognition' ||
    tags.some((t) => t.includes('kana') || t.includes('dakuten') || t.includes('hiragana') || t.includes('katakana')) ||
    hint.includes('small っ') ||
    hint.includes('small kana') ||
    hint.includes('dakuten') ||
    hint.includes('handakuten') ||
    hint.includes('long vowel') ||
    hint.includes('kana script')
  ) {
    return 'kana_confusion';
  }

  if (
    input.exerciseType === 'kanji_reading' ||
    tags.some((t) => t.includes('kanji_reading') || t.includes('onyomi') || t.includes('kunyomi'))
  ) {
    return 'kanji_reading';
  }

  if (
    input.exerciseType === 'verb_conjugation' ||
    tags.some((t) => t.includes('conjugat') || t.includes('inflect'))
  ) {
    return 'conjugation_error';
  }

  if (
    input.exerciseType === 'grammar_completion' ||
    input.exerciseType === 'sentence_completion' ||
    input.exerciseType === 'sentence_rearrangement' ||
    input.exerciseType === 'error_identification' ||
    tags.some((t) => t.includes('grammar'))
  ) {
    return 'grammar_confusion';
  }

  if (
    input.exerciseType === 'vocab_recall' ||
    input.exerciseType === 'reverse_vocab_recall' ||
    input.exerciseType === 'kanji_meaning' ||
    tags.some((t) => t.includes('vocab'))
  ) {
    return 'vocab_recall';
  }

  return 'other';
}

export function normalizeMistake(input: RawMistakeRecord): NormalizedMistake {
  const category = classifyMistakeCategory(input);
  const normalizedUserAnswer = normalizeMistakeText(input.userAnswer);
  const normalizedExpectedAnswer = normalizeMistakeText(input.expectedAnswer);
  const signature = `${category}|${normalizedExpectedAnswer}|${normalizedUserAnswer}`;

  return {
    ...input,
    category,
    signature,
    normalizedUserAnswer,
    normalizedExpectedAnswer,
  };
}

/**
 * Group mistakes by error pattern category with frequency counts, top confused
 * pairs, and human-readable summaries.
 */
export function groupMistakes(records: readonly RawMistakeRecord[]): MistakeGroup[] {
  const byCategory = new Map<MistakeCategory, NormalizedMistake[]>();

  for (const raw of records) {
    const norm = normalizeMistake(raw);
    if (!byCategory.has(norm.category)) byCategory.set(norm.category, []);
    byCategory.get(norm.category)!.push(norm);
  }

  const groups: MistakeGroup[] = [];

  for (const [category, items] of byCategory.entries()) {
    const pairCounts = new Map<string, { userAnswer: string; expectedAnswer: string; count: number }>();
    const targetSet = new Set<string>();
    let latestTimestamp: string | null = null;

    for (const item of items) {
      if (item.targetId) targetSet.add(item.targetId);
      if (item.timestamp && (!latestTimestamp || item.timestamp > latestTimestamp)) {
        latestTimestamp = item.timestamp;
      }
      const pairKey = `${item.normalizedUserAnswer}=>${item.normalizedExpectedAnswer}`;
      const existing = pairCounts.get(pairKey);
      if (existing) {
        existing.count += 1;
      } else {
        pairCounts.set(pairKey, {
          userAnswer: item.normalizedUserAnswer,
          expectedAnswer: item.normalizedExpectedAnswer,
          count: 1,
        });
      }
    }

    const topConfusions = Array.from(pairCounts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const topPair = topConfusions[0];
    const label = MISTAKE_CATEGORY_LABELS[category];
    const summary = topPair
      ? `${items.length} ${label.toLowerCase()} error${items.length === 1 ? '' : 's'} — most frequent: "${topPair.userAnswer}" instead of "${topPair.expectedAnswer}" (${topPair.count}×).`
      : `${items.length} ${label.toLowerCase()} error${items.length === 1 ? '' : 's'}.`;

    groups.push({
      category,
      label,
      count: items.length,
      uniqueTargets: Array.from(targetSet),
      topConfusions,
      latestTimestamp,
      summary,
      items,
    });
  }

  return groups.sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
}
