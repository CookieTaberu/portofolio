/**
 * Thematic Unit Configurations, Cross-Level Prerequisite DAG &
 * Official Text-Based JLPT Mock Exam Blueprints.
 *
 * Units:
 *   - N5: 15 units
 *   - N4: 15 units
 *   - N3: 18 units
 *   - N2: 20 units
 *   - N1: 25 units
 *
 * Official JLPT text-section timings (verified; listening strictly excluded):
 *   - N5: 20m (Vocabulary) + 40m (Grammar & Reading) = 60m
 *   - N4: 25m (Vocabulary) + 55m (Grammar & Reading) = 80m
 *   - N3: 30m (Vocabulary) + 70m (Grammar & Reading) = 100m
 *   - N2: 105m combined (Language Knowledge & Reading)
 *   - N1: 110m combined (Language Knowledge & Reading)
 */

import type {
  AssessmentSkillGroup,
  CourseId,
  JlptLevel,
} from "../../src/lib/jp/db/types";

export interface CurriculumUnitConfig {
  id: string;
  courseId: CourseId;
  jlptLevel: JlptLevel;
  unitNumber: number;
  slug: string;
  title: string;
  titleJa: string;
  description: string;
  focusTags: string[];
  estimatedMinutes: number;
  grammarComparisonSlug?: string;
}

export interface PrerequisiteEdgeConfig {
  fromNodeType: "course" | "unit" | "lesson" | "target";
  fromNodeId: string;
  toNodeType: "course" | "unit" | "lesson" | "target";
  toNodeId: string;
  relationType: "requires" | "recommended" | "builds_on";
  rationale: string;
}

export interface MockExamSectionBlueprint {
  sectionNumber: number;
  id: string;
  title: string;
  titleJa: string;
  skillGroup: AssessmentSkillGroup;
  durationMinutes: number;
  questionCountTarget: number;
  description: string;
  tasks: Array<{ code: string; label: string; approxItems: number }>;
}

export interface MockExamBlueprint {
  id: string;
  slug: string;
  courseId: CourseId;
  jlptLevel: JlptLevel;
  title: string;
  description: string;
  totalTextMinutes: number;
  isOfficialTiming: true;
  disclaimer: string;
  sections: MockExamSectionBlueprint[];
}

export interface CourseDefinition {
  id: CourseId;
  jlptLevel: JlptLevel | null;
  title: string;
  subtitle: string;
  description: string;
  accentHex: string;
  sortOrder: number;
  estimatedHours: number;
}

export const COURSE_DEFINITIONS: CourseDefinition[] = [
  {
    id: "foundations",
    jlptLevel: null,
    title: "Foundations",
    subtitle: "Kana, Orthography & Core Radicals",
    description:
      "Complete hiragana, katakana (including extended foreign sounds), written pronunciation rules, confusable pairs, and 50 core kanji components.",
    accentHex: "#DFE6F0",
    sortOrder: 0,
    estimatedHours: 8,
  },
  {
    id: "n5",
    jlptLevel: "N5",
    title: "JLPT N5",
    subtitle: "Beginner Everyday Japanese",
    description:
      "Core particles, present/past polite verbs, adjectives, basic time/location expressions, 84 kanji, 674 vocabulary words, and 81 grammar patterns.",
    accentHex: "#8AB8E6",
    sortOrder: 1,
    estimatedHours: 45,
  },
  {
    id: "n4",
    jlptLevel: "N4",
    title: "JLPT N4",
    subtitle: "Elementary Connected Discourse",
    description:
      "Te-form chains, plain form clauses, potential/passive/causative basics, giving & receiving, 169 kanji, 630 vocabulary words, and 98 grammar patterns.",
    accentHex: "#7E8CE0",
    sortOrder: 2,
    estimatedHours: 65,
  },
  {
    id: "n3",
    jlptLevel: "N3",
    title: "JLPT N3",
    subtitle: "Intermediate Bridge",
    description:
      "Natural written prose, nuance contrasts, keigo foundations, multi-clause essays, 387 kanji, 1,659 vocabulary words, and 101 grammar patterns.",
    accentHex: "#C997B1",
    sortOrder: 3,
    estimatedHours: 110,
  },
  {
    id: "n2",
    jlptLevel: "N2",
    title: "JLPT N2",
    subtitle: "Upper-Intermediate Reading & Precision",
    description:
      "Formal written style, argumentation markers, newspaper/editorial comprehension, 398 kanji, 1,778 vocabulary words, and 123 grammar patterns.",
    accentHex: "#7AB3AD",
    sortOrder: 4,
    estimatedHours: 160,
  },
  {
    id: "n1",
    jlptLevel: "N1",
    title: "JLPT N1",
    subtitle: "Advanced Literary & Analytical Japanese",
    description:
      "Subtle logical hedges, classical survivals, dense academic/opinion texts, 1,345 kanji, 3,070 vocabulary words, and 123 grammar patterns.",
    accentHex: "#9A86D9",
    sortOrder: 5,
    estimatedHours: 240,
  },
];

// Helper to build concise unit arrays cleanly
type UnitTuple = [
  slug: string,
  title: string,
  titleJa: string,
  description: string,
  tags: string[],
  minutes: number,
  comparisonSlug?: string,
];

