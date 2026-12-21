/**
 * Deterministic Non-Audio Exercise Generator.
 *
 * Generates validated exercises using real SQLite rows (kana, kanji, vocabulary,
 * grammar, and reading comprehension questions) across modes:
 * `current`, `cumulative`, `weakness`, `custom`, `placement`.
 *
 * Strictly zero audio / listening / speaking exercises.
 */

import { getCanonicalDb } from "../db/sqlite";
import type {
  GrammarPatternRow,
  JlptLevel,
  KanaEntryRow,
  KanjiEntryRow,
  QuestionOptionRow,
  QuestionRow,
  VocabularyEntryRow,
} from "../db/types";
import { buildShuffleSeeded, type ExerciseItem, type ExerciseOption } from "../engine";
import {
  COURSE_TO_LEVEL,
  JLPT_LEVEL_ORDER,
  clampInt,
  getCumulativeLevels,
  normalizeCourseId,
  normalizeJlptLevel,
  safeConjugate,
  sqlPlaceholders,
} from "./shared";

export type ExerciseMode = "current" | "cumulative" | "weakness" | "custom" | "placement";
export type ExerciseCategory =
  | "all"
  | "kana"
  | "kanji"
  | "vocab"
  | "grammar"
  | "conjugation"
  | "sentence";

export interface GeneratedExerciseBatch {
  mode: ExerciseMode;
  category: ExerciseCategory;
  level: JlptLevel | null;
  courseId: string | null;
  seed: string;
  count: number;
  items: ExerciseItem[];
}

function makeOptions(
  correctText: string,
  distractors: string[],
  seed: string,
  explanation?: string
): { options: ExerciseOption[]; correctOptionId: string } {
  const uniqueDistractors: string[] = [];
  const seen = new Set<string>([correctText.trim().toLowerCase()]);
  for (const d of distractors) {
    const clean = d.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueDistractors.push(clean);
    if (uniqueDistractors.length === 3) break;
  }

  const raw = [
    { text: correctText, isCorrect: true },
    ...uniqueDistractors.map((text) => ({ text, isCorrect: false })),
  ];
  const shuffled = buildShuffleSeeded(raw, seed);
  const labels = ["A", "B", "C", "D"];
  let correctOptionId = "opt_0";

  const options: ExerciseOption[] = shuffled.map((entry, idx) => {
    const id = `opt_${idx}`;
    if (entry.isCorrect) correctOptionId = id;
    return {
      id,
      label: labels[idx] ?? String(idx + 1),
      text: entry.text,
      isCorrect: entry.isCorrect,
      ...(entry.isCorrect && explanation ? { explanation } : {}),
    };
  });

  return { options, correctOptionId };
}

function levelScopeClause(
  col: string,
  level: JlptLevel | null,
  mode: ExerciseMode
): { sql: string; args: string[] } {
  if (!level) return { sql: `${col} IS NOT NULL`, args: [] };
  if (mode === "cumulative") {
    const lvls = getCumulativeLevels(level);
    return { sql: `${col} IN (${sqlPlaceholders(lvls.length)})`, args: lvls };
  }
  return { sql: `${col} = ?`, args: [level] };
}

export function buildKanaExercise(
  entry: KanaEntryRow,
  pool: KanaEntryRow[],
  seed: string,
  idx: number
): ExerciseItem {
  const distractors = buildShuffleSeeded(
    pool.filter((p) => p.character !== entry.character && p.romaji_hepburn !== entry.romaji_hepburn),
    `${seed}_kd_${idx}`
  )
    .slice(0, 6)
    .map((p) => p.romaji_hepburn);

  const { options, correctOptionId } = makeOptions(
    entry.romaji_hepburn,
    distractors,
    `${seed}_kopt_${idx}`,
    `${entry.character} (${entry.script}, ${entry.category}) is read "${entry.romaji_hepburn}".`
  );

  return {
    id: `ex_kana_${entry.id}_${idx}`,
    type: "kana_recognition",
    prompt: `Which romaji reading matches the ${entry.script} character「${entry.character}」?`,
    targetIds: [`tgt_kana_${entry.id}`],
    options,
    correctOptionId,
    explanation: entry.example_word
      ? `${entry.character} = "${entry.romaji_hepburn}". Example: ${entry.example_word} (${entry.example_reading ?? ""}) — ${entry.example_meaning ?? ""}.`
      : `${entry.character} is read "${entry.romaji_hepburn}".`,
    tags: ["kana", entry.script],
  };
}

