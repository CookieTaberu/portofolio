import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { closeAllDbs } from "../../src/lib/jp/db/sqlite";
import {
  searchDictionary,
  createAnalyzerVocabLookup,
  createAnalyzerKanjiLookup,
  listAssessments,
  getAssessmentDetail,
  generateExercises,
} from "../../src/lib/jp/queries";
import { analyzeJapaneseText } from "../../src/lib/jp/engine";

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

describe("api-and-tools: live SQLite queries, analyzer, assessments, exercises, route hygiene", () => {
  after(() => {
    closeAllDbs();
  });

  describe("searchDictionary()", () => {
    it("finds Japanese verb, English gloss, kanji, kana, and honors indonesianGlossesAvailable === false", () => {
      const taberu = searchDictionary({ q: "食べる" });
      assert.ok(taberu.vocab.some((v) => v.headword === "食べる"));
      assert.equal(taberu.meta.indonesianGlossesAvailable, false);

      const lib = searchDictionary({ q: "library" });
      assert.ok(lib.vocab.some((v) => v.headword === "図書館" || /library/i.test(v.primaryGlossEn)));
      assert.equal(lib.meta.indonesianGlossesAvailable, false);

      const nichi = searchDictionary({ q: "日" });
      assert.ok(nichi.kanji.some((k) => k.character === "日"));

      const hiraA = searchDictionary({ q: "あ" });
      assert.ok(hiraA.totals.vocab > 0 || hiraA.totals.grammar > 0);
      assert.equal(hiraA.meta.indonesianGlossesAvailable, false);
    });

    it("surfaces de-inflection hit for conjugated input 食べたくなかった", () => {
      const res = searchDictionary({ q: "食べたくなかった" });
      const hit = res.deinflections.find(
        (d) => d.lemma === "食べる" && d.entries.some((e) => e.headword === "食べる")
      );
      assert.ok(
        hit,
        `Expected deinflection match to 食べる, got: ${res.deinflections.map((d) => d.lemma).join(", ")}`
      );
      assert.ok(hit.chain.length > 0);
    });

    it("handles punctuation input \"hello (world)?\" without crashing FTS5", () => {
      assert.doesNotThrow(() => {
        const res = searchDictionary({ q: "hello (world)?" });
        assert.equal(res.meta.indonesianGlossesAvailable, false);
        assert.ok(Array.isArray(res.vocab));
      });
    });
  });

  describe("analyzeJapaneseText() with live SQLite lookups", () => {
    it("matches >=80% tokens, emits heuristic label, and lemmatizes 食べたくなかった to 食べる", () => {
      const vocabLookup = createAnalyzerVocabLookup();
      const kanjiLookup = createAnalyzerKanjiLookup();
      const sentence = "わたしは昨日、図書館でラーメンを食べたくなかった。";

      const result = analyzeJapaneseText(sentence, vocabLookup, kanjiLookup);

      assert.ok(
        result.stats.dictionaryMatchPct >= 80,
        `Expected >=80% match rate, got ${result.stats.dictionaryMatchPct}%`
      );
      assert.equal(result.heuristicTextLevel.isHeuristic, true);
      assert.ok(result.heuristicTextLevel.level !== null);
      assert.match(result.heuristicTextLevel.note, /heuristic/i);

      const eatToken = result.tokens.find((t) => t.lemma === "食べる");
      assert.ok(
        eatToken,
        `Expected token lemmatized to 食べる, tokens: ${result.tokens.map((t) => `${t.surface}->${t.lemma}`).join(", ")}`
      );
      assert.equal(eatToken.matchedVia, "deinflect");
      assert.ok(eatToken.deinflectionChain.length > 0);
    });
  });

  describe("listAssessments() & getAssessmentDetail()", () => {
    it("enforces exact official text-section durations and partialSimulation/listeningExcluded flags", () => {
      const list = listAssessments();
      assert.equal(list.total, 11);
      assert.equal(list.partialSimulation, true);
      assert.equal(list.listeningExcluded, true);

      const expected: Array<{ id: string; total: number; sectionDurations: number[] }> = [
        { id: "mock_n5", total: 60, sectionDurations: [20, 40] },
        { id: "mock_n4", total: 80, sectionDurations: [25, 55] },
        { id: "mock_n3", total: 100, sectionDurations: [30, 70] },
        { id: "mock_n2", total: 105, sectionDurations: [105] },
        { id: "mock_n1", total: 110, sectionDurations: [110] },
      ];

      for (const spec of expected) {
        const summary = list.items.find((a) => a.id === spec.id);
        assert.ok(summary, `Missing assessment ${spec.id}`);
        assert.equal(summary.totalMinutes, spec.total);
        assert.equal(summary.isOfficialTiming, true);
        assert.equal(summary.partialSimulation, true);
        assert.equal(summary.listeningExcluded, true);
        assert.deepEqual(
          summary.sections.map((s) => s.durationMinutes),
          spec.sectionDurations
        );

        const detail = getAssessmentDetail(spec.id, `test_seed_${spec.id}`);
        assert.ok(detail);
        assert.equal(detail.totalMinutes, spec.total);
        assert.equal(detail.partialSimulation, true);
        assert.equal(detail.listeningExcluded, true);
        assert.ok(detail.totalQuestionsHydrated > 0);
      }
    });
  });

  describe("generateExercises()", () => {
    it("generates validated exercises across current, cumulative, weakness, custom, and placement modes", () => {
      const modes = ["current", "cumulative", "weakness", "custom", "placement"] as const;
      for (const mode of modes) {
        const batch = generateExercises({
          mode,
          courseId: mode === "placement" ? null : "n4",
          level: mode === "placement" ? null : "N4",
          count: 8,
          targetIds:
            mode === "weakness" || mode === "custom"
              ? "tgt_kanji_k_65e5,tgt_kanji_k_98df"
              : undefined,
          seed: `suite_${mode}`,
        });

        assert.equal(batch.mode, mode);
        assert.ok(batch.items.length > 0, `Mode "${mode}" returned 0 items`);
        assert.equal(batch.count, batch.items.length);

        for (const item of batch.items) {
          assert.ok(item.id);
          assert.ok(item.prompt);
          assert.ok(item.explanation);
          assert.doesNotMatch(item.type, /(audio|listen|speak)/i);
        }
      }
    });
  });

  describe("API route hygiene", () => {
    it("has zero listening/audio route files under src/app/api/jp/", () => {
      const apiDir = path.resolve(process.cwd(), "src/app/api/jp");
      const files = walkFiles(apiDir);
      assert.ok(files.length > 0, "Expected JP API route files to exist");

      const forbidden = /(audio|listen|choukai|tts|stt|speech|speak|sound)/i;
      const offending = files.filter((f) =>
        forbidden.test(path.relative(apiDir, f))
      );
      assert.deepEqual(offending, []);
    });
  });
});