function buildUnits(
  courseId: CourseId,
  jlptLevel: JlptLevel,
  tuples: UnitTuple[],
): CurriculumUnitConfig[] {
  const prefix = jlptLevel.toLowerCase();
  return tuples.map((t, idx) => ({
    id: `${prefix}_u${String(idx + 1).padStart(2, "0")}`,
    courseId,
    jlptLevel,
    unitNumber: idx + 1,
    slug: t[0],
    title: t[1],
    titleJa: t[2],
    description: t[3],
    focusTags: t[4],
    estimatedMinutes: t[5],
    grammarComparisonSlug: t[6],
  }));
}

// ---------------------------------------------------------------------------
// N5 — 15 Thematic Units
// ---------------------------------------------------------------------------

export const N5_UNITS = buildUnits("n5", "N5", [
  ["greetings-and-identity", "Greetings & Identity", "あいさつと自己紹介", "Copula です/じゃないです, personal pronouns, and basic self-introductions.", ["copula", "basics"], 90],
  ["numbers-time-calendar", "Numbers, Dates & Clock Time", "数字・時間・曜日", "Counting essentials, days of the week, months, and asking what time it is.", ["numbers", "time"], 95],
  ["topic-vs-subject", "Core Particles: は vs が & の", "助詞「は」と「が」", "Establish topic framing, new information focus, and noun possession.", ["particles", "comparison"], 100, "wa-vs-ga"],
  ["demonstratives-and-existence", "Demonstratives & Existence", "こそあど・ある／いる", "これ/それ/あれ/どれ, inanimate ある vs animate いる, and spatial locations.", ["location", "verbs"], 95],
  ["daily-verbs-masu", "Everyday Verbs & ます-Forms", "毎日の動詞", "Present/future affirmative, negative, past, and past-negative polite verb forms.", ["verbs", "conjugation"], 110],
  ["location-particles-ni-de", "Location & Means: に vs で", "場所の「に」と「で」", "Destination, static existence, action locations, and tools/transportation.", ["particles", "comparison"], 100, "ni-vs-de"],
  ["i-and-na-adjectives", "I-Adjectives & Na-Adjectives", "い形容詞・な形容詞", "Present, negative, and past inflections for describing objects, places, and feelings.", ["adjectives", "conjugation"], 105],
  ["shopping-and-counters", "Shopping, Prices & Essential Counters", "買い物と助数詞", "Asking prices, ordering politely, and core counters (つ, 個, 枚, 本, 冊, 人).", ["shopping", "counters"], 100],
  ["food-and-preferences", "Food, Likes & Dislikes", "食べ物と好き嫌い", "Expressing preferences with 好き/嫌い, 上手/下手, and simple reasons.", ["preferences", "daily-life"], 90],
  ["te-form-requests", "Te-Form Basics & Polite Requests", "て形と依頼", "Conjugating ichidan and godan verbs to て-form, ～てください, and ～てもいい.", ["te-form", "conjugation"], 115],
  ["ongoing-actions-and-states", "Ongoing Actions & States (～ている)", "～ている・～てから", "Describing current actions, resulting states, and sequential steps.", ["aspect", "te-form"], 100],
  ["desires-and-plans", "Desires, Invitations & Plans", "希望と誘い", "～たい, ～ませんか, ～ましょう, and weekend planning conversations.", ["desire", "invitations"], 95],
  ["comparisons-and-superlatives", "Comparisons & Superlatives", "比較と最上級", "～より, ～のほうが, and ～の中で一番 for everyday comparisons.", ["comparison", "adjectives"], 90],
  ["basic-reasons-and-connectors", "Simple Reasons & Connectors", "理由と接続", "Connecting sentences with から, けど, そして, でも, and noticing tone shifts.", ["connectors", "reading"], 95],
  ["n5-reading-and-review", "Everyday Reading & N5 Mock Prep", "読解とN5まとめ", "Short notices, diaries, emails, and full N5 text-section timing practice (60m).", ["reading", "mock-prep"], 120],
]);

// ---------------------------------------------------------------------------
// N4 — 15 Thematic Units
// ---------------------------------------------------------------------------

