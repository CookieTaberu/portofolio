import fs from "node:fs";
import path from "node:path";
import type { SqliteDatabase as DatabaseSync } from "../../src/lib/jp/db/sqlite-driver";
import {
  CLASSIFICATION_SOURCE_IDS,
  LICENSE_IDS,
  PATHS,
  PIPELINE_VERSION,
  SOURCE_IDS,
} from "./config";
import { getGitCommit, sha256File } from "./utils";

export interface DatasetManifest {
  pipelineVersion: string;
  generatedAt: string;
  jobId: string;
  sources: {
    jmdict: {
      path: string;
      sha256: string;
      byteSize: number;
      createdDate: string | null;
      licenseId: string;
    };
    kanjidic2: {
      path: string;
      sha256: string;
      byteSize: number;
      databaseVersion: string | null;
      createdDate: string | null;
      licenseId: string;
    };
    kanjivg: {
      path: string;
      commitHash: string | null;
      indexSha256: string;
      indexBytes: number;
      baseCharCount: number;
      totalSvgFiles: number;
      licenseId: string;
    };
    openjlpt: {
      path: string;
      version: string | null;
      commitHash: string | null;
      metaSha256: string;
      metaBytes: number;
      licenseId: string;
      counts: Record<string, unknown>;
    };
    tatoeba: {
      note: string;
      licenseId: string;
    };
    original: {
      note: string;
      licenseId: string;
    };
  };
}

