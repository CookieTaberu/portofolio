/**
 * Courses, learning paths (units + lessons + prerequisites), and full lesson hydration queries.
 */

import { getCanonicalDb, renderSvgFromStrokes } from "../db/sqlite";
import type {
  CourseId,
  CourseRow,
  GrammarComparisonRow,
  GrammarPatternRow,
  JlptLevel,
  JlptLevelRow,
  KanaEntryRow,
  KanjiEntryRow,
  KanjiStrokeAssetRow,
  LearningObjectiveRow,
  LessonRow,
  PrerequisiteRelationRow,
  RadicalRow,
  ReadingPassageRow,
  StrokePath,
  UnitRow,
  VocabularyEntryRow,
} from "../db/types";
import { buildShuffleSeeded, type ExerciseItem } from "../engine";
import {
  buildConjugationExercise,
  buildGrammarExercise,
  buildKanaExercise,
  buildKanjiMeaningExercise,
  buildKanjiReadingExercise,
  buildVocabExercise,
} from "./exercises";
import { listAssessments } from "./assessments";
import {
  INDONESIAN_GLOSSES_AVAILABLE,
  normalizeCourseId,
  parseJsonArray,
  parseJsonObject,
  safeConjugate,
} from "./shared";

export interface CourseCountsDto {
  units: number;
  lessons: number;
  targets: number;
  kana: number;
  radicals: number;
  kanji: number;
  vocabulary: number;
  grammar: number;
  comparisons: number;
  readingPassages: number;
  assessments: number;
}

export interface CourseDto {
  id: CourseId;
  jlptLevel: JlptLevel | null;
  title: string;
  subtitle: string;
  description: string;
  accentHex: string;
  sortOrder: number;
  estimatedHours: number | null;
  isActive: boolean;
  publishedStatus: "published" | "draft";
  counts: CourseCountsDto;
  jlptMeta: {
    vocabSectionMinutes: number | null;
    grammarReadingSectionMinutes: number | null;
    combinedSectionMinutes: number | null;
    totalTextMinutes: number;
    targetKanjiCount: number;
    targetVocabCount: number;
    targetGrammarCount: number;
  } | null;
  datasetCoverage: {
    kanjiPct: number | null;
    vocabPct: number | null;
    grammarPct: number | null;
  };
}

export interface PrerequisiteEdgeDto {
  id: number;
  fromNodeType: string;
  fromNodeId: string;
  toNodeType: string;
  toNodeId: string;
  relationType: string;
  rationale: string | null;
}

function getCourseCounts(courseId: CourseId, jlptLevel: JlptLevel | null): CourseCountsDto {
  const db = getCanonicalDb();
  const units = (db.prepare(`SELECT COUNT(*) AS c FROM units WHERE course_id = ?`).get(courseId) as { c: number }).c;
  const lessons = (db.prepare(`SELECT COUNT(*) AS c FROM lessons WHERE course_id = ?`).get(courseId) as { c: number }).c;
  const targetRows = db
    .prepare(
      `SELECT target_type, COUNT(*) AS c
       FROM learning_targets
       WHERE primary_course_id = ?
       GROUP BY target_type`
    )
    .all(courseId) as Array<{ target_type: string; c: number }>;

  const byType: Record<string, number> = {};
  let targets = 0;
  for (const r of targetRows) {
    byType[r.target_type] = r.c;
    targets += r.c;
  }

  const readingPassages = jlptLevel
    ? (
        db
          .prepare(`SELECT COUNT(*) AS c FROM reading_passages WHERE jlpt_level = ?`)
          .get(jlptLevel) as { c: number }
      ).c
    : byType.reading ?? 0;

  const assessments = (
    db.prepare(`SELECT COUNT(*) AS c FROM assessments WHERE course_id = ?`).get(courseId) as { c: number }
  ).c;

  return {
    units,
    lessons,
    targets,
    kana: byType.kana ?? 0,
    radicals: byType.radical ?? 0,
    kanji: byType.kanji ?? 0,
    vocabulary: byType.vocab ?? 0,
    grammar: byType.grammar ?? 0,
    comparisons: byType.comparison ?? 0,
    readingPassages,
    assessments,
  };
}

