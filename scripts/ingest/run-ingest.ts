/**
 * Reproducible 7-Stage Japanese Learning Platform Ingestion Pipeline
 *
 * Run via: `npm run jp:ingest`
 *
 * Safety:
 * - Builds into `data/staging/japanese.building.sqlite`
 * - Runs quality checks, FTS5 rebuild, VACUUM, and <150 MB size guard
 * - Atomically replaces `data/processed/japanese.sqlite` ONLY on success
 * - Never touches learner database (`learner.sqlite`)
 */

import fs from "node:fs";
import { openSqliteDatabase } from "../../src/lib/jp/db/sqlite-driver";
import { PATHS, PIPELINE_VERSION } from "./config";
import { runStage1Discovery } from "./stage1-discovery";
import { runStage2Kanjidic } from "./stage2-kanjidic";
import { runStage3Kanjivg } from "./stage3-kanjivg";
import { runStage4Jmdict } from "./stage4-jmdict";
import { runStage5OpenJlpt } from "./stage5-openjlpt";
import { runStage6Curriculum } from "./stage6-curriculum";
import { runStage7FinalizeAndReport } from "./stage7-finalize";

async function main() {
  const startedAtMs = Date.now();
  const startedAt = new Date(startedAtMs).toISOString();
  const jobId = `ingest_${startedAt.replace(/[:.]/g, "-")}`;
  const stageTimingsMs: Record<string, number> = {};

  console.log(`[jp:ingest] Starting pipeline v${PIPELINE_VERSION} (job: ${jobId})`);

  // Prepare clean staging DB
  fs.mkdirSync(PATHS.stagingDir, { recursive: true });
  for (const f of [PATHS.stagingDb, `${PATHS.stagingDb}-wal`, `${PATHS.stagingDb}-shm`]) {
    if (fs.existsSync(f)) fs.unlinkSync(f);
  }

  const db = openSqliteDatabase(PATHS.stagingDb);
  let dbClosed = false;

  try {
    // Bulk-build pragmas for speed & safety
    db.exec(`PRAGMA foreign_keys = OFF;`);
    db.exec(`PRAGMA journal_mode = WAL;`);
    db.exec(`PRAGMA synchronous = OFF;`);
    db.exec(`PRAGMA temp_store = MEMORY;`);
    db.exec(`PRAGMA cache_size = -64000;`); // 64 MB page cache

    // Apply canonical schema
    const schemaSql = fs.readFileSync(PATHS.schemaSql, "utf8");
    db.exec(schemaSql);
    // Re-apply bulk pragmas after schema (schema sets journal_mode=WAL, foreign_keys=ON)
    db.exec(`PRAGMA foreign_keys = ON;`);
    db.exec(`PRAGMA synchronous = OFF;`);

    // Stage 1: Discovery & Checksums
    let t = Date.now();
    console.log("[jp:ingest] Stage 1/7: Discovery & SHA-256 checksums...");
    const manifest = await runStage1Discovery(db, jobId, startedAt);
    stageTimingsMs.stage1 = Date.now() - t;
    console.log(`[jp:ingest] Stage 1 done in ${stageTimingsMs.stage1}ms`);

    // Stage 2: Streaming KANJIDIC2 Import
    t = Date.now();
    console.log("[jp:ingest] Stage 2/7: Streaming KANJIDIC2...");
    const stage2 = await runStage2Kanjidic(db);
    stageTimingsMs.stage2 = Date.now() - t;
    console.log(
      `[jp:ingest] Stage 2 done in ${stageTimingsMs.stage2}ms (${stage2.kanjiCount} kanji, ${stage2.historicalJlptCount} legacy 4-level)`
    );

    // Stage 3: KanjiVG Indexing & Strict SVG Sanitization
    t = Date.now();
    console.log("[jp:ingest] Stage 3/7: KanjiVG indexing & SVG sanitization...");
    const stage3 = runStage3Kanjivg(db, stage2.kanjiIdByChar);
    stageTimingsMs.stage3 = Date.now() - t;
    console.log(
      `[jp:ingest] Stage 3 done in ${stageTimingsMs.stage3}ms (${stage3.assetCount} assets, ${stage3.componentsInserted} components, 日=${stage3.requiredAssetsPresent.sun} あ=${stage3.requiredAssetsPresent.hiraA} ア=${stage3.requiredAssetsPresent.kataA})`
    );

    // Stage 4: Streaming JMdict Import
    t = Date.now();
    console.log("[jp:ingest] Stage 4/7: Streaming JMdict (EN + ID only)...");
    const stage4 = await runStage4Jmdict(db);
    stageTimingsMs.stage4 = Date.now() - t;
    console.log(
      `[jp:ingest] Stage 4 done in ${stageTimingsMs.stage4}ms (${stage4.entryCount} entries, ${stage4.sensesCount} senses, ${stage4.dtdEntityCount} DTD entities, ${stage4.sensesWithIdGloss} ID glosses)`
    );

    // Stage 5: OpenJLPT Curriculum Import & Entity Linking
    t = Date.now();
    console.log("[jp:ingest] Stage 5/7: OpenJLPT curriculum import & entity linking...");
    const stage5 = runStage5OpenJlpt(db, jobId, stage2.kanjiIdByChar);
    stageTimingsMs.stage5 = Date.now() - t;
    console.log(
      `[jp:ingest] Stage 5 done in ${stageTimingsMs.stage5}ms (vocab=${stage5.vocabTotal}, direct=${stage5.vocabLinkedDirect}, fallback=${stage5.vocabLinkedFallback}, synthetic=${stage5.vocabSynthetic}, kanji=${stage5.kanjiTotal}, grammar=${stage5.grammarTotal})`
    );

    // Stage 6: Foundations, Units/Lessons, Comparisons, Readings, Assessments
    t = Date.now();
    console.log("[jp:ingest] Stage 6/7: Seeding Foundations, units, bite-sized lessons, comparisons, readings & exams...");
    const stage6 = runStage6Curriculum(db, stage5, stage3.assetKeyByChar);
    stageTimingsMs.stage6 = Date.now() - t;
    console.log(
      `[jp:ingest] Stage 6 done in ${stageTimingsMs.stage6}ms (${stage6.unitsCount} units, ${stage6.lessonsCount} lessons, ${stage6.assignmentsCount} assignments, ${stage6.assessmentsCount} assessments)`
    );

    // Stage 7: FTS5, Vacuum, Quality Checks & Atomic Swap
    t = Date.now();
    console.log("[jp:ingest] Stage 7/7: FTS5 rebuild, validation, VACUUM & atomic swap...");
    dbClosed = true; // stage7 closes db before rename
    const report = runStage7FinalizeAndReport(db, {
      jobId,
      startedAtMs,
      stageTimingsMs,
      manifest,
      stage2,
      stage3,
      stage4,
      stage5,
      stage6,
    });
    stageTimingsMs.stage7 = Date.now() - t;

    const failedChecks = report.qualityChecks.filter((c) => !c.passed);
    console.log(`\n[jp:ingest] COMPLETE in ${(report.elapsedMs / 1000).toFixed(2)}s`);
    console.log(`[jp:ingest] DB size: ${report.dbSizeMB} MB (${report.dbSizeBytes} bytes)`);
    console.log(`[jp:ingest] Quality checks: ${report.qualityChecks.length - failedChecks.length}/${report.qualityChecks.length} passed`);
    for (const qc of report.qualityChecks) {
      console.log(`  ${qc.passed ? "PASS" : "FAIL"} ${qc.name}: ${qc.details}`);
    }
    if (failedChecks.length > 0) {
      process.exitCode = 1;
    }
  } catch (err) {
    if (!dbClosed) {
      try {
        db.close();
      } catch {
        // ignore
      }
    }
    console.error("[jp:ingest] FAILED:", err);
    process.exitCode = 1;
  }
}

main();
