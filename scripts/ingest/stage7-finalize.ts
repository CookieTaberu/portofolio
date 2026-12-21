import fs from "node:fs";
import type { SqliteDatabase as DatabaseSync } from "../../src/lib/jp/db/sqlite-driver";
import { MAX_DB_SIZE_BYTES, PATHS, PIPELINE_VERSION } from "./config";
import type { DatasetManifest } from "./stage1-discovery";
import type { Stage2Result } from "./stage2-kanjidic";
import type { Stage3Result } from "./stage3-kanjivg";
import type { Stage4Result } from "./stage4-jmdict";
import type { Stage5Result } from "./stage5-openjlpt";
import type { Stage6Result } from "./stage6-curriculum";

export interface QualityCheckResult {
  name: string;
  passed: boolean;
  details: string;
}

export interface CoverageReport {
  pipelineVersion: string;
  generatedAt: string;
  jobId: string;
  elapsedMs: number;
  dbSizeBytes: number;
  dbSizeMB: number;
  stageTimingsMs: Record<string, number>;
  counts: {
    kana: number;
    radicals: number;
    kanjiTotal: number;
    kanjiJlpt: number;
    kanjiHistorical4Level: number;
    kanjiSupplementary: number;
    kanjiReadings: number;
    kanjiMeanings: number;
    kanjiComponents: number;
    strokeAssetsTotal: number;
    strokeAssetsMatchedKanji: number;
    strokeAssetsHiragana: number;
    strokeAssetsKatakana: number;
    vocabularyTotal: number;
    vocabularyJlptCore: number;
    vocabularySynthetic: number;
    vocabularyWrittenForms: number;
    vocabularyReadings: number;
    vocabularySenses: number;
    vocabularySensesWithIdGloss: number;
    vocabularyIndLsourceTags: number;
    vocabularyKanjiRelations: number;
    grammarTotal: number;
    grammarFormations: number;
    grammarComparisons: number;
    exampleSentencesTotal: number;
    exampleSentencesVocab: number;
    exampleSentencesGrammar: number;
    readingPassages: number;
    questions: number;
    courses: number;
    units: number;
    lessons: number;
    maxTargetsPerLesson: number;
    learningTargets: number;
    curriculumAssignments: number;
    prerequisiteRelations: number;
    assessments: number;
    assessmentSections: number;
    importIssuesTotal: number;
  };
  fts5Counts: {
    vocabularyFts: number;
    kanjiFts: number;
    grammarFts: number;
  };
  jlptBreakdown: Record<string, { vocab: number; kanji: number; grammar: number; readings: number }>;
  sampleFtsQueries: Array<{ table: string; query: string; hitCount: number }>;
  qualityChecks: QualityCheckResult[];
  manifestSummary: {
    jmdictCreatedDate: string | null;
    jmdictDtdEntities: number;
    kanjidicVersion: string | null;
    kanjidicCreatedDate: string | null;
    kanjivgCommit: string | null;
    kanjivgTotalSvgFiles: number;
    openjlptVersion: string | null;
    openjlptCommit: string | null;
  };
}

function checkDagAcyclic(db: DatabaseSync): { acyclic: boolean; edgeCount: number; nodeCount: number } {
  const edges = db
    .prepare(`SELECT from_node_type, from_node_id, to_node_type, to_node_id FROM prerequisite_relations`)
    .all() as Array<{
    from_node_type: string;
    from_node_id: string;
    to_node_type: string;
    to_node_id: string;
  }>;

  const nodes = new Set<string>();
  const adj = new Map<string, string[]>();
  const indeg = new Map<string, number>();

  for (const e of edges) {
    const u = `${e.from_node_type}:${e.from_node_id}`;
    const v = `${e.to_node_type}:${e.to_node_id}`;
    nodes.add(u);
    nodes.add(v);
    if (!adj.has(u)) adj.set(u, []);
    adj.get(u)!.push(v);
    indeg.set(v, (indeg.get(v) ?? 0) + 1);
    if (!indeg.has(u)) indeg.set(u, 0);
  }

  const queue: string[] = [];
  for (const [n, d] of indeg) {
    if (d === 0) queue.push(n);
  }

  let visited = 0;
  while (queue.length > 0) {
    const u = queue.shift()!;
    visited++;
    for (const v of adj.get(u) ?? []) {
      const next = (indeg.get(v) ?? 0) - 1;
      indeg.set(v, next);
      if (next === 0) queue.push(v);
    }
  }

  return { acyclic: visited === nodes.size, edgeCount: edges.length, nodeCount: nodes.size };
}