function mapCourse(c: CourseRow, meta: JlptLevelRow | null): CourseDto {
  const counts = getCourseCounts(c.id, c.jlpt_level);
  const pct = (actual: number, target: number) =>
    target > 0 ? Math.min(100, Math.round((actual / target) * 1000) / 10) : null;

  return {
    id: c.id,
    jlptLevel: c.jlpt_level,
    title: c.title,
    subtitle: c.subtitle,
    description: c.description,
    accentHex: c.accent_hex,
    sortOrder: c.sort_order,
    estimatedHours: c.estimated_hours,
    isActive: c.is_active === 1,
    publishedStatus: c.is_active === 1 && counts.lessons > 0 ? "published" : "draft",
    counts,
    jlptMeta: meta
      ? {
          vocabSectionMinutes: meta.vocab_section_minutes,
          grammarReadingSectionMinutes: meta.grammar_reading_section_minutes,
          combinedSectionMinutes: meta.combined_section_minutes,
          totalTextMinutes: meta.total_text_minutes,
          targetKanjiCount: meta.target_kanji_count,
          targetVocabCount: meta.target_vocab_count,
          targetGrammarCount: meta.target_grammar_count,
        }
      : null,
    datasetCoverage: {
      kanjiPct: meta ? pct(counts.kanji, meta.target_kanji_count) : null,
      vocabPct: meta ? pct(counts.vocabulary, meta.target_vocab_count) : null,
      grammarPct: meta ? pct(counts.grammar, meta.target_grammar_count) : null,
    },
  };
}

export function listCourses(): {
  items: CourseDto[];
  globalCounts: {
    dictionaryVocabulary: number;
    jlptCoreVocabulary: number;
    totalKanji: number;
    jlptKanji: number;
    grammarPatterns: number;
    grammarComparisons: number;
    readingPassages: number;
    kanaEntries: number;
    radicals: number;
    strokeAssets: number;
  };
  indonesianGlossesAvailable: boolean;
} {
  const db = getCanonicalDb();
  const rows = db.prepare(`SELECT * FROM courses ORDER BY sort_order ASC`).all() as unknown as CourseRow[];
  const metaRows = db.prepare(`SELECT * FROM jlpt_levels`).all() as unknown as JlptLevelRow[];
  const metaMap = new Map<string, JlptLevelRow>(metaRows.map((m) => [m.id, m]));

  const globalCounts = {
    dictionaryVocabulary: (db.prepare(`SELECT COUNT(*) AS c FROM vocabulary_entries`).get() as { c: number }).c,
    jlptCoreVocabulary: (db.prepare(`SELECT COUNT(*) AS c FROM vocabulary_entries WHERE is_jlpt_core = 1`).get() as { c: number }).c,
    totalKanji: (db.prepare(`SELECT COUNT(*) AS c FROM kanji_entries`).get() as { c: number }).c,
    jlptKanji: (db.prepare(`SELECT COUNT(*) AS c FROM kanji_entries WHERE jlpt_level IS NOT NULL`).get() as { c: number }).c,
    grammarPatterns: (db.prepare(`SELECT COUNT(*) AS c FROM grammar_patterns`).get() as { c: number }).c,
    grammarComparisons: (db.prepare(`SELECT COUNT(*) AS c FROM grammar_comparisons`).get() as { c: number }).c,
    readingPassages: (db.prepare(`SELECT COUNT(*) AS c FROM reading_passages`).get() as { c: number }).c,
    kanaEntries: (db.prepare(`SELECT COUNT(*) AS c FROM kana_entries`).get() as { c: number }).c,
    radicals: (db.prepare(`SELECT COUNT(*) AS c FROM radicals`).get() as { c: number }).c,
    strokeAssets: (db.prepare(`SELECT COUNT(*) AS c FROM kanji_stroke_assets`).get() as { c: number }).c,
  };

  return {
    items: rows.map((r) => mapCourse(r, r.jlpt_level ? metaMap.get(r.jlpt_level) ?? null : null)),
    globalCounts,
    indonesianGlossesAvailable: INDONESIAN_GLOSSES_AVAILABLE,
  };
}

