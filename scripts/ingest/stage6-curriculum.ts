import type { SqliteDatabase as DatabaseSync } from "../../src/lib/jp/db/sqlite-driver";
import {
  ALL_JLPT_UNITS,
  CONFUSABLE_PAIRS,
  CORE_RADICALS,
  COURSE_DEFINITIONS,
  FOUNDATIONS_UNITS,
  GRAMMAR_COMPARISONS,
  HIRAGANA_ENTRIES,
  KATAKANA_ENTRIES,
  LONG_VOWEL_RULES,
  MOCK_EXAM_BLUEPRINTS,
  PREREQUISITE_RELATIONS,
  PRONUNCIATION_RULES,
  READING_PASSAGES,
} from "../../data/curriculum";
import {
  CLASSIFICATION_SOURCE_IDS,
  JLPT_LEVELS,
  LICENSE_IDS,
  SOURCE_IDS,
  type JlptLevelUpper,
} from "./config";
import type { Stage5Result } from "./stage5-openjlpt";
import { balancedChunks, isKanjiChar } from "./utils";

export interface Stage6Result {
  coursesCount: number;
  kanaCount: number;
  radicalsCount: number;
  unitsCount: number;
  lessonsCount: number;
  maxTargetsPerLesson: number;
  minTargetsPerContentLesson: number;
  assignmentsCount: number;
  prerequisitesCount: number;
  comparisonsCount: number;
  readingsCount: number;
  questionsCount: number;
  assessmentsCount: number;
  assessmentSectionsCount: number;
}

const JLPT_TIMING: Record<
  JlptLevelUpper,
  { vocab: number | null; grammarReading: number | null; combined: number | null; total: number; desc: string }
> = {
  N5: { vocab: 20, grammarReading: 40, combined: null, total: 60, desc: "Basic everyday Japanese: core particles, polite verbs, adjectives, and short readings." },
  N4: { vocab: 25, grammarReading: 55, combined: null, total: 80, desc: "Elementary connected discourse: plain forms, conditionals, passive/causative, and notices." },
  N3: { vocab: 30, grammarReading: 70, combined: null, total: 100, desc: "Intermediate bridge: natural written prose, nuance contrasts, keigo basics, and medium essays." },
  N2: { vocab: null, grammarReading: null, combined: 105, total: 105, desc: "Upper-intermediate precision: formal written style, editorials, and comparative reading." },
  N1: { vocab: null, grammarReading: null, combined: 110, total: 110, desc: "Advanced literary and analytical prose: subtle hedges, classical survivals, and dense essays." },
};

function computeKanjiDensity(text: string): number {
  const chars = [...text].filter((c) => c.trim().length > 0);
  if (chars.length === 0) return 0;
  const kanji = chars.filter(isKanjiChar).length;
  return Math.round((kanji / chars.length) * 1000) / 1000;
}

/** Deterministically distribute items across N buckets as evenly as possible. */
function distributeEvenly<T>(items: T[], bucketCount: number): T[][] {
  const buckets: T[][] = Array.from({ length: bucketCount }, () => []);
  if (bucketCount === 0 || items.length === 0) return buckets;
  const base = Math.floor(items.length / bucketCount);
  const rem = items.length % bucketCount;
  let offset = 0;
  for (let i = 0; i < bucketCount; i++) {
    const size = base + (i < rem ? 1 : 0);
    buckets[i] = items.slice(offset, offset + size);
    offset += size;
  }
  return buckets;
}