export const N4_UNITS = buildUnits("n4", "N4", [
  ["plain-forms-and-quoting", "Plain Forms & Quoting (～と思う／と言う)", "普通形と引用", "Shifting between polite and plain registers; quoting thoughts and speech.", ["plain-form", "quoting"], 110],
  ["noun-modification", "Relative Clauses & Noun Modifiers", "名詞修飾", "Embedding plain-form verb and adjective clauses directly before nouns.", ["syntax", "clauses"], 110],
  ["giving-and-receiving", "Giving & Receiving (あげる・くれる・もらう)", "授受表現", "Tracking perspective and favors with あげる, くれる, もらう, and ～てあげる/くれる/もらう.", ["perspective", "verbs"], 120],
  ["reasons-kara-vs-node", "Reasons & Tone: から vs ので", "理由の「から」と「ので」", "Subjective vs objective reasoning, polite excuses, and written connectors.", ["reasons", "comparison"], 105, "kara-vs-node"],
  ["conditionals-tara-ba-to-nara", "Core Conditionals (たら・ば・と・なら)", "条件表現", "Choosing the right conditional for habits, discoveries, sequences, and advice.", ["conditionals", "conjugation"], 125],
  ["potential-and-ability", "Potential Form & Ability", "可能形・～ことができる", "Expressing ability, opportunity, and the shift of object particle from を to が.", ["potential", "conjugation"], 110],
  ["purpose-tame-ni-vs-you-ni", "Purpose Clauses: ために vs ように", "目的の「ために」と「ように」", "Separating intentional goals from desired states and non-volitional outcomes.", ["purpose", "comparison"], 105, "tame-ni-vs-you-ni"],
  ["volitional-and-trying", "Volitional, Attempts & Preparations", "意向形・～てみる・～ておく", "Making plans (～ようと思う), trying out (～てみる), and preparing ahead (～ておく).", ["volitional", "aspect"], 110],
  ["experience-and-completion", "Experience, Completion & State Changes", "経験・完了・変化", "～たことがある, ～てしまう, ～なくなる, and ～ようにする.", ["aspect", "change"], 105],
  ["appearance-and-hearsay", "Conjecture: そうだ vs ようだ vs らしい", "推量・伝聞表現", "Visual impressions, hearsay, logical inference, and source-based statements.", ["modality", "comparison"], 115, "sou-da-you-da-rashii"],
  ["passive-voice", "Passive Form Basics", "受身形", "Forming passive verbs and understanding indirect/adversative passive nuance.", ["passive", "conjugation"], 115],
  ["causative-and-permission", "Causative & Causative-Passive Basics", "使役形・使役受身", "Making/letting someone do something and polite requests (～させてください).", ["causative", "conjugation"], 120],
  ["transitivity-pairs", "Transitive & Intransitive Verb Pairs", "自動詞・他動詞", "High-frequency pairs (開ける/開く, つける/つく) with ～ている vs ～てある.", ["verbs", "aspect"], 110],
  ["honorific-and-humble-intro", "Introductory Keigo (尊敬語・謙譲語)", "敬語の基礎", "Core polite templates (お～になる, お～する) and key irregular honorific verbs.", ["keigo", "register"], 115],
  ["n4-reading-and-review", "Connected Reading & N4 Mock Prep", "読解とN4まとめ", "Community notices, diary entries, and N4 text-section timing practice (80m).", ["reading", "mock-prep"], 130],
]);

// ---------------------------------------------------------------------------
// N3 — 18 Thematic Units
// ---------------------------------------------------------------------------

export const N3_UNITS = buildUnits("n3", "N3", [
  ["conversational-contractions", "Casual Written Dialogues & Contractions", "縮約形と会話文", "Recognizing ちゃう, とく, てる, じゃ, and plain-style emotional endings in stories.", ["register", "dialogue"], 110],
  ["obligation-and-expectation", "Expectation & Duty: べき vs はず", "義務と推量「べき・はず」", "Contrasting moral/logical duty (～べき) with well-grounded expectation (～はず).", ["modality", "comparison"], 115, "beki-vs-hazu"],
  ["time-relationships", "Temporal Precision (うちに・最中に・たび)", "時間関係", "Simultaneous events, changing windows of opportunity, and repeated habits.", ["time", "clauses"], 115],
  ["cause-and-effect-n3", "Natural Cause & Effect (おかげ・せい・ため)", "原因と結果", "Positive/negative attribution and neutral written explanations.", ["cause", "writing"], 110],
  ["contrast-and-concession", "Contrast & Concession (のに・くせに・ものの)", "逆接と対比", "Unexpected outcomes, mild criticism, and formal concession markers.", ["contrast", "nuance"], 115],
  ["addition-and-examples", "Listing, Addition & Exemplification", "列挙・例示", "～ばかりでなく, ～だけでなく, ～をはじめ, and ～といった.", ["structure", "essay"], 110],
  ["tendencies-and-degree", "Tendencies & Degree (がち・気味・っぽい)", "傾向と程度", "Suffixes describing recurring habits, slight symptoms, and impressions.", ["suffixes", "vocab"], 110],
  ["indirect-speech-and-hearsay", "Written Reporting & Citation", "伝聞と引用", "～とのことだ, ～によれば, ～という, and summarizing claims neutrally.", ["reporting", "reading"], 115],
  ["limits-and-scope", "Limits, Exclusivity & Scope (限り・だけ)", "限定と範囲", "～に限って, ～ばかり, ～くらい/ほど, and calibrating precision.", ["scope", "particles"], 110],
  ["aspect-and-endpoints", "Aspectual Nuances (かける・切る・抜く)", "アスペクト複合動詞", "Compound verb endings expressing completion, exhaustion, and partial action.", ["verbs", "compounds"], 120],
  ["condition-and-hypotheticals", "Hypotheticals & Advice (さえ～ば・ことなら)", "仮定と助言", "Setting necessary conditions and giving context-aware recommendations.", ["conditionals", "nuance"], 115],
  ["agency-and-standpoint", "Agency & Standpoint: によって vs に対して", "立場と対象", "Means/variation/agent vs contrast/attitude toward a target.", ["particles", "comparison"], 115, "ni-yotte-ni-taishite"],
  ["decisions-and-changes", "Decisions & State Shifts (ことにする・ことになる)", "決定と変化", "Personal decisions vs external rules, plus ～つつある progressive trends.", ["change", "discourse"], 110],
  ["keigo-workplace-n3", "Everyday Workplace & Email Keigo", "ビジネス敬語入門", "Structuring polite emails, apologies, scheduling requests, and inquiries.", ["keigo", "email"], 120],
  ["topic-definition-and-emphasis", "Defining & Emphasizing Ideas", "定義と強調", "～とは, ～こそ, ～にとって, and framing essay thesis statements.", ["discourse", "writing"], 110],
  ["onomatopoeia-and-expressions", "Common Mimetic Words & Idioms", "オノマトペと慣用句", "Text-based giongo/gitaigo appearing frequently in N3 reading passages.", ["vocab", "reading"], 105],
  ["medium-prose-strategies", "Medium-Length Reading Strategies", "中文読解のコツ", "Tracking pronouns, topic chains, and author opinion across multi-paragraph prose.", ["reading", "strategy"], 120],
  ["n3-reading-and-review", "N3 Bridge Review & Mock Prep", "読解とN3まとめ", "Synthesis of grammar/kanji contrasts and N3 text-section mock timing (100m).", ["reading", "mock-prep"], 135],
]);