export function getCourseById(rawCourseId: string) {
  const db = getCanonicalDb();
  const courseId = normalizeCourseId(rawCourseId);
  if (!courseId) return null;

  const row = db.prepare(`SELECT * FROM courses WHERE id = ? LIMIT 1`).get(courseId) as unknown as CourseRow | undefined;
  if (!row) return null;

  const meta = row.jlpt_level
    ? (db.prepare(`SELECT * FROM jlpt_levels WHERE id = ? LIMIT 1`).get(row.jlpt_level) as unknown as JlptLevelRow | undefined) ?? null
    : null;

  const prereqs = (
    db
      .prepare(
        `SELECT * FROM prerequisite_relations
         WHERE (from_node_type = 'course' AND from_node_id = ?)
            OR (to_node_type = 'course' AND to_node_id = ?)`
      )
      .all(courseId, courseId) as unknown as PrerequisiteRelationRow[]
  ).map((p) => ({
    id: p.id,
    fromNodeType: p.from_node_type,
    fromNodeId: p.from_node_id,
    toNodeType: p.to_node_type,
    toNodeId: p.to_node_id,
    relationType: p.relation_type,
    rationale: p.rationale,
  }));

  const units = db
    .prepare(`SELECT * FROM units WHERE course_id = ? ORDER BY sort_order ASC, unit_number ASC`)
    .all(courseId) as unknown as UnitRow[];

  const assessments = listAssessments({ courseId }).items;

  return {
    ...mapCourse(row, meta),
    prerequisites: prereqs,
    unitsPreview: units.map((u) => ({
      id: u.id,
      unitNumber: u.unit_number,
      slug: u.slug,
      title: u.title,
      titleJa: u.title_ja,
      description: u.description,
      focusTags: parseJsonArray<string>(u.focus_tags_json),
      estimatedMinutes: u.estimated_minutes,
    })),
    assessments,
  };
}

export function getCoursePath(rawCourseId: string) {
  const db = getCanonicalDb();
  const courseId = normalizeCourseId(rawCourseId);
  if (!courseId) return null;

  const course = db.prepare(`SELECT * FROM courses WHERE id = ? LIMIT 1`).get(courseId) as unknown as CourseRow | undefined;
  if (!course) return null;

  const units = db
    .prepare(`SELECT * FROM units WHERE course_id = ? ORDER BY sort_order ASC, unit_number ASC`)
    .all(courseId) as unknown as UnitRow[];

  const lessons = db
    .prepare(`SELECT * FROM lessons WHERE course_id = ? ORDER BY unit_id ASC, sort_order ASC, lesson_number ASC`)
    .all(courseId) as unknown as LessonRow[];

  const lessonCountRows = db
    .prepare(
      `SELECT ca.lesson_id, lt.target_type, COUNT(*) AS c
       FROM curriculum_assignments ca
       JOIN learning_targets lt ON lt.id = ca.target_id
       WHERE ca.course_id = ? AND ca.lesson_id IS NOT NULL
       GROUP BY ca.lesson_id, lt.target_type`
    )
    .all(courseId) as Array<{ lesson_id: string; target_type: string; c: number }>;

  const countsByLesson = new Map<string, { total: number; byType: Record<string, number> }>();
  for (const r of lessonCountRows) {
    const entry = countsByLesson.get(r.lesson_id) ?? { total: 0, byType: {} };
    entry.total += r.c;
    entry.byType[r.target_type] = r.c;
    countsByLesson.set(r.lesson_id, entry);
  }

  const lessonsByUnit = new Map<string, LessonRow[]>();
  for (const l of lessons) {
    const arr = lessonsByUnit.get(l.unit_id) ?? [];
    arr.push(l);
    lessonsByUnit.set(l.unit_id, arr);
  }

  const unitIds = new Set(units.map((u) => u.id));
  const lessonIds = new Set(lessons.map((l) => l.id));

  const allPrereqs = db
    .prepare(`SELECT * FROM prerequisite_relations`)
    .all() as unknown as PrerequisiteRelationRow[];

  const prerequisites: PrerequisiteEdgeDto[] = allPrereqs
    .filter(
      (p) =>
        (p.from_node_type === "course" && p.from_node_id === courseId) ||
        (p.to_node_type === "course" && p.to_node_id === courseId) ||
        (p.from_node_type === "unit" && unitIds.has(p.from_node_id)) ||
        (p.to_node_type === "unit" && unitIds.has(p.to_node_id)) ||
        (p.from_node_type === "lesson" && lessonIds.has(p.from_node_id)) ||
        (p.to_node_type === "lesson" && lessonIds.has(p.to_node_id))
    )
    .map((p) => ({
      id: p.id,
      fromNodeType: p.from_node_type,
      fromNodeId: p.from_node_id,
      toNodeType: p.to_node_type,
      toNodeId: p.to_node_id,
      relationType: p.relation_type,
      rationale: p.rationale,
    }));

  const hydratedUnits = units.map((u) => {
    const uLessons = (lessonsByUnit.get(u.id) ?? []).sort((a, b) => a.sort_order - b.sort_order || a.lesson_number - b.lesson_number);
    let unitTargetTotal = 0;
    const mappedLessons = uLessons.map((l) => {
      const tc = countsByLesson.get(l.id) ?? { total: 0, byType: {} };
      unitTargetTotal += tc.total;
      return {
        id: l.id,
        unitId: l.unit_id,
        lessonNumber: l.lesson_number,
        slug: l.slug,
        title: l.title,
        lessonType: l.lesson_type,
        summary: l.summary,
        estimatedMinutes: l.estimated_minutes,
        sortOrder: l.sort_order,
        validationStatus: l.validation_status,
        targetCount: tc.total,
        targetCountsByType: tc.byType,
      };
    });

    return {
      id: u.id,
      courseId: u.course_id,
      unitNumber: u.unit_number,
      slug: u.slug,
      title: u.title,
      titleJa: u.title_ja,
      description: u.description,
      focusTags: parseJsonArray<string>(u.focus_tags_json),
      estimatedMinutes: u.estimated_minutes,
      sortOrder: u.sort_order,
      targetCount: unitTargetTotal,
      lessonCount: mappedLessons.length,
      lessons: mappedLessons,
    };
  });

  return {
    course: {
      id: course.id,
      jlptLevel: course.jlpt_level,
      title: course.title,
      subtitle: course.subtitle,
      accentHex: course.accent_hex,
    },
    unitCount: hydratedUnits.length,
    lessonCount: lessons.length,
    units: hydratedUnits,
    prerequisites,
  };
}