export function buildKanjiMeaningExercise(
  entry: KanjiEntryRow,
  pool: KanjiEntryRow[],
  seed: string,
  idx: number
): ExerciseItem {
  const correct = entry.primary_meaning_en ?? "unknown";
  const distractors = buildShuffleSeeded(
    pool.filter((p) => p.id !== entry.id && p.primary_meaning_en && p.primary_meaning_en !== correct),
    `${seed}_kmd_${idx}`
  )
    .slice(0, 6)
    .map((p) => p.primary_meaning_en ?? "");

  const { options, correctOptionId } = makeOptions(
    correct,
    distractors,
    `${seed}_kmopt_${idx}`
  );

  const readingSummary = [
    entry.primary_on_reading ? `On: ${entry.primary_on_reading}` : null,
    entry.primary_kun_reading ? `Kun: ${entry.primary_kun_reading}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return {
    id: `ex_km_${entry.id}_${idx}`,
    type: "kanji_meaning",
    prompt: `What is the primary meaning of「${entry.character}」?`,
    targetIds: [`tgt_kanji_${entry.id}`],
    ...(entry.jlpt_level ? { jlptLevel: entry.jlpt_level } : {}),
    options,
    correctOptionId,
    explanation: `「${entry.character}」means "${correct}".${readingSummary ? ` (${readingSummary})` : ""}`,
    tags: ["kanji", "meaning"],
  };
}

export function buildKanjiReadingExercise(
  entry: KanjiEntryRow,
  pool: KanjiEntryRow[],
  seed: string,
  idx: number
): ExerciseItem {
  const preferKun = Boolean(entry.primary_kun_reading);
  const reading = (preferKun ? entry.primary_kun_reading : entry.primary_on_reading) ?? "";
  const label = preferKun ? "kun'yomi" : "on'yomi";

  const distractors = buildShuffleSeeded(
    pool.filter((p) => {
      const r = preferKun ? p.primary_kun_reading : p.primary_on_reading;
      return p.id !== entry.id && r && r !== reading;
    }),
    `${seed}_krd_${idx}`
  )
    .slice(0, 6)
    .map((p) => (preferKun ? p.primary_kun_reading : p.primary_on_reading) ?? "");

  const { options, correctOptionId } = makeOptions(reading, distractors, `${seed}_kropt_${idx}`);

  return {
    id: `ex_kr_${entry.id}_${idx}`,
    type: "kanji_reading",
    prompt: `Select the primary ${label} reading of「${entry.character}」(${entry.primary_meaning_en ?? ""}).`,
    targetIds: [`tgt_kanji_${entry.id}`],
    ...(entry.jlpt_level ? { jlptLevel: entry.jlpt_level } : {}),
    options,
    correctOptionId,
    acceptedAnswers: [reading],
    explanation: `Primary ${label} for「${entry.character}」is「${reading}」.`,
    tags: ["kanji", "reading"],
  };
}

export function buildVocabExercise(
  entry: VocabularyEntryRow,
  pool: VocabularyEntryRow[],
  seed: string,
  idx: number,
  reverse = false
): ExerciseItem {
  if (reverse) {
    const distractors = buildShuffleSeeded(
      pool.filter((p) => p.id !== entry.id && p.headword !== entry.headword),
      `${seed}_vrd_${idx}`
    )
      .slice(0, 6)
      .map((p) => `${p.headword}（${p.primary_reading}）`);

    const correct = `${entry.headword}（${entry.primary_reading}）`;
    const { options, correctOptionId } = makeOptions(correct, distractors, `${seed}_vropt_${idx}`);

    return {
      id: `ex_vrev_${entry.id}_${idx}`,
      type: "reverse_vocab_recall",
      prompt: `Which Japanese word means "${entry.primary_gloss_en}"?`,
      targetIds: [`tgt_vocab_${entry.id}`],
      ...(entry.jlpt_level ? { jlptLevel: entry.jlpt_level } : {}),
      options,
      correctOptionId,
      acceptedAnswers: [entry.headword, entry.primary_reading],
      explanation: `${entry.headword} (${entry.primary_reading}) — ${entry.primary_gloss_en}.`,
      tags: ["vocab", "recall"],
    };
  }

  const distractors = buildShuffleSeeded(
    pool.filter(
      (p) => p.id !== entry.id && p.primary_gloss_en.toLowerCase() !== entry.primary_gloss_en.toLowerCase()
    ),
    `${seed}_vd_${idx}`
  )
    .slice(0, 6)
    .map((p) => p.primary_gloss_en);

  const { options, correctOptionId } = makeOptions(
    entry.primary_gloss_en,
    distractors,
    `${seed}_vopt_${idx}`
  );

  return {
    id: `ex_voc_${entry.id}_${idx}`,
    type: "vocab_recall",
    prompt: `What does「${entry.headword}」（${entry.primary_reading}）mean?`,
    targetIds: [`tgt_vocab_${entry.id}`],
    ...(entry.jlpt_level ? { jlptLevel: entry.jlpt_level } : {}),
    options,
    correctOptionId,
    acceptedAnswers: [entry.primary_gloss_en],
    explanation: `${entry.headword} (${entry.primary_reading}) means "${entry.primary_gloss_en}".`,
    tags: ["vocab", "meaning"],
  };
}

export function buildGrammarExercise(
  entry: GrammarPatternRow,
  pool: GrammarPatternRow[],
  seed: string,
  idx: number
): ExerciseItem {
  const distractors = buildShuffleSeeded(
    pool.filter((p) => p.id !== entry.id && p.short_meaning !== entry.short_meaning),
    `${seed}_gd_${idx}`
  )
    .slice(0, 6)
    .map((p) => p.short_meaning);

  const { options, correctOptionId } = makeOptions(
    entry.short_meaning,
    distractors,
    `${seed}_gopt_${idx}`
  );

  const isParticle = entry.category === "particle";
  return {
    id: `ex_gr_${entry.id}_${idx}`,
    type: isParticle ? "particle_selection" : "grammar_completion",
    prompt: `What is the meaning or function of the grammar pattern「${entry.pattern}」?`,
    targetIds: [`tgt_grammar_${entry.id}`],
    jlptLevel: entry.jlpt_level,
    options,
    correctOptionId,
    explanation: `「${entry.pattern}」(${entry.jlpt_level}): ${entry.short_meaning}.`,
    tags: ["grammar", entry.category ?? "pattern"],
  };
}

export function buildConjugationExercise(
  entry: VocabularyEntryRow,
  seed: string,
  idx: number
): ExerciseItem | null {
  const forms = safeConjugate(entry.headword, entry.primary_reading, entry.verb_class);
  if (forms.length < 4) return null;

  const targetCandidates = forms.filter(
    (f) =>
      f.form !== "dictionary" &&
      f.surface !== "—" &&
      ["polite", "negative", "past", "negative_past", "te", "potential", "passive", "causative", "conditional_ba", "volitional", "desire_tai"].includes(
        f.form
      )
  );
  if (targetCandidates.length === 0) return null;

  const chosen = buildShuffleSeeded(targetCandidates, `${seed}_cf_${idx}`)[0];
  const distractors = buildShuffleSeeded(
    forms.filter((f) => f.form !== chosen.form && f.surface !== chosen.surface && f.surface !== "—"),
    `${seed}_cd_${idx}`
  )
    .slice(0, 5)
    .map((f) => f.surface);

  const { options, correctOptionId } = makeOptions(chosen.surface, distractors, `${seed}_copt_${idx}`);

  return {
    id: `ex_conj_${entry.id}_${chosen.form}_${idx}`,
    type: "verb_conjugation",
    prompt: `Conjugate「${entry.headword}」（${entry.primary_reading}, ${entry.verb_class}）into the ${chosen.label}.`,
    targetIds: [`tgt_vocab_${entry.id}`],
    ...(entry.jlpt_level ? { jlptLevel: entry.jlpt_level } : {}),
    options,
    correctOptionId,
    acceptedAnswers: [chosen.surface, chosen.reading],
    explanation: `${chosen.label}: ${chosen.surface} (${chosen.reading}). ${chosen.ruleSteps.join(" → ")}.`,
    tags: ["conjugation", entry.verb_class ?? "verb"],
  };
}

export function buildDbQuestionExercise(
  q: QuestionRow,
  opts: QuestionOptionRow[]
): ExerciseItem {
  let correctOptionId: string | undefined;
  const options: ExerciseOption[] = opts.map((o) => {
    const id = o.option_key;
    if (o.is_correct === 1) correctOptionId = id;
    return {
      id,
      label: o.option_key.toUpperCase(),
      text: o.label,
      isCorrect: o.is_correct === 1,
      ...(o.feedback ? { explanation: o.feedback } : {}),
    };
  });

  return {
    id: q.id,
    type: q.exercise_type,
    prompt: q.prompt,
    ...(q.context_text ? { context: q.context_text } : {}),
    ...(q.jlpt_level ? { jlptLevel: q.jlpt_level } : {}),
    options,
    correctOptionId,
    explanation: q.explanation,
    tags: [q.exercise_type],
  };
}

export function generateExercises(params?: {
  mode?: string | null;
  courseId?: string | null;
  level?: string | null;
  category?: string | null;
  count?: string | number | null;
  targetIds?: string | null;
  seed?: string | null;
}): GeneratedExerciseBatch {
  const db = getCanonicalDb();
  const modeRaw = (params?.mode ?? "current").trim().toLowerCase();
  const mode: ExerciseMode =
    modeRaw === "cumulative" ||
    modeRaw === "weakness" ||
    modeRaw === "custom" ||
    modeRaw === "placement"
      ? modeRaw
      : "current";

  const catRaw = (params?.category ?? "all").trim().toLowerCase();
  const category: ExerciseCategory =
    catRaw === "kana" ||
    catRaw === "kanji" ||
    catRaw === "vocab" ||
    catRaw === "grammar" ||
    catRaw === "conjugation" ||
    catRaw === "sentence"
      ? catRaw
      : "all";

  const count = clampInt(params?.count, 1, 40, 12);
  const courseId = normalizeCourseId(params?.courseId);
  let level = normalizeJlptLevel(params?.level);
  if (!level && courseId) {
    level = COURSE_TO_LEVEL[courseId];
  }
  if (!level && mode !== "placement" && courseId !== "foundations" && category !== "kana") {
    level = "N5";
  }

  const seed = params?.seed?.trim() || `${mode}_${category}_${level ?? courseId ?? "all"}_${count}`;
  const items: ExerciseItem[] = [];

  // Optional custom/weakness targetIds filter
  const targetIdList = (params?.targetIds ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 60);

  if (targetIdList.length > 0 && (mode === "custom" || mode === "weakness")) {
    const placeholders = sqlPlaceholders(targetIdList.length);
    const targets = db
      .prepare(
        `SELECT id, target_type, entity_id FROM learning_targets
         WHERE id IN (${placeholders}) OR entity_id IN (${placeholders})`
      )
      .all(...targetIdList, ...targetIdList) as Array<{
      id: string;
      target_type: string;
      entity_id: string;
    }>;

    const kanaPool = db.prepare(`SELECT * FROM kana_entries ORDER BY sort_order ASC LIMIT 120`).all() as unknown as KanaEntryRow[];
    const kanjiPool = db.prepare(`SELECT * FROM kanji_entries WHERE jlpt_level IS NOT NULL LIMIT 160`).all() as unknown as KanjiEntryRow[];
    const vocabPool = db.prepare(`SELECT * FROM vocabulary_entries WHERE is_jlpt_core = 1 LIMIT 200`).all() as unknown as VocabularyEntryRow[];
    const grammarPool = db.prepare(`SELECT * FROM grammar_patterns LIMIT 160`).all() as unknown as GrammarPatternRow[];

    const orderedTargets = buildShuffleSeeded(targets, `${seed}_tgt`);
    for (let i = 0; i < orderedTargets.length && items.length < count; i++) {
      const t = orderedTargets[i];
      if (t.target_type === "kana") {
        const k = kanaPool.find((r) => r.id === t.entity_id);
        if (k) items.push(buildKanaExercise(k, kanaPool, seed, items.length));
      } else if (t.target_type === "kanji") {
        const k = db.prepare(`SELECT * FROM kanji_entries WHERE id = ?`).get(t.entity_id) as unknown as KanjiEntryRow | undefined;
        if (k) items.push(buildKanjiMeaningExercise(k, kanjiPool, seed, items.length));
      } else if (t.target_type === "vocab") {
        const v = db.prepare(`SELECT * FROM vocabulary_entries WHERE id = ?`).get(t.entity_id) as unknown as VocabularyEntryRow | undefined;
        if (v) items.push(buildVocabExercise(v, vocabPool, seed, items.length, i % 3 === 1));
      } else if (t.target_type === "grammar") {
        const g = db.prepare(`SELECT * FROM grammar_patterns WHERE id = ?`).get(t.entity_id) as unknown as GrammarPatternRow | undefined;
        if (g) items.push(buildGrammarExercise(g, grammarPool, seed, items.length));
      }
    }

    if (items.length >= count) {
      return { mode, category, level, courseId, seed, count: items.length, items: items.slice(0, count) };
    }
  }

  // Placement spans Foundations kana + N5..N1 mixed
  if (mode === "placement") {
    const kanaPool = db.prepare(`SELECT * FROM kana_entries WHERE category IN ('basic', 'dakuten') LIMIT 80`).all() as unknown as KanaEntryRow[];
    const kanaPick = buildShuffleSeeded(kanaPool, `${seed}_pl_k`).slice(0, Math.min(3, Math.ceil(count * 0.2)));
    for (const k of kanaPick) {
      if (items.length >= count) break;
      items.push(buildKanaExercise(k, kanaPool, seed, items.length));
    }

    for (const lvl of JLPT_LEVEL_ORDER) {
      if (items.length >= count) break;
      const vRows = db.prepare(`SELECT * FROM vocabulary_entries WHERE is_jlpt_core = 1 AND jlpt_level = ? LIMIT 80`).all(lvl) as unknown as VocabularyEntryRow[];
      const kRows = db.prepare(`SELECT * FROM kanji_entries WHERE jlpt_level = ? LIMIT 80`).all(lvl) as unknown as KanjiEntryRow[];
      const gRows = db.prepare(`SELECT * FROM grammar_patterns WHERE jlpt_level = ? LIMIT 60`).all(lvl) as unknown as GrammarPatternRow[];

      const vShuf = buildShuffleSeeded(vRows, `${seed}_pl_v_${lvl}`);
      const kShuf = buildShuffleSeeded(kRows, `${seed}_pl_kj_${lvl}`);
      const gShuf = buildShuffleSeeded(gRows, `${seed}_pl_g_${lvl}`);

      if (vShuf[0] && items.length < count) items.push(buildVocabExercise(vShuf[0], vRows, seed, items.length));
      if (kShuf[0] && items.length < count) items.push(buildKanjiMeaningExercise(kShuf[0], kRows, seed, items.length));
      if (gShuf[0] && items.length < count) items.push(buildGrammarExercise(gShuf[0], gRows, seed, items.length));
    }

    return {
      mode,
      category,
      level: null,
      courseId,
      seed,
      count: items.length,
      items: buildShuffleSeeded(items, `${seed}_final`).slice(0, count),
    };
  }

  // Standard pools scoped by level/mode
  const wantKana = category === "kana" || (category === "all" && courseId === "foundations");
  const wantKanji = category === "kanji" || category === "all";
  const wantVocab = category === "vocab" || category === "all";
  const wantGrammar = category === "grammar" || category === "all";
  const wantConj = category === "conjugation" || (category === "all" && courseId !== "foundations");
  const wantSentence = category === "sentence";

  if (wantKana) {
    const kanaPool = db
      .prepare(`SELECT * FROM kana_entries ORDER BY sort_order ASC LIMIT 160`)
      .all() as unknown as KanaEntryRow[];
    const picked = buildShuffleSeeded(kanaPool, `${seed}_kana`);
    const target = category === "kana" ? count - items.length : Math.max(4, Math.floor(count * 0.6));
    for (let i = 0; i < picked.length && items.length < target; i++) {
      items.push(buildKanaExercise(picked[i], kanaPool, seed, items.length));
    }
  }

  const vScope = levelScopeClause("jlpt_level", level, mode);
  const kScope = levelScopeClause("jlpt_level", level, mode);
  const gScope = levelScopeClause("jlpt_level", level, mode);

  if (wantSentence) {
    const qRows = db
      .prepare(
        `SELECT * FROM questions WHERE ${levelScopeClause("jlpt_level", level, mode).sql} LIMIT 40`
      )
      .all(...levelScopeClause("jlpt_level", level, mode).args) as unknown as QuestionRow[];
    const optStmt = db.prepare(`SELECT * FROM question_options WHERE question_id = ? ORDER BY sort_order ASC`);
    for (const q of buildShuffleSeeded(qRows, `${seed}_sent`)) {
      if (items.length >= count) break;
      const opts = optStmt.all(q.id) as unknown as QuestionOptionRow[];
      items.push(buildDbQuestionExercise(q, opts));
    }
  }

  if (wantKanji && items.length < count) {
    const kRows = db
      .prepare(`SELECT * FROM kanji_entries WHERE ${kScope.sql} LIMIT 200`)
      .all(...kScope.args) as unknown as KanjiEntryRow[];
    const kShuf = buildShuffleSeeded(kRows, `${seed}_kanji`);
    const quota = category === "kanji" ? count : Math.ceil(count * 0.28);
    for (let i = 0; i < kShuf.length && items.length < count && (category === "kanji" || i < quota); i++) {
      items.push(
        i % 2 === 0
          ? buildKanjiMeaningExercise(kShuf[i], kRows, seed, items.length)
          : buildKanjiReadingExercise(kShuf[i], kRows, seed, items.length)
      );
    }
  }

  if (wantVocab && items.length < count) {
    const vRows = db
      .prepare(
        `SELECT * FROM vocabulary_entries WHERE is_jlpt_core = 1 AND ${vScope.sql} LIMIT 240`
      )
      .all(...vScope.args) as unknown as VocabularyEntryRow[];
    const vShuf = buildShuffleSeeded(vRows, `${seed}_vocab`);
    const quota = category === "vocab" ? count : Math.ceil(count * 0.3);
    for (let i = 0; i < vShuf.length && items.length < count && (category === "vocab" || i < quota); i++) {
      items.push(buildVocabExercise(vShuf[i], vRows, seed, items.length, i % 3 === 2));
    }
  }

  if (wantGrammar && items.length < count) {
    const gRows = db
      .prepare(`SELECT * FROM grammar_patterns WHERE ${gScope.sql} LIMIT 200`)
      .all(...gScope.args) as unknown as GrammarPatternRow[];
    const gShuf = buildShuffleSeeded(gRows, `${seed}_grammar`);
    const quota = category === "grammar" ? count : Math.ceil(count * 0.24);
    for (let i = 0; i < gShuf.length && items.length < count && (category === "grammar" || i < quota); i++) {
      items.push(buildGrammarExercise(gShuf[i], gRows, seed, items.length));
    }
  }

  if (wantConj && items.length < count) {
    const cRows = db
      .prepare(
        `SELECT * FROM vocabulary_entries
         WHERE verb_class IS NOT NULL AND is_jlpt_core = 1 AND ${vScope.sql}
         LIMIT 160`
      )
      .all(...vScope.args) as unknown as VocabularyEntryRow[];
    const cShuf = buildShuffleSeeded(cRows, `${seed}_conj`);
    for (let i = 0; i < cShuf.length && items.length < count; i++) {
      const ex = buildConjugationExercise(cShuf[i], seed, items.length);
      if (ex) items.push(ex);
    }
  }

  // Fallback fill with vocab if a category had fewer items than requested
  if (items.length < count) {
    const fallbackRows = db
      .prepare(`SELECT * FROM vocabulary_entries WHERE is_jlpt_core = 1 LIMIT 200`)
      .all() as unknown as VocabularyEntryRow[];
    const fbShuf = buildShuffleSeeded(fallbackRows, `${seed}_fb`);
    for (let i = 0; i < fbShuf.length && items.length < count; i++) {
      items.push(buildVocabExercise(fbShuf[i], fallbackRows, seed, items.length));
    }
  }

  return {
    mode,
    category,
    level,
    courseId,
    seed,
    count: Math.min(items.length, count),
    items: buildShuffleSeeded(items, `${seed}_order`).slice(0, count),
  };
}