export function runStage7FinalizeAndReport(
  db: DatabaseSync,
  opts: {
    jobId: string;
    startedAtMs: number;
    stageTimingsMs: Record<string, number>;
    manifest: DatasetManifest;
    stage2: Stage2Result;
    stage3: Stage3Result;
    stage4: Stage4Result;
    stage5: Stage5Result;
    stage6: Stage6Result;
  }
): CoverageReport {
  // 1. Rebuild FTS5 indexes in bulk (external-content vocabulary_fts saves ~22 MB; delete-all avoids stale tokens)
  db.exec(`
    INSERT INTO vocabulary_fts(vocabulary_fts) VALUES('delete-all');
    INSERT INTO vocabulary_fts (rowid, headword, primary_reading, primary_gloss_en, primary_gloss_id, romaji)
    SELECT
      v.rowid,
      COALESCE((SELECT group_concat(written_form, ' ') FROM vocabulary_written_forms wf WHERE wf.vocab_id = v.id), v.headword),
      COALESCE((SELECT group_concat(reading, ' ') FROM vocabulary_readings vr WHERE vr.vocab_id = v.id), v.primary_reading),
      COALESCE((SELECT replace(replace(replace(group_concat(glosses_en_json, ' '), '[', ''), ']', ''), '"', '') FROM vocabulary_senses vs WHERE vs.vocab_id = v.id), v.primary_gloss_en),
      COALESCE((SELECT replace(replace(replace(group_concat(glosses_id_json, ' '), '[', ''), ']', ''), '"', '') FROM vocabulary_senses vs WHERE vs.vocab_id = v.id AND vs.glosses_id_json IS NOT NULL), ''),
      COALESCE(v.romaji, '')
    FROM vocabulary_entries v;
    INSERT INTO vocabulary_fts(vocabulary_fts) VALUES('optimize');

    DELETE FROM kanji_fts;
    INSERT INTO kanji_fts (entry_id, character, meanings, onyomi, kunyomi)
    SELECT
      k.id,
      k.character,
      COALESCE((SELECT group_concat(meaning, ' ') FROM kanji_meanings km WHERE km.kanji_id = k.id AND km.language = 'en'), COALESCE(k.primary_meaning_en, '')),
      COALESCE((SELECT group_concat(reading, ' ') FROM kanji_readings kr WHERE kr.kanji_id = k.id AND kr.type = 'on'), COALESCE(k.primary_on_reading, '')),
      COALESCE((SELECT group_concat(reading, ' ') FROM kanji_readings kr WHERE kr.kanji_id = k.id AND kr.type = 'kun'), COALESCE(k.primary_kun_reading, ''))
    FROM kanji_entries k;

    DELETE FROM grammar_fts;
    INSERT INTO grammar_fts (entry_id, pattern, reading, romaji, meaning, notes)
    SELECT
      g.id,
      g.pattern,
      COALESCE(g.reading, ''),
      COALESCE(g.romaji, ''),
      g.short_meaning,
      g.explanation_en
    FROM grammar_patterns g;
  `);

  // Helper scalar query
  const count = (sql: string): number =>
    Number((db.prepare(sql).get() as { c: number }).c);

  const vocabTotal = count(`SELECT COUNT(*) AS c FROM vocabulary_entries`);
  const vocabFts = count(`SELECT COUNT(*) AS c FROM vocabulary_fts`);
  const kanjiTotal = count(`SELECT COUNT(*) AS c FROM kanji_entries`);
  const kanjiFts = count(`SELECT COUNT(*) AS c FROM kanji_fts`);
  const grammarTotal = count(`SELECT COUNT(*) AS c FROM grammar_patterns`);
  const grammarFts = count(`SELECT COUNT(*) AS c FROM grammar_fts`);

  const dupKanjiChars = count(
    `SELECT COUNT(*) AS c FROM (SELECT character FROM kanji_entries GROUP BY character HAVING COUNT(*) > 1)`
  );
  const dupGrammarSlugs = count(
    `SELECT COUNT(*) AS c FROM (SELECT slug FROM grammar_patterns GROUP BY slug HAVING COUNT(*) > 1)`
  );
  const missingVocabReading = count(
    `SELECT COUNT(*) AS c FROM vocabulary_entries WHERE primary_reading IS NULL OR TRIM(primary_reading) = ''`
  );
  const missingVocabMeaning = count(
    `SELECT COUNT(*) AS c FROM vocabulary_entries WHERE primary_gloss_en IS NULL OR TRIM(primary_gloss_en) = ''`
  );
  const brokenJlptVocab = count(
    `SELECT COUNT(*) AS c FROM vocabulary_entries WHERE is_jlpt_core = 1 AND is_synthetic_id = 0 AND jmdict_id IS NULL`
  );
  const jlptKanjiWithStroke = count(
    `SELECT COUNT(DISTINCT k.id) AS c FROM kanji_entries k JOIN kanji_stroke_assets a ON a.kanji_id = k.id WHERE k.jlpt_level IS NOT NULL`
  );
  const jlptKanjiTotal = count(`SELECT COUNT(*) AS c FROM kanji_entries WHERE jlpt_level IS NOT NULL`);
  const audioTables = db
    .prepare(
      `SELECT name FROM sqlite_master WHERE type = 'table' AND (
        name LIKE '%audio%' OR name LIKE '%listen%' OR name LIKE '%tts%' OR name LIKE '%stt%' OR name LIKE '%speak%' OR name LIKE '%voice%'
      )`
    )
    .all() as Array<{ name: string }>;

  const dag = checkDagAcyclic(db);
  const maxLessonCountRow = db
    .prepare(`SELECT lesson_id, COUNT(*) AS c FROM curriculum_assignments WHERE lesson_id IS NOT NULL GROUP BY lesson_id ORDER BY c DESC LIMIT 1`)
    .get() as { lesson_id: string; c: number } | undefined;

  // Sample FTS5 queries
  const sampleFtsQueries = [
    { table: "vocabulary_fts", query: "taberu", hitCount: count(`SELECT COUNT(*) AS c FROM vocabulary_fts WHERE vocabulary_fts MATCH 'taberu'`) },
    { table: "vocabulary_fts", query: "library", hitCount: count(`SELECT COUNT(*) AS c FROM vocabulary_fts WHERE vocabulary_fts MATCH 'library'`) },
    { table: "kanji_fts", query: "sun", hitCount: count(`SELECT COUNT(*) AS c FROM kanji_fts WHERE kanji_fts MATCH 'sun'`) },
    { table: "grammar_fts", query: "topic", hitCount: count(`SELECT COUNT(*) AS c FROM grammar_fts WHERE grammar_fts MATCH 'topic'`) },
  ];

  // Counts per JLPT level
  const jlptBreakdown: Record<string, { vocab: number; kanji: number; grammar: number; readings: number }> = {};
  for (const lvl of ["N5", "N4", "N3", "N2", "N1"]) {
    jlptBreakdown[lvl] = {
      vocab: count(`SELECT COUNT(*) AS c FROM curriculum_assignments ca JOIN learning_targets lt ON lt.id = ca.target_id WHERE lt.target_type = 'vocab' AND lt.jlpt_level = '${lvl}'`),
      kanji: count(`SELECT COUNT(*) AS c FROM curriculum_assignments ca JOIN learning_targets lt ON lt.id = ca.target_id WHERE lt.target_type = 'kanji' AND lt.jlpt_level = '${lvl}'`),
      grammar: count(`SELECT COUNT(*) AS c FROM curriculum_assignments ca JOIN learning_targets lt ON lt.id = ca.target_id WHERE lt.target_type = 'grammar' AND lt.jlpt_level = '${lvl}'`),
      readings: count(`SELECT COUNT(*) AS c FROM reading_passages WHERE jlpt_level = '${lvl}'`),
    };
  }

  const qualityChecks: QualityCheckResult[] = [
    {
      name: "fts5_parity",
      passed: vocabTotal === vocabFts && kanjiTotal === kanjiFts && grammarTotal === grammarFts,
      details: `vocab ${vocabFts}/${vocabTotal}, kanji ${kanjiFts}/${kanjiTotal}, grammar ${grammarFts}/${grammarTotal}`,
    },
    {
      name: "no_duplicate_keys",
      passed: dupKanjiChars === 0 && dupGrammarSlugs === 0,
      details: `dupKanji=${dupKanjiChars}, dupGrammarSlugs=${dupGrammarSlugs}`,
    },
    {
      name: "vocab_readings_and_meanings_present",
      passed: missingVocabReading === 0 && missingVocabMeaning === 0,
      details: `missingReading=${missingVocabReading}, missingMeaning=${missingVocabMeaning}`,
    },
    {
      name: "no_broken_jmdict_refs",
      passed: brokenJlptVocab === 0,
      details: `brokenJlptVocab=${brokenJlptVocab}, synthetic=${opts.stage5.vocabSynthetic}`,
    },
    {
      name: "required_kanjivg_assets",
      passed:
        opts.stage3.requiredAssetsPresent.sun &&
        opts.stage3.requiredAssetsPresent.hiraA &&
        opts.stage3.requiredAssetsPresent.kataA,
      details: `日=${opts.stage3.requiredAssetsPresent.sun}, あ=${opts.stage3.requiredAssetsPresent.hiraA}, ア=${opts.stage3.requiredAssetsPresent.kataA}, jlptKanjiWithStroke=${jlptKanjiWithStroke}/${jlptKanjiTotal}`,
    },
    {
      name: "dag_acyclic",
      passed: dag.acyclic,
      details: `edges=${dag.edgeCount}, nodes=${dag.nodeCount}, acyclic=${dag.acyclic}`,
    },
    {
      name: "zero_audio_tables",
      passed: audioTables.length === 0,
      details: audioTables.length === 0 ? "0 audio/listening/TTS/STT/speaking tables" : `FOUND: ${audioTables.map((t) => t.name).join(",")}`,
    },
    {
      name: "sample_fts5_hits",
      passed: sampleFtsQueries.every((q) => q.hitCount > 0),
      details: sampleFtsQueries.map((q) => `${q.table}:"${q.query}"=${q.hitCount}`).join(", "),
    },
  ];

  // Note on lesson size: Foundations kana/radicals lessons are checked separately vs JLPT lessons
  const maxJlptLessonRow = db
    .prepare(`
      SELECT ca.lesson_id, COUNT(*) AS c
      FROM curriculum_assignments ca
      JOIN lessons l ON l.id = ca.lesson_id
      WHERE l.course_id != 'foundations'
      GROUP BY ca.lesson_id
      ORDER BY c DESC
      LIMIT 1
    `)
    .get() as { lesson_id: string; c: number } | undefined;

  qualityChecks.push({
    name: "jlpt_bite_sized_lessons",
    passed: (maxJlptLessonRow?.c ?? 0) <= 25,
    details: `maxJlptLesson=${maxJlptLessonRow?.lesson_id ?? "none"} (${maxJlptLessonRow?.c ?? 0} targets), maxAll=${maxLessonCountRow?.lesson_id ?? "none"} (${maxLessonCountRow?.c ?? 0})`,
  });

  const finishedAt = new Date().toISOString();
  const importIssuesTotal = count(`SELECT COUNT(*) AS c FROM import_issues`);

  const counts = {
    kana: count(`SELECT COUNT(*) AS c FROM kana_entries`),
    radicals: count(`SELECT COUNT(*) AS c FROM radicals`),
    kanjiTotal,
    kanjiJlpt: jlptKanjiTotal,
    kanjiHistorical4Level: count(`SELECT COUNT(*) AS c FROM kanji_entries WHERE historical_jlpt_4level IS NOT NULL`),
    kanjiSupplementary: count(`SELECT COUNT(*) AS c FROM kanji_entries WHERE is_supplementary = 1`),
    kanjiReadings: count(`SELECT COUNT(*) AS c FROM kanji_readings`),
    kanjiMeanings: count(`SELECT COUNT(*) AS c FROM kanji_meanings`),
    kanjiComponents: count(`SELECT COUNT(*) AS c FROM kanji_components`),
    strokeAssetsTotal: count(`SELECT COUNT(*) AS c FROM kanji_stroke_assets`),
    strokeAssetsMatchedKanji: opts.stage3.kanjiMatchedCount,
    strokeAssetsHiragana: opts.stage3.hiraganaCount,
    strokeAssetsKatakana: opts.stage3.katakanaCount,
    vocabularyTotal: vocabTotal,
    vocabularyJlptCore: count(`SELECT COUNT(*) AS c FROM vocabulary_entries WHERE is_jlpt_core = 1`),
    vocabularySynthetic: count(`SELECT COUNT(*) AS c FROM vocabulary_entries WHERE is_synthetic_id = 1`),
    vocabularyWrittenForms: count(`SELECT COUNT(*) AS c FROM vocabulary_written_forms`),
    vocabularyReadings: count(`SELECT COUNT(*) AS c FROM vocabulary_readings`),
    vocabularySenses: count(`SELECT COUNT(*) AS c FROM vocabulary_senses`),
    vocabularySensesWithIdGloss: opts.stage4.sensesWithIdGloss,
    vocabularyIndLsourceTags: opts.stage4.indLsourceCount,
    vocabularyKanjiRelations: count(`SELECT COUNT(*) AS c FROM vocabulary_kanji_relations`),
    grammarTotal,
    grammarFormations: count(`SELECT COUNT(*) AS c FROM grammar_formations`),
    grammarComparisons: count(`SELECT COUNT(*) AS c FROM grammar_comparisons`),
    exampleSentencesTotal: count(`SELECT COUNT(*) AS c FROM example_sentences`),
    exampleSentencesVocab: count(`SELECT COUNT(*) AS c FROM example_sentences WHERE entity_type = 'vocab'`),
    exampleSentencesGrammar: count(`SELECT COUNT(*) AS c FROM example_sentences WHERE entity_type = 'grammar'`),
    readingPassages: count(`SELECT COUNT(*) AS c FROM reading_passages`),
    questions: count(`SELECT COUNT(*) AS c FROM questions`),
    courses: count(`SELECT COUNT(*) AS c FROM courses`),
    units: count(`SELECT COUNT(*) AS c FROM units`),
    lessons: count(`SELECT COUNT(*) AS c FROM lessons`),
    maxTargetsPerLesson: maxJlptLessonRow?.c ?? 0,
    learningTargets: count(`SELECT COUNT(*) AS c FROM learning_targets`),
    curriculumAssignments: count(`SELECT COUNT(*) AS c FROM curriculum_assignments`),
    prerequisiteRelations: dag.edgeCount,
    assessments: count(`SELECT COUNT(*) AS c FROM assessments`),
    assessmentSections: count(`SELECT COUNT(*) AS c FROM assessment_sections`),
    importIssuesTotal,
  };

  // Update import job record BEFORE vacuum
  db.prepare(`
    UPDATE import_jobs
    SET status = 'succeeded', finished_at = ?, summary_json = ?
    WHERE id = ?
  `).run(
    finishedAt,
    JSON.stringify({ counts, fts5Counts: { vocabularyFts: vocabFts, kanjiFts, grammarFts }, qualityChecks }),
    opts.jobId
  );

  // Switch to single-file DELETE journal mode, optimize & VACUUM
  db.exec(`PRAGMA journal_mode = DELETE;`);
  db.exec(`PRAGMA synchronous = NORMAL;`);
  db.exec(`ANALYZE;`);
  db.exec(`VACUUM;`);

  // Close staging DB BEFORE measuring & atomic rename
  db.close();

  const stat = fs.statSync(PATHS.stagingDb);
  const dbSizeBytes = stat.size;
  const dbSizeMB = Math.round((dbSizeBytes / 1024 / 1024) * 100) / 100;

  if (dbSizeBytes > MAX_DB_SIZE_BYTES) {
    throw new Error(
      `Canonical DB exceeded safety cap: ${dbSizeMB} MB > ${MAX_DB_SIZE_BYTES / 1024 / 1024} MB!`
    );
  }

  // Atomic rename into processed path (clean up stale WAL/SHM if any exist)
  fs.mkdirSync(PATHS.processedDir, { recursive: true });
  for (const sidecar of [`${PATHS.processedDb}-wal`, `${PATHS.processedDb}-shm`]) {
    if (fs.existsSync(sidecar)) fs.unlinkSync(sidecar);
  }
  fs.renameSync(PATHS.stagingDb, PATHS.processedDb);

  const elapsedMs = Date.now() - opts.startedAtMs;

  const report: CoverageReport = {
    pipelineVersion: PIPELINE_VERSION,
    generatedAt: finishedAt,
    jobId: opts.jobId,
    elapsedMs,
    dbSizeBytes,
    dbSizeMB,
    stageTimingsMs: opts.stageTimingsMs,
    counts,
    fts5Counts: { vocabularyFts: vocabFts, kanjiFts, grammarFts },
    jlptBreakdown,
    sampleFtsQueries,
    qualityChecks,
    manifestSummary: {
      jmdictCreatedDate: opts.stage4.createdDate,
      jmdictDtdEntities: opts.stage4.dtdEntityCount,
      kanjidicVersion: opts.stage2.databaseVersion,
      kanjidicCreatedDate: opts.stage2.createdDate,
      kanjivgCommit: opts.manifest.sources.kanjivg.commitHash,
      kanjivgTotalSvgFiles: opts.manifest.sources.kanjivg.totalSvgFiles,
      openjlptVersion: opts.manifest.sources.openjlpt.version,
      openjlptCommit: opts.manifest.sources.openjlpt.commitHash,
    },
  };

  fs.mkdirSync(PATHS.reportsDir, { recursive: true });
  fs.writeFileSync(PATHS.coverageReportFile, JSON.stringify(report, null, 2), "utf8");

  return report;
}