export function getLessonDetail(lessonId: string) {
  const db = getCanonicalDb();
  const id = lessonId.trim();
  if (!id) return null;

  const lesson = db.prepare(`SELECT * FROM lessons WHERE id = ? LIMIT 1`).get(id) as unknown as LessonRow | undefined;
  if (!lesson) return null;

  const unit = db.prepare(`SELECT * FROM units WHERE id = ? LIMIT 1`).get(lesson.unit_id) as unknown as UnitRow | undefined;
  const course = db.prepare(`SELECT * FROM courses WHERE id = ? LIMIT 1`).get(lesson.course_id) as unknown as CourseRow | undefined;

  const objectives = (
    db
      .prepare(`SELECT * FROM learning_objectives WHERE lesson_id = ? ORDER BY sort_order ASC`)
      .all(lesson.id) as unknown as LearningObjectiveRow[]
  ).map((o) => ({
    id: o.id,
    code: o.code,
    statement: o.statement,
    skillDomain: o.skill_domain,
  }));

  const prereqs = (
    db
      .prepare(
        `SELECT * FROM prerequisite_relations
         WHERE (to_node_type = 'lesson' AND to_node_id = ?)
            OR (from_node_type = 'lesson' AND from_node_id = ?)`
      )
      .all(lesson.id, lesson.id) as unknown as PrerequisiteRelationRow[]
  ).map((p) => ({
    id: p.id,
    fromNodeType: p.from_node_type,
    fromNodeId: p.from_node_id,
    toNodeType: p.to_node_type,
    toNodeId: p.to_node_id,
    relationType: p.relation_type,
    rationale: p.rationale,
  }));

  const siblingLessons = db
    .prepare(`SELECT id, title, lesson_number FROM lessons WHERE unit_id = ? ORDER BY sort_order ASC, lesson_number ASC`)
    .all(lesson.unit_id) as Array<{ id: string; title: string; lesson_number: number }>;
  const idx = siblingLessons.findIndex((s) => s.id === lesson.id);

  // Assigned learning targets for this lesson
  const assignments = db
    .prepare(
      `SELECT ca.role, lt.id AS target_id, lt.target_type, lt.entity_id, lt.canonical_label, lt.jlpt_level
       FROM curriculum_assignments ca
       JOIN learning_targets lt ON lt.id = ca.target_id
       WHERE ca.lesson_id = ?
       ORDER BY ca.sort_order ASC, lt.id ASC`
    )
    .all(lesson.id) as Array<{
    role: string;
    target_id: string;
    target_type: string;
    entity_id: string;
    canonical_label: string;
    jlpt_level: JlptLevel | null;
  }>;

  const strokeStmt = db.prepare(
    `SELECT asset_key, stroke_count, view_box, strokes_json FROM kanji_stroke_assets WHERE character = ? LIMIT 1`
  );
  const exampleStmt = db.prepare(
    `SELECT id, japanese_text, furigana_text, english_text, indonesian_text, tatoeba_id
     FROM example_sentences
     WHERE entity_type = ? AND entity_id = ?
     ORDER BY sort_order ASC
     LIMIT 3`
  );

  const kanaItems: Array<Record<string, unknown>> = [];
  const radicalItems: Array<Record<string, unknown>> = [];
  const kanjiItems: Array<Record<string, unknown>> = [];
  const vocabItems: Array<Record<string, unknown>> = [];
  const grammarItems: Array<Record<string, unknown>> = [];
  const comparisonItems: Array<Record<string, unknown>> = [];
  const readingItems: Array<Record<string, unknown>> = [];

  const rawKanaRows: KanaEntryRow[] = [];
  const rawKanjiRows: KanjiEntryRow[] = [];
  const rawVocabRows: VocabularyEntryRow[] = [];
  const rawGrammarRows: GrammarPatternRow[] = [];

  for (const a of assignments) {
    if (a.target_type === "kana") {
      const k = db.prepare(`SELECT * FROM kana_entries WHERE id = ?`).get(a.entity_id) as unknown as KanaEntryRow | undefined;
      if (!k) continue;
      rawKanaRows.push(k);
      const sa = strokeStmt.get(k.character) as Pick<KanjiStrokeAssetRow, "asset_key" | "stroke_count" | "view_box" | "strokes_json"> | undefined;
      kanaItems.push({
        targetId: a.target_id,
        id: k.id,
        character: k.character,
        script: k.script,
        category: k.category,
        rowLabel: k.row_label,
        columnLabel: k.column_label,
        romajiHepburn: k.romaji_hepburn,
        strokeCount: k.stroke_count,
        pronunciationNote: k.pronunciation_note,
        confusableWith: parseJsonArray<string>(k.confusable_with_json),
        exampleWord: k.example_word,
        exampleReading: k.example_reading,
        exampleMeaning: k.example_meaning,
        hasStrokeData: Boolean(sa),
      });
    } else if (a.target_type === "radical") {
      const r = db.prepare(`SELECT * FROM radicals WHERE id = ?`).get(a.entity_id) as unknown as RadicalRow | undefined;
      if (!r) continue;
      radicalItems.push({
        targetId: a.target_id,
        id: r.id,
        number: r.number,
        character: r.character,
        variantForms: parseJsonArray<string>(r.variant_forms_json),
        nameJa: r.name_ja,
        nameEn: r.name_en,
        meaning: r.meaning,
        strokeCount: r.stroke_count,
        positionCategory: r.position_category,
        exampleKanji: parseJsonArray<string>(r.example_kanji_json),
        mnemonicHint: r.mnemonic_hint,
      });
    } else if (a.target_type === "kanji") {
      const k = db.prepare(`SELECT * FROM kanji_entries WHERE id = ?`).get(a.entity_id) as unknown as KanjiEntryRow | undefined;
      if (!k) continue;
      rawKanjiRows.push(k);
      const sa = strokeStmt.get(k.character) as Pick<KanjiStrokeAssetRow, "asset_key" | "stroke_count" | "view_box" | "strokes_json"> | undefined;
      const strokes = sa ? parseJsonArray<StrokePath>(sa.strokes_json) : [];
      kanjiItems.push({
        targetId: a.target_id,
        id: k.id,
        character: k.character,
        jlptLevel: k.jlpt_level,
        historicalJlpt4Level: k.historical_jlpt_4level,
        strokeCount: k.stroke_count,
        grade: k.grade,
        primaryOnReading: k.primary_on_reading,
        primaryKunReading: k.primary_kun_reading,
        primaryMeaningEn: k.primary_meaning_en,
        classicalRadicalChar: k.classical_radical_char,
        classicalRadicalNumber: k.classical_radical_number,
        hasStrokeData: Boolean(sa),
        strokeSvgPreview: sa ? renderSvgFromStrokes(strokes, { viewBox: sa.view_box || "0 0 109 109", showNumbers: false }) : null,
      });
    } else if (a.target_type === "vocab") {
      const v = db.prepare(`SELECT * FROM vocabulary_entries WHERE id = ?`).get(a.entity_id) as unknown as VocabularyEntryRow | undefined;
      if (!v) continue;
      rawVocabRows.push(v);
      const examples = exampleStmt.all("vocab", v.id) as Array<{
        id: string;
        japanese_text: string;
        furigana_text: string | null;
        english_text: string;
        indonesian_text: string | null;
        tatoeba_id: number | null;
      }>;
      vocabItems.push({
        targetId: a.target_id,
        id: v.id,
        jmdictId: v.jmdict_id,
        headword: v.headword,
        primaryReading: v.primary_reading,
        romaji: v.romaji,
        primaryGlossEn: v.primary_gloss_en,
        jlptLevel: v.jlpt_level,
        primaryPos: v.primary_pos,
        pos: parseJsonArray<string>(v.pos_json),
        verbClass: v.verb_class,
        transitivity: v.transitivity,
        hasConjugations: Boolean(v.verb_class && safeConjugate(v.headword, v.primary_reading, v.verb_class).length > 0),
        examples: examples.map((e) => ({
          id: e.id,
          japaneseText: e.japanese_text,
          furiganaText: e.furigana_text,
          englishText: e.english_text,
          tatoebaId: e.tatoeba_id,
        })),
      });
    } else if (a.target_type === "grammar") {
      const g = db.prepare(`SELECT * FROM grammar_patterns WHERE id = ?`).get(a.entity_id) as unknown as GrammarPatternRow | undefined;
      if (!g) continue;
      rawGrammarRows.push(g);
      const examples = exampleStmt.all("grammar", g.id) as Array<{
        id: string;
        japanese_text: string;
        furigana_text: string | null;
        english_text: string;
      }>;
      grammarItems.push({
        targetId: a.target_id,
        id: g.id,
        slug: g.slug,
        pattern: g.pattern,
        reading: g.reading,
        romaji: g.romaji,
        jlptLevel: g.jlpt_level,
        category: g.category,
        shortMeaning: g.short_meaning,
        explanationEn: g.explanation_en,
        examples: examples.map((e) => ({
          id: e.id,
          japaneseText: e.japanese_text,
          furiganaText: e.furigana_text,
          englishText: e.english_text,
        })),
      });
    } else if (a.target_type === "comparison") {
      const c = db.prepare(`SELECT * FROM grammar_comparisons WHERE id = ?`).get(a.entity_id) as unknown as GrammarComparisonRow | undefined;
      if (!c) continue;
      comparisonItems.push({
        targetId: a.target_id,
        id: c.id,
        slug: c.slug,
        title: c.title,
        jlptLevel: c.jlpt_level,
        patternLabels: parseJsonArray<string>(c.pattern_labels_json),
        summary: c.summary,
        coreContrast: parseJsonArray<unknown>(c.core_contrast_json),
        decisionRules: parseJsonArray<unknown>(c.decision_rules_json),
        examples: parseJsonArray<unknown>(c.examples_json),
        commonMistakes: parseJsonArray<unknown>(c.common_mistakes_json),
      });
    } else if (a.target_type === "reading") {
      const r = db.prepare(`SELECT * FROM reading_passages WHERE id = ?`).get(a.entity_id) as unknown as ReadingPassageRow | undefined;
      if (!r) continue;
      readingItems.push({
        targetId: a.target_id,
        id: r.id,
        slug: r.slug,
        title: r.title,
        titleFurigana: r.title_furigana,
        jlptLevel: r.jlpt_level,
        textType: r.text_type,
        characterCount: r.character_count,
        estimatedMinutes: r.estimated_minutes,
      });
    }
  }

  // Auto-generate deterministic lesson exercises from hydrated lesson items
  const exercises: ExerciseItem[] = [];
  const exSeed = `lesson_${lesson.id}`;
  const MAX_LESSON_EX = 8;

  if (rawKanaRows.length > 0) {
    const kanaPool = db.prepare(`SELECT * FROM kana_entries LIMIT 120`).all() as unknown as KanaEntryRow[];
    for (const k of buildShuffleSeeded(rawKanaRows, `${exSeed}_k`)) {
      if (exercises.length >= MAX_LESSON_EX) break;
      exercises.push(buildKanaExercise(k, kanaPool, exSeed, exercises.length));
    }
  }
  if (rawKanjiRows.length > 0 && exercises.length < MAX_LESSON_EX) {
    const kPool = db.prepare(`SELECT * FROM kanji_entries WHERE jlpt_level IS NOT NULL LIMIT 160`).all() as unknown as KanjiEntryRow[];
    for (const [i, k] of buildShuffleSeeded(rawKanjiRows, `${exSeed}_kj`).entries()) {
      if (exercises.length >= MAX_LESSON_EX) break;
      exercises.push(
        i % 2 === 0
          ? buildKanjiMeaningExercise(k, kPool, exSeed, exercises.length)
          : buildKanjiReadingExercise(k, kPool, exSeed, exercises.length)
      );
    }
  }
  if (rawVocabRows.length > 0 && exercises.length < MAX_LESSON_EX) {
    const vPool = db.prepare(`SELECT * FROM vocabulary_entries WHERE is_jlpt_core = 1 LIMIT 200`).all() as unknown as VocabularyEntryRow[];
    for (const [i, v] of buildShuffleSeeded(rawVocabRows, `${exSeed}_v`).entries()) {
      if (exercises.length >= MAX_LESSON_EX) break;
      if (v.verb_class && i === 0) {
        const conj = buildConjugationExercise(v, exSeed, exercises.length);
        if (conj) {
          exercises.push(conj);
          continue;
        }
      }
      exercises.push(buildVocabExercise(v, vPool, exSeed, exercises.length, i % 3 === 1));
    }
  }
  if (rawGrammarRows.length > 0 && exercises.length < MAX_LESSON_EX) {
    const gPool = db.prepare(`SELECT * FROM grammar_patterns LIMIT 160`).all() as unknown as GrammarPatternRow[];
    for (const g of buildShuffleSeeded(rawGrammarRows, `${exSeed}_g`)) {
      if (exercises.length >= MAX_LESSON_EX) break;
      exercises.push(buildGrammarExercise(g, gPool, exSeed, exercises.length));
    }
  }

  return {
    id: lesson.id,
    unitId: lesson.unit_id,
    courseId: lesson.course_id,
    lessonNumber: lesson.lesson_number,
    slug: lesson.slug,
    title: lesson.title,
    lessonType: lesson.lesson_type,
    summary: lesson.summary,
    estimatedMinutes: lesson.estimated_minutes,
    validationStatus: lesson.validation_status,
    content: parseJsonObject<Record<string, unknown>>(lesson.content_json),
    unit: unit
      ? { id: unit.id, title: unit.title, titleJa: unit.title_ja, unitNumber: unit.unit_number }
      : null,
    course: course
      ? { id: course.id, title: course.title, jlptLevel: course.jlpt_level, accentHex: course.accent_hex }
      : null,
    navigation: {
      previousLessonId: idx > 0 ? siblingLessons[idx - 1].id : null,
      nextLessonId: idx >= 0 && idx < siblingLessons.length - 1 ? siblingLessons[idx + 1].id : null,
    },
    objectives,
    prerequisites: prereqs,
    items: {
      kana: kanaItems,
      radicals: radicalItems,
      kanji: kanjiItems,
      vocabulary: vocabItems,
      grammar: grammarItems,
      comparisons: comparisonItems,
      readingPassages: readingItems,
    },
    exercises,
    indonesianGlossesAvailable: INDONESIAN_GLOSSES_AVAILABLE,
  };
}
