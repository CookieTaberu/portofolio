/**
 * 8 Dedicated Original Grammar Comparison Lessons
 *
 * Uses `{漢字|かんじ}` inline ruby markup compatible with the platform's
 * FuriganaText renderer. Zero audio/listening references.
 */

import type { JlptLevel, ValidationStatus } from "../../src/lib/jp/db/types";

export interface GrammarComparisonExample {
  patternLabel: string;
  japanese: string;
  furigana: string;
  english: string;
  note: string;
}

export interface GrammarComparisonQuizItem {
  id: string;
  prompt: string;
  promptFurigana: string;
  options: Array<{ key: string; label: string; isCorrect: boolean }>;
  explanation: string;
}

export interface GrammarComparisonEntry {
  id: string;
  slug: string;
  title: string;
  jlptLevel: JlptLevel;
  patternLabels: string[];
  summary: string;
  coreContrast: Array<{
    pattern: string;
    coreFunction: string;
    structure: string;
    toneOrRegister: string;
  }>;
  decisionRules: string[];
  examples: GrammarComparisonExample[];
  commonMistakes: Array<{
    incorrect: string;
    correct: string;
    why: string;
  }>;
  miniQuiz: GrammarComparisonQuizItem[];
  sortOrder: number;
  validationStatus: ValidationStatus;
}

