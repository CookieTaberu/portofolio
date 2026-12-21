import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import { closeAllDbs, getCanonicalDb } from "../../src/lib/jp/db/sqlite";
import {
  conjugate,
  deinflect,
  gradeAnswer,
  Rating,
  createInitialCard,
  reviewCard,
  getRetrievability,
  createInitialMasteryRecord,
  updateMasteryRecord,
  detectCycles,
  type PrerequisiteEdge,
} from "../../src/lib/jp/engine";

describe("education-engines: foundations, conjugation, grading, FSRS, mastery, DAG", () => {
  after(() => {
    closeAllDbs();
  });

  describe("Foundations kana inventory & confusable sets", () => {
    const db = getCanonicalDb();

    it("contains complete Hiragana and Katakana sets plus extended foreign combos", () => {
      const count = (script: string, category: string) =>
        (
          db
            .prepare(
              "SELECT COUNT(*) AS c FROM kana_entries WHERE script = ? AND category = ?"
            )
            .get(script, category) as { c: number }
        ).c;

      // Hiragana
      assert.equal(count("hiragana", "basic"), 46);
      assert.equal(count("hiragana", "dakuten"), 20);
      assert.equal(count("hiragana", "handakuten"), 5);
      assert.equal(count("hiragana", "yoon"), 33);
      assert.equal(count("hiragana", "sokuon"), 1);
      const hiraSokuon = db
        .prepare("SELECT character FROM kana_entries WHERE script='hiragana' AND category='sokuon'")
        .get() as { character: string } | undefined;
      assert.equal(hiraSokuon?.character, "っ");

      // Katakana
      assert.equal(count("katakana", "basic"), 46);
      assert.equal(count("katakana", "dakuten"), 20);
      assert.equal(count("katakana", "handakuten"), 5);
      assert.equal(count("katakana", "yoon"), 33);
      assert.equal(count("katakana", "sokuon"), 1);
      assert.equal(count("katakana", "long_vowel"), 1);

      const kataSokuon = db
        .prepare("SELECT character FROM kana_entries WHERE script='katakana' AND category='sokuon'")
        .get() as { character: string } | undefined;
      const kataLong = db
        .prepare("SELECT character FROM kana_entries WHERE script='katakana' AND category='long_vowel'")
        .get() as { character: string } | undefined;
      assert.equal(kataSokuon?.character, "ッ");
      assert.equal(kataLong?.character, "ー");

      const extendedRows = db
        .prepare("SELECT character FROM kana_entries WHERE script='katakana' AND category='extended'")
        .all() as Array<{ character: string }>;
      assert.ok(extendedRows.length >= 18, `Expected >=18 extended katakana, got ${extendedRows.length}`);

      const extSet = new Set(extendedRows.map((r) => r.character));
      for (const ch of ["ファ", "ティ", "ディ", "トゥ", "ドゥ", "ウィ", "チェ", "ヴァ"]) {
        assert.ok(extSet.has(ch), `Missing extended katakana combo "${ch}"`);
      }
    });

    it("contains 10 confusable kana sets across Foundations drill lessons", () => {
      const rows = db
        .prepare("SELECT id, content_json FROM lessons WHERE course_id = 'foundations' AND content_json LIKE '%confusablePairs%'")
        .all() as Array<{ id: string; content_json: string }>;

      let totalPairs = 0;
      const ids = new Set<string>();
      for (const r of rows) {
        const parsed = JSON.parse(r.content_json) as {
          confusablePairs: Array<{ id: string; characters: string[] }>;
        };
        for (const pair of parsed.confusablePairs) {
          totalPairs += 1;
          ids.add(pair.id);
          assert.ok(pair.characters.length >= 2);
        }
      }

      assert.equal(totalPairs, 10);
      assert.equal(ids.size, 10);
    });
  });

  describe("conjugate()", () => {
    const formOf = (surface: string, reading: string, vc: Parameters<typeof conjugate>[2], form: string) => {
      const hit = conjugate(surface, reading, vc).find((f) => f.form === form);
      assert.ok(hit, `Missing form "${form}" for ${surface} (${vc})`);
      return hit.surface;
    };

    it("handles ichidan (食べる)", () => {
      assert.equal(formOf("食べる", "たべる", "ichidan", "polite"), "食べます");
      assert.equal(formOf("食べる", "たべる", "ichidan", "negative"), "食べない");
      assert.equal(formOf("食べる", "たべる", "ichidan", "past"), "食べた");
      assert.equal(formOf("食べる", "たべる", "ichidan", "te"), "食べて");
      assert.equal(formOf("食べる", "たべる", "ichidan", "potential"), "食べられる");
      assert.equal(formOf("食べる", "たべる", "ichidan", "causative_passive"), "食べさせられる");
    });

    it("handles all godan verb classes", () => {
      assert.equal(formOf("読む", "よむ", "godan-mu", "te"), "読んで");
      assert.equal(formOf("読む", "よむ", "godan-mu", "past"), "読んだ");
      assert.equal(formOf("書く", "かく", "godan-ku", "te"), "書いて");
      assert.equal(formOf("書く", "かく", "godan-ku", "past"), "書いた");
      assert.equal(formOf("話す", "はなす", "godan-su", "te"), "話して");
      assert.equal(formOf("話す", "はなす", "godan-su", "negative"), "話さない");
      assert.equal(formOf("待つ", "まつ", "godan-tsu", "te"), "待って");
      assert.equal(formOf("待つ", "まつ", "godan-tsu", "past"), "待った");
      assert.equal(formOf("死ぬ", "しぬ", "godan-nu", "te"), "死んで");
      assert.equal(formOf("死ぬ", "しぬ", "godan-nu", "past"), "死んだ");
      assert.equal(formOf("遊ぶ", "あそぶ", "godan-bu", "te"), "遊んで");
      assert.equal(formOf("遊ぶ", "あそぶ", "godan-bu", "past"), "遊んだ");
      assert.equal(formOf("買う", "かう", "godan-u", "te"), "買って");
      assert.equal(formOf("買う", "かう", "godan-u", "negative"), "買わない");
      assert.equal(formOf("帰る", "かえる", "godan-ru", "te"), "帰って");
      assert.equal(formOf("帰る", "かえる", "godan-ru", "negative"), "帰らない");
    });

    it("handles godan-iku exception (行く→行って/行った)", () => {
      assert.equal(formOf("行く", "いく", "godan-iku", "te"), "行って");
      assert.equal(formOf("行く", "いく", "godan-iku", "past"), "行った");
    });

    it("handles irregular verbs する and 来る", () => {
      assert.equal(formOf("する", "する", "suru", "te"), "して");
      assert.equal(formOf("する", "する", "suru", "negative"), "しない");
      assert.equal(formOf("する", "する", "suru", "potential"), "できる");

      assert.equal(formOf("来る", "くる", "kuru", "te"), "来て");
      assert.equal(formOf("来る", "くる", "kuru", "negative"), "来ない");
    });

    it("handles adj-i (高い), irregular いい, and adj-na (静かだ)", () => {
      assert.equal(formOf("高い", "たかい", "adj-i", "negative"), "高くない");
      assert.equal(formOf("高い", "たかい", "adj-i", "past"), "高かった");
      assert.equal(formOf("高い", "たかい", "adj-i", "te"), "高くて");

      assert.equal(formOf("いい", "いい", "adj-i", "negative"), "よくない");
      assert.equal(formOf("いい", "いい", "adj-i", "past"), "よかった");
      assert.equal(formOf("いい", "いい", "adj-i", "te"), "よくて");
      assert.equal(formOf("いい", "いい", "adj-i", "conditional_ba"), "よければ");

      assert.equal(formOf("静かだ", "しずかだ", "adj-na", "negative"), "静かじゃない");
      assert.equal(formOf("静かだ", "しずかだ", "adj-na", "past"), "静かだった");
      assert.equal(formOf("静かだ", "しずかだ", "adj-na", "polite_past"), "静かでした");
    });
  });

  describe("deinflect()", () => {
    it("resolves multi-step inflection chains accurately", () => {
      const hasLemma = (surface: string, expectedLemma: string) => {
        const cands = deinflect(surface);
        const match = cands.find((c) => c.lemma === expectedLemma && c.chain.length > 0);
        assert.ok(
          match,
          `Expected "${surface}" to deinflect to "${expectedLemma}", got: ${cands.map((c) => c.lemma).join(", ")}`
        );
      };

      hasLemma("食べたくなかった", "食べる");
      hasLemma("行かせられた", "行く");
      hasLemma("読めなかった", "読む");
      hasLemma("よくなかった", "いい");
    });
  });

  describe("gradeAnswer()", () => {
    it("rejects small kana, voicing, and script mismatches with diagnostic hints", () => {
      const smallYoon = gradeAnswer("きよう", "きょう");
      assert.equal(smallYoon.isCorrect, false);
      assert.ok(smallYoon.mismatchHint, "Expected mismatchHint for きよう vs きょう");

      const hospital = gradeAnswer("びよういん", "びょういん");
      assert.equal(hospital.isCorrect, false);
      assert.ok(hospital.mismatchHint, "Expected mismatchHint for びよういん vs びょういん");

      const dakuten = gradeAnswer("は", "ば");
      assert.equal(dakuten.isCorrect, false);
      assert.ok(dakuten.mismatchHint, "Expected mismatchHint for は vs ば");

      const handakuten = gradeAnswer("ぱ", "ば");
      assert.equal(handakuten.isCorrect, false);
      assert.ok(handakuten.mismatchHint, "Expected mismatchHint for ぱ vs ば");

      const scriptMismatch = gradeAnswer("アイウ", "あいう", { allowKanaScriptSwap: false });
      assert.equal(scriptMismatch.isCorrect, false);
      assert.ok(scriptMismatch.mismatchHint, "Expected mismatchHint for script mismatch");
    });

    it("accepts NFC, whitespace, and fullwidth normalized exact matches", () => {
      // NFD decomposed が (か + combining dakuten U+3099) vs NFC が
      const nfdGa = "\u304b\u3099";
      const resNfc = gradeAnswer(`  ${nfdGa}　`, "が");
      assert.equal(resNfc.isCorrect, true);
      assert.equal(resNfc.score, 1);

      // Fullwidth ASCII + extra whitespace
      const resFull = gradeAnswer("  Ｌｉｂｒａｒｙ  ", "library");
      assert.equal(resFull.isCorrect, true);
      assert.equal(resFull.score, 1);
    });
  });

  describe("fsrs.ts", () => {
    it("produces strictly increasing intervals Again < Hard < Good < Easy", () => {
      const baseTime = new Date("2026-01-01T00:00:00.000Z");
      const card = createInitialCard("card_1", { courseId: "n5", targetType: "vocab" }, baseTime);

      const again = reviewCard(card, Rating.Again, baseTime);
      const hard = reviewCard(card, Rating.Hard, baseTime);
      const good = reviewCard(card, Rating.Good, baseTime);
      const easy = reviewCard(card, Rating.Easy, baseTime);

      assert.ok(
        again.intervalDays < hard.intervalDays &&
          hard.intervalDays < good.intervalDays &&
          good.intervalDays < easy.intervalDays,
        `Expected Again(${again.intervalDays}) < Hard(${hard.intervalDays}) < Good(${good.intervalDays}) < Easy(${easy.intervalDays})`
      );
    });

    it("decays retrievability over time and increments lapses on Again during review", () => {
      const t0 = new Date("2026-01-01T00:00:00.000Z");
      const card = createInitialCard("card_2", { courseId: "n5", targetType: "kanji" }, t0);

      // Promote to review via Easy
      const reviewed = reviewCard(card, Rating.Easy, t0).card;
      assert.equal(reviewed.state, "review");

      const rDay1 = getRetrievability(reviewed, new Date("2026-01-02T00:00:00.000Z"));
      const rDay10 = getRetrievability(reviewed, new Date("2026-01-11T00:00:00.000Z"));
      const rDay40 = getRetrievability(reviewed, new Date("2026-02-10T00:00:00.000Z"));

      assert.ok(rDay1 > rDay10 && rDay10 > rDay40, `Expected decay: ${rDay1} > ${rDay10} > ${rDay40}`);

      const lapsed = reviewCard(reviewed, Rating.Again, new Date("2026-02-10T00:00:00.000Z"));
      assert.equal(lapsed.lapsed, true);
      assert.equal(lapsed.card.lapses, reviewed.lapses + 1);
      assert.equal(lapsed.card.state, "relearning");
    });
  });

  describe("mastery.ts", () => {
    it("does not promote to mastered after 1 correct answer, requires full thresholds, and demotes on lapse", () => {
      let rec = createInitialMasteryRecord("tgt_kanji_k_65e5");

      // 1 correct answer must NOT master
      rec = updateMasteryRecord(rec, {
        type: "attempt",
        dimension: "recognition",
        correct: true,
        fsrsStability: 30,
        fsrsReps: 1,
        timestamp: "2026-01-01T00:00:00Z",
      });
      assert.notEqual(rec.state, "mastered");

      // Build multi-dimension evidence below stability threshold (still not mastered)
      rec = updateMasteryRecord(rec, {
        type: "attempt",
        dimension: "recall",
        correct: true,
        fsrsStability: 10,
        fsrsReps: 2,
        timestamp: "2026-01-02T00:00:00Z",
      });
      rec = updateMasteryRecord(rec, {
        type: "attempt",
        dimension: "context",
        correct: true,
        fsrsStability: 15,
        fsrsReps: 3,
        timestamp: "2026-01-03T00:00:00Z",
      });
      assert.notEqual(rec.state, "mastered");

      // 4th attempt meeting stability >= 21, reps >= 4, accuracy >= 0.85, >=2 dims, no lapse
      rec = updateMasteryRecord(rec, {
        type: "attempt",
        dimension: "recall",
        correct: true,
        fsrsStability: 24,
        fsrsReps: 4,
        timestamp: "2026-01-10T00:00:00Z",
      });
      assert.equal(rec.state, "mastered");

      // Lapse immediately demotes to needs_review
      rec = updateMasteryRecord(rec, {
        type: "attempt",
        dimension: "recall",
        correct: false,
        fsrsStability: 3,
        fsrsReps: 5,
        lapsed: true,
        timestamp: "2026-01-20T00:00:00Z",
      });
      assert.equal(rec.state, "needs_review");
    });
  });

  describe("prerequisites.ts", () => {
    it("confirms 0 cycles in real DB prerequisite_relations DAG", () => {
      const db = getCanonicalDb();
      const rows = db
        .prepare(
          "SELECT from_node_type, from_node_id, to_node_type, to_node_id, relation_type FROM prerequisite_relations"
        )
        .all() as Array<{
        from_node_type: string;
        from_node_id: string;
        to_node_type: string;
        to_node_id: string;
        relation_type: string;
      }>;

      assert.ok(rows.length > 0, "Expected non-empty prerequisite_relations");
      const edges: PrerequisiteEdge[] = rows.map((r) => ({
        prerequisiteId: `${r.from_node_type}:${r.from_node_id}`,
        targetId: `${r.to_node_type}:${r.to_node_id}`,
        strength: r.relation_type === "requires" ? "required" : "recommended",
      }));

      const report = detectCycles(edges);
      assert.equal(report.hasCycle, false, `Detected cycles: ${JSON.stringify(report.cycles)}`);
      assert.equal(report.cycles.length, 0);
      assert.ok(report.topologicalOrder.length > 0);
    });
  });
});