// ---------------------------------------------------------------------------
// N2 — 20 Thematic Units
// ---------------------------------------------------------------------------

export const N2_UNITS = buildUnits("n2", "N2", [
  ["formal-written-connectors", "Formal Written Discourse Markers", "硬い接続表現", "Navigating したがって, ただし, なお, すなわち, and paragraph transitions.", ["discourse", "reading"], 120],
  ["partial-negation-n2", "Partial Negation: わけではない vs とは限らない", "部分否定", "Distinguishing non-inevitable explanations from exceptions to generalizations.", ["negation", "comparison"], 120, "wake-dewa-nai-vs-to-wa-kagiranai"],
  ["premise-and-condition-n2", "Premise & Trigger (以上は・上は・ない限り)", "前提と条件", "Binding obligations, formal preconditions, and negative-bound rules.", ["conditionals", "formal"], 120],
  ["cause-and-basis-n2", "Basis, Grounds & Background (をもとに・を踏まえて)", "根拠と背景", "Expressing evidence, origins, and analytical framing in articles.", ["writing", "analysis"], 120],
  ["concession-and-paradox", "Formal Concession (にもかかわらず・つつも)", "逆接・対立", "Handling sharp contrasts between facts, expectations, and internal conflict.", ["contrast", "reading"], 120],
  ["extremes-and-emphasis-n2", "Emphasis & Extremes (どころか・のみならず)", "強調と極端", "Going beyond expectations, rhetorical contrast, and high-register emphasis.", ["emphasis", "nuance"], 115],
  ["range-and-boundaries", "Range, Extent & Progression (にかけて・に至るまで)", "範囲と経過", "Time spans, geographic ranges, and scaling from minor to major cases.", ["scope", "time"], 115],
  ["time-sequences-n2", "Literary & News Time Sequences", "時間・契機", "～た途端に, ～や否や, ～をきっかけに, and ～末に in journalism.", ["time", "news"], 120],
  ["evaluation-and-judgment", "Judgment & Evaluation (にすぎない・からには)", "評価と判断", "Weighing significance, expressing regret, and evaluating social claims.", ["modality", "essay"], 120],
  ["emotion-and-compulsion", "Involuntary Emotion & Compulsion", "感情とやむを得なさ", "～てたまらない, ～ずにはいられない, and ～ざるを得ない.", ["emotion", "formal"], 120],
  ["possibility-and-impossibility", "Feasibility & Impossibility (得る・かねる・がたい)", "可能と困難", "Polite refusals, logical possibility, and psychological difficulty.", ["modality", "register"], 120],
  ["proportion-and-correlation", "Correlation & Accompanying Change", "比例と付随", "～に伴って, ～につれて, ～に応じて, and ～にしたがって.", ["correlation", "analysis"], 115],
  ["exclusion-and-exceptions", "Exceptions & Exclusions (を除いて・を問わず)", "例外と不問", "Specifying eligibility rules, criteria, and public notice phrasing.", ["notices", "scope"], 115],
  ["role-perspective-and-regard", "Standpoint, Role & Target (にかけては・をめぐって)", "観点と対象", "Identifying focus issues in debates and specialty strengths.", ["discourse", "opinion"], 120],
  ["register-switching-business", "Business Notices & Formal Correspondence", "実務文書と案内", "Reading policy updates, circulars, press releases, and formal announcements.", ["business", "reading"], 125],
  ["compound-kanji-nuance", "Sino-Japanese Compounds & Prefixes/Suffixes", "漢語と接辞", "Decoding unfamiliar N2 compounds via prefixes (不/非/無/未) and suffixes (化/性/的).", ["kanji", "vocab"], 120],
  ["comparative-reading-skills", "Comparative Passage Comprehension", "比較読解", "Synthesizing two authors' viewpoints (統合理解) without losing nuance.", ["reading", "strategy"], 125],
  ["information-retrieval-n2", "Rapid Information Retrieval", "情報検索", "Scanning tables, schedules, and multi-condition flyers accurately under time pressure.", ["reading", "strategy"], 115],
  ["argument-mapping", "Tracking Thesis, Counterargument & Consequence", "論理構成の把握", "Separating author claims from cited opinions and rhetorical concessions.", ["reading", "analysis"], 125],
  ["n2-reading-and-review", "N2 Combined Section Mock Prep", "読解とN2まとめ", "Full combined timing practice across Language Knowledge & Reading (105m).", ["reading", "mock-prep"], 145],
]);