export const GRAMMAR_COMPARISONS: GrammarComparisonEntry[] = [
  {
    id: "cmp_01_wa_vs_ga",
    slug: "wa-vs-ga",
    title: "は vs が — Topic vs Subject Focus",
    jlptLevel: "N5",
    patternLabels: ["は", "が"],
    summary:
      "は marks what the sentence is *about* (known context or contrast), while が spotlights *who/what* performs or satisfies the predicate (new information, identification, or subordinate clauses).",
    coreContrast: [
      {
        pattern: "は",
        coreFunction: "Topic framing, known information, or contrast between items.",
        structure: "Topic + は + Comment (predicate carries the main new news)",
        toneOrRegister: "Neutral; spoken & written",
      },
      {
        pattern: "が",
        coreFunction: "Grammatical subject marker, new information, exhaustive focus, or embedded clauses.",
        structure: "Subject + が + Predicate (subject itself is the spotlight)",
        toneOrRegister: "Neutral; spoken & written",
      },
    ],
    decisionRules: [
      "Answer a WH-question (誰・何・どれ) with が because the requested noun is the new focus.",
      "Introduce a character or object for the first time with が, then switch to は in follow-up sentences.",
      "Use が inside relative (noun-modifying) clauses to mark the inner subject.",
      "Use は when deliberately contrasting two things (Aは～、Bは～).",
    ],
    examples: [
      {
        patternLabel: "は (known topic)",
        japanese: "田中さんは今、図書館にいます。",
        furigana: "{田中|たなか}さんは{今|いま}、{図書館|としょかん}にいます。",
        english: "As for Tanaka, he is at the library right now.",
        note: "Tanaka is already known; the new information is his location.",
      },
      {
        patternLabel: "が (new focus)",
        japanese: "誰が来ましたか。— 佐藤さんが来ました。",
        furigana: "{誰|だれ}が{来|き}ましたか。— {佐藤|さとう}さんが{来|き}ました。",
        english: "Who came? — Sato came.",
        note: "Sato fills the question slot, so が marks the new spotlight.",
      },
      {
        patternLabel: "は (contrast)",
        japanese: "コーヒーは飲みますが、紅茶はあまり飲みません。",
        furigana: "コーヒーは{飲|の}みますが、{紅茶|こうちゃ}はあまり{飲|の}みません。",
        english: "I do drink coffee, but I don't drink black tea much.",
        note: "Both は particles create a balanced contrast.",
      },
      {
        patternLabel: "が (subordinate clause)",
        japanese: "私が買った本は机の上にあります。",
        furigana: "{私|わたし}が{買|か}った{本|ほん}は{机|つくえ}の{上|うえ}にあります。",
        english: "The book that I bought is on the desk.",
        note: "Inside the modifier 私が買った, が marks the clause subject; は marks the main topic 本.",
      },
    ],
    commonMistakes: [
      {
        incorrect: "誰は来ましたか。",
        correct: "誰が来ましたか。",
        why: "Question words (誰, 何, どこ) cannot take topic は in neutral questions.",
      },
      {
        incorrect: "猫が好きは、妹です。",
        correct: "猫が好きなのは、妹です。",
        why: "Likes/abilities (好き, 上手, 分かる) normally take が on the object of affection or skill.",
      },
    ],
    miniQuiz: [
      {
        id: "cmp_01_q1",
        prompt: "外に＿＿＿いますよ。小さい犬です。",
        promptFurigana: "{外|そと}に＿＿＿いますよ。{小|ちい}さい{犬|いぬ}です。",
        options: [
          { key: "a", label: "は", isCorrect: false },
          { key: "b", label: "が", isCorrect: true },
        ],
        explanation: "New, unexpected discovery uses が with いる/ある.",
      },
      {
        id: "cmp_01_q2",
        prompt: "朝＿＿＿パンを食べますが、夜＿＿＿ご飯を食べます。",
        promptFurigana: "{朝|あさ}＿＿＿パンを{食|た}べますが、{夜|よる}＿＿＿ご{飯|はん}を{食|た}べます。",
        options: [
          { key: "a", label: "は / は", isCorrect: true },
          { key: "b", label: "が / が", isCorrect: false },
        ],
        explanation: "Morning and evening are directly contrasted, so both take は.",
      },
    ],
    sortOrder: 1,
    validationStatus: "draft_original",
  },
  {
    id: "cmp_02_ni_vs_de",
    slug: "ni-vs-de",
    title: "に vs で — Static Location & Target vs Action Place & Means",
    jlptLevel: "N5",
    patternLabels: ["に", "で"],
    summary:
      "Use に for points of existence, destinations, time markers, and recipients; use で for the stage where an active event happens, as well as tools, materials, and causes.",
    coreContrast: [
      {
        pattern: "に",
        coreFunction: "Existence (ある/いる), movement destination, specific time, indirect object.",
        structure: "Place/Time/Target + に + Static or Directional Verb",
        toneOrRegister: "Neutral; spoken & written",
      },
      {
        pattern: "で",
        coreFunction: "Location where an action occurs, means/tool/language, material, or boundary.",
        structure: "Stage/Tool + で + Action Verb (食べる, 勉強する, 書く)",
        toneOrRegister: "Neutral; spoken & written",
      },
    ],
    decisionRules: [
      "Ask whether the verb is a static state of being (ある, いる, 住む) → choose に.",
      "Ask whether the noun is the destination you enter or arrive at (行く, 着く, 入る) → choose に.",
      "Ask whether an active event takes place inside that location (勉強する, 食べる, 待つ) → choose で.",
      "For vehicles, instruments, or languages (電車, ペン, 日本語) → choose で.",
    ],
    examples: [
      {
        patternLabel: "に (existence)",
        japanese: "駅前に静かな喫茶店があります。",
        furigana: "{駅前|えきまえ}に{静|しず}かな{喫茶店|きっさてん}があります。",
        english: "There is a quiet café in front of the station.",
        note: "Static existence with ある takes に.",
      },
      {
        patternLabel: "で (action place)",
        japanese: "その喫茶店で毎週ノートをまとめます。",
        furigana: "その{喫茶店|きっさてん}で{毎週|まいしゅう}ノートをまとめます。",
        english: "I organize my notes at that café every week.",
        note: "Summarizing notes is an active event performed at that location → で.",
      },
      {
        patternLabel: "に (destination)",
        japanese: "八時に改札に着きました。",
        furigana: "{八時|はちじ}に{改札|かいさつ}に{着|つ}きました。",
        english: "I arrived at the ticket gate at eight o'clock.",
        note: "Both the clock time (八時) and arrival point (改札) take に.",
      },
      {
        patternLabel: "で (means)",
        japanese: "この手紙は鉛筆で書きました。",
        furigana: "この{手紙|てがみ}は{鉛筆|えんぴつ}で{書|か}きました。",
        english: "I wrote this letter with a pencil.",
        note: "Writing instrument takes で.",
      },
    ],
    commonMistakes: [
      {
        incorrect: "図書館に日本語を勉強します。",
        correct: "図書館で日本語を勉強します。",
        why: "Studying is an action carried out at the library, not static existence.",
      },
      {
        incorrect: "椅子の上で猫がいます。",
        correct: "椅子の上に猫がいます。",
        why: "With いる (existence of animate beings), location uses に.",
      },
    ],
    miniQuiz: [
      {
        id: "cmp_02_q1",
        prompt: "雨なので、地下鉄＿＿＿帰ります。",
        promptFurigana: "{雨|あめ}なので、{地下鉄|ちかてつ}＿＿＿{帰|かえ}ります。",
        options: [
          { key: "a", label: "に", isCorrect: false },
          { key: "b", label: "で", isCorrect: true },
        ],
        explanation: "Means of transport uses で.",
      },
      {
        id: "cmp_02_q2",
        prompt: "母は今、台所＿＿＿います。",
        promptFurigana: "{母|はは}は{今|いま}、{台所|だいどころ}＿＿＿います。",
        options: [
          { key: "a", label: "に", isCorrect: true },
          { key: "b", label: "で", isCorrect: false },
        ],
        explanation: "いる marks static presence, so the location takes に.",
      },
    ],
    sortOrder: 2,
    validationStatus: "draft_original",
  },
  {
    id: "cmp_03_kara_vs_node",
    slug: "kara-vs-node",
    title: "から vs ので — Subjective vs Objective Reason",
    jlptLevel: "N4",
    patternLabels: ["から", "ので"],
    summary:
      "Both mean 'because' / 'so', but から highlights the speaker's personal judgment, commands, or requests, while ので presents a calmer, objective cause-and-effect link.",
    coreContrast: [
      {
        pattern: "から",
        coreFunction: "Subjective reasoning, opinions, invitations, commands, and firm justifications.",
        structure: "Plain / Polite clause + から",
        toneOrRegister: "Direct; fits casual speech and strong assertions",
      },
      {
        pattern: "ので",
        coreFunction: "Objective, factual cause; softens requests, excuses, and apologies.",
        structure: "Verb/い-adj Plain + ので ｜ Noun/な-adj + なので",
        toneOrRegister: "Softer, more polite and formal; preferred in writing & emails",
      },
    ],
    decisionRules: [
      "Before Nouns/な-adjectives, remember ので requires な (静かなので), while から takes だ/です (静かだから).",
      "For commands, strong suggestions, or volitional endings (～なさい, ～ましょう, ～てください right away), から sounds more natural.",
      "For polite apologies, workplace explanations, and neutral reports, choose ので.",
    ],
    examples: [
      {
        patternLabel: "から (subjective / invitation)",
        japanese: "もう遅いから、そろそろ帰りましょう。",
        furigana: "もう{遅|おそ}いから、そろそろ{帰|かえ}りましょう。",
        english: "It's already late, so let's head home soon.",
        note: "Natural before a suggestion (～ましょう).",
      },
      {
        patternLabel: "ので (objective / polite excuse)",
        japanese: "電車の遅延があったので、五分ほど遅れます。",
        furigana: "{電車|でんしゃ}の{遅延|ちえん}があったので、{五分|ごふん}ほど{遅|おく}れます。",
        english: "Because there was a train delay, I will be about five minutes late.",
        note: "Factual cause presented politely without sounding defensive.",
      },
      {
        patternLabel: "ので (な-adj form)",
        japanese: "この部屋は静かなので、集中しやすいです。",
        furigana: "この{部屋|へや}は{静|しず}かなので、{集中|しゅうちゅう}しやすいです。",
        english: "Because this room is quiet, it's easy to concentrate.",
        note: "な-adjectives and nouns insert な before ので.",
      },
    ],
    commonMistakes: [
      {
        incorrect: "今日は雨ので、出かけません。",
        correct: "今日は雨なので、出かけません。",
        why: "Nouns require な before ので (雨だ → 雨なので).",
      },
      {
        incorrect: "危ないので、走るな！",
        correct: "危ないから、走るな！",
        why: "Harsh imperatives like 走るな clash with the soft, objective tone of ので.",
      },
    ],
    miniQuiz: [
      {
        id: "cmp_03_q1",
        prompt: "ここは{禁煙|きんえん}＿＿＿、たばこは吸えません。",
        promptFurigana: "ここは{禁煙|きんえん}＿＿＿、たばこは{吸|す}えません。",
        options: [
          { key: "a", label: "なので", isCorrect: true },
          { key: "b", label: "ので", isCorrect: false },
        ],
        explanation: "禁煙 is a noun, so ので requires な → 禁煙なので.",
      },
      {
        id: "cmp_03_q2",
        prompt: "明日テストがある＿＿＿、早く寝なさい。",
        promptFurigana: "{明日|あした}テストがある＿＿＿、{早|はや}く{寝|ね}なさい。",
        options: [
          { key: "a", label: "から", isCorrect: true },
          { key: "b", label: "ので", isCorrect: false },
        ],
        explanation: "から naturally pairs with direct commands like 寝なさい.",
      },
    ],
    sortOrder: 3,
    validationStatus: "draft_original",
  },
  {
    id: "cmp_04_tame_ni_vs_you_ni",
    slug: "tame-ni-vs-you-ni",
    title: "ために vs ように — Intentional Goal vs Desired State",
    jlptLevel: "N4",
    patternLabels: ["ために", "ように"],
    summary:
      "Both express purpose ('in order to / so that'), but ために pairs with controllable, volitional actions with the same subject, whereas ように pairs with non-volitional states, potential verbs, and negative goals.",
    coreContrast: [
      {
        pattern: "ために",
        coreFunction: "Direct, intentional goal controlled by the actor (same subject in both clauses).",
        structure: "Volitional Verb (dict) + ために ｜ Noun + のために",
        toneOrRegister: "Purposeful, direct; spoken & written",
      },
      {
        pattern: "ように",
        coreFunction: "Indirect aim, hoped-for condition, ability, or preventing something (often potential/negative/intransitive).",
        structure: "Potential / Non-volitional / ～ない + ように",
        toneOrRegister: "Measured, natural; spoken & written",
      },
    ],
    decisionRules: [
      "If the first verb is potential (話せる, 分かる, 読める) → always choose ように.",
      "If the first verb is negative (忘れない, 遅れない) → almost always choose ように.",
      "If the first and second clauses have different subjects → choose ように.",
      "If you directly follow a noun (試験のために, 健康のために) → choose のために.",
    ],
    examples: [
      {
        patternLabel: "ために (volitional goal)",
        japanese: "新しい辞書を買うために、貯金しています。",
        furigana: "{新|あたら}しい{辞書|じしょ}を{買|か}うために、{貯金|ちょきん}しています。",
        english: "I am saving money in order to buy a new dictionary.",
        note: "Buying (買う) is a controllable action done by the same speaker.",
      },
      {
        patternLabel: "ように (potential verb)",
        japanese: "新聞が読めるように、毎日漢字を練習します。",
        furigana: "{新聞|しんぶん}が{読|よ}めるように、{毎日|まいにち}{漢字|かんじ}を{練習|れんしゅう}します。",
        english: "I practice kanji every day so that I can read newspapers.",
        note: "読める is potential (a state/ability), so ように is required.",
      },
      {
        patternLabel: "ように (negative aim)",
        japanese: "忘れないように、手帳にメモしました。",
        furigana: "{忘|わす}れないように、{手帳|てちょう}にメモしました。",
        english: "I wrote a note in my planner so that I wouldn't forget.",
        note: "Forgetting is non-volitional; negative aim takes ように.",
      },
    ],
    commonMistakes: [
      {
        incorrect: "日本語が話せるために、勉強しています。",
        correct: "日本語が話せるように、勉強しています。",
        why: "話せる is potential (non-volitional state) and cannot pair with ために.",
      },
      {
        incorrect: "遅れないために、早く出ました。",
        correct: "遅れないように、早く出ました。",
        why: "Negative prevention goals take ように rather than ために.",
      },
    ],
    miniQuiz: [
      {
        id: "cmp_04_q1",
        prompt: "後ろの席からも見える＿＿＿、大きい字で書きました。",
        promptFurigana: "{後|うし}ろの{席|せき}からも{見|み}える＿＿＿、{大|おお}きい{字|じ}で{書|か}きました。",
        options: [
          { key: "a", label: "ために", isCorrect: false },
          { key: "b", label: "ように", isCorrect: true },
        ],
        explanation: "見える is non-volitional (able to be seen), requiring ように.",
      },
      {
        id: "cmp_04_q2",
        prompt: "合格＿＿＿、去年の問題を見直します。",
        promptFurigana: "{合格|ごうかく}＿＿＿、{去年|きょねん}の{問題|もんだい}を{見直|みなお}します。",
        options: [
          { key: "a", label: "のために", isCorrect: true },
          { key: "b", label: "のように", isCorrect: false },
        ],
        explanation: "合格 is a noun meaning 'passing an exam'; purpose after a noun is のために (のように means 'like/resembling').",
      },
    ],
    sortOrder: 4,
    validationStatus: "draft_original",
  },
  {
    id: "cmp_05_sou_you_rashii",
    slug: "sou-da-you-da-rashii",
    title: "そうだ vs ようだ vs らしい — Appearance, Inference & Hearsay",
    jlptLevel: "N4",
    patternLabels: ["そうだ", "ようだ", "らしい"],
    summary:
      "Japanese separates *visual intuition* (stem + そうだ), *logical conjecture from sensory clues* (ようだ), and *external information / hearsay* (plain + そうだ / らしい).",
    coreContrast: [
      {
        pattern: "stem + そうだ (looks like)",
        coreFunction: "Immediate surface impression before verifying (e.g. looks delicious, about to rain).",
        structure: "Verb ます-stem / Adj stem + そうだ (いい→よさそう)",
        toneOrRegister: "Intuitive, direct; spoken & written",
      },
      {
        pattern: "plain + そうだ (hearsay)",
        coreFunction: "Directly relaying what someone else said or what you read.",
        structure: "Plain clause + そうだ",
        toneOrRegister: "Objective report; note no personal guess added",
      },
      {
        pattern: "ようだ / みたいだ",
        coreFunction: "Personal judgment or deduction backed by direct evidence or observation.",
        structure: "Plain clause / Noun + の + ようだ (みたいだ is casual)",
        toneOrRegister: "ようだ is polite/written; みたいだ is conversational",
      },
      {
        pattern: "らしい",
        coreFunction: "Conjecture rooted in credible outside reports, rumors, or typical traits.",
        structure: "Plain clause / Noun + らしい",
        toneOrRegister: "Slightly more objective/distanced than ようだ",
      },
    ],
    decisionRules: [
      "If judging by appearance alone (clouds, cake, expression) → Verb/Adj stem + そうだ.",
      "If drawing a reasoned conclusion from clues you personally see (wet umbrellas, dark room) → ようだ.",
      "If quoting news or rumors without vouching 100% → plain + そうだ (direct relay) or らしい (interpreted rumor).",
      "Watch out for the adjective trap: おいしそう (looks tasty) vs おいしいそうだ (I heard it's tasty).",
    ],
    examples: [
      {
        patternLabel: "stem + そうだ (appearance)",
        japanese: "空が暗くなって、今にも雨が降りそうだ。",
        furigana: "{空|そら}が{暗|くら}くなって、{今|いま}にも{雨|あめ}が{降|ふ}りそうだ。",
        english: "The sky has darkened, and it looks like it could rain any minute.",
        note: "Immediate visual cue before rain begins.",
      },
      {
        patternLabel: "ようだ (evidence-based inference)",
        japanese: "みんな傘をさしているから、外は雨のようだ。",
        furigana: "みんな{傘|かさ}をさしているから、{外|そと}は{雨|あめ}のようだ。",
        english: "Everyone is holding an umbrella, so it seems to be raining outside.",
        note: "Deduction made from observing umbrellas.",
      },
      {
        patternLabel: "plain + そうだ (direct hearsay)",
        japanese: "天気予報によると、明日は晴れるそうだ。",
        furigana: "{天気予報|てんきよほう}によると、{明日|あした}は{晴|は}れるそうだ。",
        english: "According to the weather forecast, it will be sunny tomorrow.",
        note: "Directly passing on a forecast.",
      },
      {
        patternLabel: "らしい (credible rumor / inference)",
        japanese: "林さんの話では、来月から営業時間が変わるらしい。",
        furigana: "{林|はやし}さんの{話|はなし}では、{来月|らいげつ}から{営業時間|えいぎょうじかん}が{変|か}わるらしい。",
        english: "From what Hayashi said, it appears business hours will change next month.",
        note: "Second-hand information accepted as plausible.",
      },
    ],
    commonMistakes: [
      {
        incorrect: "このスープはいいそうです。(meaning: looks good)",
        correct: "このスープはよさそうです。",
        why: "いい irregularly becomes よさそう for appearance; いいそうです means 'I heard it is good'.",
      },
      {
        incorrect: "駅は近いようです。(just quoting the brochure)",
        correct: "駅は近いそうです。",
        why: "Use plain + そうだ when simply relaying stated information.",
      },
    ],
    miniQuiz: [
      {
        id: "cmp_05_q1",
        prompt: "そのケーキ、とても＿＿＿ですね！（見た目）",
        promptFurigana: "そのケーキ、とても＿＿＿ですね！（{見|み}た{目|め}）",
        options: [
          { key: "a", label: "おいしそう", isCorrect: true },
          { key: "b", label: "おいしいそう", isCorrect: false },
        ],
        explanation: "Visual appearance drops い and attaches そう.",
      },
      {
        id: "cmp_05_q2",
        prompt: "ニュースで見たのですが、あの橋は来月開通する＿＿＿。",
        promptFurigana: "ニュースで{見|み}たのですが、あの{橋|はし}は{来月|らいげつ}{開通|かいつう}する＿＿＿。",
        options: [
          { key: "a", label: "そうです", isCorrect: true },
          { key: "b", label: "しそうです", isCorrect: false },
        ],
        explanation: "Relaying a fact from the news uses plain form + そうです.",
      },
    ],
    sortOrder: 5,
    validationStatus: "draft_original",
  },
  {
    id: "cmp_06_beki_vs_hazu",
    slug: "beki-vs-hazu",
    title: "べき vs はず — Moral Obligation vs Logical Expectation",
    jlptLevel: "N3",
    patternLabels: ["べき", "はず"],
    summary:
      "Both can translate loosely as 'should' in English, but べき expresses moral duty or what ought to be done, while はず expresses rational expectation based on evidence or schedules.",
    coreContrast: [
      {
        pattern: "べき (だ)",
        coreFunction: "Obligation, duty, ethics, or strong advice about ideal conduct.",
        structure: "Verb dict + べき (する → するべき / すべき)",
        toneOrRegister: "Firm, normative; slightly formal",
      },
      {
        pattern: "はず (だ)",
        coreFunction: "Objective expectation, schedule certainty, or natural consequence.",
        structure: "Plain clause / Noun+の / な-adj+な + はず",
        toneOrRegister: "Analytical, matter-of-fact; spoken & written",
      },
    ],
    decisionRules: [
      "English 'should' = 'ought to (moral/right thing)' → べき.",
      "English 'should' = 'is supposed to / expected to (based on logic)' → はず.",
      "Never use べき for non-human natural events or weather predictions (use はず).",
      "Negative contrast: べきではない (ought not to) vs はずがない (cannot possibly be).",
    ],
    examples: [
      {
        patternLabel: "べき (duty)",
        japanese: "約束した以上、時間を守るべきだ。",
        furigana: "{約束|やくそく}した{以上|いじょう}、{時間|じかん}を{守|まも}るべきだ。",
        english: "Since you made a promise, you ought to keep your time.",
        note: "Expresses moral/social obligation.",
      },
      {
        patternLabel: "はず (expectation)",
        japanese: "さっき出発したので、もうすぐ着くはずだ。",
        furigana: "さっき{出発|しゅっぱつ}したので、もうすぐ{着|つ}くはずだ。",
        english: "They departed a moment ago, so they should arrive soon.",
        note: "Logical expectation based on departure time.",
      },
      {
        patternLabel: "はずがない (impossibility)",
        japanese: "鍵をかけたから、部屋が開いているはずがない。",
        furigana: "{鍵|かぎ}をかけたから、{部屋|へや}が{開|あ}いているはずがない。",
        english: "Since I locked it, there's no way the room is open.",
        note: "Strong logical denial.",
      },
    ],
    commonMistakes: [
      {
        incorrect: "明日は晴れるべきです。",
        correct: "明日は晴れるはずです。",
        why: "Weather cannot hold a moral duty; use はず for predictions.",
      },
      {
        incorrect: "そんなに危険な場所へ行くはずはない。（warning someone not to go）",
        correct: "そんなに危険な場所へ行くべきではない。",
        why: "はずがない states disbelief, not moral advice against an action.",
      },
    ],
    miniQuiz: [
      {
        id: "cmp_06_q1",
        prompt: "学生はもっと自分で調べて考える＿＿＿だ。",
        promptFurigana: "{学生|がくせい}はもっと{自分|じぶん}で{調|しら}べて{考|かんが}える＿＿＿だ。",
        options: [
          { key: "a", label: "べき", isCorrect: true },
          { key: "b", label: "はず", isCorrect: false },
        ],
        explanation: "Expresses normative advice about what students ought to do.",
      },
      {
        id: "cmp_06_q2",
        prompt: "昨日送ったので、火曜日には届く＿＿＿です。",
        promptFurigana: "{昨日|きのう}{送|おく}ったので、{火曜日|かようび}には{届|とど}く＿＿＿です。",
        options: [
          { key: "a", label: "べき", isCorrect: false },
          { key: "b", label: "はず", isCorrect: true },
        ],
        explanation: "Based on shipping timing, delivery is logically expected.",
      },
    ],
    sortOrder: 6,
    validationStatus: "draft_original",
  },
  {
    id: "cmp_07_ni_yotte_ni_taishite",
    slug: "ni-yotte-ni-taishite",
    title: "によって vs に対して — Means/Cause/Variation vs Attitude/Contrast",
    jlptLevel: "N3",
    patternLabels: ["によって", "に対して"],
    summary:
      "によって connects an event to its *cause, method, passive agent, or varying factor* ('by means of / depending on'). に対して directs an *attitude, response, or contrast* toward a target ('toward / whereas').",
    coreContrast: [
      {
        pattern: "によって / による",
        coreFunction: "1) Cause/reason, 2) Method/means, 3) Passive agent, 4) Variation ('depending on').",
        structure: "Noun + によって (modifying noun: による + N)",
        toneOrRegister: "Neutral-formal; common in reports & essays",
      },
      {
        pattern: "に対して / に対する",
        coreFunction: "1) Attitude/action directed toward someone/something, 2) Sharp contrast between two items.",
        structure: "Noun / Clause の + に対して (modifying noun: に対する + N)",
        toneOrRegister: "Neutral-formal; essays, news & business",
      },
    ],
    decisionRules: [
      "If replaceable by 'depending on' (人によって, 地域によって) → によって.",
      "If marking the creator/agent of a passive action (地震によって, 建築家によって) → によって.",
      "If expressing emotion, respect, criticism, or reply directed *at* a person/issue → に対して.",
      "If contrasting two subjects in parallel (Aに対してBは～) → に対して.",
    ],
    examples: [
      {
        patternLabel: "によって (variation)",
        japanese: "言葉の使い方は世代によって少し異なる。",
        furigana: "{言葉|ことば}の{使|つか}い{方|かた}は{世代|せだい}によって{少|すこ}し{異|こと}なる。",
        english: "Word usage differs slightly depending on the generation.",
        note: "Shows variation across groups.",
      },
      {
        patternLabel: "によって (cause/agent)",
        japanese: "この調査は地元のボランティアによって行われた。",
        furigana: "この{調査|ちょうさ}は{地元|じもと}のボランティアによって{行|おこな}われた。",
        english: "This survey was conducted by local volunteers.",
        note: "Marks the agent in a formal passive sentence.",
      },
      {
        patternLabel: "に対して (attitude)",
        japanese: "質問に対して丁寧に答えることが大切だ。",
        furigana: "{質問|しつもん}に{対|たい}して{丁寧|ていねい}に{答|こた}えることが{大切|たいせつ}だ。",
        english: "It is important to answer questions politely.",
        note: "Action directed toward a target (questions).",
      },
      {
        patternLabel: "に対して (contrast)",
        japanese: "兄が外向的なのに対して、弟は静かな性格だ。",
        furigana: "{兄|あに}が{外向的|がいこうてき}なのに{対|たい}して、{弟|おとうと}は{静|しず}かな{性格|せいかく}だ。",
        english: "Whereas my older brother is outgoing, my younger brother has a quiet personality.",
        note: "Explicit contrast between two people.",
      },
    ],
    commonMistakes: [
      {
        incorrect: "お客様によって丁寧に説明する。",
        correct: "お客様に対して丁寧に説明する。",
        why: "Explanation is directed toward the customer, not varied/caused by the customer (unless saying 'the method varies by customer').",
      },
      {
        incorrect: "季節に対して気温が変わる。",
        correct: "季節によって気温が変わる。",
        why: "Temperature depends on/varies with the season → によって.",
      },
    ],
    miniQuiz: [
      {
        id: "cmp_07_q1",
        prompt: "その計画は国＿＿＿進め方が違います。",
        promptFurigana: "その{計画|けいかく}は{国|くに}＿＿＿{進|すす}め{方|かた}が{違|ちが}います。",
        options: [
          { key: "a", label: "によって", isCorrect: true },
          { key: "b", label: "に対して", isCorrect: false },
        ],
        explanation: "'Depending on the country' requires によって.",
      },
      {
        id: "cmp_07_q2",
        prompt: "新しい案＿＿＿、賛成と反対の両方の意見が出た。",
        promptFurigana: "{新|あたら}しい{案|あん}＿＿＿、{賛成|さんせい}と{反対|はんたい}の{両方|りょうほう}の{意見|いけん}が{出|で}た。",
        options: [
          { key: "a", label: "によって", isCorrect: false },
          { key: "b", label: "に対して", isCorrect: true },
        ],
        explanation: "Opinions directed *toward* the new proposal use に対して.",
      },
    ],
    sortOrder: 7,
    validationStatus: "draft_original",
  },
  {
    id: "cmp_08_wake_dewa_nai_vs_kagiranai",
    slug: "wake-dewa-nai-vs-to-wa-kagiranai",
    title: "わけではない vs とは限らない — Clarification vs Exceptions",
    jlptLevel: "N2",
    patternLabels: ["わけではない", "とは限らない"],
    summary:
      "Both express partial negation, but わけではない corrects a mistaken assumption or softened truth ('it's not that...'), while とは限らない denies an absolute universal rule ('not necessarily / there are exceptions').",
    coreContrast: [
      {
        pattern: "わけではない",
        coreFunction: "Clarifies nuance and rejects an overly strong conclusion ('it doesn't mean that...').",
        structure: "Plain clause / な-adj+な / Noun+という + わけではない",
        toneOrRegister: "Measured, explanatory; spoken & essay prose",
      },
      {
        pattern: "とは限らない",
        coreFunction: "Counters an 'always/every' claim by pointing out that exceptions exist.",
        structure: "Plain clause + とは限らない",
        toneOrRegister: "Objective, analytical; essays, news & debates",
      },
    ],
    decisionRules: [
      "Use わけではない when defending or clarifying your own stance (e.g., 嫌いなわけではない = 'it's not that I dislike it').",
      "Use とは限らない when testing a generalization with いつも / 必ず / すべて / 誰でも.",
      "With personal feelings, prefer わけではない; with universal rules or correlations (高いもの＝良い), prefer とは限らない.",
    ],
    examples: [
      {
        patternLabel: "わけではない (clarifying stance)",
        japanese: "甘いものが嫌いなわけではないが、普段はあまり食べない。",
        furigana: "{甘|あま}いものが{嫌|きら}いなわけではないが、{普段|ふだん}はあまり{食|た}べない。",
        english: "It's not that I dislike sweets, but I don't usually eat them much.",
        note: "Clarifies the speaker's actual feeling without rejecting sweets completely.",
      },
      {
        patternLabel: "とは限らない (exceptions exist)",
        japanese: "値段が高い商品が必ずしも品質がいいとは限らない。",
        furigana: "{値段|ねだん}が{高|たか}い{商品|しょうひん}が{必|かなら}ずしも{品質|ひんしつ}がいいとは{限|かぎ}らない。",
        english: "Expensive products are not necessarily high in quality.",
        note: "Pairs naturally with 必ずしも to refute an absolute assumption.",
      },
      {
        patternLabel: "わけではない (not all cases)",
        japanese: "全員が同じ意見に賛成しているわけではない。",
        furigana: "{全員|ぜんいん}が{同|おな}じ{意見|いけん}に{賛成|さんせい}しているわけではない。",
        english: "It is not the case that everyone agrees with the same opinion.",
        note: "Softens a sweeping statement about the group.",
      },
    ],
    commonMistakes: [
      {
        incorrect: "漢字が嫌いとは限らない。（talking about your own feelings）",
        correct: "漢字が嫌いなわけではない。",
        why: "Your own inner preference isn't a statistical generalization; clarify it with わけではない.",
      },
      {
        incorrect: "毎日練習すればすぐ上達するわけではない。（ignoring the universal-rule nuance）",
        correct: "毎日練習すれば必ず上達するとは限らない。",
        why: "When explicitly refuting a rule like 必ず～する, とは限らない is the sharper choice.",
      },
    ],
    miniQuiz: [
      {
        id: "cmp_08_q1",
        prompt: "忙しいからといって、運動できない＿＿＿。",
        promptFurigana: "{忙|いそが}しいからといって、{運動|うんどう}できない＿＿＿。",
        options: [
          { key: "a", label: "わけではない", isCorrect: true },
          { key: "b", label: "とは限らない", isCorrect: false },
        ],
        explanation: "Rejects the automatic conclusion 'busy → cannot exercise' cleanly with わけではない.",
      },
      {
        id: "cmp_08_q2",
        prompt: "有名な店だからといって、いつもおいしい＿＿＿。",
        promptFurigana: "{有名|ゆうめい}な{店|みせ}だからといって、いつもおいしい＿＿＿。",
        options: [
          { key: "a", label: "とは限らない", isCorrect: true },
          { key: "b", label: "なわけではない", isCorrect: false },
        ],
        explanation: "おいしい is an い-adjective (so な is also ungrammatical), and いつも pairs classically with とは限らない.",
      },
    ],
    sortOrder: 8,
    validationStatus: "draft_original",
  },
];
