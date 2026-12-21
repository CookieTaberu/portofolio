import fs from "node:fs";
import path from "node:path";
import type { SqliteDatabase as DatabaseSync } from "../../src/lib/jp/db/sqlite-driver";
import { COURSE_DEFINITIONS } from "../../data/curriculum";
import {
  CLASSIFICATION_SOURCE_IDS,
  JLPT_LEVELS,
  LICENSE_IDS,
  PATHS,
  SOURCE_IDS,
  type JlptLevelUpper,
} from "./config";
import {
  charToUnicodeHex,
  deriveTransitivity,
  deriveVerbClass,
  extractKanjiChars,
  kanaToRomaji,
  toSlug,
} from "./utils";

export interface CurriculumTargetRef {
  targetId: string;
  entityId: string;
  label: string;
  level: JlptLevelUpper;
}

export interface Stage5Result {
  vocabTotal: number;
  vocabLinkedDirect: number;
  vocabLinkedFallback: number;
  vocabSynthetic: number;
  vocabConflicts: number;
  vocabKanjiRelations: number;
  vocabExamples: number;
  kanjiTotal: number;
  kanjiSupplementary: number;
  grammarTotal: number;
  grammarFormations: number;
  grammarExamples: number;
  posCodesCount: number;
  issuesLogged: number;
  vocabByLevel: Record<JlptLevelUpper, CurriculumTargetRef[]>;
  kanjiByLevel: Record<JlptLevelUpper, CurriculumTargetRef[]>;
  grammarByLevel: Record<JlptLevelUpper, CurriculumTargetRef[]>;
}

interface OpenJlptExample {
  ja?: string;
  furigana?: string;
  en?: string;
  tatoeba_id?: number;
}

interface OpenJlptVocabItem {
  id: string;
  word: string;
  reading: string;
  romaji?: string;
  meanings: string[];
  level: string;
  pos?: string[];
  jmdict_id?: number;
  examples?: OpenJlptExample[];
}

interface OpenJlptKanjiItem {
  character: string;
  level: string;
  strokes?: number;
  grade?: number;
  freq?: number;
  radical?: string;
  radical_number?: number;
  onyomi?: string[];
  kunyomi?: string[];
  meanings?: string[];
  nanori?: string[];
  supplementary?: boolean;
}

interface OpenJlptGrammarItem {
  id: string;
  pattern: string;
  reading?: string;
  romaji?: string;
  level: string;
  meaning: string;
  formation?: string | string[];
  examples?: OpenJlptExample[];
  tags?: string[];
  notes?: string;
}

function tokenizeEnglish(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 2)
  );
}

