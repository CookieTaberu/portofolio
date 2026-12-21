/**
 * Assessment blueprint listing & deterministic text-section mock exam hydration.
 *
 * Explicitly marks every assessment `partialSimulation: true, listeningExcluded: true`.
 */

import { getCanonicalDb } from "../db/sqlite";
import type {
  AssessmentRow,
  AssessmentSectionRow,
  GrammarPatternRow,
  JlptLevel,
  KanaEntryRow,
  KanjiEntryRow,
  QuestionOptionRow,
  QuestionRow,
  ValidationStatus,
  VocabularyEntryRow,
} from "../db/types";
import { buildShuffleSeeded, type ExerciseItem } from "../engine";
import {
  buildConjugationExercise,
  buildDbQuestionExercise,
  buildGrammarExercise,
  buildKanaExercise,
  buildKanjiMeaningExercise,
  buildKanjiReadingExercise,
  buildVocabExercise,
} from "./exercises";
import { PARTIAL_SIMULATION_DISCLAIMER, parseJsonObject } from "./shared";

export interface AssessmentSectionDto {
  id: string;
  sectionNumber: number;
  title: string;
  titleJa: string | null;
  skillGroup: string;
  durationMinutes: number;
  questionCountTarget: number;
  description: string | null;
  taskBreakdown: Record<string, unknown> | null;
}

export interface AssessmentSummaryDto {
  id: string;
  slug: string;
  courseId: string;
  jlptLevel: JlptLevel | null;
  assessmentType: string;
  title: string;
  description: string;
  totalMinutes: number;
  isOfficialTiming: boolean;
  disclaimer: string;
  validationStatus: ValidationStatus;
  partialSimulation: true;
  listeningExcluded: true;
  sections: AssessmentSectionDto[];
}

export interface AssessmentDetailDto extends AssessmentSummaryDto {
  seed: string;
  totalQuestionsHydrated: number;
  sectionsWithQuestions: Array<
    AssessmentSectionDto & {
      questions: ExerciseItem[];
    }
  >;
}

function mapSection(s: AssessmentSectionRow): AssessmentSectionDto {
  return {
    id: s.id,
    sectionNumber: s.section_number,
    title: s.title,
    titleJa: s.title_ja,
    skillGroup: s.skill_group,
    durationMinutes: s.duration_minutes,
    questionCountTarget: s.question_count_target,
    description: s.description,
    taskBreakdown: parseJsonObject<Record<string, unknown>>(s.task_breakdown_json),
  };
}