export async function runStage1Discovery(
  db: DatabaseSync,
  jobId: string,
  startedAt: string
): Promise<DatasetManifest> {
  fs.mkdirSync(PATHS.manifestsDir, { recursive: true });
  fs.mkdirSync(PATHS.reportsDir, { recursive: true });

  // Hash immutable archives & metadata files
  const [jmdictHash, kanjidicHash, kvgIdxHash, openMetaHash] = await Promise.all([
    sha256File(PATHS.jmdictGz),
    sha256File(PATHS.kanjidicGz),
    sha256File(PATHS.kanjivgIndex),
    sha256File(path.join(PATHS.openJlptJsonDir, "meta.json")),
  ]);

  const openMeta = JSON.parse(
    fs.readFileSync(path.join(PATHS.openJlptJsonDir, "meta.json"), "utf8")
  ) as {
    version?: string;
    counts?: Record<string, unknown>;
    sources?: { jmdict?: { created?: string }; kanjidic2?: { database_version?: string; created?: string } };
  };

  const kvgIndex = JSON.parse(fs.readFileSync(PATHS.kanjivgIndex, "utf8")) as Record<string, string[]>;
  const svgFiles = fs
    .readdirSync(PATHS.kanjivgKanjiDir)
    .filter((f) => f.endsWith(".svg"));

  const openCommit = getGitCommit(PATHS.openJlptDir);
  const kvgCommit = getGitCommit(PATHS.kanjivgDir);

  const manifest: DatasetManifest = {
    pipelineVersion: PIPELINE_VERSION,
    generatedAt: new Date().toISOString(),
    jobId,
    sources: {
      jmdict: {
        path: "japanese/JMdict.gz",
        sha256: jmdictHash.sha256,
        byteSize: jmdictHash.bytes,
        createdDate: "2025-03-29",
        licenseId: LICENSE_IDS.ccBySa4,
      },
      kanjidic2: {
        path: "japanese/kanjidic2.xml.gz",
        sha256: kanjidicHash.sha256,
        byteSize: kanjidicHash.bytes,
        databaseVersion: "2026-355",
        createdDate: "2026-12-21",
        licenseId: LICENSE_IDS.ccBySa4,
      },
      kanjivg: {
        path: "japanese/kanjivg",
        commitHash: kvgCommit,
        indexSha256: kvgIdxHash.sha256,
        indexBytes: kvgIdxHash.bytes,
        baseCharCount: Object.keys(kvgIndex).length,
        totalSvgFiles: svgFiles.length,
        licenseId: LICENSE_IDS.ccBySa3,
      },
      openjlpt: {
        path: "japanese/OpenJLPT",
        version: openMeta.version ?? "0.3.0",
        commitHash: openCommit,
        metaSha256: openMetaHash.sha256,
        metaBytes: openMetaHash.bytes,
        licenseId: LICENSE_IDS.ccBySa4,
        counts: openMeta.counts ?? {},
      },
      tatoeba: {
        note: "Embedded inside OpenJLPT vocabulary JSON example sentences via tatoeba_id.",
        licenseId: LICENSE_IDS.ccBy2Fr,
      },
      original: {
        note: "Original Foundations curriculum, 8 grammar comparisons, 18 graded reading passages, and mock exam blueprints.",
        licenseId: LICENSE_IDS.original,
      },
    },
  };

  // Seed provenance & licensing tables
  db.exec("BEGIN");
  try {
    const insertLic = db.prepare(`
      INSERT OR REPLACE INTO source_licenses
        (id, spdx_id, name, url, share_alike, attribution_required, attribution_text, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertLic.run(
      LICENSE_IDS.ccBySa4,
      "CC-BY-SA-4.0",
      "Creative Commons Attribution-ShareAlike 4.0 International",
      "https://creativecommons.org/licenses/by-sa/4.0/",
      1,
      1,
      "Includes data from JMdict/KANJIDIC2 (EDRDG) and OpenJLPT under CC BY-SA 4.0.",
      "Share-alike applies to redistributed dictionary/dataset derivatives."
    );
    insertLic.run(
      LICENSE_IDS.ccBySa3,
      "CC-BY-SA-3.0",
      "Creative Commons Attribution-ShareAlike 3.0 Unported",
      "https://creativecommons.org/licenses/by-sa/3.0/",
      1,
      1,
      "Stroke order SVG data from KanjiVG (Copyright Ulrich Apel) under CC BY-SA 3.0.",
      "Requires attribution and link to http://kanjivg.tagaini.net."
    );
    insertLic.run(
      LICENSE_IDS.ccBy2Fr,
      "CC-BY-2.0-FR",
      "Creative Commons Attribution 2.0 France",
      "https://creativecommons.org/licenses/by/2.0/fr/",
      0,
      1,
      "Vocabulary example sentences from Tatoeba (tatoeba.org) under CC BY 2.0 FR.",
      "Preserves original tatoeba_id for provenance."
    );
    insertLic.run(
      LICENSE_IDS.ccBy3,
      "CC-BY-3.0",
      "Creative Commons Attribution 3.0 Unported",
      "https://creativecommons.org/licenses/by/3.0/",
      0,
      1,
      "Historical JLPT list attribution via Waller (tanos.co.uk/jlpt/) as referenced by OpenJLPT.",
      null
    );
    insertLic.run(
      LICENSE_IDS.original,
      "Original",
      "Original Authored Curriculum Content",
      "https://github.com/evanclan/OpenJLPT",
      0,
      0,
      "Original Foundations lessons, grammar comparisons, and graded reading passages authored for this platform.",
      "Status marked draft_original until editorial review."
    );

    const insertSource = db.prepare(`
      INSERT OR REPLACE INTO data_sources
        (id, name, short_name, homepage_url, description, license_id, is_original)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertSource.run(
      SOURCE_IDS.jmdict,
      "JMdict (Japanese-Multilingual Dictionary)",
      "JMdict",
      "https://www.edrdg.org/jmdict/jmdict.html",
      "Comprehensive Japanese dictionary covering 211k+ entries with POS tags, priority flags, and English (+ Indonesian when present) glosses.",
      LICENSE_IDS.ccBySa4,
      0
    );
    insertSource.run(
      SOURCE_IDS.kanjidic2,
      "KANJIDIC2 (Japanese Kanji Dictionary)",
      "KANJIDIC2",
      "https://www.edrdg.org/wiki/index.php/KANJIDIC_Project",
      "Character database covering 13,108 kanji with stroke counts, grades, frequencies, readings, and legacy 4-level JLPT metadata.",
      LICENSE_IDS.ccBySa4,
      0
    );
    insertSource.run(
      SOURCE_IDS.kanjivg,
      "KanjiVG (Kanji Vector Graphics)",
      "KanjiVG",
      "https://kanjivg.tagaini.net/",
      "Ordered stroke vector paths and structural radical/component decompositions for kanji, hiragana, and katakana.",
      LICENSE_IDS.ccBySa3,
      0
    );
    insertSource.run(
      SOURCE_IDS.openjlpt,
      "OpenJLPT Curriculum Dataset",
      "OpenJLPT",
      "https://github.com/evanclan/OpenJLPT",
      "Community-curated JLPT N5–N1 vocabulary, kanji, and grammar pattern lists mapped to JMdict IDs.",
      LICENSE_IDS.ccBySa4,
      0
    );
    insertSource.run(
      SOURCE_IDS.tatoeba,
      "Tatoeba Example Sentences",
      "Tatoeba",
      "https://tatoeba.org/",
      "Open-licensed Japanese/English example sentences embedded in OpenJLPT vocabulary records.",
      LICENSE_IDS.ccBy2Fr,
      0
    );
    insertSource.run(
      SOURCE_IDS.original,
      "Original Platform Curriculum",
      "Original",
      null,
      "Original Foundations (kana, orthography, 50 core radicals), 8 grammar comparisons, 18 reading passages, and text-only exam blueprints.",
      LICENSE_IDS.original,
      1
    );

    const insertVersion = db.prepare(`
      INSERT OR REPLACE INTO dataset_versions
        (id, source_id, version_label, commit_hash, release_date, checksum_sha256, byte_size, record_count, metadata_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertVersion.run(
      "ver_jmdict_2025_03_29",
      SOURCE_IDS.jmdict,
      "2025-03-29",
      null,
      "2025-03-29",
      jmdictHash.sha256,
      jmdictHash.bytes,
      null,
      JSON.stringify({ archive: "JMdict.gz" })
    );
    insertVersion.run(
      "ver_kanjidic2_2026_355",
      SOURCE_IDS.kanjidic2,
      "2026-355",
      null,
      "2026-12-21",
      kanjidicHash.sha256,
      kanjidicHash.bytes,
      null,
      JSON.stringify({ archive: "kanjidic2.xml.gz" })
    );
    insertVersion.run(
      "ver_kanjivg_head",
      SOURCE_IDS.kanjivg,
      kvgCommit ? kvgCommit.slice(0, 12) : "local",
      kvgCommit,
      null,
      kvgIdxHash.sha256,
      kvgIdxHash.bytes,
      manifest.sources.kanjivg.baseCharCount,
      JSON.stringify({ totalSvgFiles: svgFiles.length })
    );
    insertVersion.run(
      "ver_openjlpt_0_3_0",
      SOURCE_IDS.openjlpt,
      manifest.sources.openjlpt.version ?? "0.3.0",
      openCommit,
      null,
      openMetaHash.sha256,
      openMetaHash.bytes,
      null,
      JSON.stringify(openMeta.counts ?? {})
    );

    const insertCls = db.prepare(`
      INSERT OR REPLACE INTO classification_sources
        (id, name, system, source_id, description, is_official, url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertCls.run(
      CLASSIFICATION_SOURCE_IDS.openjlptModern,
      "OpenJLPT Modern 5-Level Community List",
      "modern_5level",
      SOURCE_IDS.openjlpt,
      "Community-maintained modern JLPT N5–N1 level classification from OpenJLPT. Not an official JEES/Japan Foundation list.",
      0,
      "https://github.com/evanclan/OpenJLPT"
    );
    insertCls.run(
      CLASSIFICATION_SOURCE_IDS.kanjidicHistorical,
      "KANJIDIC2 Legacy 4-Level JLPT Field",
      "historical_4level",
      SOURCE_IDS.kanjidic2,
      "Pre-2010 4-level JLPT classification preserved strictly as historical metadata; never merged with modern N5–N1.",
      0,
      "https://www.edrdg.org/wiki/index.php/KANJIDIC_Project"
    );
    insertCls.run(
      CLASSIFICATION_SOURCE_IDS.originalCurriculum,
      "Original Curriculum Level Assignment",
      "manual",
      SOURCE_IDS.original,
      "Editorial assignment for original Foundations, comparison, and reading content.",
      0,
      null
    );

    db.prepare(`
      INSERT OR REPLACE INTO import_jobs (id, pipeline_version, status, started_at)
      VALUES (?, ?, 'running', ?)
    `).run(jobId, PIPELINE_VERSION, startedAt);

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  fs.writeFileSync(PATHS.manifestFile, JSON.stringify(manifest, null, 2), "utf8");
  return manifest;
}