// ---------------------------------------------------------------------------
// N1 — 25 Thematic Units
// ---------------------------------------------------------------------------

export const N1_UNITS = buildUnits("n1", "N1", [
  ["classical-survivals", "Classical Grammar Survivals in Modern Prose", "文語的表現の残存", "Understanding べからず, ざる, ぬ/ん, なり, and ごとき in formal writing.", ["classical", "literary"], 130],
  ["literary-conjunctions", "High-Register Literary Conjunctions", "文語接続・転換", "～と思いきや, ～と相まって, ～をよそに, and subtle narrative shifts.", ["literary", "connectors"], 125],
  ["extreme-concession-n1", "Extreme Concession & Contrast", "極端な逆接", "～とはいえ, ～であれ, ～とて, and ～ものを.", ["contrast", "nuance"], 125],
  ["necessity-and-inevitability", "Inevitability & Logical Necessity", "必然と不可避", "～ずにはおかない, ～を余儀なくされる, and ～にほかならない.", ["modality", "essay"], 125],
  ["negation-of-possibility", "Emphatic Negation & Impossibility", "強い否定・不可能", "～ようにも～ない, ～べくもない, ～わけにはいかない vs ～ないわけにはいかない.", ["negation", "nuance"], 130],
  ["degrees-of-indifference", "Indifference & Disregard", "無関心・不問", "～を問わず, ～いかんによらず, ～とばかりに, and ～んばかり.", ["scope", "literary"], 125],
  ["subtle-causation", "Indirect Causation & Catalysts", "契機と波及", "～とあって, ～が早いか, ～そばから, and ～やいなや.", ["cause", "time"], 125],
  ["limits-and-thresholds", "Thresholds, Extremes & Saturation", "限界と極限", "～極まる, ～の至り, ～てやまない, and ～にたえない.", ["emotion", "formal"], 125],
  ["hypothetical-frameworks", "Complex Hypotheticals & Counterfactuals", "高度な仮定", "～とあれば, ～なくして, ～てこそ, and ～ならいざしらず.", ["conditionals", "logic"], 130],
  ["rhetorical-hedges", "Hedging, Irony & Epistemic Nuance", "婉曲と皮肉", "Detecting author skepticism through ～ではあるまいし, ～じゃあるまいし, and ～とは.", ["tone", "reading"], 130],
  ["nominalization-and-density", "Dense Nominalization in Academic Text", "名詞化と抽象構文", "Unpacking multi-layered ～こと/もの/ところ clauses in scholarly writing.", ["academic", "syntax"], 130],
  ["evaluation-and-critique", "Critical Evaluation & Editorial Tone", "批評と論評", "～に値する, ～にかたくない, ～に堪える, and ～を禁じ得ない.", ["editorial", "essay"], 125],
  ["parallelism-and-juxtaposition", "Parallelism & Literary Symmetry", "対句と並列", "～といい～といい, ～つ～つ, ～なり～なり, and ～だの～だの.", ["style", "rhetoric"], 120],
  ["scope-and-totality", "Totality & Generalization", "網羅と一般化", "～ごとき, ～めく, ～ずくめ, and ～おろか.", ["scope", "nuance"], 120],
  ["time-and-immediacy", "Immediacy & Continuous Flow", "即時と継続", "～なり, ～てからというもの, ～が最後, and ～かたわら.", ["time", "literary"], 125],
  ["status-and-qualification", "Status, Mandate & Authority", "資格と権限", "～にして, ～あっての, ～をもって, and ～を皮切りに.", ["formal", "business"], 125],
  ["idiomatic-expressions-n1", "Advanced Idioms & Four-Character Compounds", "四字熟語と慣用表現", "Decoding yojijukugo structure and high-level figurative phrases in essays.", ["vocab", "kanji"], 130],
  ["rare-kanji-readings", "Low-Frequency Kanji & Context Disambiguation", "難読漢字と文脈判別", "Disambiguating ateji, formal readings, and visually similar N1 kanji.", ["kanji", "reading"], 130],
  ["nuanced-synonym-pairs", "Near-Synonym Precision in Formal Writing", "類義語の使い分け", "Separating subtle register and collocation boundaries between formal Sino-Japanese terms.", ["vocab", "precision"], 125],
  ["long-essay-architecture", "Long-Form Essay Architecture", "長文の論理構造", "Mapping premise, concession, evidence, and implicit conclusion across 900+ char essays.", ["reading", "essay"], 135],
  ["editorial-and-opinion-bias", "Reading Editorials & Implicit Bias", "社説と筆者の意図", "Recognizing understatement, double negation, and indirect persuasion.", ["reading", "editorial"], 135],
  ["scientific-and-policy-prose", "Science, Economics & Policy Texts", "科学・経済・政策文", "Managing abstract terminology and multi-factor causal reasoning.", ["reading", "academic"], 135],
  ["multi-text-synthesis", "Integrated Multi-Text Synthesis", "統合理解演習", "Reconciling diverging frameworks, critiques, and counter-proposals.", ["reading", "strategy"], 135],
  ["information-synthesis-n1", "High-Density Condition Matching", "高密度情報検索", "Cross-referencing fine-print caveats, footnotes, and eligibility clauses.", ["reading", "strategy"], 120],
  ["n1-reading-and-review", "N1 Combined Section Mock Prep", "読解とN1まとめ", "Full combined timing practice across Language Knowledge & Reading (110m).", ["reading", "mock-prep"], 155],
]);