export function runStage5OpenJlpt(
  db: DatabaseSync,
  jobId: string,
  kanjiIdByChar: Map<string, string>
): Stage5Result {
  const posJson = JSON.parse(
    fs.readFileSync(path.join(PATHS.openJlptJsonDir, "pos.json"), "utf8")
  ) as Record<string, string>;
  const posCodesCount = Object.keys(posJson).length;

  let vocabTotal = 0;
  let vocabLinkedDirect = 0;
  let vocabLinkedFallback = 0;
  let vocabSynthetic = 0;
  let vocabConflicts = 0;
  let vocabKanjiRelations = 0;
  let vocabExamples = 0;
  let kanjiTotal = 0;
  let kanjiSupplementary = 0;
  let grammarTotal = 0;
  let grammarFormations = 0;
  let grammarExamples = 0;
  let issuesLogged = 0;

  const vocabByLevel: Record<JlptLevelUpper, CurriculumTargetRef[]> = {
    N5: [], N4: [], N3: [], N2: [], N1: [],
  };
  const kanjiByLevel: Record<JlptLevelUpper, CurriculumTargetRef[]> = {
    N5: [], N4: [], N3: [], N2: [], N1: [],
  };
  const grammarByLevel: Record<JlptLevelUpper, CurriculumTargetRef[]> = {
    N5: [], N4: [], N3: [], N2: [], N1: [],
  };

  // Prepared statements
  const findByJmdictId = db.prepare(
    `SELECT id, jlpt_level, headword, primary_reading FROM vocabulary_entries WHERE jmdict_id = ?`
  );
  const findByWordReading = db.prepare(`
    SELECT DISTINCT v.id, v.jmdict_id, v.jlpt_level
    FROM vocabulary_entries v
    JOIN vocabulary_written_forms w ON w.vocab_id = v.id
    JOIN vocabulary_readings r ON r.vocab_id = v.id
    WHERE w.written_form = ? AND r.reading = ?
    UNION
    SELECT DISTINCT v.id, v.jmdict_id, v.jlpt_level
    FROM vocabulary_entries v
    WHERE v.headword = ? AND v.primary_reading = ?
  `);
  const updateVocabJlpt = db.prepare(`
    UPDATE vocabulary_entries
    SET openjlpt_id = ?, jlpt_level = ?, is_jlpt_core = 1, classification_source_id = ?
    WHERE id = ?
  `);
  const insertSyntheticVocab = db.prepare(`
    INSERT OR REPLACE INTO vocabulary_entries (
      id, jmdict_id, is_synthetic_id, openjlpt_id, headword, primary_reading, romaji,
      primary_gloss_en, primary_gloss_id, jlpt_level, is_jlpt_core, is_common,
      priority_score, primary_pos, pos_json, verb_class, transitivity, register_note,
      classification_source_id, source_id, validation_status
    ) VALUES (?, NULL, 1, ?, ?, ?, ?, ?, NULL, ?, 1, 0, 10, ?, ?, ?, ?, NULL, ?, ?, 'needs_review')
  `);
  const insertWritten = db.prepare(`
    INSERT OR IGNORE INTO vocabulary_written_forms
      (vocab_id, written_form, is_primary, info_json, priority_json, sort_order)
    VALUES (?, ?, 1, NULL, NULL, 0)
  `);
  const insertReading = db.prepare(`
    INSERT OR IGNORE INTO vocabulary_readings
      (vocab_id, reading, romaji, is_primary, no_kanji, restrict_json, info_json, priority_json, sort_order)
    VALUES (?, ?, ?, 1, ?, NULL, NULL, NULL, 0)
  `);
  const insertSense = db.prepare(`
    INSERT OR IGNORE INTO vocabulary_senses (
      vocab_id, sense_index, pos_json, misc_json, field_json, dial_json,
      glosses_en_json, glosses_id_json, xref_json, ant_json, stagk_json, stagr_json,
      info_note, is_curriculum_sense
    ) VALUES (?, 0, ?, NULL, NULL, NULL, ?, NULL, NULL, NULL, NULL, NULL, 'Synthetic OpenJLPT entry (no unambiguous JMdict match)', 1)
  `);
  const getSenses = db.prepare(
    `SELECT id, sense_index, glosses_en_json FROM vocabulary_senses WHERE vocab_id = ? ORDER BY sense_index ASC`
  );
  const markCurrSense = db.prepare(
    `UPDATE vocabulary_senses SET is_curriculum_sense = 1 WHERE id = ?`
  );
  const insertVocabKanji = db.prepare(`
    INSERT OR IGNORE INTO vocabulary_kanji_relations (vocab_id, kanji_id, position_index, is_ateji)
    VALUES (?, ?, ?, 0)
  `);
  const insertJlptClass = db.prepare(`
    INSERT OR IGNORE INTO jlpt_classifications
      (entity_type, entity_id, assigned_level, classification_source_id, confidence, is_primary, notes)
    VALUES (?, ?, ?, ?, 'community_standard', 1, ?)
  `);
  const insertTarget = db.prepare(`
    INSERT OR IGNORE INTO learning_targets
      (id, target_type, entity_id, canonical_label, primary_course_id, jlpt_level)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const insertExample = db.prepare(`
    INSERT OR IGNORE INTO example_sentences (
      id, entity_type, entity_id, japanese_text, furigana_text, english_text,
      indonesian_text, tatoeba_id, jlpt_level, is_verified, sort_order, license_id, source_id
    ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?, 1, ?, ?, ?)
  `);
  const insertIssue = db.prepare(`
    INSERT INTO import_issues (job_id, source_id, entity_type, entity_key, severity, code, message, payload_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const updateKanjiJlpt = db.prepare(`
    UPDATE kanji_entries
    SET jlpt_level = ?, is_supplementary = ?, classification_source_id = ?,
        classical_radical_char = COALESCE(classical_radical_char, ?)
    WHERE id = ?
  `);
  const insertFallbackKanji = db.prepare(`
    INSERT OR IGNORE INTO kanji_entries (
      id, character, unicode_hex, jlpt_level, historical_jlpt_4level, is_supplementary,
      stroke_count, grade, frequency_rank, classical_radical_number, classical_radical_char,
      kangxi_radical_id, primary_on_reading, primary_kun_reading, primary_meaning_en,
      meaning_id, codepoints_json, dict_refs_json, mnemonic_hint,
      classification_source_id, source_id, validation_status
    ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, NULL, NULL, NULL, NULL, ?, ?, 'verified')
  `);
  const insertKanjiReading = db.prepare(`
    INSERT OR IGNORE INTO kanji_readings
      (kanji_id, type, reading, romaji, okurigana_stem, is_primary, is_common, sort_order, source_id)
    VALUES (?, ?, ?, ?, NULL, 0, 1, ?, ?)
  `);
  const insertKanjiMeaning = db.prepare(`
    INSERT OR IGNORE INTO kanji_meanings
      (kanji_id, language, meaning, is_primary, sort_order, source_id)
    VALUES (?, 'en', ?, 0, ?, ?)
  `);

  const insertGrammar = db.prepare(`
    INSERT OR REPLACE INTO grammar_patterns (
      id, slug, pattern, reading, romaji, jlpt_level, category, short_meaning, meaning_id,
      explanation_en, explanation_id, nuance_notes, register_note,
      common_mistakes_json, related_pattern_ids_json, sort_order,
      classification_source_id, source_id, validation_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, NULL, NULL, NULL, '[]', '[]', ?, ?, ?, 'verified')
  `);
  const insertFormation = db.prepare(`
    INSERT INTO grammar_formations (grammar_id, attachment_type, structure, example_form, notes, sort_order)
    VALUES (?, ?, ?, NULL, NULL, ?)
  `);

  const seenVocabIds = new Set<string>();
  const seenKanjiIds = new Set<string>();
  const seenGrammarSlugs = new Set<string>();
  const vocabTargetIdByEntity = new Map<string, string>();
  const kanjiTargetIdByEntity = new Map<string, string>();

  db.exec("BEGIN");
  try {
    // Ensure jlpt_levels & courses exist so learning_targets.primary_course_id FK is satisfied
    const ensureLevel = db.prepare(`
      INSERT OR IGNORE INTO jlpt_levels (id, rank, label, description, total_text_minutes)
      VALUES (?, ?, ?, '', 60)
    `);
    JLPT_LEVELS.forEach((lvl, idx) => ensureLevel.run(lvl, idx + 1, `JLPT ${lvl}`));

    const ensureCourse = db.prepare(`
      INSERT OR IGNORE INTO courses (id, jlpt_level, title, subtitle, description, accent_hex, sort_order, estimated_hours, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    for (const c of COURSE_DEFINITIONS) {
      ensureCourse.run(c.id, c.jlptLevel, c.title, c.subtitle, c.description, c.accentHex, c.sortOrder, c.estimatedHours);
    }

    // -------------------------------------------------------------------------
    // 1. Vocabulary (N5 -> N1)
    // -------------------------------------------------------------------------
    for (const level of JLPT_LEVELS) {
      const file = path.join(PATHS.openJlptJsonDir, "vocab", `${level.toLowerCase()}.json`);
      const items = JSON.parse(fs.readFileSync(file, "utf8")) as OpenJlptVocabItem[];
      const courseId = level.toLowerCase();

      for (const item of items) {
        vocabTotal++;
        let vocabId: string | null = null;
        let isExisting = false;

        if (item.jmdict_id !== undefined && item.jmdict_id !== null) {
          const row = findByJmdictId.get(item.jmdict_id) as
            | { id: string; jlpt_level: string | null; headword: string; primary_reading: string }
            | undefined;
          if (row) {
            vocabId = row.id;
            isExisting = true;
            vocabLinkedDirect++;
          } else {
            insertIssue.run(
              jobId,
              SOURCE_IDS.openjlpt,
              "vocab",
              item.id,
              "warning",
              "missing_jmdict_ref",
              `OpenJLPT vocab "${item.word}" references jmdict_id ${item.jmdict_id} which was not found in JMdict.`,
              JSON.stringify({ word: item.word, reading: item.reading, jmdict_id: item.jmdict_id, level })
            );
            issuesLogged++;
          }
        }

        // Fallback exact word + reading lookup for missing/unmatched jmdict_id
        if (!vocabId) {
          const matches = findByWordReading.all(
            item.word,
            item.reading,
            item.word,
            item.reading
          ) as Array<{ id: string; jmdict_id: number | null; jlpt_level: string | null }>;

          if (matches.length === 1) {
            vocabId = matches[0].id;
            isExisting = true;
            vocabLinkedFallback++;
            insertIssue.run(
              jobId,
              SOURCE_IDS.openjlpt,
              "vocab",
              item.id,
              "info",
              "jmdict_fallback_match",
              `Matched OpenJLPT "${item.word}" (${item.reading}) to JMdict entry ${vocabId} via exact word+reading.`,
              JSON.stringify({ level, matchedId: vocabId })
            );
            issuesLogged++;
          } else {
            // Create synthetic canonical entry without fabricating a JMdict link
            vocabId = `syn_${item.id}`;
            const pos = item.pos ?? [];
            const romaji = item.romaji ?? kanaToRomaji(item.reading);
            insertSyntheticVocab.run(
              vocabId,
              item.id,
              item.word,
              item.reading,
              romaji,
              item.meanings[0] ?? item.word,
              level,
              pos[0] ?? null,
              JSON.stringify(pos),
              deriveVerbClass(pos, item.word),
              deriveTransitivity(pos),
              CLASSIFICATION_SOURCE_IDS.openjlptModern,
              SOURCE_IDS.openjlpt
            );
            insertWritten.run(vocabId, item.word);
            insertReading.run(vocabId, item.reading, romaji, extractKanjiChars(item.word).length === 0 ? 1 : 0);
            insertSense.run(vocabId, pos.length > 0 ? JSON.stringify(pos) : null, JSON.stringify(item.meanings));
            vocabSynthetic++;
            insertIssue.run(
              jobId,
              SOURCE_IDS.openjlpt,
              "vocab",
              item.id,
              "warning",
              "synthetic_vocab_entry",
              matches.length > 1
                ? `Ambiguous (${matches.length}) JMdict matches for "${item.word}" (${item.reading}); created synthetic entry.`
                : `No JMdict link for "${item.word}" (${item.reading}); created synthetic entry.`,
              JSON.stringify({ level, candidateIds: matches.map((m) => m.id) })
            );
            issuesLogged++;
          }
        }

        if (isExisting) {
          if (seenVocabIds.has(vocabId)) {
            vocabConflicts++;
            insertIssue.run(
              jobId,
              SOURCE_IDS.openjlpt,
              "vocab",
              item.id,
              "info",
              "duplicate_vocab_level",
              `JMdict entry ${vocabId} ("${item.word}") appears in multiple OpenJLPT levels; keeping earlier level.`,
              JSON.stringify({ level })
            );
            issuesLogged++;
          } else {
            updateVocabJlpt.run(item.id, level, CLASSIFICATION_SOURCE_IDS.openjlptModern, vocabId);
          }

          // Mark best matching JMdict sense as is_curriculum_sense = 1
          const senses = getSenses.all(vocabId) as Array<{
            id: number;
            sense_index: number;
            glosses_en_json: string;
          }>;
          if (senses.length > 0) {
            const targetTokens = tokenizeEnglish(item.meanings.join(" "));
            let bestSenseId = senses[0].id;
            let bestScore = -1;
            for (const s of senses) {
              const sTokens = tokenizeEnglish(s.glosses_en_json);
              let overlap = 0;
              for (const tok of targetTokens) {
                if (sTokens.has(tok)) overlap++;
              }
              if (overlap > bestScore) {
                bestScore = overlap;
                bestSenseId = s.id;
              }
            }
            markCurrSense.run(bestSenseId);
          }
        }

        seenVocabIds.add(vocabId);

        // Link vocabulary -> kanji relations
        const kanjiChars = extractKanjiChars(item.word);
        for (let posIdx = 0; posIdx < kanjiChars.length; posIdx++) {
          const kId = kanjiIdByChar.get(kanjiChars[posIdx]);
          if (kId) {
            const res = insertVocabKanji.run(vocabId, kId, posIdx);
            if (Number(res.changes) > 0) vocabKanjiRelations++;
          }
        }

        insertJlptClass.run(
          "vocab",
          vocabId,
          level,
          CLASSIFICATION_SOURCE_IDS.openjlptModern,
          `OpenJLPT ${level} vocabulary entry (${item.id}).`
        );

        const existingTargetId = vocabTargetIdByEntity.get(vocabId);
        if (!existingTargetId) {
          const targetId = `tgt_vocab_${item.id}`;
          insertTarget.run(targetId, "vocab", vocabId, item.word, courseId, level);
          vocabTargetIdByEntity.set(vocabId, targetId);
          vocabByLevel[level].push({ targetId, entityId: vocabId, label: item.word, level });
        }

        // Tatoeba example sentences
        if (item.examples && item.examples.length > 0) {
          for (let exIdx = 0; exIdx < item.examples.length; exIdx++) {
            const ex = item.examples[exIdx];
            if (!ex.ja || !ex.en) continue;
            insertExample.run(
              `ex_v_${item.id}_${exIdx}`,
              "vocab",
              vocabId,
              ex.ja,
              ex.furigana ?? null,
              ex.en,
              ex.tatoeba_id ?? null,
              level,
              exIdx,
              ex.tatoeba_id ? LICENSE_IDS.ccBy2Fr : LICENSE_IDS.ccBySa4,
              ex.tatoeba_id ? SOURCE_IDS.tatoeba : SOURCE_IDS.openjlpt
            );
            vocabExamples++;
          }
        }
      }
    }

    // -------------------------------------------------------------------------
    // 2. Kanji (N5 -> N1)
    // -------------------------------------------------------------------------
    for (const level of JLPT_LEVELS) {
      const file = path.join(PATHS.openJlptJsonDir, "kanji", `${level.toLowerCase()}.json`);
      const items = JSON.parse(fs.readFileSync(file, "utf8")) as OpenJlptKanjiItem[];
      const courseId = level.toLowerCase();

      for (const item of items) {
        kanjiTotal++;
        const isSupp: 0 | 1 = item.supplementary ? 1 : 0;
        if (isSupp) kanjiSupplementary++;

        let kanjiId = kanjiIdByChar.get(item.character);
        if (!kanjiId) {
          const hex = charToUnicodeHex(item.character);
          kanjiId = `k_${hex}`;
          insertFallbackKanji.run(
            kanjiId,
            item.character,
            hex,
            level,
            isSupp,
            item.strokes ?? 0,
            item.grade ?? null,
            item.freq ?? null,
            item.radical_number ?? null,
            item.radical ?? null,
            item.onyomi?.[0] ?? null,
            item.kunyomi?.[0] ?? null,
            item.meanings?.[0] ?? null,
            CLASSIFICATION_SOURCE_IDS.openjlptModern,
            SOURCE_IDS.openjlpt
          );
          kanjiIdByChar.set(item.character, kanjiId);
          insertIssue.run(
            jobId,
            SOURCE_IDS.openjlpt,
            "kanji",
            item.character,
            "warning",
            "kanji_not_in_kanjidic",
            `OpenJLPT kanji "${item.character}" was missing from KANJIDIC2; created fallback row.`,
            JSON.stringify({ level })
          );
          issuesLogged++;
        } else if (!seenKanjiIds.has(kanjiId)) {
          updateKanjiJlpt.run(
            level,
            isSupp,
            CLASSIFICATION_SOURCE_IDS.openjlptModern,
            item.radical ?? null,
            kanjiId
          );
        }

        // Supplement any readings/meanings missing from KANJIDIC2
        if (item.onyomi) {
          item.onyomi.forEach((r, idx) =>
            insertKanjiReading.run(kanjiId!, "on", r, kanaToRomaji(r), 100 + idx, SOURCE_IDS.openjlpt)
          );
        }
        if (item.kunyomi) {
          item.kunyomi.forEach((r, idx) =>
            insertKanjiReading.run(kanjiId!, "kun", r, kanaToRomaji(r), 100 + idx, SOURCE_IDS.openjlpt)
          );
        }
        if (item.nanori) {
          item.nanori.forEach((r, idx) =>
            insertKanjiReading.run(kanjiId!, "nanori", r, kanaToRomaji(r), 100 + idx, SOURCE_IDS.openjlpt)
          );
        }
        if (item.meanings) {
          item.meanings.forEach((m, idx) =>
            insertKanjiMeaning.run(kanjiId!, m, 100 + idx, SOURCE_IDS.openjlpt)
          );
        }

        seenKanjiIds.add(kanjiId);
        insertJlptClass.run(
          "kanji",
          kanjiId,
          level,
          CLASSIFICATION_SOURCE_IDS.openjlptModern,
          isSupp ? `OpenJLPT ${level} supplementary kanji.` : `OpenJLPT ${level} core kanji.`
        );

        if (!kanjiTargetIdByEntity.has(kanjiId)) {
          const targetId = `tgt_kanji_${kanjiId}`;
          insertTarget.run(targetId, "kanji", kanjiId, item.character, courseId, level);
          kanjiTargetIdByEntity.set(kanjiId, targetId);
          kanjiByLevel[level].push({ targetId, entityId: kanjiId, label: item.character, level });
        }
      }
    }

    // -------------------------------------------------------------------------
    // 3. Grammar (N5 -> N1)
    // -------------------------------------------------------------------------
    for (const level of JLPT_LEVELS) {
      const file = path.join(PATHS.openJlptJsonDir, "grammar", `${level.toLowerCase()}.json`);
      const items = JSON.parse(fs.readFileSync(file, "utf8")) as OpenJlptGrammarItem[];
      const courseId = level.toLowerCase();

      items.forEach((item, idx) => {
        grammarTotal++;
        const grammarId = `g_${level.toLowerCase()}_${item.id}`;
        let slug = toSlug(`${level.toLowerCase()}-${item.id}`, `${level.toLowerCase()}-g-${idx + 1}`);
        if (seenGrammarSlugs.has(slug)) {
          let suffix = 2;
          while (seenGrammarSlugs.has(`${slug}-${suffix}`)) suffix++;
          slug = `${slug}-${suffix}`;
        }
        seenGrammarSlugs.add(slug);

        const category = item.tags && item.tags.length > 0 ? item.tags[0] : "general";
        const explanation = [item.meaning, item.notes].filter(Boolean).join("\n\n");

        insertGrammar.run(
          grammarId,
          slug,
          item.pattern,
          item.reading ?? null,
          item.romaji ?? null,
          level,
          category,
          item.meaning,
          explanation,
          idx + 1,
          CLASSIFICATION_SOURCE_IDS.openjlptModern,
          SOURCE_IDS.openjlpt
        );

        const formations = Array.isArray(item.formation)
          ? item.formation
          : item.formation
          ? [item.formation]
          : [];
        formations.forEach((f, fIdx) => {
          insertFormation.run(grammarId, category, f, fIdx);
          grammarFormations++;
        });

        if (item.examples) {
          item.examples.forEach((ex, exIdx) => {
            if (!ex.ja || !ex.en) return;
            insertExample.run(
              `ex_g_${item.id}_${exIdx}`,
              "grammar",
              grammarId,
              ex.ja,
              ex.furigana ?? null,
              ex.en,
              ex.tatoeba_id ?? null,
              level,
              exIdx,
              LICENSE_IDS.ccBySa4,
              SOURCE_IDS.openjlpt
            );
            grammarExamples++;
          });
        }

        insertJlptClass.run(
          "grammar",
          grammarId,
          level,
          CLASSIFICATION_SOURCE_IDS.openjlptModern,
          `OpenJLPT ${level} grammar pattern (${item.id}).`
        );

        const targetId = `tgt_grammar_${grammarId}`;
        insertTarget.run(targetId, "grammar", grammarId, item.pattern, courseId, level);
        grammarByLevel[level].push({ targetId, entityId: grammarId, label: item.pattern, level });
      });
    }

    db.prepare(`UPDATE dataset_versions SET record_count = ? WHERE id = 'ver_openjlpt_0_3_0'`).run(
      vocabTotal + kanjiTotal + grammarTotal
    );

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return {
    vocabTotal,
    vocabLinkedDirect,
    vocabLinkedFallback,
    vocabSynthetic,
    vocabConflicts,
    vocabKanjiRelations,
    vocabExamples,
    kanjiTotal,
    kanjiSupplementary,
    grammarTotal,
    grammarFormations,
    grammarExamples,
    posCodesCount,
    issuesLogged,
    vocabByLevel,
    kanjiByLevel,
    grammarByLevel,
  };
}
