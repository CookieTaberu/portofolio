import path from "node:path";

export const PIPELINE_VERSION = "1.0.0";
export const MAX_DB_SIZE_BYTES = 180 * 1024 * 1024; // 180 MB single-DB cap

export const ROOT_DIR = process.cwd();
export const RAW_DIR = path.join(ROOT_DIR, "japanese");

export const PATHS = {
  schemaSql: path.join(ROOT_DIR, "src/lib/jp/db/schema.sql"),
  stagingDir: path.join(ROOT_DIR, "data/staging"),
  stagingDb: path.join(ROOT_DIR, "data/staging/japanese.building.sqlite"),
  processedDir: path.join(ROOT_DIR, "data/processed"),
  processedDb: path.join(ROOT_DIR, "data/processed/japanese.sqlite"),
  manifestsDir: path.join(ROOT_DIR, "data/manifests"),
  manifestFile: path.join(ROOT_DIR, "data/manifests/dataset-manifest.json"),
  reportsDir: path.join(ROOT_DIR, "data/reports"),
  coverageReportFile: path.join(ROOT_DIR, "data/reports/coverage-report.json"),
  coverageDocFile: path.join(ROOT_DIR, "docs/23_CURRICULUM_COVERAGE_REPORT.md"),

  jmdictGz: path.join(RAW_DIR, "JMdict.gz"),
  kanjidicGz: path.join(RAW_DIR, "kanjidic2.xml.gz"),
  kanjivgDir: path.join(RAW_DIR, "kanjivg"),
  kanjivgIndex: path.join(RAW_DIR, "kanjivg/kvg-index.json"),
  kanjivgKanjiDir: path.join(RAW_DIR, "kanjivg/kanji"),
  openJlptDir: path.join(RAW_DIR, "OpenJLPT"),
  openJlptJsonDir: path.join(RAW_DIR, "OpenJLPT/data/json"),
} as const;

export const LICENSE_IDS = {
  ccBySa4: "lic_cc_by_sa_4",
  ccBySa3: "lic_cc_by_sa_3",
  ccBy2Fr: "lic_cc_by_2_fr",
  ccBy3: "lic_cc_by_3",
  original: "lic_original_mit",
} as const;

export const SOURCE_IDS = {
  jmdict: "src_jmdict",
  kanjidic2: "src_kanjidic2",
  kanjivg: "src_kanjivg",
  openjlpt: "src_openjlpt",
  tatoeba: "src_tatoeba",
  original: "src_original_curriculum",
} as const;

export const CLASSIFICATION_SOURCE_IDS = {
  openjlptModern: "cls_openjlpt_modern_5level",
  kanjidicHistorical: "cls_kanjidic2_historical_4level",
  originalCurriculum: "cls_original_curriculum",
} as const;

export const JLPT_LEVELS = ["N5", "N4", "N3", "N2", "N1"] as const;
export type JlptLevelUpper = (typeof JLPT_LEVELS)[number];