export function listAssessments(params?: {
  courseId?: string | null;
  level?: string | null;
  type?: string | null;
}): {
  items: AssessmentSummaryDto[];
  total: number;
  partialSimulation: true;
  listeningExcluded: true;
  disclaimer: string;
} {
  const db = getCanonicalDb();
  const clauses: string[] = [];
  const args: string[] = [];

  if (params?.courseId) {
    clauses.push("a.course_id = ?");
    args.push(params.courseId.trim().toLowerCase());
  }
  if (params?.level) {
    clauses.push("a.jlpt_level = ?");
    args.push(params.level.trim().toUpperCase());
  }
  if (params?.type) {
    clauses.push("a.assessment_type = ?");
    args.push(params.type.trim().toLowerCase());
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = db
    .prepare(`SELECT * FROM assessments a ${where} ORDER BY a.rowid ASC`)
    .all(...args) as unknown as AssessmentRow[];

  const secStmt = db.prepare(
    `SELECT * FROM assessment_sections WHERE assessment_id = ? ORDER BY section_number ASC`
  );

  const items: AssessmentSummaryDto[] = rows.map((a) => {
    const sections = (secStmt.all(a.id) as unknown as AssessmentSectionRow[]).map(mapSection);
    return {
      id: a.id,
      slug: a.slug,
      courseId: a.course_id,
      jlptLevel: a.jlpt_level,
      assessmentType: a.assessment_type,
      title: a.title,
      description: a.description,
      totalMinutes: a.total_minutes,
      isOfficialTiming: a.is_official_timing === 1,
      disclaimer: a.disclaimer || PARTIAL_SIMULATION_DISCLAIMER,
      validationStatus: a.validation_status,
      partialSimulation: true,
      listeningExcluded: true,
      sections,
    };
  });

  return {
    items,
    total: items.length,
    partialSimulation: true,
    listeningExcluded: true,
    disclaimer: PARTIAL_SIMULATION_DISCLAIMER,
  };
}

export function getAssessmentDetail(idOrSlug: string, seedParam?: string | null): AssessmentDetailDto | null {
  const db = getCanonicalDb();
  const key = idOrSlug.trim();
  if (!key) return null;

  const row = db
    .prepare(`SELECT * FROM assessments WHERE id = ? OR slug = ? LIMIT 1`)
    .get(key, key) as unknown as AssessmentRow | undefined;

  if (!row) return null;

  const sectionRows = db
    .prepare(`SELECT * FROM assessment_sections WHERE assessment_id = ? ORDER BY section_number ASC`)
    .all(row.id) as unknown as AssessmentSectionRow[];

  const seed = seedParam?.trim() || `${row.id}_v1`;
  const level = row.jlpt_level;

  // Preload pools for deterministic section hydration
  const kanaPool = db
    .prepare(`SELECT * FROM kana_entries ORDER BY sort_order ASC LIMIT 160`)
    .all() as unknown as KanaEntryRow[];

  const kanjiPool = (
    level
      ? db.prepare(`SELECT * FROM kanji_entries WHERE jlpt_level = ? LIMIT 250`).all(level)
      : db.prepare(`SELECT * FROM kanji_entries WHERE jlpt_level IS NOT NULL LIMIT 250`).all()
  ) as unknown as KanjiEntryRow[];

  const vocabPool = (
    level
      ? db.prepare(`SELECT * FROM vocabulary_entries WHERE is_jlpt_core = 1 AND jlpt_level = ? LIMIT 300`).all(level)
      : db.prepare(`SELECT * FROM vocabulary_entries WHERE is_jlpt_core = 1 LIMIT 300`).all()
  ) as unknown as VocabularyEntryRow[];

  const grammarPool = (
    level
      ? db.prepare(`SELECT * FROM grammar_patterns WHERE jlpt_level = ? LIMIT 200`).all(level)
      : db.prepare(`SELECT * FROM grammar_patterns LIMIT 200`).all()
  ) as unknown as GrammarPatternRow[];

  const readingQuestions = (
    level
      ? db.prepare(`SELECT * FROM questions WHERE jlpt_level = ? ORDER BY id ASC`).all(level)
      : db.prepare(`SELECT * FROM questions ORDER BY id ASC LIMIT 30`).all()
  ) as unknown as QuestionRow[];

  const optStmt = db.prepare(
    `SELECT * FROM question_options WHERE question_id = ? ORDER BY sort_order ASC, option_key ASC`
  );

  // Also check explicit assessment_questions rows if present
  const linkedQStmt = db.prepare(
    `SELECT q.* FROM assessment_questions aq
     JOIN questions q ON q.id = aq.question_id
     WHERE aq.assessment_id = ? AND aq.section_id = ?
     ORDER BY aq.sort_order ASC`
  );

  const conjPool = vocabPool.filter((v) => v.verb_class !== null);

  let totalHydrated = 0;

  const sectionsWithQuestions = sectionRows.map((s) => {
    const secDto = mapSection(s);
    const targetCount = Math.max(1, Math.min(80, secDto.questionCountTarget));
    const secSeed = `${seed}_${s.id}`;
    const questions: ExerciseItem[] = [];

    // 1. Pull any explicitly linked DB questions first
    const linkedRows = linkedQStmt.all(row.id, s.id) as unknown as QuestionRow[];
    for (const lq of linkedRows) {
      if (questions.length >= targetCount) break;
      const opts = optStmt.all(lq.id) as unknown as QuestionOptionRow[];
      questions.push(buildDbQuestionExercise(lq, opts));
    }

    // 2. Deterministically fill according to skill_group
    const group = s.skill_group;
    const kShuf = buildShuffleSeeded(kanaPool, `${secSeed}_kana`);
    const kjShuf = buildShuffleSeeded(kanjiPool, `${secSeed}_kanji`);
    const vShuf = buildShuffleSeeded(vocabPool, `${secSeed}_vocab`);
    const gShuf = buildShuffleSeeded(grammarPool, `${secSeed}_grammar`);
    const cShuf = buildShuffleSeeded(conjPool, `${secSeed}_conj`);
    const rShuf = buildShuffleSeeded(readingQuestions, `${secSeed}_read`);

    if (group === "kana_foundations") {
      for (let i = 0; i < kShuf.length && questions.length < targetCount; i++) {
        questions.push(buildKanaExercise(kShuf[i], kanaPool, secSeed, questions.length));
      }
    } else if (group === "kanji") {
      for (let i = 0; i < kjShuf.length && questions.length < targetCount; i++) {
        questions.push(
          i % 2 === 0
            ? buildKanjiMeaningExercise(kjShuf[i], kanjiPool, secSeed, questions.length)
            : buildKanjiReadingExercise(kjShuf[i], kanjiPool, secSeed, questions.length)
        );
      }
    } else if (group === "vocabulary") {
      const kanjiShare = Math.floor(targetCount * 0.35);
      for (let i = 0; i < kjShuf.length && questions.length < kanjiShare; i++) {
        questions.push(
          i % 2 === 0
            ? buildKanjiReadingExercise(kjShuf[i], kanjiPool, secSeed, questions.length)
            : buildKanjiMeaningExercise(kjShuf[i], kanjiPool, secSeed, questions.length)
        );
      }
      for (let i = 0; i < vShuf.length && questions.length < targetCount; i++) {
        questions.push(buildVocabExercise(vShuf[i], vocabPool, secSeed, questions.length, i % 3 === 1));
      }
    } else if (group === "grammar") {
      for (let i = 0; i < gShuf.length && questions.length < targetCount; i++) {
        questions.push(buildGrammarExercise(gShuf[i], grammarPool, secSeed, questions.length));
      }
    } else if (group === "reading") {
      for (let i = 0; i < rShuf.length && questions.length < targetCount; i++) {
        const opts = optStmt.all(rShuf[i].id) as unknown as QuestionOptionRow[];
        questions.push(buildDbQuestionExercise(rShuf[i], opts));
      }
    } else if (group === "grammar_and_reading") {
      // Real reading comprehension questions first (up to ~30%)
      const readCap = Math.min(rShuf.length, Math.max(3, Math.floor(targetCount * 0.3)));
      for (let i = 0; i < readCap && questions.length < targetCount; i++) {
        const opts = optStmt.all(rShuf[i].id) as unknown as QuestionOptionRow[];
        questions.push(buildDbQuestionExercise(rShuf[i], opts));
      }
      // Conjugation slice
      const conjCap = Math.min(cShuf.length, Math.floor(targetCount * 0.2));
      for (let i = 0; i < conjCap && questions.length < targetCount; i++) {
        const ex = buildConjugationExercise(cShuf[i], secSeed, questions.length);
        if (ex) questions.push(ex);
      }
      // Fill remainder with grammar patterns
      for (let i = 0; i < gShuf.length && questions.length < targetCount; i++) {
        questions.push(buildGrammarExercise(gShuf[i], grammarPool, secSeed, questions.length));
      }
    } else {
      // language_knowledge_and_reading (N2/N1 unified text section)
      const readCap = Math.min(rShuf.length, Math.max(6, Math.floor(targetCount * 0.15)));
      const kjCap = Math.min(kjShuf.length, Math.floor(targetCount * 0.25));
      const gCap = Math.min(gShuf.length, Math.floor(targetCount * 0.3));
      const vCap = Math.min(vShuf.length, targetCount - readCap - kjCap - gCap);

      for (let i = 0; i < kjCap && questions.length < targetCount; i++) {
        questions.push(
          i % 2 === 0
            ? buildKanjiReadingExercise(kjShuf[i], kanjiPool, secSeed, questions.length)
            : buildKanjiMeaningExercise(kjShuf[i], kanjiPool, secSeed, questions.length)
        );
      }
      for (let i = 0; i < Math.max(0, vCap) && questions.length < targetCount; i++) {
        questions.push(buildVocabExercise(vShuf[i], vocabPool, secSeed, questions.length, i % 4 === 2));
      }
      for (let i = 0; i < gCap && questions.length < targetCount; i++) {
        questions.push(buildGrammarExercise(gShuf[i], grammarPool, secSeed, questions.length));
      }
      for (let i = 0; i < readCap && questions.length < targetCount; i++) {
        const opts = optStmt.all(rShuf[i].id) as unknown as QuestionOptionRow[];
        questions.push(buildDbQuestionExercise(rShuf[i], opts));
      }
    }

    // Safety fallback if pool ran short
    let fbIdx = 0;
    while (questions.length < targetCount && vShuf.length > 0) {
      questions.push(
        buildVocabExercise(vShuf[fbIdx % vShuf.length], vocabPool, `${secSeed}_fb_${fbIdx}`, questions.length)
      );
      fbIdx++;
    }

    totalHydrated += questions.length;
    return {
      ...secDto,
      questions: questions.slice(0, targetCount),
    };
  });

  const sections = sectionRows.map(mapSection);

  return {
    id: row.id,
    slug: row.slug,
    courseId: row.course_id,
    jlptLevel: row.jlpt_level,
    assessmentType: row.assessment_type,
    title: row.title,
    description: row.description,
    totalMinutes: row.total_minutes,
    isOfficialTiming: row.is_official_timing === 1,
    disclaimer: row.disclaimer || PARTIAL_SIMULATION_DISCLAIMER,
    validationStatus: row.validation_status,
    partialSimulation: true,
    listeningExcluded: true,
    sections,
    seed,
    totalQuestionsHydrated: totalHydrated,
    sectionsWithQuestions,
  };
}