// ---------------------------------------------------------------------------
// Combined Unit Registry
// ---------------------------------------------------------------------------

export const ALL_JLPT_UNITS: CurriculumUnitConfig[] = [
  ...N5_UNITS,
  ...N4_UNITS,
  ...N3_UNITS,
  ...N2_UNITS,
  ...N1_UNITS,
];

// ---------------------------------------------------------------------------
// Acyclic Cross-Level Prerequisite DAG
// ---------------------------------------------------------------------------

export const PREREQUISITE_RELATIONS: PrerequisiteEdgeConfig[] = [
  // Course progression spine
  { fromNodeType: "course", fromNodeId: "foundations", toNodeType: "course", toNodeId: "n5", relationType: "requires", rationale: "Kana fluency, mora rules, and basic radicals underpin all N5 kanji, vocabulary, and grammar." },
  { fromNodeType: "course", fromNodeId: "n5", toNodeType: "course", toNodeId: "n4", relationType: "requires", rationale: "N4 builds directly on N5 polite forms, particles, te-form, and adjective inflections." },
  { fromNodeType: "course", fromNodeId: "n4", toNodeType: "course", toNodeId: "n3", relationType: "requires", rationale: "N3 nuance contrasts assume solid control of plain clauses, conditionals, passive, and causative." },
  { fromNodeType: "course", fromNodeId: "n3", toNodeType: "course", toNodeId: "n2", relationType: "requires", rationale: "N2 formal writing extends N3 discourse connectors and compound kanji reading." },
  { fromNodeType: "course", fromNodeId: "n2", toNodeType: "course", toNodeId: "n1", relationType: "requires", rationale: "N1 literary and editorial prose assumes mastery of N2 written register and argumentation." },

  // Cross-level unit bridges (strictly forward-directed → guaranteed acyclic)
  { fromNodeType: "unit", fromNodeId: "found_u02", toNodeType: "unit", toNodeId: "n5_u05", relationType: "requires", rationale: "Long vowels and small っ accuracy are required for verb dictionary/polite typing." },
  { fromNodeType: "unit", fromNodeId: "found_u04", toNodeType: "unit", toNodeId: "n5_u08", relationType: "recommended", rationale: "Katakana loanwords appear frequently in shopping and menu reading." },
  { fromNodeType: "unit", fromNodeId: "found_u05", toNodeType: "unit", toNodeId: "n5_u04", relationType: "recommended", rationale: "Core radicals aid rapid recognition of foundational N5 kanji." },

  { fromNodeType: "unit", fromNodeId: "n5_u03", toNodeType: "unit", toNodeId: "n4_u02", relationType: "requires", rationale: "Understanding は vs が inside clauses is critical for relative noun modification." },
  { fromNodeType: "unit", fromNodeId: "n5_u05", toNodeType: "unit", toNodeId: "n5_u10", relationType: "requires", rationale: "Te-form rules depend on recognizing ichidan vs godan verb classes." },
  { fromNodeType: "unit", fromNodeId: "n5_u10", toNodeType: "unit", toNodeId: "n5_u11", relationType: "requires", rationale: "～ている and ～てから build directly on te-form." },
  { fromNodeType: "unit", fromNodeId: "n5_u10", toNodeType: "unit", toNodeId: "n4_u01", relationType: "requires", rationale: "Plain-form conjugation aligns with verb class foundations learned in N5." },
  { fromNodeType: "unit", fromNodeId: "n5_u14", toNodeType: "unit", toNodeId: "n4_u04", relationType: "builds_on", rationale: "N4 から vs ので deepens basic N5 reason connectors." },

  { fromNodeType: "unit", fromNodeId: "n4_u01", toNodeType: "unit", toNodeId: "n4_u02", relationType: "requires", rationale: "Relative clauses require fluent plain-form verbs and adjectives." },
  { fromNodeType: "unit", fromNodeId: "n4_u01", toNodeType: "unit", toNodeId: "n4_u10", relationType: "requires", rationale: "そうだ/ようだ/らしい attach differently to plain forms vs stems." },
  { fromNodeType: "unit", fromNodeId: "n4_u05", toNodeType: "unit", toNodeId: "n3_u11", relationType: "builds_on", rationale: "N3 hypothetical expressions extend N4 たら/ば/と/なら." },
  { fromNodeType: "unit", fromNodeId: "n4_u10", toNodeType: "unit", toNodeId: "n3_u02", relationType: "builds_on", rationale: "べき vs はず refines N4 conjecture and obligation nuances." },
  { fromNodeType: "unit", fromNodeId: "n4_u11", toNodeType: "unit", toNodeId: "n4_u12", relationType: "recommended", rationale: "Causative-passive builds cleanly on passive morphology." },
  { fromNodeType: "unit", fromNodeId: "n4_u14", toNodeType: "unit", toNodeId: "n3_u14", relationType: "builds_on", rationale: "Workplace email keigo applies N4 honorific and humble templates." },

  { fromNodeType: "unit", fromNodeId: "n3_u05", toNodeType: "unit", toNodeId: "n2_u05", relationType: "builds_on", rationale: "N2 formal concession builds on N3 のに/くせに/ものの." },
  { fromNodeType: "unit", fromNodeId: "n3_u08", toNodeType: "unit", toNodeId: "n2_u02", relationType: "builds_on", rationale: "Partial negation patterns frequently evaluate reported claims." },
  { fromNodeType: "unit", fromNodeId: "n3_u12", toNodeType: "unit", toNodeId: "n2_u14", relationType: "builds_on", rationale: "N2 viewpoint markers extend によって vs に対して." },
  { fromNodeType: "unit", fromNodeId: "n3_u17", toNodeType: "unit", toNodeId: "n2_u17", relationType: "builds_on", rationale: "Comparative N2 reading builds on single-essay N3 strategies." },

  { fromNodeType: "unit", fromNodeId: "n2_u01", toNodeType: "unit", toNodeId: "n1_u02", relationType: "builds_on", rationale: "Literary N1 conjunctions extend formal written N2 connectors." },
  { fromNodeType: "unit", fromNodeId: "n2_u02", toNodeType: "unit", toNodeId: "n1_u05", relationType: "builds_on", rationale: "N1 emphatic/double negation deepens N2 partial negation logic." },
  { fromNodeType: "unit", fromNodeId: "n2_u17", toNodeType: "unit", toNodeId: "n1_u23", relationType: "builds_on", rationale: "N1 multi-text synthesis scales up N2 comparative reading." },
  { fromNodeType: "unit", fromNodeId: "n2_u19", toNodeType: "unit", toNodeId: "n1_u20", relationType: "builds_on", rationale: "Long essay architecture builds on N2 argument mapping." },
];

