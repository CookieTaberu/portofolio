import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import {
  closeAllDbs,
  getCanonicalDb,
  getCanonicalDbPath,
  renderSvgFromStrokes,
} from "../../src/lib/jp/db/sqlite";
import { isBunRuntime } from "../../src/lib/jp/db/sqlite-driver";
import type { StrokePath } from "../../src/lib/jp/db/types";

describe("data-pipeline: canonical japanese.sqlite integrity", () => {
  const db = getCanonicalDb();

  after(() => {
    closeAllDbs();
  });

  it("reuses the canonical connection and selects the archive on Vercel Bun", () => {
    assert.equal(getCanonicalDb(), db);
    if (process.env.VERCEL === "1" && isBunRuntime() && !process.env.JP_CANONICAL_DB_PATH) {
      assert.match(getCanonicalDbPath(), /japanese\.sqlite\.gz$/);
    }
  });

  it("opens read-only and refuses write mutations", () => {
    assert.throws(() => {
      db.exec("CREATE TABLE __should_fail (id INTEGER PRIMARY KEY)");
    });
  });

  it("contains exact verified canonical table counts", () => {
    const count = (sql: string) =>
      (db.prepare(sql).get() as { c: number }).c;

    assert.equal(count("SELECT COUNT(*) AS c FROM vocabulary_entries"), 211_308);
    assert.equal(
      count("SELECT COUNT(*) AS c FROM vocabulary_entries WHERE is_jlpt_core = 1"),
      7_691
    );

    assert.equal(count("SELECT COUNT(*) AS c FROM kanji_entries"), 13_108);
    assert.equal(
      count("SELECT COUNT(*) AS c FROM kanji_entries WHERE jlpt_level IS NOT NULL"),
      2_383
    );
    assert.equal(
      count("SELECT COUNT(*) AS c FROM kanji_entries WHERE is_supplementary = 1"),
      172
    );
    assert.equal(
      count("SELECT COUNT(*) AS c FROM kanji_entries WHERE historical_jlpt_4level IS NOT NULL"),
      2_230
    );

    assert.equal(count("SELECT COUNT(*) AS c FROM grammar_patterns"), 526);
    assert.equal(count("SELECT COUNT(*) AS c FROM grammar_comparisons"), 8);

    assert.equal(count("SELECT COUNT(*) AS c FROM kanji_stroke_assets"), 6_984);
    assert.equal(
      count(
        `SELECT COUNT(*) AS c FROM kanji_entries k
         WHERE k.jlpt_level IS NOT NULL
           AND EXISTS (SELECT 1 FROM kanji_stroke_assets s WHERE s.character = k.character)`
      ),
      2_383
    );

    assert.equal(count("SELECT COUNT(*) AS c FROM kana_entries"), 230);
    assert.equal(
      count("SELECT COUNT(*) AS c FROM kana_entries WHERE script = 'hiragana'"),
      105
    );
    assert.equal(
      count("SELECT COUNT(*) AS c FROM kana_entries WHERE script = 'katakana'"),
      125
    );

    assert.equal(count("SELECT COUNT(*) AS c FROM radicals"), 50);
    assert.equal(count("SELECT COUNT(*) AS c FROM reading_passages"), 18);
    assert.equal(count("SELECT COUNT(*) AS c FROM assessments"), 11);
  });

  it("includes KanjiVG stroke assets for 日, あ, and ア", () => {
    const stmt = db.prepare(
      "SELECT asset_key, character, entity_type, stroke_count, strokes_json FROM kanji_stroke_assets WHERE character = ? LIMIT 1"
    );

    for (const ch of ["日", "あ", "ア"]) {
      const row = stmt.get(ch) as
        | {
            asset_key: string;
            character: string;
            entity_type: string;
            stroke_count: number;
            strokes_json: string;
          }
        | undefined;
      assert.ok(row, `Missing stroke asset for "${ch}"`);
      assert.ok(row.stroke_count > 0, `Stroke count should be > 0 for "${ch}"`);
      const strokes = JSON.parse(row.strokes_json) as StrokePath[];
      assert.equal(strokes.length, row.stroke_count);
    }
  });

  it("has zero duplicate canonical primary keys across core tables", () => {
    const tables: Array<{ table: string; pk: string }> = [
      { table: "vocabulary_entries", pk: "id" },
      { table: "kanji_entries", pk: "id" },
      { table: "kanji_entries", pk: "character" },
      { table: "grammar_patterns", pk: "id" },
      { table: "grammar_patterns", pk: "slug" },
      { table: "grammar_comparisons", pk: "id" },
      { table: "kanji_stroke_assets", pk: "asset_key" },
      { table: "kana_entries", pk: "id" },
      { table: "radicals", pk: "id" },
      { table: "reading_passages", pk: "id" },
      { table: "assessments", pk: "id" },
      { table: "learning_targets", pk: "id" },
    ];

    for (const { table, pk } of tables) {
      const dup = db
        .prepare(`SELECT COUNT(*) AS c FROM (SELECT ${pk} FROM ${table} GROUP BY ${pk} HAVING COUNT(*) > 1)`)
        .get() as { c: number };
      assert.equal(dup.c, 0, `Found duplicate ${pk} values in ${table}`);
    }
  });

  it("maintains full FTS5 parity for vocabulary_fts, kanji_fts, and grammar_fts", () => {
    const vocabCount = (db.prepare("SELECT COUNT(*) AS c FROM vocabulary_entries").get() as { c: number }).c;
    const vocabFtsCount = (db.prepare("SELECT COUNT(*) AS c FROM vocabulary_fts").get() as { c: number }).c;
    assert.equal(vocabFtsCount, vocabCount);

    const kanjiCount = (db.prepare("SELECT COUNT(*) AS c FROM kanji_entries").get() as { c: number }).c;
    const kanjiFtsCount = (db.prepare("SELECT COUNT(*) AS c FROM kanji_fts").get() as { c: number }).c;
    assert.equal(kanjiFtsCount, kanjiCount);

    const grammarCount = (db.prepare("SELECT COUNT(*) AS c FROM grammar_patterns").get() as { c: number }).c;
    const grammarFtsCount = (db.prepare("SELECT COUNT(*) AS c FROM grammar_fts").get() as { c: number }).c;
    assert.equal(grammarFtsCount, grammarCount);
  });

  it("keeps historical_jlpt_4level strictly separated from modern jlpt_level", () => {
    const nichi = db
      .prepare(
        "SELECT character, jlpt_level, historical_jlpt_4level FROM kanji_entries WHERE character = '日'"
      )
      .get() as
      | { character: string; jlpt_level: string; historical_jlpt_4level: number }
      | undefined;

    assert.ok(nichi);
    assert.equal(nichi.jlpt_level, "N5");
    assert.equal(nichi.historical_jlpt_4level, 4);

    // Ensure valid domains across all rows
    const badModern = (
      db
        .prepare(
          "SELECT COUNT(*) AS c FROM kanji_entries WHERE jlpt_level IS NOT NULL AND jlpt_level NOT IN ('N5','N4','N3','N2','N1')"
        )
        .get() as { c: number }
    ).c;
    assert.equal(badModern, 0);

    const badHist = (
      db
        .prepare(
          "SELECT COUNT(*) AS c FROM kanji_entries WHERE historical_jlpt_4level IS NOT NULL AND historical_jlpt_4level NOT IN (1,2,3,4)"
        )
        .get() as { c: number }
    ).c;
    assert.equal(badHist, 0);
  });

  it("renderSvgFromStrokes emits clean SVG with zero script tags or inline event handlers", () => {
    const row = db
      .prepare("SELECT view_box, strokes_json FROM kanji_stroke_assets WHERE character = '日' LIMIT 1")
      .get() as { view_box: string; strokes_json: string };

    const strokes = JSON.parse(row.strokes_json) as StrokePath[];
    const svg = renderSvgFromStrokes(strokes, { viewBox: row.view_box, showNumbers: true });

    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    assert.match(svg, /<\/svg>$/);
    assert.ok(svg.includes("<path d="));
    assert.doesNotMatch(svg, /<script/i);
    assert.doesNotMatch(svg, /\bon[a-z]+\s*=/i);

    // Also verify XML attribute escaping against hostile input
    const hostile: StrokePath[] = [
      { d: `M0 0"><script>alert(1)</script><path onload="evil()`, type: `x" onclick="y` },
    ];
    const escapedSvg = renderSvgFromStrokes(hostile, { showNumbers: false });
    assert.doesNotMatch(escapedSvg, /<script>/i);
    assert.doesNotMatch(escapedSvg, /" onclick="/i);
    assert.ok(escapedSvg.includes("&lt;script&gt;"));
    assert.ok(escapedSvg.includes("&quot;"));
  });

  it("keeps Indonesian glosses empty and honest (0 glosses in JMdict 2025-03-29)", () => {
    const nonEmptySenseId = (
      db
        .prepare(
          "SELECT COUNT(*) AS c FROM vocabulary_senses WHERE glosses_id_json IS NOT NULL AND glosses_id_json != '' AND glosses_id_json != '[]'"
        )
        .get() as { c: number }
    ).c;
    assert.equal(nonEmptySenseId, 0);

    const nonNullPrimaryId = (
      db
        .prepare(
          "SELECT COUNT(*) AS c FROM vocabulary_entries WHERE primary_gloss_id IS NOT NULL AND primary_gloss_id != ''"
        )
        .get() as { c: number }
    ).c;
    assert.equal(nonNullPrimaryId, 0);
  });

  it("contains zero audio, listening, TTS, STT, or speaking tables", () => {
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all() as Array<{ name: string }>;

    const forbidden = /(audio|listen|choukai|tts|stt|speech|speak|sound|mp3|wav)/i;
    const offending = tables.filter((t) => forbidden.test(t.name));
    assert.deepEqual(offending, []);
  });
});
