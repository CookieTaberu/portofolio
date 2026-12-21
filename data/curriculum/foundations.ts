/**
 * Original Foundations Curriculum Data
 *
 * Covers complete Hiragana, complete Katakana (including extended foreign sounds),
 * written pronunciation fundamentals, confusable character pairs, 50 progressive
 * core radicals/components, and 6 Foundations thematic units.
 *
 * Strictly text-based (zero audio/listening references).
 */

import type {
  KanaCategory,
  KanaScript,
  RadicalPositionCategory,
  SkillDomain,
  ValidationStatus,
} from "../../src/lib/jp/db/types";

export interface CurriculumKanaEntry {
  id: string;
  character: string;
  script: KanaScript;
  category: KanaCategory;
  rowLabel: string;
  columnLabel: string;
  romajiHepburn: string;
  romajiKunrei: string;
  moraCount: number;
  strokeCount: number;
  pronunciationNote?: string;
  confusableWith: string[];
  exampleWord: string;
  exampleReading: string;
  exampleMeaning: string;
  sortOrder: number;
}

export interface LongVowelRule {
  id: string;
  script: KanaScript;
  pattern: string;
  rule: string;
  examples: Array<{ word: string; reading: string; romaji: string; meaning: string }>;
  exceptions?: Array<{ word: string; reading: string; meaning: string; note: string }>;
}

export interface PronunciationRule {
  id: string;
  topic:
    | "mora"
    | "long_short_vowels"
    | "double_consonants"
    | "small_kana"
    | "particle_spelling"
    | "romanization";
  title: string;
  summary: string;
  explanation: string;
  contrasts: Array<{
    left: string;
    leftMeaning: string;
    right: string;
    rightMeaning: string;
    note: string;
  }>;
}

export interface ConfusablePair {
  id: string;
  script: KanaScript;
  characters: string[];
  label: string;
  distinguishingRule: string;
  strokeTip: string;
  examples: Array<{ char: string; word: string; reading: string; meaning: string }>;
}

export interface CoreRadical {
  id: string;
  rank: number;
  kangxiNumber: number | null;
  character: string;
  variants: string[];
  nameJa: string;
  nameEn: string;
  meaning: string;
  strokeCount: number;
  positionCategory: RadicalPositionCategory;
  exampleKanji: string[];
  mnemonicHint: string;
}