export function runStage6Curriculum(
  db: DatabaseSync,
  stage5: Stage5Result,
  assetKeyByChar: Map<string, { assetKey: string; strokeCount: number }>
): Stage6Result {
  let assignmentsCount = 0;
  let lessonsCount = 0;
  let questionsCount = 0;
  let assessmentSectionsCount = 0;
  const lessonTargetCounts = new Map<string, number>();

  const bumpLessonCount = (lessonId: string) => {
    lessonTargetCounts.set(lessonId, (lessonTargetCounts.get(lessonId) ?? 0) + 1);
  };

  const allKana = [...HIRAGANA_ENTRIES, ...KATAKANA_ENTRIES];
  const transitions: Array<{
    id: string;
    slug: string;
    courseId: string;
    jlptLevel: string | null;
    type: string;
    title: string;
    desc: string;
    mins: number;
    sections: Array<[string, string, number, number]>;
  }> = [
    {
      id: "foundations_exit",
      slug: "foundations-exit-check",
      courseId: "foundations",
      jlptLevel: null,
      type: "foundations_exit",
      title: "Foundations Exit Assessment",
      desc: "Verify hiragana, katakana, mora/long-vowel rules, and 50 core radicals before starting JLPT N5.",
      mins: 25,
      sections: [
        ["Kana & Confusable Pairs", "kana_foundations", 12, 20],
        ["Core Radicals & Orthography", "kanji", 13, 15],
      ],
    },
    {
      id: "trans_n5_to_n4",
      slug: "n5-to-n4-transition",
      courseId: "n5",
      jlptLevel: "N5",
      type: "unit_checkpoint",
      title: "N5 → N4 Readiness Transition",
      desc: "Check core N5 particles, polite verbs, te-form, adjectives, and basic kanji before advancing to N4.",
      mins: 30,
      sections: [
        ["N5 Vocabulary & Kanji", "vocabulary", 12, 18],
        ["N5 Grammar & Short Reading", "grammar_and_reading", 18, 17],
      ],
    },
    {
      id: "trans_n4_to_n3",
      slug: "n4-to-n3-transition",
      courseId: "n4",
      jlptLevel: "N4",
      type: "unit_checkpoint",
      title: "N4 → N3 Readiness Transition",
      desc: "Verify plain forms, conditionals, passive/causative, and connected N4 reading before advancing to N3.",
      mins: 35,
      sections: [
        ["N4 Vocabulary & Kanji", "vocabulary", 15, 20],
        ["N4 Grammar & Reading", "grammar_and_reading", 20, 18],
      ],
    },
    {
      id: "trans_n3_to_n2",
      slug: "n3-to-n2-transition",
      courseId: "n3",
      jlptLevel: "N3",
      type: "unit_checkpoint",
      title: "N3 → N2 Readiness Transition",
      desc: "Confirm N3 nuance contrasts, keigo fundamentals, and medium essay comprehension before N2.",
      mins: 40,
      sections: [
        ["N3 Vocabulary & Kanji", "vocabulary", 15, 20],
        ["N3 Grammar & Medium Reading", "grammar_and_reading", 25, 20],
      ],
    },
    {
      id: "trans_n2_to_n1",
      slug: "n2-to-n1-transition",
      courseId: "n2",
      jlptLevel: "N2",
      type: "unit_checkpoint",
      title: "N2 → N1 Readiness Transition",
      desc: "Evaluate formal written connectors, compound kanji nuance, and editorial reading before N1.",
      mins: 45,
      sections: [
        ["N2 Language Knowledge & Reading", "language_knowledge_and_reading", 45, 35],
      ],
    },
  ];

  db.exec("BEGIN");
  try {
    // 1. JLPT Levels
    const insertLevel = db.prepare(`
      INSERT INTO jlpt_levels (
        id, rank, label, description, vocab_section_minutes, grammar_reading_section_minutes,
        combined_section_minutes, total_text_minutes, target_kanji_count, target_vocab_count, target_grammar_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        rank = excluded.rank,
        label = excluded.label,
        description = excluded.description,
        vocab_section_minutes = excluded.vocab_section_minutes,
        grammar_reading_section_minutes = excluded.grammar_reading_section_minutes,
        combined_section_minutes = excluded.combined_section_minutes,
        total_text_minutes = excluded.total_text_minutes,
        target_kanji_count = excluded.target_kanji_count,
        target_vocab_count = excluded.target_vocab_count,
        target_grammar_count = excluded.target_grammar_count
    `);
    JLPT_LEVELS.forEach((lvl, idx) => {
      const t = JLPT_TIMING[lvl];
      insertLevel.run(
        lvl,
        idx + 1,
        `JLPT ${lvl}`,
        t.desc,
        t.vocab,
        t.grammarReading,
        t.combined,
        t.total,
        stage5.kanjiByLevel[lvl].length,
        stage5.vocabByLevel[lvl].length,
        stage5.grammarByLevel[lvl].length
      );
    });

    // 2. Courses
    const insertCourse = db.prepare(`
      INSERT INTO courses (
        id, jlpt_level, title, subtitle, description, accent_hex, sort_order, estimated_hours, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
      ON CONFLICT(id) DO UPDATE SET
        jlpt_level = excluded.jlpt_level,
        title = excluded.title,
        subtitle = excluded.subtitle,
        description = excluded.description,
        accent_hex = excluded.accent_hex,
        sort_order = excluded.sort_order,
        estimated_hours = excluded.estimated_hours,
        is_active = excluded.is_active
    `);
    for (const c of COURSE_DEFINITIONS) {
      insertCourse.run(c.id, c.jlptLevel, c.title, c.subtitle, c.description, c.accentHex, c.sortOrder, c.estimatedHours);
    }

    // 3. Kana entries (Hiragana 105 + Katakana 125)
    const insertKana = db.prepare(`
      INSERT OR REPLACE INTO kana_entries (
        id, character, script, category, row_label, column_label, romaji_hepburn, romaji_kunrei,
        mora_count, stroke_count, pronunciation_note, confusable_with_json,
        example_word, example_reading, example_meaning, sort_order, source_id, stroke_asset_key
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertTarget = db.prepare(`
      INSERT OR IGNORE INTO learning_targets (id, target_type, entity_id, canonical_label, primary_course_id, jlpt_level)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const insertAssignment = db.prepare(`
      INSERT OR IGNORE INTO curriculum_assignments (target_id, course_id, unit_id, lesson_id, role, sort_order)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (const k of allKana) {
      const asset = assetKeyByChar.get(k.character);
      insertKana.run(
        k.id,
        k.character,
        k.script,
        k.category,
        k.rowLabel,
        k.columnLabel,
        k.romajiHepburn,
        k.romajiKunrei,
        k.moraCount,
        asset?.strokeCount ?? k.strokeCount,
        k.pronunciationNote ?? null,
        JSON.stringify(k.confusableWith),
        k.exampleWord,
        k.exampleReading,
        k.exampleMeaning,
        k.sortOrder,
        SOURCE_IDS.original,
        asset?.assetKey ?? null
      );
      insertTarget.run(`tgt_kana_${k.id}`, "kana", k.id, k.character, "foundations", null);
    }

    // 4. Core Radicals (50) + back-link to kanji_entries & kanji_components
    const insertRadical = db.prepare(`
      INSERT OR REPLACE INTO radicals (
        id, number, character, variant_forms_json, name_ja, name_en, meaning, stroke_count,
        position_category, is_kangxi, is_core_curriculum, core_rank, example_kanji_json, mnemonic_hint, source_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
    `);
    const linkKanjiRad = db.prepare(`
      UPDATE kanji_entries SET kangxi_radical_id = ? WHERE classical_radical_number = ? AND kangxi_radical_id IS NULL
    `);
    const linkCompRad = db.prepare(`
      UPDATE kanji_components SET radical_id = ? WHERE component_char = ? AND radical_id IS NULL
    `);

    for (const r of CORE_RADICALS) {
      insertRadical.run(
        r.id,
        r.kangxiNumber,
        r.character,
        JSON.stringify(r.variants),
        r.nameJa,
        r.nameEn,
        r.meaning,
        r.strokeCount,
        r.positionCategory,
        r.kangxiNumber ? 1 : 0,
        r.rank,
        JSON.stringify(r.exampleKanji),
        r.mnemonicHint,
        SOURCE_IDS.original
      );
      insertTarget.run(`tgt_rad_${r.id}`, "radical", r.id, r.character, "foundations", null);
      if (r.kangxiNumber !== null) {
        linkKanjiRad.run(r.id, r.kangxiNumber);
      }
      linkCompRad.run(r.id, r.character);
      for (const v of r.variants) {
        linkCompRad.run(r.id, v);
      }
    }

    // 5. Foundations Units & Lessons (6 units, 19 lessons)
    const insertUnit = db.prepare(`
      INSERT OR REPLACE INTO units (
        id, course_id, unit_number, slug, title, title_ja, description, focus_tags_json, estimated_minutes, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertLesson = db.prepare(`
      INSERT OR REPLACE INTO lessons (
        id, unit_id, course_id, lesson_number, slug, title, lesson_type, summary,
        content_json, estimated_minutes, sort_order, validation_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertObjective = db.prepare(`
      INSERT OR REPLACE INTO learning_objectives (id, lesson_id, unit_id, code, statement, skill_domain, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    // Map Foundations content rules to specific lessons so UI loads them straight from DB
    const foundationsContentByLesson: Record<string, unknown> = {
      found_u01_l04: { confusablePairs: CONFUSABLE_PAIRS.filter((p) => p.script === "hiragana") },
      found_u02_l03: {
        longVowelRules: LONG_VOWEL_RULES.filter((r) => r.script === "hiragana"),
        pronunciationRules: PRONUNCIATION_RULES.filter((r) =>
          ["mora", "long_short_vowels", "double_consonants", "particle_spelling"].includes(r.topic)
        ),
      },
      found_u03_l04: { confusablePairs: CONFUSABLE_PAIRS.filter((p) => p.script === "katakana") },
      found_u04_l01: { longVowelRules: LONG_VOWEL_RULES.filter((r) => r.script === "katakana") },
      found_u06_l01: {
        pronunciationRules: PRONUNCIATION_RULES.filter((r) => ["romanization", "small_kana"].includes(r.topic)),
      },
    };

    for (const u of FOUNDATIONS_UNITS) {
      insertUnit.run(
        u.id, u.courseId, u.unitNumber, u.slug, u.title, u.titleJa, u.description,
        JSON.stringify(u.focusTags), u.estimatedMinutes, u.unitNumber
      );
      u.lessons.forEach((l, lIdx) => {
        const contentObj = foundationsContentByLesson[l.id] ?? null;
        insertLesson.run(
          l.id, u.id, u.courseId, l.lessonNumber, l.slug, l.title, l.lessonType, l.summary,
          contentObj ? JSON.stringify(contentObj) : null, l.estimatedMinutes, lIdx + 1, u.validationStatus
        );
        lessonsCount++;
        l.objectives.forEach((o, oIdx) => {
          insertObjective.run(`obj_${l.id}_${oIdx + 1}`, l.id, u.id, o.code, o.statement, o.skillDomain, oIdx + 1);
        });
      });
    }

    // Assign all 230 Kana + 50 Radicals to Foundations lessons deterministically
    const assignFound = (targetId: string, unitId: string, lessonId: string, sortOrder: number) => {
      insertAssignment.run(targetId, "foundations", unitId, lessonId, "core", sortOrder);
      assignmentsCount++;
      bumpLessonCount(lessonId);
    };

    const hiraBasicByRow = (rows: string[]) =>
      HIRAGANA_ENTRIES.filter((k) => k.category === "basic" && rows.includes(k.rowLabel));
    hiraBasicByRow(["a", "ka", "sa"]).forEach((k, i) => assignFound(`tgt_kana_${k.id}`, "found_u01", "found_u01_l01", i + 1));
    hiraBasicByRow(["ta", "na", "ha"]).forEach((k, i) => assignFound(`tgt_kana_${k.id}`, "found_u01", "found_u01_l02", i + 1));
    hiraBasicByRow(["ma", "ya", "ra", "wa", "n"]).forEach((k, i) => assignFound(`tgt_kana_${k.id}`, "found_u01", "found_u01_l03", i + 1));

    // Remaining hiragana (dakuten, handakuten, yoon, sokuon, long_vowel)
    const hiraVoiced = HIRAGANA_ENTRIES.filter((k) => k.category === "dakuten" || k.category === "handakuten");
    hiraVoiced.forEach((k, i) => assignFound(`tgt_kana_${k.id}`, "found_u02", "found_u02_l01", i + 1));
    const hiraCombo = HIRAGANA_ENTRIES.filter(
      (k) => k.category === "yoon" || k.category === "sokuon" || k.category === "long_vowel" || k.category === "extended"
    );
    hiraCombo.forEach((k, i) => assignFound(`tgt_kana_${k.id}`, "found_u02", "found_u02_l02", i + 1));

    // Catch any unassigned hiragana row labels just in case
    const assignedHira = new Set([
      ...hiraBasicByRow(["a", "ka", "sa", "ta", "na", "ha", "ma", "ya", "ra", "wa", "n"]),
      ...hiraVoiced,
      ...hiraCombo,
    ].map((k) => k.id));
    HIRAGANA_ENTRIES.filter((k) => !assignedHira.has(k.id)).forEach((k, i) =>
      assignFound(`tgt_kana_${k.id}`, "found_u01", "found_u01_l03", 100 + i)
    );

    const kataBasicByRow = (rows: string[]) =>
      KATAKANA_ENTRIES.filter((k) => k.category === "basic" && rows.includes(k.rowLabel));
    kataBasicByRow(["a", "ka", "sa"]).forEach((k, i) => assignFound(`tgt_kana_${k.id}`, "found_u03", "found_u03_l01", i + 1));
    kataBasicByRow(["ta", "na", "ha"]).forEach((k, i) => assignFound(`tgt_kana_${k.id}`, "found_u03", "found_u03_l02", i + 1));
    kataBasicByRow(["ma", "ya", "ra", "wa", "n"]).forEach((k, i) => assignFound(`tgt_kana_${k.id}`, "found_u03", "found_u03_l03", i + 1));
    const kataVoiced = KATAKANA_ENTRIES.filter(
      (k) => k.category === "dakuten" || k.category === "handakuten" || k.category === "sokuon" || k.category === "long_vowel"
    );
    kataVoiced.forEach((k, i) => assignFound(`tgt_kana_${k.id}`, "found_u04", "found_u04_l01", i + 1));
    const kataExt = KATAKANA_ENTRIES.filter((k) => k.category === "yoon" || k.category === "extended");
    kataExt.forEach((k, i) => assignFound(`tgt_kana_${k.id}`, "found_u04", "found_u04_l02", i + 1));

    const assignedKata = new Set([
      ...kataBasicByRow(["a", "ka", "sa", "ta", "na", "ha", "ma", "ya", "ra", "wa", "n"]),
      ...kataVoiced,
      ...kataExt,
    ].map((k) => k.id));
    KATAKANA_ENTRIES.filter((k) => !assignedKata.has(k.id)).forEach((k, i) =>
      assignFound(`tgt_kana_${k.id}`, "found_u03", "found_u03_l03", 100 + i)
    );

    CORE_RADICALS.forEach((r) => {
      if (r.rank <= 12) assignFound(`tgt_rad_${r.id}`, "found_u05", "found_u05_l01", r.rank);
      else if (r.rank <= 25) assignFound(`tgt_rad_${r.id}`, "found_u05", "found_u05_l02", r.rank - 12);
      else assignFound(`tgt_rad_${r.id}`, "found_u05", "found_u05_l03", r.rank - 25);
    });

    // 6. Grammar Comparisons (8)
    const comparisonBySlug = new Map(GRAMMAR_COMPARISONS.map((c) => [c.slug, c]));
    const insertComp = db.prepare(`
      INSERT OR REPLACE INTO grammar_comparisons (
        id, slug, title, jlpt_level, pattern_labels_json, grammar_ids_json, summary,
        core_contrast_json, decision_rules_json, examples_json, common_mistakes_json,
        mini_quiz_json, sort_order, source_id, validation_status
      ) VALUES (?, ?, ?, ?, ?, '[]', ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const c of GRAMMAR_COMPARISONS) {
      insertComp.run(
        c.id, c.slug, c.title, c.jlptLevel, JSON.stringify(c.patternLabels), c.summary,
        JSON.stringify(c.coreContrast), JSON.stringify(c.decisionRules),
        JSON.stringify(c.examples), JSON.stringify(c.commonMistakes),
        JSON.stringify(c.miniQuiz), c.sortOrder, SOURCE_IDS.original, c.validationStatus
      );
      insertTarget.run(`tgt_cmp_${c.id}`, "comparison", c.id, c.title, c.jlptLevel.toLowerCase(), c.jlptLevel);
    }

    // 7. JLPT Units (93) & Deterministic Bite-Sized Lessons (12-25 targets per lesson!)
    const readingsByUnit = new Map<string, typeof READING_PASSAGES>();
    for (const rp of READING_PASSAGES) {
      const list = readingsByUnit.get(rp.unitId) ?? [];
      list.push(rp);
      readingsByUnit.set(rp.unitId, list);
    }

    for (const level of JLPT_LEVELS) {
      const courseId = level.toLowerCase();
      const units = ALL_JLPT_UNITS.filter((u) => u.jlptLevel === level);
      for (const u of units) {
        insertUnit.run(
          u.id, u.courseId, u.unitNumber, u.slug, u.title, u.titleJa, u.description,
          JSON.stringify(u.focusTags), u.estimatedMinutes, u.unitNumber
        );
      }

      // Distribute across content units (all units except final mock-prep review unit)
      const contentUnits = units.length > 1 ? units.slice(0, -1) : units;
      const vocabBuckets = distributeEvenly(stage5.vocabByLevel[level], contentUnits.length);
      const kanjiBuckets = distributeEvenly(stage5.kanjiByLevel[level], contentUnits.length);
      const grammarBuckets = distributeEvenly(stage5.grammarByLevel[level], contentUnits.length);

      units.forEach((u, uIdx) => {
        let lessonNum = 0;
        const addLesson = (
          slug: string,
          title: string,
          lessonType: string,
          summary: string,
          estimatedMinutes: number,
          validationStatus: string,
          targets: Array<{ targetId: string }> = []
        ) => {
          lessonNum++;
          const lessonId = `${u.id}_l${String(lessonNum).padStart(2, "0")}`;
          insertLesson.run(
            lessonId, u.id, u.courseId, lessonNum, slug, title, lessonType, summary,
            null, estimatedMinutes, lessonNum, validationStatus
          );
          lessonsCount++;
          targets.forEach((t, tIdx) => {
            insertAssignment.run(t.targetId, courseId, u.id, lessonId, "core", tIdx + 1);
            assignmentsCount++;
            bumpLessonCount(lessonId);
          });
          return lessonId;
        };

        if (uIdx < contentUnits.length) {
          // Kanji lessons (chunked 12-22 per lesson)
          const kChunks = balancedChunks(kanjiBuckets[uIdx], 15, 22);
          kChunks.forEach((chunk, ci) => {
            addLesson(
              `kanji-part-${ci + 1}`,
              kChunks.length > 1 ? `${u.title}: Kanji ${ci + 1}` : `${u.title}: Kanji`,
              "kanji",
              `Study ${chunk.length} ${level} kanji with readings, meanings, and stroke order.`,
              Math.max(12, Math.round(chunk.length * 1.1)),
              "verified",
              chunk
            );
          });

          // Vocabulary lessons (chunked 15-24 per lesson — strictly <= 25!)
          const vChunks = balancedChunks(vocabBuckets[uIdx], 18, 24);
          vChunks.forEach((chunk, ci) => {
            addLesson(
              `vocab-part-${ci + 1}`,
              vChunks.length > 1 ? `${u.title}: Vocabulary ${ci + 1}` : `${u.title}: Vocabulary`,
              "vocabulary",
              `Learn ${chunk.length} ${level} vocabulary words with JMdict senses and example sentences.`,
              Math.max(12, Math.round(chunk.length * 0.9)),
              "verified",
              chunk
            );
          });

          // Grammar lessons (chunked 12-18 per lesson)
          const gChunks = balancedChunks(grammarBuckets[uIdx], 12, 18);
          gChunks.forEach((chunk, ci) => {
            addLesson(
              `grammar-part-${ci + 1}`,
              gChunks.length > 1 ? `${u.title}: Grammar ${ci + 1}` : `${u.title}: Grammar`,
              "grammar",
              `Master ${chunk.length} ${level} grammar patterns with formation rules and usage examples.`,
              Math.max(15, Math.round(chunk.length * 2.0)),
              "verified",
              chunk
            );
          });
        }

        // Dedicated Grammar Comparison lesson
        if (u.grammarComparisonSlug) {
          const cmp = comparisonBySlug.get(u.grammarComparisonSlug);
          if (cmp) {
            addLesson(
              `comparison-${cmp.slug}`,
              `Contrast: ${cmp.title}`,
              "grammar_comparison",
              cmp.summary,
              20,
              "draft_original",
              [{ targetId: `tgt_cmp_${cmp.id}` }]
            );
          }
        }

        // Original Reading Passages linked to this unit
        const uReadings = readingsByUnit.get(u.id) ?? [];
        for (const rp of uReadings) {
          insertTarget.run(`tgt_read_${rp.id}`, "reading", rp.id, rp.title, courseId, rp.jlptLevel);
          addLesson(
            `reading-${rp.slug}`,
            `Reading: ${rp.title}`,
            "reading",
            `Original ${rp.jlptLevel} ${rp.textType} passage with furigana toggle and comprehension questions.`,
            Math.max(10, rp.estimatedMinutes * 3),
            rp.validationStatus,
            [{ targetId: `tgt_read_${rp.id}` }]
          );
        }

        // Final review / mock prep unit gets a checkpoint lesson
        if (uIdx === units.length - 1) {
          addLesson(
            `mock-checkpoint-${courseId}`,
            `${level} Text-Section Mock Prep`,
            "checkpoint",
            `Timed written practice modeled on official ${level} text-section duration (${JLPT_TIMING[level].total}m; listening excluded).`,
            JLPT_TIMING[level].total,
            "draft_original"
          );
        }
      });
    }

    // 8. Reading Passages (18) + Comprehension Questions (54)
    const insertPassage = db.prepare(`
      INSERT OR REPLACE INTO reading_passages (
        id, slug, title, title_furigana, jlpt_level, unit_id, text_type, difficulty_score,
        character_count, estimated_minutes, body_plain, body_furigana, sentences_json,
        translation_en, vocabulary_refs_json, grammar_refs_json, kanji_density_ratio,
        source_id, validation_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertQuestion = db.prepare(`
      INSERT OR REPLACE INTO questions (
        id, exercise_type, jlpt_level, course_id, reading_passage_id, prompt, prompt_furigana,
        context_text, hint, explanation, difficulty, metadata_json, source_id, validation_status
      ) VALUES (?, 'reading_comprehension', ?, ?, ?, ?, NULL, NULL, NULL, ?, ?, NULL, ?, ?)
    `);
    const insertOption = db.prepare(`
      INSERT OR IGNORE INTO question_options (question_id, option_key, label, label_furigana, is_correct, feedback, sort_order)
      VALUES (?, ?, ?, NULL, ?, NULL, ?)
    `);
    const insertQTarget = db.prepare(`
      INSERT OR IGNORE INTO question_learning_targets (question_id, target_id, weight)
      VALUES (?, ?, 1.0)
    `);

    for (const rp of READING_PASSAGES) {
      const charCount = [...rp.bodyPlain].length;
      const density = computeKanjiDensity(rp.bodyPlain);
      insertPassage.run(
        rp.id, rp.slug, rp.title, rp.titleFurigana, rp.jlptLevel, rp.unitId, rp.textType,
        rp.difficultyScore, charCount, rp.estimatedMinutes, rp.bodyPlain, rp.bodyFurigana,
        JSON.stringify(rp.sentences), rp.translationEn, JSON.stringify(rp.vocabularyRefs),
        JSON.stringify(rp.grammarRefs), density, SOURCE_IDS.original, rp.validationStatus
      );
      insertTarget.run(`tgt_read_${rp.id}`, "reading", rp.id, rp.title, rp.jlptLevel.toLowerCase(), rp.jlptLevel);

      for (const q of rp.questions) {
        insertQuestion.run(
          q.id, rp.jlptLevel, rp.jlptLevel.toLowerCase(), rp.id, q.prompt, q.explanation,
          rp.difficultyScore, SOURCE_IDS.original, rp.validationStatus
        );
        q.options.forEach((opt, oi) => {
          insertOption.run(q.id, opt.key, opt.label, opt.isCorrect ? 1 : 0, oi);
        });
        insertQTarget.run(q.id, `tgt_read_${rp.id}`);
        questionsCount++;
      }
    }

    // 9. Prerequisite DAG (27 edges)
    const insertPrereq = db.prepare(`
      INSERT OR IGNORE INTO prerequisite_relations (
        from_node_type, from_node_id, to_node_type, to_node_id, relation_type, rationale
      ) VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const edge of PREREQUISITE_RELATIONS) {
      insertPrereq.run(
        edge.fromNodeType, edge.fromNodeId, edge.toNodeType, edge.toNodeId,
        edge.relationType, edge.rationale
      );
    }

    // 10. Assessments & Sections (1 placement + 5 transitions + 5 official text-only mocks = 11)
    const insertAssessment = db.prepare(`
      INSERT OR REPLACE INTO assessments (
        id, slug, course_id, jlpt_level, assessment_type, title, description,
        total_minutes, is_official_timing, disclaimer, validation_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft_original')
    `);
    const insertSection = db.prepare(`
      INSERT OR REPLACE INTO assessment_sections (
        id, assessment_id, section_number, title, title_ja, skill_group,
        duration_minutes, question_count_target, description, task_breakdown_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // 1 Placement diagnostic
    insertAssessment.run(
      "diag_placement",
      "placement-diagnostic",
      "foundations",
      null,
      "diagnostic",
      "Adaptive Text-Only Placement Diagnostic",
      "Quickly estimate your starting course across kana, core kanji, vocabulary, and grammar (no listening).",
      25,
      0,
      "Diagnostic placement estimates your recommended starting course; you can jump freely between levels at any time."
    );
    const diagSections: Array<[string, string, string, number, number]> = [
      ["diag_s1", "Kana & Orthography Check", "kana_foundations", 5, 10],
      ["diag_s2", "Vocabulary & Kanji Reading", "vocabulary", 10, 15],
      ["diag_s3", "Grammar & Short Reading", "grammar_and_reading", 10, 15],
    ];
    diagSections.forEach(([id, title, sg, mins, qCount], i) => {
      insertSection.run(id, "diag_placement", i + 1, title, null, sg, mins, qCount, null, null);
      assessmentSectionsCount++;
    });

    // 5 Level transition / exit checkpoints

    for (const tr of transitions) {
      insertAssessment.run(
        tr.id, tr.slug, tr.courseId, tr.jlptLevel, tr.type, tr.title, tr.desc, tr.mins, 0,
        "Internal curriculum transition checkpoint (text-only; zero listening)."
      );
      tr.sections.forEach(([title, sg, mins, qCount], i) => {
        insertSection.run(`${tr.id}_s${i + 1}`, tr.id, i + 1, title, null, sg, mins, qCount, null, null);
        assessmentSectionsCount++;
      });
    }

    // 5 Official text-only mock exams (60/80/100/105/110m)
    for (const mock of MOCK_EXAM_BLUEPRINTS) {
      insertAssessment.run(
        mock.id, mock.slug, mock.courseId, mock.jlptLevel, "mock_exam",
        mock.title, mock.description, mock.totalTextMinutes, 1, mock.disclaimer
      );
      for (const sec of mock.sections) {
        insertSection.run(
          sec.id, mock.id, sec.sectionNumber, sec.title, sec.titleJa,
          sec.skillGroup, sec.durationMinutes, sec.questionCountTarget,
          sec.description, JSON.stringify(sec.tasks)
        );
        assessmentSectionsCount++;
      }
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  const counts = [...lessonTargetCounts.values()];
  const maxTargetsPerLesson = counts.length > 0 ? Math.max(...counts) : 0;
  const minTargetsPerContentLesson = counts.length > 0 ? Math.min(...counts) : 0;

  return {
    coursesCount: COURSE_DEFINITIONS.length,
    kanaCount: allKana.length,
    radicalsCount: CORE_RADICALS.length,
    unitsCount: FOUNDATIONS_UNITS.length + ALL_JLPT_UNITS.length,
    lessonsCount,
    maxTargetsPerLesson,
    minTargetsPerContentLesson,
    assignmentsCount,
    prerequisitesCount: PREREQUISITE_RELATIONS.length,
    comparisonsCount: GRAMMAR_COMPARISONS.length,
    readingsCount: READING_PASSAGES.length,
    questionsCount,
    assessmentsCount: 1 + transitions.length + MOCK_EXAM_BLUEPRINTS.length,
    assessmentSectionsCount,
  };
}