// ---------------------------------------------------------------------------
// Official Text-Based JLPT Mock Exam Blueprints (Zero Listening Sections)
// ---------------------------------------------------------------------------

const MOCK_EXAM_DISCLAIMER =
  "Text-only practice blueprint modeled on official JLPT written-section durations. Listening sections are excluded; scores represent practice readiness percentages, NOT official scaled scores or pass/fail predictions.";

export const MOCK_EXAM_BLUEPRINTS: MockExamBlueprint[] = [
  {
    id: "mock_n5",
    slug: "n5-text-mock",
    courseId: "n5",
    jlptLevel: "N5",
    title: "JLPT N5 Text-Section Mock Exam",
    description: "Vocabulary (20m) + Grammar & Reading (40m) = 60 minutes total written practice.",
    totalTextMinutes: 60,
    isOfficialTiming: true,
    disclaimer: MOCK_EXAM_DISCLAIMER,
    sections: [
      {
        sectionNumber: 1,
        id: "mock_n5_s1",
        title: "Language Knowledge (Vocabulary)",
        titleJa: "言語知識（文字・語彙）",
        skillGroup: "vocabulary",
        durationMinutes: 20,
        questionCountTarget: 33,
        description: "Kanji reading, orthography, contextually-defined expressions, and paraphrases.",
        tasks: [
          { code: "kanji_reading", label: "Kanji Reading", approxItems: 12 },
          { code: "orthography", label: "Orthography (Hiragana → Kanji)", approxItems: 8 },
          { code: "context_vocab", label: "Contextually-Defined Expressions", approxItems: 10 },
          { code: "paraphrase", label: "Paraphrases", approxItems: 3 },
        ],
      },
      {
        sectionNumber: 2,
        id: "mock_n5_s2",
        title: "Language Knowledge (Grammar) & Reading",
        titleJa: "言語知識（文法）・読解",
        skillGroup: "grammar_and_reading",
        durationMinutes: 40,
        questionCountTarget: 32,
        description: "Sentential grammar, sentence composition (★ order), text grammar, and short/mid reading comprehension.",
        tasks: [
          { code: "grammar_form", label: "Sentential Grammar", approxItems: 16 },
          { code: "sentence_composition", label: "Sentence Composition (Rearrangement)", approxItems: 5 },
          { code: "text_grammar", label: "Text Grammar", approxItems: 5 },
          { code: "short_reading", label: "Short Passages & Information Retrieval", approxItems: 6 },
        ],
      },
    ],
  },
  {
    id: "mock_n4",
    slug: "n4-text-mock",
    courseId: "n4",
    jlptLevel: "N4",
    title: "JLPT N4 Text-Section Mock Exam",
    description: "Vocabulary (25m) + Grammar & Reading (55m) = 80 minutes total written practice.",
    totalTextMinutes: 80,
    isOfficialTiming: true,
    disclaimer: MOCK_EXAM_DISCLAIMER,
    sections: [
      {
        sectionNumber: 1,
        id: "mock_n4_s1",
        title: "Language Knowledge (Vocabulary)",
        titleJa: "言語知識（文字・語彙）",
        skillGroup: "vocabulary",
        durationMinutes: 25,
        questionCountTarget: 35,
        description: "Kanji reading, orthography, context vocabulary, paraphrases, and usage.",
        tasks: [
          { code: "kanji_reading", label: "Kanji Reading", approxItems: 9 },
          { code: "orthography", label: "Orthography", approxItems: 6 },
          { code: "context_vocab", label: "Contextually-Defined Expressions", approxItems: 10 },
          { code: "paraphrase", label: "Paraphrases", approxItems: 5 },
          { code: "usage", label: "Word Usage", approxItems: 5 },
        ],
      },
      {
        sectionNumber: 2,
        id: "mock_n4_s2",
        title: "Language Knowledge (Grammar) & Reading",
        titleJa: "言語知識（文法）・読解",
        skillGroup: "grammar_and_reading",
        durationMinutes: 55,
        questionCountTarget: 35,
        description: "Grammar selection, rearrangement, text grammar, short/mid passages, and notice lookup.",
        tasks: [
          { code: "grammar_form", label: "Sentential Grammar", approxItems: 15 },
          { code: "sentence_composition", label: "Sentence Composition", approxItems: 5 },
          { code: "text_grammar", label: "Text Grammar", approxItems: 5 },
          { code: "reading", label: "Short/Mid Comprehension & Retrieval", approxItems: 10 },
        ],
      },
    ],
  },
  {
    id: "mock_n3",
    slug: "n3-text-mock",
    courseId: "n3",
    jlptLevel: "N3",
    title: "JLPT N3 Text-Section Mock Exam",
    description: "Vocabulary (30m) + Grammar & Reading (70m) = 100 minutes total written practice.",
    totalTextMinutes: 100,
    isOfficialTiming: true,
    disclaimer: MOCK_EXAM_DISCLAIMER,
    sections: [
      {
        sectionNumber: 1,
        id: "mock_n3_s1",
        title: "Language Knowledge (Vocabulary)",
        titleJa: "言語知識（文字・語彙）",
        skillGroup: "vocabulary",
        durationMinutes: 30,
        questionCountTarget: 35,
        description: "Kanji reading, orthography, context expressions, paraphrases, and usage in natural context.",
        tasks: [
          { code: "kanji_reading", label: "Kanji Reading", approxItems: 8 },
          { code: "orthography", label: "Orthography", approxItems: 6 },
          { code: "context_vocab", label: "Contextually-Defined Expressions", approxItems: 11 },
          { code: "paraphrase", label: "Paraphrases", approxItems: 5 },
          { code: "usage", label: "Usage", approxItems: 5 },
        ],
      },
      {
        sectionNumber: 2,
        id: "mock_n3_s2",
        title: "Language Knowledge (Grammar) & Reading",
        titleJa: "言語知識（文法）・読解",
        skillGroup: "grammar_and_reading",
        durationMinutes: 70,
        questionCountTarget: 39,
        description: "Grammar items, sentence rearrangement, text grammar, and short/mid/long prose + lookup.",
        tasks: [
          { code: "grammar_form", label: "Sentential Grammar", approxItems: 13 },
          { code: "sentence_composition", label: "Sentence Composition", approxItems: 5 },
          { code: "text_grammar", label: "Text Grammar", approxItems: 5 },
          { code: "reading", label: "Short, Mid, Long & Retrieval Reading", approxItems: 16 },
        ],
      },
    ],
  },
  {
    id: "mock_n2",
    slug: "n2-text-mock",
    courseId: "n2",
    jlptLevel: "N2",
    title: "JLPT N2 Text-Section Mock Exam",
    description: "Combined Language Knowledge & Reading section = 105 minutes total written practice.",
    totalTextMinutes: 105,
    isOfficialTiming: true,
    disclaimer: MOCK_EXAM_DISCLAIMER,
    sections: [
      {
        sectionNumber: 1,
        id: "mock_n2_s1",
        title: "Language Knowledge (Vocabulary / Grammar) & Reading",
        titleJa: "言語知識（文字・語彙・文法）・読解",
        skillGroup: "language_knowledge_and_reading",
        durationMinutes: 105,
        questionCountTarget: 75,
        description: "Combined official written section integrating kanji, vocab, word formation, grammar, discourse, comparative reading, and information retrieval.",
        tasks: [
          { code: "vocab_kanji", label: "Kanji Reading, Orthography & Word Formation", approxItems: 15 },
          { code: "context_usage", label: "Context, Paraphrase & Usage", approxItems: 17 },
          { code: "grammar", label: "Grammar, Composition & Text Grammar", approxItems: 22 },
          { code: "reading", label: "Short, Mid, Comparative, Long & Retrieval", approxItems: 21 },
        ],
      },
    ],
  },
  {
    id: "mock_n1",
    slug: "n1-text-mock",
    courseId: "n1",
    jlptLevel: "N1",
    title: "JLPT N1 Text-Section Mock Exam",
    description: "Combined Language Knowledge & Reading section = 110 minutes total written practice.",
    totalTextMinutes: 110,
    isOfficialTiming: true,
    disclaimer: MOCK_EXAM_DISCLAIMER,
    sections: [
      {
        sectionNumber: 1,
        id: "mock_n1_s1",
        title: "Language Knowledge (Vocabulary / Grammar) & Reading",
        titleJa: "言語知識（文字・語彙・文法）・読解",
        skillGroup: "language_knowledge_and_reading",
        durationMinutes: 110,
        questionCountTarget: 70,
        description: "Combined official written section testing advanced vocabulary, literary/formal grammar, long argumentative essays, integrated comprehension, and dense retrieval.",
        tasks: [
          { code: "vocab_kanji", label: "Kanji Reading, Context, Paraphrase & Usage", approxItems: 25 },
          { code: "grammar", label: "Sentential Grammar, Composition & Text Grammar", approxItems: 20 },
          { code: "reading", label: "Short, Mid, Long, Integrated & Retrieval", approxItems: 25 },
        ],
      },
    ],
  },
];