export interface FoundationsUnit {
  id: string;
  courseId: "foundations";
  unitNumber: number;
  slug: string;
  title: string;
  titleJa: string;
  description: string;
  focusTags: string[];
  estimatedMinutes: number;
  lessons: Array<{
    id: string;
    lessonNumber: number;
    slug: string;
    title: string;
    lessonType: "kana" | "radical" | "practice" | "checkpoint";
    summary: string;
    estimatedMinutes: number;
    objectives: Array<{ code: string; statement: string; skillDomain: SkillDomain }>;
  }>;
  validationStatus: ValidationStatus;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type KanaTuple = [
  char: string,
  row: string,
  col: string,
  hepburn: string,
  kunrei: string,
  strokes: number,
  word: string,
  reading: string,
  meaning: string,
  confusable?: string[],
  note?: string,
];

function buildKanaList(
  script: KanaScript,
  category: KanaCategory,
  rows: KanaTuple[],
  startOrder: number,
  moraCount = 1,
): CurriculumKanaEntry[] {
  const prefix = script === "hiragana" ? "hira" : "kata";
  return rows.map((t, i) => ({
    id: `${prefix}_${category}_${String(i + 1).padStart(2, "0")}_${t[3]}`,
    character: t[0],
    script,
    category,
    rowLabel: t[1],
    columnLabel: t[2],
    romajiHepburn: t[3],
    romajiKunrei: t[4],
    moraCount,
    strokeCount: t[5],
    pronunciationNote: t[10],
    confusableWith: t[9] ?? [],
    exampleWord: t[6],
    exampleReading: t[7],
    exampleMeaning: t[8],
    sortOrder: startOrder + i,
  }));
}

// ---------------------------------------------------------------------------
// HIRAGANA — 46 basic + 20 dakuten + 5 handakuten + 33 yōon + っ sokuon
// ---------------------------------------------------------------------------

const HIRAGANA_BASIC_TUPLES: KanaTuple[] = [
  ["あ", "a", "a", "a", "a", 3, "あめ", "あめ", "rain", ["お"]],
  ["い", "a", "i", "i", "i", 2, "いえ", "いえ", "house", ["こ", "り"]],
  ["う", "a", "u", "u", "u", 2, "うみ", "うみ", "sea", ["つ", "ら"]],
  ["え", "a", "e", "e", "e", 2, "えき", "えき", "station", ["ん"]],
  ["お", "a", "o", "o", "o", 3, "おと", "おと", "sound", ["あ"]],
  ["か", "ka", "a", "ka", "ka", 3, "かわ", "かわ", "river", ["が"]],
  ["き", "ka", "i", "ki", "ki", 4, "きつね", "きつね", "fox", ["さ", "ぎ"]],
  ["く", "ka", "u", "ku", "ku", 1, "くも", "くも", "cloud", ["ぐ", "へ"]],
  ["け", "ka", "e", "ke", "ke", 3, "けしき", "けしき", "scenery", ["は"]],
  ["こ", "ka", "o", "ko", "ko", 2, "こえ", "こえ", "voice", ["い"]],
  ["さ", "sa", "a", "sa", "sa", 3, "さくら", "さくら", "cherry blossom", ["き", "ち"]],
  ["し", "sa", "i", "shi", "si", 1, "しろ", "しろ", "white", ["じ"], "Written 'shi' in Hepburn, 'si' in Kunrei."],
  ["す", "sa", "u", "su", "su", 2, "すな", "すな", "sand", ["む"]],
  ["せ", "sa", "e", "se", "se", 3, "せかい", "せかい", "world", ["ぜ"]],
  ["そ", "sa", "o", "so", "so", 1, "そら", "そら", "sky", ["ぞ", "ろ"]],
  ["た", "ta", "a", "ta", "ta", 4, "たに", "たに", "valley", ["な", "だ"]],
  ["ち", "ta", "i", "chi", "ti", 2, "ちず", "ちず", "map", ["さ", "ぢ"], "Written 'chi' in Hepburn, 'ti' in Kunrei."],
  ["つ", "ta", "u", "tsu", "tu", 1, "つき", "つき", "moon", ["っ", "う"], "Full-size つ (1 mora); do not confuse with small っ."],
  ["て", "ta", "e", "te", "te", 1, "てがみ", "てがみ", "letter", ["で", "と"]],
  ["と", "ta", "o", "to", "to", 2, "とり", "とり", "bird", ["ど"]],
  ["な", "na", "a", "na", "na", 4, "なつ", "なつ", "summer", ["た"]],
  ["に", "na", "i", "ni", "ni", 3, "にじ", "にじ", "rainbow", ["こ", "た"]],
  ["ぬ", "na", "u", "nu", "nu", 2, "ぬの", "ぬの", "cloth", ["め"]],
  ["ね", "na", "e", "ne", "ne", 2, "ねこ", "ねこ", "cat", ["わ", "れ"]],
  ["の", "na", "o", "no", "no", 1, "のはら", "のはら", "field", ["め"]],
  ["は", "ha", "a", "ha", "ha", 3, "はな", "はな", "flower", ["ほ", "ば", "ぱ"], "As the topic particle, spelled は and read 'wa'."],
  ["ひ", "ha", "i", "hi", "hi", 1, "ひと", "ひと", "person", ["び", "ぴ"]],
  ["ふ", "ha", "u", "fu", "hu", 4, "ふゆ", "ふゆ", "winter", ["ぶ", "ぷ"], "Written 'fu' in Hepburn, 'hu' in Kunrei."],
  ["へ", "ha", "e", "he", "he", 1, "へや", "へや", "room", ["べ", "ぺ"], "As the direction particle, spelled へ and read 'e'."],
  ["ほ", "ha", "o", "ho", "ho", 4, "ほし", "ほし", "star", ["は", "ぼ", "ぽ"]],
  ["ま", "ma", "a", "ma", "ma", 3, "まち", "まち", "town", ["ほ", "よ"]],
  ["み", "ma", "i", "mi", "mi", 2, "みち", "みち", "road", []],
  ["む", "ma", "u", "mu", "mu", 3, "むら", "むら", "village", ["す"]],
  ["め", "ma", "e", "me", "me", 2, "めいし", "めいし", "business card", ["ぬ", "の"]],
  ["も", "ma", "o", "mo", "mo", 3, "もり", "もり", "forest", ["ま"]],
  ["や", "ya", "a", "ya", "ya", 3, "やま", "やま", "mountain", ["ゃ"], "Full-size や; compare with small ゃ in yōon."],
  ["ゆ", "ya", "u", "yu", "yu", 2, "ゆき", "ゆき", "snow", ["ゅ"], "Full-size ゆ; compare with small ゅ in yōon."],
  ["よ", "ya", "o", "yo", "yo", 2, "よる", "よる", "night", ["ょ", "ま"]],
  ["ら", "ra", "a", "ra", "ra", 2, "らいねん", "らいねん", "next year", ["ち", "う"]],
  ["り", "ra", "i", "ri", "ri", 2, "りんご", "りんご", "apple", ["い"]],
  ["る", "ra", "u", "ru", "ru", 1, "るす", "るす", "absence", ["ろ"]],
  ["れ", "ra", "e", "re", "re", 2, "れきし", "れきし", "history", ["わ", "ね"]],
  ["ろ", "ra", "o", "ro", "ro", 1, "ろうか", "ろうか", "hallway", ["る"]],
  ["わ", "wa", "a", "wa", "wa", 2, "わたし", "わたし", "I; me", ["れ", "ね"]],
  ["を", "wa", "o", "wo", "wo", 3, "ほんをよむ", "ほんをよむ", "read a book", [], "Direct object particle; pronounced 'o' in modern Japanese."],
  ["ん", "n", "n", "n", "n", 1, "ほん", "ほん", "book", ["え"], "Moraic nasal; counts as 1 full mora and never starts a native word."],
];

const HIRAGANA_DAKUTEN_TUPLES: KanaTuple[] = [
  ["が", "ga", "a", "ga", "ga", 5, "がくせい", "がくせい", "student", ["か"]],
  ["ぎ", "ga", "i", "gi", "gi", 6, "ぎんこう", "ぎんこう", "bank", ["き"]],
  ["ぐ", "ga", "u", "gu", "gu", 3, "ぐあい", "ぐあい", "condition", ["く"]],
  ["げ", "ga", "e", "ge", "ge", 5, "げんき", "げんき", "healthy; energetic", ["け"]],
  ["ご", "ga", "o", "go", "go", 4, "ごはん", "ごはん", "meal; rice", ["こ"]],
  ["ざ", "za", "a", "za", "za", 5, "ざっし", "ざっし", "magazine", ["さ"]],
  ["じ", "za", "i", "ji", "zi", 3, "じかん", "じかん", "time", ["し", "ぢ"], "Standard spelling for 'ji' in almost all words."],
  ["ず", "za", "u", "zu", "zu", 4, "ずぼん", "ずぼん", "trousers", ["す", "づ"], "Standard spelling for 'zu' in almost all words."],
  ["ぜ", "za", "e", "ze", "ze", 5, "ぜんぶ", "ぜんぶ", "all", ["せ"]],
  ["ぞ", "za", "o", "zo", "zo", 3, "ぞう", "ぞう", "elephant", ["そ"]],
  ["だ", "da", "a", "da", "da", 6, "だいがく", "だいがく", "university", ["た"]],
  ["ぢ", "da", "i", "ji", "di", 4, "はなぢ", "はなぢ", "nosebleed", ["じ", "ち"], "Used only in compounds/rendaku or doubled ち (ちぢむ)."],
  ["づ", "da", "u", "zu", "du", 3, "つづく", "つづく", "to continue", ["ず", "つ"], "Used only in compounds/rendaku or doubled つ (つづく)."],
  ["で", "da", "e", "de", "de", 3, "でんしゃ", "でんしゃ", "train", ["て"]],
  ["ど", "da", "o", "do", "do", 4, "どあ", "どあ", "door", ["と"]],
  ["ば", "ba", "a", "ba", "ba", 5, "ばす", "ばす", "bus", ["は", "ぱ"]],
  ["び", "ba", "i", "bi", "bi", 3, "びょういん", "びょういん", "hospital", ["ひ", "ぴ"]],
  ["ぶ", "ba", "u", "bu", "bu", 6, "ぶんか", "ぶんか", "culture", ["ふ", "ぷ"]],
  ["べ", "ba", "e", "be", "be", 3, "べんきょう", "べんきょう", "study", ["へ", "ぺ"]],
  ["ぼ", "ba", "o", "bo", "bo", 6, "ぼうし", "ぼうし", "hat", ["ほ", "ぽ"]],
];

const HIRAGANA_HANDAKUTEN_TUPLES: KanaTuple[] = [
  ["ぱ", "pa", "a", "pa", "pa", 4, "ぱん", "ぱん", "bread", ["ば", "は"]],
  ["ぴ", "pa", "i", "pi", "pi", 2, "ぴあの", "ぴあの", "piano", ["び", "ひ"]],
  ["ぷ", "pa", "u", "pu", "pu", 5, "ぷーる", "ぷーる", "pool", ["ぶ", "ふ"]],
  ["ぺ", "pa", "e", "pe", "pe", 2, "ぺん", "ぺん", "pen", ["べ", "へ"]],
  ["ぽ", "pa", "o", "po", "po", 5, "ぽすと", "ぽすと", "mailbox", ["ぼ", "ほ"]],
];

const HIRAGANA_YOON_TUPLES: KanaTuple[] = [
  ["きゃ", "kya", "ya", "kya", "kya", 7, "きゃく", "きゃく", "guest"],
  ["きゅ", "kya", "yu", "kyu", "kyu", 6, "きゅう", "きゅう", "nine"],
  ["きょ", "kya", "yo", "kyo", "kyo", 6, "きょう", "きょう", "today"],
  ["しゃ", "sha", "ya", "sha", "sya", 4, "しゃしん", "しゃしん", "photograph"],
  ["しゅ", "sha", "yu", "shu", "syu", 3, "しゅみ", "しゅみ", "hobby"],
  ["しょ", "sha", "yo", "sho", "syo", 3, "しょくどう", "しょくどう", "cafeteria"],
  ["ちゃ", "cha", "ya", "cha", "tya", 5, "おちゃ", "おちゃ", "tea"],
  ["ちゅ", "cha", "yu", "chu", "tyu", 4, "ちゅうもん", "ちゅうもん", "order"],
  ["ちょ", "cha", "yo", "cho", "tyo", 4, "ちょっと", "ちょっと", "a little"],
  ["にゃ", "nya", "ya", "nya", "nya", 6, "にゃん", "にゃん", "meow"],
  ["にゅ", "nya", "yu", "nyu", "nyu", 5, "にゅうがく", "にゅうがく", "school entry"],
  ["にょ", "nya", "yo", "nyo", "nyo", 5, "にょうぼう", "にょうぼう", "wife (colloquial)"],
  ["ひゃ", "hya", "ya", "hya", "hya", 4, "ひゃく", "ひゃく", "hundred"],
  ["ひゅ", "hya", "yu", "hyu", "hyu", 3, "ひゅーまん", "ひゅーまん", "human"],
  ["ひょ", "hya", "yo", "hyo", "hyo", 3, "ひょうげん", "ひょうげん", "expression"],
  ["みゃ", "mya", "ya", "mya", "mya", 5, "みゃく", "みゃく", "pulse"],
  ["みゅ", "mya", "yu", "myu", "myu", 4, "みゅーじっく", "みゅーじっく", "music"],
  ["みょ", "mya", "yo", "myo", "myo", 4, "みょうじ", "みょうじ", "surname"],
  ["りゃ", "rya", "ya", "rya", "rya", 5, "りゃく", "りゃく", "abbreviation"],
  ["りゅ", "rya", "yu", "ryu", "ryu", 4, "りゅうがく", "りゅうがく", "study abroad"],
  ["りょ", "rya", "yo", "ryo", "ryo", 4, "りょこう", "りょこう", "travel"],
  ["ぎゃ", "gya", "ya", "gya", "gya", 9, "ぎゃく", "ぎゃく", "reverse"],
  ["ぎゅ", "gya", "yu", "gyu", "gyu", 8, "ぎゅうにゅう", "ぎゅうにゅう", "milk"],
  ["ぎょ", "gya", "yo", "gyo", "gyo", 8, "ぎょうざ", "ぎょうざ", "gyoza dumpling"],
  ["じゃ", "ja", "ya", "ja", "zya", 6, "じゃま", "じゃま", "hindrance"],
  ["じゅ", "ja", "yu", "ju", "zyu", 5, "じゅぎょう", "じゅぎょう", "class; lesson"],
  ["じょ", "ja", "yo", "jo", "zyo", 5, "じょせい", "じょせい", "woman"],
  ["びゃ", "bya", "ya", "bya", "bya", 6, "さんびゃく", "さんびゃく", "three hundred"],
  ["びゅ", "bya", "yu", "byu", "byu", 5, "いんたびゅー", "いんたびゅー", "interview"],
  ["びょ", "bya", "yo", "byo", "byo", 5, "びょうき", "びょうき", "illness"],
  ["ぴゃ", "pya", "ya", "pya", "pya", 5, "ろっぴゃく", "ろっぴゃく", "six hundred"],
  ["ぴゅ", "pya", "yu", "pyu", "pyu", 4, "ぴゅあ", "ぴゅあ", "pure"],
  ["ぴょ", "pya", "yo", "pyo", "pyo", 4, "はっぴょう", "はっぴょう", "presentation"],
];

export const HIRAGANA_ENTRIES: CurriculumKanaEntry[] = [
  ...buildKanaList("hiragana", "basic", HIRAGANA_BASIC_TUPLES, 1),
  ...buildKanaList("hiragana", "dakuten", HIRAGANA_DAKUTEN_TUPLES, 47),
  ...buildKanaList("hiragana", "handakuten", HIRAGANA_HANDAKUTEN_TUPLES, 67),
  ...buildKanaList("hiragana", "yoon", HIRAGANA_YOON_TUPLES, 72),
  {
    id: "hira_sokuon_01_small_tsu",
    character: "っ",
    script: "hiragana",
    category: "sokuon",
    rowLabel: "sokuon",
    columnLabel: "double",
    romajiHepburn: "(doubled consonant)",
    romajiKunrei: "(doubled consonant)",
    moraCount: 1,
    strokeCount: 1,
    pronunciationNote:
      "Small っ (sokuon) adds 1 silent beat (mora) by geminating the following consonant (k, s, t, p). Never confuse きって (stamp) with きて (come).",
    confusableWith: ["つ"],
    exampleWord: "きって",
    exampleReading: "きって",
    exampleMeaning: "postage stamp",
    sortOrder: 105,
  },
];

// ---------------------------------------------------------------------------
// KATAKANA — 46 basic + 20 dakuten + 5 handakuten + 33 yōon + ッ + ー + extended
// ---------------------------------------------------------------------------

const KATAKANA_BASIC_TUPLES: KanaTuple[] = [
  ["ア", "a", "a", "a", "a", 2, "アイス", "あいす", "ice cream", ["マ"]],
  ["イ", "a", "i", "i", "i", 2, "インク", "いんく", "ink", ["ト"]],
  ["ウ", "a", "u", "u", "u", 3, "ウール", "うーる", "wool", ["ワ", "ク", "ケ"]],
  ["エ", "a", "e", "e", "e", 3, "エレベーター", "えれべーたー", "elevator", ["コ"]],
  ["オ", "a", "o", "o", "o", 3, "オフィス", "おふぃす", "office", ["ホ"]],
  ["カ", "ka", "a", "ka", "ka", 2, "カメラ", "かめら", "camera", ["ガ"]],
  ["キ", "ka", "i", "ki", "ki", 3, "キー", "きー", "key", ["ギ"]],
  ["ク", "ka", "u", "ku", "ku", 2, "クラス", "くらす", "class", ["ケ", "ワ", "タ"]],
  ["ケ", "ka", "e", "ke", "ke", 3, "ケーキ", "けーき", "cake", ["ク", "ワ"]],
  ["コ", "ka", "o", "ko", "ko", 2, "コーヒー", "こーひー", "coffee", ["ユ", "ヨ"]],
  ["サ", "sa", "a", "sa", "sa", 3, "サラダ", "さらだ", "salad", ["ザ"]],
  ["シ", "sa", "i", "shi", "si", 3, "シャツ", "しゃつ", "shirt", ["ツ", "ン"], "Strokes angle nearly horizontally; align on the left edge."],
  ["ス", "sa", "u", "su", "su", 2, "スープ", "すーぷ", "soup", ["ヌ"]],
  ["セ", "sa", "e", "se", "se", 2, "セーター", "せーたー", "sweater", ["ゼ"]],
  ["ソ", "sa", "o", "so", "so", 2, "ソファ", "そふぁ", "sofa", ["ン", "リ"], "Short stroke points steeply downward from the top."],
  ["タ", "ta", "a", "ta", "ta", 3, "タオル", "たおる", "towel", ["ク", "ヌ"]],
  ["チ", "ta", "i", "chi", "ti", 3, "チーム", "ちーむ", "team", ["テ"]],
  ["ツ", "ta", "u", "tsu", "tu", 3, "ツアー", "つあー", "tour", ["シ", "ッ"], "Strokes drop vertically; align along the top edge."],
  ["テ", "ta", "e", "te", "te", 3, "テスト", "てすと", "test", ["チ", "デ"]],
  ["ト", "ta", "o", "to", "to", 2, "トイレ", "といれ", "restroom", ["ド"]],
  ["ナ", "na", "a", "na", "na", 2, "ナイフ", "ないふ", "knife", ["メ"]],
  ["ニ", "na", "i", "ni", "ni", 2, "ニュース", "にゅーす", "news", ["コ"]],
  ["ヌ", "na", "u", "nu", "nu", 2, "ヌードル", "ぬーどる", "noodle", ["ス", "フ"]],
  ["ネ", "na", "e", "ne", "ne", 4, "ネクタイ", "ねくたい", "necktie", ["ホ"]],
  ["ノ", "na", "o", "no", "no", 1, "ノート", "のーと", "notebook", ["ン"]],
  ["ハ", "ha", "a", "ha", "ha", 2, "ハム", "はむ", "ham", ["バ", "パ"]],
  ["ヒ", "ha", "i", "hi", "hi", 2, "ヒント", "ひんと", "hint", ["ビ", "ピ"]],
  ["フ", "ha", "u", "fu", "hu", 1, "フォーク", "ふぉーく", "fork", ["ワ", "ラ"]],
  ["ヘ", "ha", "e", "he", "he", 1, "ヘルメット", "へるめっと", "helmet", ["ベ"]],
  ["ホ", "ha", "o", "ho", "ho", 4, "ホテル", "ほてる", "hotel", ["オ", "ネ"]],
  ["マ", "ma", "a", "ma", "ma", 2, "マップ", "まっぷ", "map", ["ム", "ア"]],
  ["ミ", "ma", "i", "mi", "mi", 3, "ミルク", "みるく", "milk", ["シ"]],
  ["ム", "ma", "u", "mu", "mu", 2, "ムード", "むーど", "mood", ["マ"]],
  ["メ", "ma", "e", "me", "me", 2, "メモ", "めも", "memo", ["ナ"]],
  ["モ", "ma", "o", "mo", "mo", 3, "モデル", "もでる", "model", ["キ"]],
  ["ヤ", "ya", "a", "ya", "ya", 2, "ヤード", "やーど", "yard", ["ャ"]],
  ["ユ", "ya", "u", "yu", "yu", 2, "ユーモア", "ゆーもあ", "humor", ["コ", "ョ"]],
  ["ヨ", "ya", "o", "yo", "yo", 3, "ヨーグルト", "よーぐると", "yogurt", ["コ", "ョ"]],
  ["ラ", "ra", "a", "ra", "ra", 2, "ラジオ", "らじお", "radio", ["フ", "ヲ"]],
  ["リ", "ra", "i", "ri", "ri", 2, "リスト", "りすと", "list", ["ソ"]],
  ["ル", "ra", "u", "ru", "ru", 2, "ルール", "るーる", "rule", ["レ"]],
  ["レ", "ra", "e", "re", "re", 1, "レストラン", "れすとらん", "restaurant", ["ル"]],
  ["ロ", "ra", "o", "ro", "ro", 3, "ロビー", "ろびー", "lobby", ["口"]],
  ["ワ", "wa", "a", "wa", "wa", 2, "ワイン", "わいん", "wine", ["ウ", "ク", "ケ", "フ"]],
  ["ヲ", "wa", "o", "wo", "wo", 3, "ヲ", "を", "katakana wo (rare)", ["ラ", "フ"]],
  ["ン", "n", "n", "n", "n", 2, "パン", "ぱん", "bread", ["ソ"], "Final stroke sweeps upward from bottom-left to top-right."],
];

const KATAKANA_DAKUTEN_TUPLES: KanaTuple[] = [
  ["ガ", "ga", "a", "ga", "ga", 4, "ガラス", "がらす", "glass", ["カ"]],
  ["ギ", "ga", "i", "gi", "gi", 5, "ギター", "ぎたー", "guitar", ["キ"]],
  ["グ", "ga", "u", "gu", "gu", 4, "グラス", "ぐらす", "drinking glass", ["ク"]],
  ["ゲ", "ga", "e", "ge", "ge", 5, "ゲーム", "げーむ", "game", ["ケ"]],
  ["ゴ", "ga", "o", "go", "go", 4, "ゴム", "ごむ", "rubber", ["コ"]],
  ["ザ", "za", "a", "za", "za", 5, "ザラザラ", "ざらざら", "rough texture", ["サ"]],
  ["ジ", "za", "i", "ji", "zi", 5, "ジュース", "じゅーす", "juice", ["シ"]],
  ["ズ", "za", "u", "zu", "zu", 4, "ズボン", "ずぼん", "trousers", ["ス"]],
  ["ゼ", "za", "e", "ze", "ze", 4, "ゼロ", "ぜろ", "zero", ["セ"]],
  ["ゾ", "za", "o", "zo", "zo", 4, "ゾーン", "ぞーん", "zone", ["ソ"]],
  ["ダ", "da", "a", "da", "da", 5, "ダンス", "だんす", "dance", ["タ"]],
  ["ヂ", "da", "i", "ji", "di", 5, "ヂ", "ぢ", "rare katakana ji", ["ジ"]],
  ["ヅ", "da", "u", "zu", "du", 5, "ヅ", "づ", "rare katakana zu", ["ズ"]],
  ["デ", "da", "e", "de", "de", 5, "デスク", "ですく", "desk", ["テ"]],
  ["ド", "da", "o", "do", "do", 4, "ドア", "どあ", "door", ["ト"]],
  ["バ", "ba", "a", "ba", "ba", 4, "バス", "ばす", "bus", ["ハ", "パ"]],
  ["ビ", "ba", "i", "bi", "bi", 4, "ビル", "びる", "building", ["ヒ", "ピ"]],
  ["ブ", "ba", "u", "bu", "bu", 3, "ブーツ", "ぶーつ", "boots", ["フ", "プ"]],
  ["ベ", "ba", "e", "be", "be", 3, "ベッド", "べっど", "bed", ["ヘ", "ペ"]],
  ["ボ", "ba", "o", "bo", "bo", 6, "ボタン", "ぼたん", "button", ["ホ", "ポ"]],
];

const KATAKANA_HANDAKUTEN_TUPLES: KanaTuple[] = [
  ["パ", "pa", "a", "pa", "pa", 3, "パン", "ぱん", "bread", ["バ", "ハ"]],
  ["ピ", "pa", "i", "pi", "pi", 3, "ピアノ", "ぴあの", "piano", ["ビ", "ヒ"]],
  ["プ", "pa", "u", "pu", "pu", 2, "プール", "ぷーる", "pool", ["ブ", "フ"]],
  ["ペ", "pa", "e", "pe", "pe", 2, "ペン", "ぺん", "pen", ["ベ", "ヘ"]],
  ["ポ", "pa", "o", "po", "po", 5, "ポスト", "ぽすと", "mailbox", ["ボ", "ホ"]],
];

const KATAKANA_YOON_TUPLES: KanaTuple[] = [
  ["キャ", "kya", "ya", "kya", "kya", 5, "キャンプ", "きゃんぷ", "camp"],
  ["キュ", "kya", "yu", "kyu", "kyu", 5, "キュー", "きゅー", "cue"],
  ["キョ", "kya", "yo", "kyo", "kyo", 6, "キョウト", "きょうと", "Kyoto (katakana)"],
  ["シャ", "sha", "ya", "sha", "sya", 5, "シャワー", "しゃわー", "shower"],
  ["シュ", "sha", "yu", "shu", "syu", 5, "シューズ", "しゅーず", "shoes"],
  ["ショ", "sha", "yo", "sho", "syo", 6, "ショック", "しょっく", "shock"],
  ["チャ", "cha", "ya", "cha", "tya", 5, "チャンス", "ちゃんす", "chance"],
  ["チュ", "cha", "yu", "chu", "tyu", 5, "チューリップ", "ちゅーりっぷ", "tulip"],
  ["チョ", "cha", "yo", "cho", "tyo", 6, "チョコ", "ちょこ", "chocolate"],
  ["ニャ", "nya", "ya", "nya", "nya", 4, "ニャン", "にゃん", "meow"],
  ["ニュ", "nya", "yu", "nyu", "nyu", 4, "ニュース", "にゅーす", "news"],
  ["ニョ", "nya", "yo", "nyo", "nyo", 5, "ニョッキ", "にょっき", "gnocchi"],
  ["ヒャ", "hya", "ya", "hya", "hya", 4, "ヒャク", "ひゃく", "100 (katakana)"],
  ["ヒュ", "hya", "yu", "hyu", "hyu", 4, "ヒューズ", "ひゅーず", "fuse"],
  ["ヒョ", "hya", "yo", "hyo", "hyo", 5, "ヒョウ", "ひょう", "leopard"],
  ["ミャ", "mya", "ya", "mya", "mya", 5, "ミャンマー", "みゃんまー", "Myanmar"],
  ["ミュ", "mya", "yu", "myu", "myu", 5, "ミュージカル", "みゅーじかる", "musical"],
  ["ミョ", "mya", "yo", "myo", "myo", 6, "ミョバン", "みょばん", "alum"],
  ["リャ", "rya", "ya", "rya", "rya", 4, "リャク", "りゃく", "abbreviation (katakana)"],
  ["リュ", "rya", "yu", "ryu", "ryu", 4, "リュック", "りゅっく", "backpack"],
  ["リョ", "rya", "yo", "ryo", "ryo", 5, "リョウ", "りょう", "dorm (katakana)"],
  ["ギャ", "gya", "ya", "gya", "gya", 7, "ギャグ", "ぎゃぐ", "gag; joke"],
  ["ギュ", "gya", "yu", "gyu", "gyu", 7, "ギューッ", "ぎゅーっ", "tight squeeze"],
  ["ギョ", "gya", "yo", "gyo", "gyo", 8, "ギョーザ", "ぎょーざ", "gyoza"],
  ["ジャ", "ja", "ya", "ja", "zya", 7, "ジャケット", "じゃけっと", "jacket"],
  ["ジュ", "ja", "yu", "ju", "zyu", 7, "ジュース", "じゅーす", "juice"],
  ["ジョ", "ja", "yo", "jo", "zyo", 8, "ジョギング", "じょぎんぐ", "jogging"],
  ["ビャ", "bya", "ya", "bya", "bya", 6, "ビャク", "びゃく", "white (rare)"],
  ["ビュ", "bya", "yu", "byu", "byu", 6, "ビュー", "びゅー", "view"],
  ["ビョ", "bya", "yo", "byo", "byo", 7, "ビョウ", "びょう", "second (rare)"],
  ["ピャ", "pya", "ya", "pya", "pya", 5, "ピャッ", "ぴゃっ", "quick sound"],
  ["ピュ", "pya", "yu", "pyu", "pyu", 5, "ピュア", "ぴゅあ", "pure"],
  ["ピョ", "pya", "yo", "pyo", "pyo", 6, "ピョコン", "ぴょこん", "hopping sound"],
];

const KATAKANA_EXTENDED_TUPLES: KanaTuple[] = [
  ["ファ", "fa", "a", "fa", "fa", 4, "ファイル", "ふぁいる", "file"],
  ["フィ", "fa", "i", "fi", "fi", 3, "フィルム", "ふぃるむ", "film"],
  ["フェ", "fa", "e", "fe", "fe", 4, "カフェ", "かふぇ", "cafe"],
  ["フォ", "fa", "o", "fo", "fo", 4, "フォーク", "ふぉーく", "fork"],
  ["ティ", "ti", "i", "ti", "ti", 5, "パーティー", "ぱーてぃー", "party"],
  ["ディ", "ti", "i", "di", "di", 7, "ディスク", "でぃすく", "disk"],
  ["トゥ", "ti", "u", "tu", "tu", 5, "トゥデイ", "とぅでい", "today (loanword)"],
  ["ドゥ", "ti", "u", "du", "du", 7, "ドゥバイ", "どぅばい", "Dubai (alt)"],
  ["ウィ", "wi", "i", "wi", "wi", 5, "ウィンドウ", "うぃんどう", "window"],
  ["ウェ", "wi", "e", "we", "we", 6, "ウェブ", "うぇぶ", "web"],
  ["ウォ", "wi", "o", "wo", "wo", 6, "ウォーター", "うぉーたー", "water"],
  ["チェ", "che", "e", "che", "tye", 6, "チェック", "ちぇっく", "check"],
  ["シェ", "che", "e", "she", "sye", 6, "シェア", "しぇあ", "share"],
  ["ジェ", "che", "e", "je", "zye", 8, "ジェット", "じぇっと", "jet"],
  ["ヴァ", "va", "a", "va", "va", 8, "ヴァイオリン", "ばいおりん", "violin (alt)"],
  ["ヴィ", "va", "i", "vi", "vi", 7, "ヴィデオ", "びでお", "video (alt)"],
  ["ヴ", "va", "u", "vu", "vu", 5, "ヴログ", "ぶろぐ", "vlog (alt)"],
  ["ヴェ", "va", "e", "ve", "ve", 8, "ヴェネツィア", "べねつぃあ", "Venice"],
  ["ヴォ", "va", "o", "vo", "vo", 8, "ヴォーカル", "ぼーかる", "vocal"],
];

export const KATAKANA_ENTRIES: CurriculumKanaEntry[] = [
  ...buildKanaList("katakana", "basic", KATAKANA_BASIC_TUPLES, 1),
  ...buildKanaList("katakana", "dakuten", KATAKANA_DAKUTEN_TUPLES, 47),
  ...buildKanaList("katakana", "handakuten", KATAKANA_HANDAKUTEN_TUPLES, 67),
  ...buildKanaList("katakana", "yoon", KATAKANA_YOON_TUPLES, 72),
  {
    id: "kata_sokuon_01_small_tsu",
    character: "ッ",
    script: "katakana",
    category: "sokuon",
    rowLabel: "sokuon",
    columnLabel: "double",
    romajiHepburn: "(doubled consonant)",
    romajiKunrei: "(doubled consonant)",
    moraCount: 1,
    strokeCount: 3,
    pronunciationNote:
      "Small ッ marks a geminate consonant (1 mora pause), very common in loanwords like カップ (cup) and ベッド (bed).",
    confusableWith: ["ツ", "シ"],
    exampleWord: "カップ",
    exampleReading: "かっぷ",
    exampleMeaning: "cup",
    sortOrder: 105,
  },
  {
    id: "kata_long_vowel_01_choonpu",
    character: "ー",
    script: "katakana",
    category: "long_vowel",
    rowLabel: "long",
    columnLabel: "vowel",
    romajiHepburn: "(lengthened vowel)",
    romajiKunrei: "(lengthened vowel)",
    moraCount: 1,
    strokeCount: 1,
    pronunciationNote:
      "Chōonpu (ー) extends the preceding vowel by 1 mora. Horizontal in horizontal writing, vertical in vertical writing.",
    confusableWith: ["一"],
    exampleWord: "コーヒー",
    exampleReading: "こーひー",
    exampleMeaning: "coffee",
    sortOrder: 106,
  },
  ...buildKanaList("katakana", "extended", KATAKANA_EXTENDED_TUPLES, 107),
];

// ---------------------------------------------------------------------------
// Long-Vowel Spelling Rules
// ---------------------------------------------------------------------------

export const LONG_VOWEL_RULES: LongVowelRule[] = [
  {
    id: "lv_hira_a",
    script: "hiragana",
    pattern: "a-row + あ",
    rule: "Lengthen an /a/ vowel by adding あ.",
    examples: [
      { word: "おかあさん", reading: "おかあさん", romaji: "okaasan", meaning: "mother" },
      { word: "おばあさん", reading: "おばあさん", romaji: "obaasan", meaning: "grandmother" },
    ],
  },
  {
    id: "lv_hira_i",
    script: "hiragana",
    pattern: "i-row + い",
    rule: "Lengthen an /i/ vowel by adding い.",
    examples: [
      { word: "おいしい", reading: "おいしい", romaji: "oishii", meaning: "delicious" },
      { word: "ちいさい", reading: "ちいさい", romaji: "chiisai", meaning: "small" },
    ],
  },
  {
    id: "lv_hira_u",
    script: "hiragana",
    pattern: "u-row + う",
    rule: "Lengthen a /u/ vowel by adding う.",
    examples: [
      { word: "くうき", reading: "くうき", romaji: "kuuki", meaning: "air" },
      { word: "すうがく", reading: "すうがく", romaji: "suugaku", meaning: "mathematics" },
    ],
  },
  {
    id: "lv_hira_e",
    script: "hiragana",
    pattern: "e-row + い (most common) / e-row + え (exceptions)",
    rule: "Most long /e/ words are spelled with い (especially Sino-Japanese words); a small group of native words use え.",
    examples: [
      { word: "せんせい", reading: "せんせい", romaji: "sensei", meaning: "teacher" },
      { word: "えいが", reading: "えいが", romaji: "eiga", meaning: "movie" },
    ],
    exceptions: [
      { word: "おねえさん", reading: "おねえさん", meaning: "older sister", note: "Spelled with え" },
      { word: "ねえ", reading: "ねえ", meaning: "hey", note: "Conversational interjection" },
    ],
  },
  {
    id: "lv_hira_o",
    script: "hiragana",
    pattern: "o-row + う (most common) / o-row + お (exceptions)",
    rule: "Almost all long /o/ words are spelled with う; remember the key native exceptions spelled with お.",
    examples: [
      { word: "こうこう", reading: "こうこう", romaji: "koukou", meaning: "high school" },
      { word: "りょこう", reading: "りょこう", romaji: "ryokou", meaning: "travel" },
    ],
    exceptions: [
      { word: "おおきい", reading: "おおきい", meaning: "big", note: "Spelled with お" },
      { word: "おおい", reading: "おおい", meaning: "many", note: "Spelled with お" },
      { word: "とおい", reading: "とおい", meaning: "far", note: "Spelled with お" },
      { word: "こおり", reading: "こおり", meaning: "ice", note: "Spelled with お" },
    ],
  },
  {
    id: "lv_kata_choonpu",
    script: "katakana",
    pattern: "any katakana + ー",
    rule: "In katakana, every long vowel uses the chōonpu bar ー, which counts as 1 full mora.",
    examples: [
      { word: "テーブル", reading: "てーぶる", romaji: "teeburu", meaning: "table" },
      { word: "コンピューター", reading: "こんぴゅーたー", romaji: "konpyuutaa", meaning: "computer" },
    ],
  },
];

// ---------------------------------------------------------------------------
// Written Pronunciation Fundamentals (Text-only)
// ---------------------------------------------------------------------------

export const PRONUNCIATION_RULES: PronunciationRule[] = [
  {
    id: "pron_mora",
    topic: "mora",
    title: "Mora Counting (Rhythmic Units)",
    summary: "Japanese words are timed by equal-length morae rather than English stress syllables.",
    explanation:
      "Every full-size kana equals 1 mora. Small っ, moraic ん, and vowel-lengthening characters (う/い/ー) each add 1 full mora. Meanwhile, a yōon digraph like きゃ or しょ counts as only 1 mora because the small や/ゆ/よ merges with the consonant before it.",
    contrasts: [
      { left: "にほん (3 morae)", leftMeaning: "に・ほ・ん", right: "きょう (2 morae)", rightMeaning: "きょ・う", note: "Yōon merges into 1 mora; う adds 1 mora." },
      { left: "きって (3 morae)", leftMeaning: "き・っ・て", right: "きて (2 morae)", rightMeaning: "き・て", note: "Small っ occupies a full timing beat." },
    ],
  },
  {
    id: "pron_long_short",
    topic: "long_short_vowels",
    title: "Long vs Short Vowel Distinction",
    summary: "Vowel length changes word meaning completely in Japanese.",
    explanation:
      "Because vowel length is phonemic, omitting or adding a lengthening kana turns a word into a completely different lexical item. Always preserve long vowel spelling when typing dictionary lookups and drills.",
    contrasts: [
      { left: "おばさん", leftMeaning: "aunt", right: "おばあさん", rightMeaning: "grandmother", note: "Extra あ doubles vowel length." },
      { left: "ここ", leftMeaning: "here", right: "こうこう", rightMeaning: "high school", note: "Double long /o/ marked with う." },
      { left: "ビル", leftMeaning: "building", right: "ビール", rightMeaning: "beer", note: "Katakana ー distinguishes meaning." },
    ],
  },
  {
    id: "pron_double_consonants",
    topic: "double_consonants",
    title: "Double Consonants (Sokuon っ / ッ)",
    summary: "Written as a smaller っ/ッ to mark a geminate consonant pause.",
    explanation:
      "In typing (IME), double the following consonant (e.g., kitte → きって, kappu → カップ) or enter xtu / ltu for a standalone small っ. Keep careful visual track of size differences between つ/っ and ツ/ッ.",
    contrasts: [
      { left: "きて", leftMeaning: "come (te-form)", right: "きって", rightMeaning: "postage stamp", note: "Small っ changes verb to noun." },
      { left: "おと", leftMeaning: "sound", right: "おっと", rightMeaning: "husband", note: "Small っ adds 1 mora." },
      { left: "かた", leftMeaning: "shoulder / way", right: "かった", rightMeaning: "bought / won", note: "Essential for verb past tense." },
    ],
  },
  {
    id: "pron_small_kana",
    topic: "small_kana",
    title: "Small Kana (ゃ / ゅ / ょ & Foreign Vowels)",
    summary: "Character size directly distinguishes separate syllables from blended sounds.",
    explanation:
      "Full-size や/ゆ/よ form their own mora; small ゃ/ゅ/ょ palatalize the preceding /i/-row consonant into a single mora. In katakana loanwords, small ァ/ィ/ゥ/ェ/ォ combine with フ, テ, デ, ウ, チ, シ, ジ, and ヴ.",
    contrasts: [
      { left: "びよういん", leftMeaning: "beauty salon (5 morae)", right: "びょういん", rightMeaning: "hospital (4 morae)", note: "One of the most famous JLPT N5 spelling traps." },
      { left: "じゆう", leftMeaning: "freedom (3 morae)", right: "じゅう", rightMeaning: "ten (2 morae)", note: "Full ゆ vs small ゅ." },
    ],
  },
  {
    id: "pron_particles",
    topic: "particle_spelling",
    title: "Historical Particle Spelling (は / へ / を)",
    summary: "Three high-frequency grammar particles retain older kana spellings.",
    explanation:
      "When functioning as grammatical particles, は is typed 'ha' (read 'wa'), へ is typed 'he' (read 'e'), and を is typed 'wo' (read 'o'). Never replace these particles with わ, え, or お in Japanese sentences.",
    contrasts: [
      { left: "わたしは", leftMeaning: "as for me (topic)", right: "わたくし", rightMeaning: "I (word uses わ)", note: "Only the topic particle uses は." },
      { left: "えきへ", leftMeaning: "toward the station", right: "えき", rightMeaning: "station (word uses え)", note: "Only the direction particle uses へ." },
      { left: "ほんをよむ", leftMeaning: "read a book", right: "おかね", rightMeaning: "money (word uses お)", note: "を is reserved for the object particle." },
    ],
  },
  {
    id: "pron_romanization",
    topic: "romanization",
    title: "Romanization: Hepburn vs Kunrei-shiki",
    summary: "This platform defaults to Modified Hepburn and notes Kunrei equivalents for IME typing.",
    explanation:
      "Hepburn mirrors English consonant spellings (shi, chi, tsu, fu, ji), making it standard in signs, passports, and dictionaries. Kunrei-shiki reflects Japanese kana-table symmetry (si, ti, tu, hu, zi) and is widely accepted by Japanese IMEs.",
    contrasts: [
      { left: "shi / chi / tsu", leftMeaning: "Hepburn (display default)", right: "si / ti / tu", rightMeaning: "Kunrei (systematic table)", note: "Both input し / ち / つ on most IMEs." },
      { left: "fu / ji / sha / cha", leftMeaning: "Hepburn", right: "hu / zi / sya / tya", rightMeaning: "Kunrei", note: "Knowing both speeds up typing and reading signs." },
    ],
  },
];

// ---------------------------------------------------------------------------
// Confusable Character Pairs
// ---------------------------------------------------------------------------

export const CONFUSABLE_PAIRS: ConfusablePair[] = [
  {
    id: "conf_shi_tsu",
    script: "katakana",
    characters: ["シ", "ツ"],
    label: "シ vs ツ",
    distinguishingRule: "シ (shi) strokes lie flat and sweep upward from left; ツ (tsu) strokes stand upright and drop downward from top.",
    strokeTip: "Compare with hiragana: し looks like a flat smile going up; つ curves down from the top.",
    examples: [
      { char: "シ", word: "シャツ", reading: "しゃつ", meaning: "shirt" },
      { char: "ツ", word: "ツアー", reading: "つあー", meaning: "tour" },
    ],
  },
  {
    id: "conf_so_n",
    script: "katakana",
    characters: ["ソ", "ン"],
    label: "ソ vs ン",
    distinguishingRule: "ソ (so) aligns its two marks along the top and sweeps steeply downward; ン (n) aligns on the left and sweeps upward.",
    strokeTip: "ソ shares its downward stroke direction with ツ; ン shares its upward sweep with シ.",
    examples: [
      { char: "ソ", word: "ソフト", reading: "そふと", meaning: "soft" },
      { char: "ン", word: "ペン", reading: "ぺん", meaning: "pen" },
    ],
  },
  {
    id: "conf_me_nu",
    script: "hiragana",
    characters: ["め", "ぬ"],
    label: "め vs ぬ",
    distinguishingRule: "ぬ (nu) ends with a small extra loop ('noodle loop'); め (me) ends cleanly with a sweeping curve.",
    strokeTip: "Mnemonic: ぬ has a loop like a noodle; め stops cleanly like the shape of an eye.",
    examples: [
      { char: "め", word: "め", reading: "め", meaning: "eye" },
      { char: "ぬ", word: "いぬ", reading: "いぬ", meaning: "dog" },
    ],
  },
  {
    id: "conf_wa_re_ne",
    script: "hiragana",
    characters: ["わ", "れ", "ね"],
    label: "わ vs れ vs ね",
    distinguishingRule: "All share the same vertical + zigzag start, differing ONLY in the bottom-right ending: わ curves inward, れ kicks outward, ね closes with a loop.",
    strokeTip: "Read the bottom-right corner first before guessing the character.",
    examples: [
      { char: "わ", word: "わたし", reading: "わたし", meaning: "I; me" },
      { char: "れ", word: "れきし", reading: "れきし", meaning: "history" },
      { char: "ね", word: "ねこ", reading: "ねこ", meaning: "cat" },
    ],
  },
  {
    id: "conf_ha_ho",
    script: "hiragana",
    characters: ["は", "ほ"],
    label: "は vs ほ",
    distinguishingRule: "は (ha) has ONE top horizontal bar on the right side; ほ (ho) has TWO horizontal bars and does not poke above the top stroke.",
    strokeTip: "Check the top-right bar count (1 vs 2) and whether the vertical stem breaks through the roof.",
    examples: [
      { char: "は", word: "はな", reading: "はな", meaning: "flower" },
      { char: "ほ", word: "ほし", reading: "ほし", meaning: "star" },
    ],
  },
  {
    id: "conf_sa_ki",
    script: "hiragana",
    characters: ["さ", "き"],
    label: "さ vs き",
    distinguishingRule: "さ (sa) has ONE horizontal bar across the diagonal stem; き (ki) has TWO horizontal bars.",
    strokeTip: "In print fonts, the bottom loop is often disconnected on both characters—count the crossbars!",
    examples: [
      { char: "さ", word: "さかな", reading: "さかな", meaning: "fish" },
      { char: "き", word: "きのう", reading: "きのう", meaning: "yesterday" },
    ],
  },
  {
    id: "conf_ru_ro",
    script: "hiragana",
    characters: ["る", "ろ"],
    label: "る vs ろ",
    distinguishingRule: "る (ru) curls back into a tight loop at the bottom; ろ (ro) leaves the bottom open like the digit 3.",
    strokeTip: "Same visual trick as め/ぬ: check for the closing loop on the tail.",
    examples: [
      { char: "る", word: "よる", reading: "よる", meaning: "night" },
      { char: "ろ", word: "いろ", reading: "いろ", meaning: "color" },
    ],
  },
  {
    id: "conf_u_wa",
    script: "katakana",
    characters: ["ウ", "ワ"],
    label: "ウ vs ワ",
    distinguishingRule: "ウ (u) has a short vertical tick on the top center; ワ (wa) has a flat, tickless top corner.",
    strokeTip: "Look directly above the top horizontal bar for the crown tick.",
    examples: [
      { char: "ウ", word: "ウサギ", reading: "うさぎ", meaning: "rabbit" },
      { char: "ワ", word: "ワイン", reading: "わいん", meaning: "wine" },
    ],
  },
  {
    id: "conf_ku_ke_wa",
    script: "katakana",
    characters: ["ク", "ケ", "ワ"],
    label: "ク vs ケ vs ワ",
    distinguishingRule: "ワ has a vertical left leg; ク leans sharply right from a single top-left slash; ケ extends the top bar to the left with a crossing stem.",
    strokeTip: "Inspect the left side: straight post (ワ), angled hook (ク), or overhanging bar (ケ).",
    examples: [
      { char: "ク", word: "クラス", reading: "くらす", meaning: "class" },
      { char: "ケ", word: "ケーキ", reading: "けーき", meaning: "cake" },
      { char: "ワ", word: "ワット", reading: "わっと", meaning: "watt" },
    ],
  },
  {
    id: "conf_ma_mu",
    script: "katakana",
    characters: ["マ", "ム"],
    label: "マ vs ム",
    distinguishingRule: "マ (ma) opens downward like a sharp hook meeting a tiny diagonal tick; ム (mu) sits flat on a horizontal base line.",
    strokeTip: "Focus on whether the bottom edge is flat (ム) or a dangling point (マ).",
    examples: [
      { char: "マ", word: "マーク", reading: "まーく", meaning: "mark" },
      { char: "ム", word: "ゲーム", reading: "げーむ", meaning: "game" },
    ],
  },
];

// ---------------------------------------------------------------------------
// 50 Progressive Core Radicals & Visual Components
// ---------------------------------------------------------------------------

export const CORE_RADICALS: CoreRadical[] = [
  { id: "rad_01", rank: 1, kangxiNumber: 1, character: "一", variants: [], nameJa: "いち", nameEn: "one", meaning: "one; line; ground", strokeCount: 1, positionCategory: "independent", exampleKanji: ["二", "三", "上", "下"], mnemonicHint: "Single horizontal bar—also marks top/bottom boundaries." },
  { id: "rad_02", rank: 2, kangxiNumber: 9, character: "人", variants: ["亻", "𠆢"], nameJa: "にんべん", nameEn: "person", meaning: "person; human", strokeCount: 2, positionCategory: "hen", exampleKanji: ["休", "体", "作", "会"], mnemonicHint: "Standing person form 亻 appears on the left of action/people kanji." },
  { id: "rad_03", rank: 3, kangxiNumber: 30, character: "口", variants: [], nameJa: "くち・くちへん", nameEn: "mouth", meaning: "mouth; opening; speech", strokeCount: 3, positionCategory: "hen", exampleKanji: ["吃", "味", "問", "名"], mnemonicHint: "Square box representing a mouth, voice, or small enclosure." },
  { id: "rad_04", rank: 4, kangxiNumber: 72, character: "日", variants: [], nameJa: "にち・ひへん", nameEn: "sun", meaning: "sun; day; time", strokeCount: 4, positionCategory: "hen", exampleKanji: ["明", "時", "曜", "晴"], mnemonicHint: "Window frame of the sun; signals time, weather, or light." },
  { id: "rad_05", rank: 5, kangxiNumber: 74, character: "月", variants: [], nameJa: "つき・にくづき", nameEn: "moon / flesh", meaning: "moon; month; body part", strokeCount: 4, positionCategory: "hen", exampleKanji: ["朝", "期", "肉", "腕"], mnemonicHint: "Signals calendar/moon concepts or anatomy (flesh radical 肉)." },
  { id: "rad_06", rank: 6, kangxiNumber: 75, character: "木", variants: [], nameJa: "き・きへん", nameEn: "tree", meaning: "tree; wood; plant", strokeCount: 4, positionCategory: "hen", exampleKanji: ["林", "森", "校", "机"], mnemonicHint: "Branching tree silhouette; marks wood, trees, and furniture." },
  { id: "rad_07", rank: 7, kangxiNumber: 85, character: "水", variants: ["氵"], nameJa: "さんずい", nameEn: "water", meaning: "water; liquid; flow", strokeCount: 3, positionCategory: "hen", exampleKanji: ["海", "池", "泳", "洗"], mnemonicHint: "Three water drops 氵 on the left mark liquids, rivers, and washing." },
  { id: "rad_08", rank: 8, kangxiNumber: 86, character: "火", variants: ["灬"], nameJa: "ひ・れっか", nameEn: "fire", meaning: "fire; heat; flame", strokeCount: 4, positionCategory: "ashi", exampleKanji: ["灯", "焼", "熱", "点"], mnemonicHint: "Four dots 灬 underneath resemble flickering embers." },
  { id: "rad_09", rank: 9, kangxiNumber: 32, character: "土", variants: [], nameJa: "つち・つちへん", nameEn: "earth", meaning: "earth; soil; ground", strokeCount: 3, positionCategory: "hen", exampleKanji: ["地", "場", "坂", "壁"], mnemonicHint: "Cross planted in the ground; signals land, places, and masonry." },
  { id: "rad_10", rank: 10, kangxiNumber: 46, character: "山", variants: [], nameJa: "やま・やまへん", nameEn: "mountain", meaning: "mountain; peak", strokeCount: 3, positionCategory: "hen", exampleKanji: ["岩", "島", "岸", "峰"], mnemonicHint: "Three peaks standing on a base line." },
  { id: "rad_11", rank: 11, kangxiNumber: 47, character: "川", variants: ["巛"], nameJa: "かわ", nameEn: "river", meaning: "river; stream", strokeCount: 3, positionCategory: "independent", exampleKanji: ["州", "順", "訓", "巡"], mnemonicHint: "Three flowing vertical channels." },
  { id: "rad_12", rank: 12, kangxiNumber: 167, character: "金", variants: ["釒"], nameJa: "かねへん", nameEn: "metal / gold", meaning: "metal; gold; money", strokeCount: 8, positionCategory: "hen", exampleKanji: ["銀", "鉄", "鏡", "鐘"], mnemonicHint: "Marks metals, tools, coins, and bells." },
  { id: "rad_13", rank: 13, kangxiNumber: 64, character: "手", variants: ["扌"], nameJa: "てへん", nameEn: "hand", meaning: "hand; manual action", strokeCount: 3, positionCategory: "hen", exampleKanji: ["持", "押", "打", "投"], mnemonicHint: "Left-side 扌 almost always signals a physical action done by hand." },
  { id: "rad_14", rank: 14, kangxiNumber: 61, character: "心", variants: ["忄", "⺗"], nameJa: "こころ・りっしんべん", nameEn: "heart", meaning: "heart; mind; emotion", strokeCount: 3, positionCategory: "hen", exampleKanji: ["思", "忘", "情", "怖"], mnemonicHint: "Both 心 (bottom) and 忄 (left) signal feelings, thoughts, or states of mind." },
  { id: "rad_15", rank: 15, kangxiNumber: 38, character: "女", variants: [], nameJa: "おんなへん", nameEn: "woman", meaning: "woman; female; kinship", strokeCount: 3, positionCategory: "hen", exampleKanji: ["姉", "妹", "始", "好"], mnemonicHint: "Appears in family terms and several traditional descriptive kanji." },
  { id: "rad_16", rank: 16, kangxiNumber: 39, character: "子", variants: [], nameJa: "こ・こへん", nameEn: "child", meaning: "child; small; seed", strokeCount: 3, positionCategory: "hen", exampleKanji: ["学", "字", "季", "存"], mnemonicHint: "Child under a roof 字 = written character; child learning 学 = study." },
  { id: "rad_17", rank: 17, kangxiNumber: 109, character: "目", variants: [], nameJa: "め・めへん", nameEn: "eye", meaning: "eye; sight; look", strokeCount: 5, positionCategory: "hen", exampleKanji: ["見", "眠", "看", "眉"], mnemonicHint: "Two inner bars distinguish 目 (eye) from 日 (sun)." },
  { id: "rad_18", rank: 18, kangxiNumber: 128, character: "耳", variants: [], nameJa: "みみ・みみへん", nameEn: "ear", meaning: "ear; listen; gather", strokeCount: 6, positionCategory: "hen", exampleKanji: ["聞", "職", "取", "聴"], mnemonicHint: "Side view of an ear inside door frame 聞 = hear/ask." },
  { id: "rad_19", rank: 19, kangxiNumber: 157, character: "足", variants: ["𧾷"], nameJa: "あしへん", nameEn: "foot", meaning: "foot; leg; movement", strokeCount: 7, positionCategory: "hen", exampleKanji: ["走", "路", "踊", "踏"], mnemonicHint: "Appears in roads, stepping, running, and dancing." },
  { id: "rad_20", rank: 20, kangxiNumber: 149, character: "言", variants: ["訁"], nameJa: "ごんべん", nameEn: "speech", meaning: "word; speak; say", strokeCount: 7, positionCategory: "hen", exampleKanji: ["語", "話", "読", "記"], mnemonicHint: "One of the highest-frequency JLPT radicals; marks language and communication." },
  { id: "rad_21", rank: 21, kangxiNumber: 140, character: "艹", variants: ["艸"], nameJa: "くさかんむり", nameEn: "grass", meaning: "grass; plant; flower", strokeCount: 3, positionCategory: "kanmuri", exampleKanji: ["花", "茶", "草", "薬"], mnemonicHint: "Top crown of two sprouts on a bar; signals flora, tea, or medicine." },
  { id: "rad_22", rank: 22, kangxiNumber: 118, character: "竹", variants: ["⺮"], nameJa: "たけかんむり", nameEn: "bamboo", meaning: "bamboo; tool; writing", strokeCount: 6, positionCategory: "kanmuri", exampleKanji: ["笑", "筆", "箱", "答"], mnemonicHint: "Top pair of leaves; signals baskets, pens, and counting instruments." },
  { id: "rad_23", rank: 23, kangxiNumber: 173, character: "雨", variants: ["⻗"], nameJa: "あめかんむり", nameEn: "rain", meaning: "rain; weather; sky", strokeCount: 8, positionCategory: "kanmuri", exampleKanji: ["雪", "雲", "電", "霧"], mnemonicHint: "Four raindrops under a cloud cover; reliably marks weather phenomena." },
  { id: "rad_24", rank: 24, kangxiNumber: 40, character: "宀", variants: [], nameJa: "うかんむり", nameEn: "roof", meaning: "roof; house; shelter", strokeCount: 3, positionCategory: "kanmuri", exampleKanji: ["家", "安", "室", "宿"], mnemonicHint: "Gabled roof covering everything beneath it; marks rooms, homes, and safety." },
  { id: "rad_25", rank: 25, kangxiNumber: 116, character: "穴", variants: [], nameJa: "あなかんむり", nameEn: "cave", meaning: "hole; cave; space", strokeCount: 5, positionCategory: "kanmuri", exampleKanji: ["空", "窓", "究", "突"], mnemonicHint: "Roof 宀 plus legs 八 = opening or cave." },
  { id: "rad_26", rank: 26, kangxiNumber: 162, character: "辶", variants: ["辵"], nameJa: "しんにょう", nameEn: "walk / road", meaning: "walk; movement; path", strokeCount: 3, positionCategory: "nyo", exampleKanji: ["道", "近", "遠", "週"], mnemonicHint: "Wrapping bottom-left swoop; drawn LAST in KanjiVG stroke order." },
  { id: "rad_27", rank: 27, kangxiNumber: 60, character: "彳", variants: [], nameJa: "ぎょうにんべん", nameEn: "step", meaning: "step; street; go", strokeCount: 3, positionCategory: "hen", exampleKanji: ["行", "待", "後", "復"], mnemonicHint: "Left half of 行 (go); signals movement, waiting, or returning." },
  { id: "rad_28", rank: 28, kangxiNumber: 18, character: "刀", variants: ["刂"], nameJa: "りっとう", nameEn: "knife / blade", meaning: "blade; cut; divide", strokeCount: 2, positionCategory: "tsukuri", exampleKanji: ["切", "分", "別", "利"], mnemonicHint: "Standing twin-stroke blade 刂 appears on the right side." },
  { id: "rad_29", rank: 29, kangxiNumber: 19, character: "力", variants: [], nameJa: "ちから", nameEn: "power", meaning: "strength; effort; energy", strokeCount: 2, positionCategory: "tsukuri", exampleKanji: ["動", "働", "勉", "強"], mnemonicHint: "Marks labor, effort, or mechanical force." },
  { id: "rad_30", rank: 30, kangxiNumber: 120, character: "糸", variants: ["糹"], nameJa: "いとへん", nameEn: "thread", meaning: "thread; fiber; tie; color", strokeCount: 6, positionCategory: "hen", exampleKanji: ["紙", "絵", "終", "組"], mnemonicHint: "Signals textiles, ties, continuity, and classic color names." },
  { id: "rad_31", rank: 31, kangxiNumber: 184, character: "食", variants: ["飠"], nameJa: "しょくへん", nameEn: "eat / food", meaning: "food; eat; drink", strokeCount: 8, positionCategory: "hen", exampleKanji: ["飯", "飲", "館", "餅"], mnemonicHint: "Left-side 飠 signals meals, nourishment, and inns/halls." },
  { id: "rad_32", rank: 32, kangxiNumber: 154, character: "貝", variants: [], nameJa: "かいへん", nameEn: "shell / money", meaning: "shell; value; currency", strokeCount: 7, positionCategory: "hen", exampleKanji: ["買", "売", "貸", "費"], mnemonicHint: "Cowrie shells were ancient currency—signals buying, spending, and value." },
  { id: "rad_33", rank: 33, kangxiNumber: 159, character: "車", variants: [], nameJa: "くるまへん", nameEn: "vehicle", meaning: "cart; car; wheel", strokeCount: 7, positionCategory: "hen", exampleKanji: ["転", "軽", "輪", "輸"], mnemonicHint: "Top-down view of a wheeled cart; marks transport and rotation." },
  { id: "rad_34", rank: 34, kangxiNumber: 169, character: "門", variants: [], nameJa: "もんがまえ", nameEn: "gate", meaning: "gate; door; opening", strokeCount: 8, positionCategory: "kamae", exampleKanji: ["開", "閉", "間", "聞"], mnemonicHint: "Two swinging gate doors framing what lies inside." },
  { id: "rad_35", rank: 35, kangxiNumber: 31, character: "囗", variants: [], nameJa: "くにがまえ", nameEn: "enclosure", meaning: "border; enclosure; box", strokeCount: 3, positionCategory: "kamae", exampleKanji: ["国", "図", "回", "園"], mnemonicHint: "Larger outer box that completely surrounds an inner component." },
  { id: "rad_36", rank: 36, kangxiNumber: 53, character: "广", variants: [], nameJa: "まだれ", nameEn: "dotted cliff / shelter", meaning: "building; hall; shop", strokeCount: 3, positionCategory: "tare", exampleKanji: ["店", "広", "度", "庭"], mnemonicHint: "Like 厂 (cliff) with a dot roof—marks shops, halls, and gardens." },
  { id: "rad_37", rank: 37, kangxiNumber: 104, character: "疒", variants: [], nameJa: "やまいだれ", nameEn: "sickness", meaning: "illness; pain; bed", strokeCount: 5, positionCategory: "tare", exampleKanji: ["病", "痛", "疲", "症"], mnemonicHint: "Person resting beside a wall; reliably marks medical/physical states." },
  { id: "rad_38", rank: 38, kangxiNumber: 113, character: "示", variants: ["礻"], nameJa: "しめすへん", nameEn: "spirit / altar", meaning: "ritual; altar; fortune", strokeCount: 4, positionCategory: "hen", exampleKanji: ["神", "社", "祝", "礼"], mnemonicHint: "4 strokes (礻) vs 5 strokes in 衤 (clothes)—watch the tiny extra flick!" },
  { id: "rad_39", rank: 39, kangxiNumber: 145, character: "衣", variants: ["衤"], nameJa: "ころもへん", nameEn: "clothes", meaning: "clothing; garment", strokeCount: 5, positionCategory: "hen", exampleKanji: ["初", "被", "袖", "製"], mnemonicHint: "One extra short stroke on the right differentiates 衤 from 礻." },
  { id: "rad_40", rank: 40, kangxiNumber: 115, character: "禾", variants: [], nameJa: "のぎへん", nameEn: "grain", meaning: "grain; rice; harvest", strokeCount: 5, positionCategory: "hen", exampleKanji: ["秋", "私", "秒", "科"], mnemonicHint: "A tree 木 with a drooping grain head on top." },
  { id: "rad_41", rank: 41, kangxiNumber: 119, character: "米", variants: [], nameJa: "こめへん", nameEn: "rice", meaning: "rice; food; America (abbr.)", strokeCount: 6, positionCategory: "hen", exampleKanji: ["料", "精", "粉", "粒"], mnemonicHint: "Marks grain-based products, flour, and cooking." },
  { id: "rad_42", rank: 42, kangxiNumber: 196, character: "鳥", variants: [], nameJa: "とり", nameEn: "bird", meaning: "bird; fowl", strokeCount: 11, positionCategory: "tsukuri", exampleKanji: ["鳴", "鶏", "駅", "鳩"], mnemonicHint: "Often appears on the right in avian species names (note: 駅 uses 馬!)." },
  { id: "rad_43", rank: 43, kangxiNumber: 195, character: "魚", variants: [], nameJa: "うおへん", nameEn: "fish", meaning: "fish; seafood", strokeCount: 11, positionCategory: "hen", exampleKanji: ["鮮", "鮭", "鯛", "鯨"], mnemonicHint: "Appears on the left side of fish names and freshness concepts." },
  { id: "rad_44", rank: 44, kangxiNumber: 187, character: "馬", variants: [], nameJa: "うまへん", nameEn: "horse", meaning: "horse; transport", strokeCount: 10, positionCategory: "hen", exampleKanji: ["駅", "駐", "験", "騎"], mnemonicHint: "Classic clue for stations (駅), parking (駐), and testing (験)." },
  { id: "rad_45", rank: 45, kangxiNumber: 66, character: "攵", variants: ["攴"], nameJa: "のぶん", nameEn: "strike / action", meaning: "strike; cause; action", strokeCount: 4, positionCategory: "tsukuri", exampleKanji: ["教", "数", "政", "変"], mnemonicHint: "Right-side component signifying deliberate action or instruction." },
  { id: "rad_46", rank: 46, kangxiNumber: 170, character: "阝", variants: ["阜"], nameJa: "こざとへん", nameEn: "mound (left)", meaning: "hill; slope; wall; defense", strokeCount: 3, positionCategory: "hen", exampleKanji: ["院", "階", "降", "防"], mnemonicHint: "When on the LEFT, 阝 means mound/slope (阜)—contrast with right-side 阝 (village)." },
  { id: "rad_47", rank: 47, kangxiNumber: 163, character: "阝", variants: ["邑"], nameJa: "おおざと", nameEn: "village (right)", meaning: "town; district; area", strokeCount: 3, positionCategory: "tsukuri", exampleKanji: ["都", "部", "郵", "郡"], mnemonicHint: "When on the RIGHT, 阝 means village/district (邑)." },
  { id: "rad_48", rank: 48, kangxiNumber: 96, character: "王", variants: ["玉"], nameJa: "たまへん", nameEn: "jade / king", meaning: "jade; jewel; ruler", strokeCount: 4, positionCategory: "hen", exampleKanji: ["球", "理", "現", "環"], mnemonicHint: "As a left radical, 王 comes from 玉 (jade), indicating polish or structure." },
  { id: "rad_49", rank: 49, kangxiNumber: 112, character: "石", variants: [], nameJa: "いしへん", nameEn: "stone", meaning: "stone; rock; hard", strokeCount: 5, positionCategory: "hen", exampleKanji: ["研", "破", "確", "砂"], mnemonicHint: "A mouth/stone tucked beneath a cliff edge." },
  { id: "rad_50", rank: 50, kangxiNumber: 181, character: "頁", variants: [], nameJa: "おおがい", nameEn: "head / page", meaning: "head; face; page", strokeCount: 9, positionCategory: "tsukuri", exampleKanji: ["顔", "頭", "題", "願"], mnemonicHint: "Signals head, face, thoughts, or book pages." },
];

// ---------------------------------------------------------------------------
// 6 Foundations Thematic Units
// ---------------------------------------------------------------------------

export const FOUNDATIONS_UNITS: FoundationsUnit[] = [
  {
    id: "found_u01",
    courseId: "foundations",
    unitNumber: 1,
    slug: "hiragana-basics",
    title: "Hiragana Core Syllabary",
    titleJa: "ひらがな・基本",
    description: "Master all 46 basic hiragana characters, stroke direction, and confusable shapes (め/ぬ, わ/れ/ね, は/ほ, さ/き, る/ろ).",
    focusTags: ["hiragana", "stroke-order", "recognition"],
    estimatedMinutes: 90,
    lessons: [
      {
        id: "found_u01_l01",
        lessonNumber: 1,
        slug: "vowels-and-k-s-rows",
        title: "Vowels, K-row & S-row (あ–そ)",
        lessonType: "kana",
        summary: "Learn the first 15 hiragana characters and practice clean stroke proportions.",
        estimatedMinutes: 25,
        objectives: [
          { code: "F1.1", statement: "Recognize and type あ–そ without romaji cues.", skillDomain: "kana" },
          { code: "F1.2", statement: "Distinguish さ vs き by crossbar count.", skillDomain: "kana" },
        ],
      },
      {
        id: "found_u01_l02",
        lessonNumber: 2,
        slug: "t-n-h-rows",
        title: "T-row, N-row & H-row (た–ほ)",
        lessonType: "kana",
        summary: "Learn 15 characters including historical particle spellings は and へ.",
        estimatedMinutes: 25,
        objectives: [
          { code: "F1.3", statement: "Recognize た–ほ and identify は/へ as grammar particles.", skillDomain: "orthography" },
          { code: "F1.4", statement: "Distinguish は vs ほ reliably.", skillDomain: "kana" },
        ],
      },
      {
        id: "found_u01_l03",
        lessonNumber: 3,
        slug: "m-y-r-w-n-rows",
        title: "M, Y, R, W Rows & Moraic ん (ま–ん)",
        lessonType: "kana",
        summary: "Complete the 46 basic hiragana with looping contrasts (め/ぬ, わ/れ/ね, る/ろ) and を.",
        estimatedMinutes: 25,
        objectives: [
          { code: "F1.5", statement: "Read and type all 46 basic hiragana characters accurately.", skillDomain: "kana" },
        ],
      },
      {
        id: "found_u01_l04",
        lessonNumber: 4,
        slug: "basic-hiragana-check",
        title: "Hiragana Shape & Typing Drill",
        lessonType: "practice",
        summary: "Focused confusion-pair practice across basic hiragana words.",
        estimatedMinutes: 15,
        objectives: [
          { code: "F1.6", statement: "Score 90%+ on basic hiragana recognition and typing.", skillDomain: "kana" },
        ],
      },
    ],
    validationStatus: "draft_original",
  },
  {
    id: "found_u02",
    courseId: "foundations",
    unitNumber: 2,
    slug: "hiragana-combinations",
    title: "Voiced Sounds, Yōon & Mora Rules",
    titleJa: "濁音・拗音・促音",
    description: "Build fluency with dakuten (20), handakuten (5), yōon digraphs (33), small っ, and long-vowel spelling rules.",
    focusTags: ["dakuten", "handakuten", "yoon", "sokuon"],
    estimatedMinutes: 75,
    lessons: [
      {
        id: "found_u02_l01",
        lessonNumber: 1,
        slug: "dakuten-and-handakuten",
        title: "Dakuten & Handakuten (が–ぽ)",
        lessonType: "kana",
        summary: "Contrast unvoiced, voiced, and p-row characters including じ/ぢ and ず/づ rules.",
        estimatedMinutes: 25,
        objectives: [
          { code: "F2.1", statement: "Distinguish は/ば/ぱ and similar voicing triplets without errors.", skillDomain: "kana" },
        ],
      },
      {
        id: "found_u02_l02",
        lessonNumber: 2,
        slug: "yoon-and-small-tsu",
        title: "Yōon Digraphs & Small っ",
        lessonType: "kana",
        summary: "Master all 33 yōon combinations and full-size vs small kana contrasts (びよういん vs びょういん).",
        estimatedMinutes: 25,
        objectives: [
          { code: "F2.2", statement: "Count morae accurately in words with っ, ん, and yōon.", skillDomain: "orthography" },
        ],
      },
      {
        id: "found_u02_l03",
        lessonNumber: 3,
        slug: "long-vowels-and-particles",
        title: "Long Vowels & Particle Spelling",
        lessonType: "practice",
        summary: "Practice えい/おう long-vowel spelling, native exceptions (おおきい, とおい), and は/へ/を.",
        estimatedMinutes: 25,
        objectives: [
          { code: "F2.3", statement: "Spell long-vowel words and particles with full accuracy.", skillDomain: "orthography" },
        ],
      },
    ],
    validationStatus: "draft_original",
  },
  {
    id: "found_u03",
    courseId: "foundations",
    unitNumber: 3,
    slug: "katakana-basics",
    title: "Katakana Core Syllabary",
    titleJa: "カタカナ・基本",
    description: "Learn all 46 basic katakana characters and solve the classic look-alike sets (シ/ツ, ソ/ン, ウ/ワ, ク/ケ/ワ, マ/ム).",
    focusTags: ["katakana", "confusables"],
    estimatedMinutes: 90,
    lessons: [
      {
        id: "found_u03_l01",
        lessonNumber: 1,
        slug: "katakana-a-to-so",
        title: "Katakana ア–ソ",
        lessonType: "kana",
        summary: "Introduce angular katakana proportions and distinguish ウ/ワ and ク/ケ.",
        estimatedMinutes: 25,
        objectives: [
          { code: "F3.1", statement: "Read and type ア–ソ with stroke direction awareness.", skillDomain: "kana" },
        ],
      },
      {
        id: "found_u03_l02",
        lessonNumber: 2,
        slug: "katakana-ta-to-ho",
        title: "Katakana タ–ホ",
        lessonType: "kana",
        summary: "Master the middle rows with special focus on シ/ツ and ソ/ン stroke alignment.",
        estimatedMinutes: 25,
        objectives: [
          { code: "F3.2", statement: "Reliably distinguish シ vs ツ and ソ vs ン inside words.", skillDomain: "kana" },
        ],
      },
      {
        id: "found_u03_l03",
        lessonNumber: 3,
        slug: "katakana-ma-to-n",
        title: "Katakana マ–ン",
        lessonType: "kana",
        summary: "Complete basic katakana including マ/ム and ル/レ contrasts.",
        estimatedMinutes: 25,
        objectives: [
          { code: "F3.3", statement: "Read and type all 46 basic katakana characters.", skillDomain: "kana" },
        ],
      },
      {
        id: "found_u03_l04",
        lessonNumber: 4,
        slug: "katakana-confusables-drill",
        title: "Katakana Look-Alike Drill",
        lessonType: "practice",
        summary: "Targeted drills mixing シ/ツ/ソ/ン and ウ/ク/ケ/ワ inside real loanwords.",
        estimatedMinutes: 15,
        objectives: [
          { code: "F3.4", statement: "Score 90%+ on katakana confusable pairs.", skillDomain: "kana" },
        ],
      },
    ],
    validationStatus: "draft_original",
  },
  {
    id: "found_u04",
    courseId: "foundations",
    unitNumber: 4,
    slug: "katakana-loanwords",
    title: "Katakana Extended Sounds & Loanwords",
    titleJa: "外来語・長音記号",
    description: "Decode everyday katakana vocabulary using dakuten, handakuten, yōon, ッ, ー, and extended foreign kana (ファ, ティ, トゥ, ドゥ, ウィ, シェ, ヴァ).",
    focusTags: ["katakana", "loanwords", "extended-kana"],
    estimatedMinutes: 65,
    lessons: [
      {
        id: "found_u04_l01",
        lessonNumber: 1,
        slug: "katakana-voiced-and-choonpu",
        title: "Voiced Katakana, Small ッ & ー",
        lessonType: "kana",
        summary: "Practice long vowels with chōonpu (ー) and geminate consonants (ッ) in loanwords.",
        estimatedMinutes: 20,
        objectives: [
          { code: "F4.1", statement: "Distinguish short vs ー long vowels in katakana words.", skillDomain: "orthography" },
        ],
      },
      {
        id: "found_u04_l02",
        lessonNumber: 2,
        slug: "extended-foreign-sounds",
        title: "Extended Foreign Kana (ファ–ヴォ)",
        lessonType: "kana",
        summary: "Learn all 19 extended combinations including ティ/ディ/トゥ/ドゥ, ウィ/ウェ/ウォ, チェ/シェ/ジェ, and ヴァ–ヴォ.",
        estimatedMinutes: 25,
        objectives: [
          { code: "F4.2", statement: "Decode modern foreign loanwords containing extended katakana.", skillDomain: "kana" },
        ],
      },
      {
        id: "found_u04_l03",
        lessonNumber: 3,
        slug: "loanword-reading-lab",
        title: "Everyday Loanword Reading Practice",
        lessonType: "practice",
        summary: "Read menus, signage, and tech terms written completely in katakana.",
        estimatedMinutes: 20,
        objectives: [
          { code: "F4.3", statement: "Map 30 common katakana words to their meanings accurately.", skillDomain: "vocabulary" },
        ],
      },
    ],
    validationStatus: "draft_original",
  },
  {
    id: "found_u05",
    courseId: "foundations",
    unitNumber: 5,
    slug: "core-radicals-and-structure",
    title: "50 Core Radicals & Kanji Building Blocks",
    titleJa: "部首と漢字の構造",
    description: "Understand how kanji are built from semantic radicals, visual components, and positions (hen, tsukuri, kanmuri, ashi, kamae, tare, nyō).",
    focusTags: ["radicals", "components", "kanji-literacy"],
    estimatedMinutes: 85,
    lessons: [
      {
        id: "found_u05_l01",
        lessonNumber: 1,
        slug: "nature-and-elements-radicals",
        title: "Nature & Element Radicals (1–12)",
        lessonType: "radical",
        summary: "Learn 一, 人/亻, 口, 日, 月, 木, 水/氵, 火/灬, 土, 山, 川, and 金.",
        estimatedMinutes: 25,
        objectives: [
          { code: "F5.1", statement: "Identify the semantic clue of the first 12 core radicals inside unfamiliar kanji.", skillDomain: "radical" },
        ],
      },
      {
        id: "found_u05_l02",
        lessonNumber: 2,
        slug: "human-and-action-radicals",
        title: "People, Body & Action Radicals (13–25)",
        lessonType: "radical",
        summary: "Learn 手/扌, 心/忄, 女, 子, 目, 耳, 足, 言, 艹, 竹, 雨, 宀, and 穴.",
        estimatedMinutes: 30,
        objectives: [
          { code: "F5.2", statement: "Recognize radical position categories (hen, kanmuri, ashi).", skillDomain: "radical" },
        ],
      },
      {
        id: "found_u05_l03",
        lessonNumber: 3,
        slug: "motion-enclosure-society-radicals",
        title: "Motion, Enclosure & Society Radicals (26–50)",
        lessonType: "radical",
        summary: "Master 辶, 門, 囗, 广, 疒, 礻 vs 衤, left vs right 阝, and 18 more high-frequency components.",
        estimatedMinutes: 30,
        objectives: [
          { code: "F5.3", statement: "Distinguish visual components from formal dictionary radicals (e.g., 礻 vs 衤, left vs right 阝).", skillDomain: "radical" },
        ],
      },
    ],
    validationStatus: "draft_original",
  },
  {
    id: "found_u06",
    courseId: "foundations",
    unitNumber: 6,
    slug: "foundations-readiness-exit",
    title: "Orthography Rules & Foundations Exit Check",
    titleJa: "基礎まとめ確認",
    description: "Review Hepburn vs Kunrei romanization, IME input habits, kana accuracy, and core radicals before beginning JLPT N5.",
    focusTags: ["checkpoint", "readiness", "romanization"],
    estimatedMinutes: 45,
    lessons: [
      {
        id: "found_u06_l01",
        lessonNumber: 1,
        slug: "ime-and-romanization-guide",
        title: "Hepburn vs Kunrei & Typing Accuracy",
        lessonType: "practice",
        summary: "Practice strict kana entry preserving small っ, long vowels, and voicing marks.",
        estimatedMinutes: 20,
        objectives: [
          { code: "F6.1", statement: "Type full Japanese sentences using correct particle spelling and sokuon.", skillDomain: "orthography" },
        ],
      },
      {
        id: "found_u06_l02",
        lessonNumber: 2,
        slug: "foundations-exit-assessment",
        title: "Foundations Exit Checkpoint",
        lessonType: "checkpoint",
        summary: "Comprehensive text-only check covering hiragana, katakana, confusables, mora rules, and 50 core radicals.",
        estimatedMinutes: 25,
        objectives: [
          { code: "F6.2", statement: "Confirm readiness to transition smoothly into JLPT N5.", skillDomain: "kana" },
        ],
      },
    ],
    validationStatus: "draft_original",
  },
];

export const ALL_FOUNDATIONS_KANA: CurriculumKanaEntry[] = [
  ...HIRAGANA_ENTRIES,
  ...KATAKANA_ENTRIES,
];
