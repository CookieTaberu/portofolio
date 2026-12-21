/**
 * Strict Japanese & English Answer Grading Engine.
 *
 * - Normalizes Unicode NFC, fullwidth ASCII/punctuation, and whitespace.
 * - Preserves small kana (っ/ゃ/ゅ/ょ/ぁ/ぃ/ぅ/ぇ/ぉ), dakuten (゛), handakuten (゜),
 *   and long vowels (ー, おう, えい, etc.).
 * - Converts katakana↔hiragana ONLY when `allowKanaScriptSwap` is explicitly `true`
 *   (default `false` so kana drills remain strict).
 * - Produces actionable mismatch hints for Japanese orthographic errors.
 */

export interface GradeOptions {
  /** Allow katakana ↔ hiragana equivalence. Default: false (strict for kana drills). */
  allowKanaScriptSwap?: boolean;
  /** Ignore leading/trailing Japanese or ASCII punctuation like 。、.!? Default: true. */
  ignoreEdgePunctuation?: boolean;
  /** Case-insensitive comparison for English/romaji answers. Default: true. */
  caseInsensitive?: boolean;
  /** Allow minor 1-character typo on long English answers (>= 6 chars). Default: false. */
  allowMinorEnglishTypo?: boolean;
  /** Optional custom feedback label. */
  mode?: 'japanese' | 'english' | 'auto';
}

export interface GradeResult {
  isCorrect: boolean;
  /** Normalized score in [0, 1]. */
  score: number;
  feedback: string;
  mismatchHint?: string;
  normalizedUserAnswer: string;
  matchedAccepted?: string;
}

const FULLWIDTH_OFFSET = 0xfee0;

const SMALL_TO_LARGE_KANA: Record<string, string> = {
  ぁ: 'あ', ぃ: 'い', ぅ: 'う', ぇ: 'え', ぉ: 'お',
  っ: 'つ', ゃ: 'や', ゅ: 'ゆ', ょ: 'よ', ゎ: 'わ',
  ァ: 'ア', ィ: 'イ', ゥ: 'ウ', ェ: 'エ', ォ: 'オ',
  ッ: 'ツ', ャ: 'ヤ', ュ: 'ユ', ョ: 'ヨ', ヮ: 'ワ',
};

const DAKUTEN_BASE: Record<string, string> = {
  が: 'か', ぎ: 'き', ぐ: 'く', げ: 'け', ご: 'こ',
  ざ: 'さ', じ: 'し', ず: 'す', ぜ: 'せ', ぞ: 'そ',
  だ: 'た', ぢ: 'ち', づ: 'つ', で: 'て', ど: 'と',
  ば: 'は', び: 'ひ', ぶ: 'ふ', べ: 'へ', ぼ: 'ほ',
  ゔ: 'う',
  ガ: 'カ', ギ: 'キ', グ: 'ク', ゲ: 'ケ', ゴ: 'コ',
  ザ: 'サ', ジ: 'シ', ズ: 'ス', ゼ: 'セ', ゾ: 'ソ',
  ダ: 'タ', ヂ: 'チ', ヅ: 'ツ', デ: 'テ', ド: 'ト',
  バ: 'ハ', ビ: 'ヒ', ブ: 'フ', ベ: 'ヘ', ボ: 'ホ',
  ヴ: 'ウ',
};

const HANDAKUTEN_BASE: Record<string, string> = {
  ぱ: 'は', ぴ: 'ひ', ぷ: 'ふ', ぺ: 'へ', ぽ: 'ほ',
  パ: 'ハ', ピ: 'ヒ', プ: 'フ', ペ: 'ヘ', ポ: 'ホ',
};

const VOICING_TO_BASE: Record<string, string> = {
  ...DAKUTEN_BASE,
  ...HANDAKUTEN_BASE,
};

const EDGE_PUNCT_REGEX = /^[\s。、．，,.!！?？「」『』()（）\[\]]+|[\s。、．，,.!！?？「」『』()（）\[\]]+$/g;

/** Convert katakana characters (U+30A1–U+30F6) to hiragana. */
export function katakanaToHiragana(input: string): string {
  let out = '';
  for (const ch of input) {
    const code = ch.charCodeAt(0);
    if (code >= 0x30a1 && code <= 0x30f6) {
      out += String.fromCharCode(code - 0x60);
    } else {
      out += ch;
    }
  }
  return out;
}

/** Convert hiragana characters (U+3041–U+3096) to katakana. */
export function hiraganaToKatakana(input: string): string {
  let out = '';
  for (const ch of input) {
    const code = ch.charCodeAt(0);
    if (code >= 0x3041 && code <= 0x3096) {
      out += String.fromCharCode(code + 0x60);
    } else {
      out += ch;
    }
  }
  return out;
}

/** Convert fullwidth ASCII (！–～) and fullwidth punctuation/space to standard halfwidth forms. */
export function normalizeFullwidth(input: string): string {
  let out = '';
  for (const ch of input) {
    const code = ch.charCodeAt(0);
    if (code === 0x3000) {
      out += ' ';
    } else if (code >= 0xff01 && code <= 0xff5e) {
      out += String.fromCharCode(code - FULLWIDTH_OFFSET);
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Normalize an answer string while strictly preserving kana distinctions
 * (small kana, dakuten, handakuten, long vowels) unless explicitly relaxed.
 */
export function normalizeAnswer(input: string, opts: GradeOptions = {}): string {
  let value = input.normalize('NFC');
  value = normalizeFullwidth(value);
  value = value.replace(/\s+/g, ' ').trim();

  if (opts.ignoreEdgePunctuation !== false) {
    value = value.replace(EDGE_PUNCT_REGEX, '').trim();
  }
  if (opts.caseInsensitive !== false) {
    value = value.toLowerCase();
  }
  if (opts.allowKanaScriptSwap) {
    value = katakanaToHiragana(value);
  }
  return value;
}

function containsJapanese(text: string): boolean {
  return /[\u3040-\u30ff\u4e00-\u9faf]/.test(text);
}

function stripLongVowels(text: string): string {
  // Collapse prolonged sound mark ー and consecutive identical vowels.
  const noCho = text.replace(/ー/g, '');
  return noCho.replace(/([あいうえおアイウエオ])\1+/g, '$1');
}

function normalizeLongVowelReadings(text: string): string {
  // Normalize common long-vowel pairs only for diagnostic hints (never used to mark correct!).
  return text
    .replace(/ー/g, '')
    .replace(/おう/g, 'お')
    .replace(/おお/g, 'お')
    .replace(/えい/g, 'え')
    .replace(/ええ/g, 'え')
    .replace(/うう/g, 'う')
    .replace(/ああ/g, 'あ')
    .replace(/いい/g, 'い')
    .replace(/オウ/g, 'オ')
    .replace(/オオ/g, 'オ')
    .replace(/エイ/g, 'エ')
    .replace(/エエ/g, 'エ')
    .replace(/ウウ/g, 'ウ')
    .replace(/アア/g, 'ア')
    .replace(/イイ/g, 'イ');
}

function mapChars(text: string, table: Record<string, string>): string {
  let out = '';
  for (const ch of text) {
    out += table[ch] ?? ch;
  }
  return out;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

function detectJapaneseMismatchHint(user: string, expected: string): string | undefined {
  // 1. Katakana vs Hiragana script mismatch
  if (katakanaToHiragana(user) === katakanaToHiragana(expected) && user !== expected) {
    return 'Check kana script (hiragana vs. katakana).';
  }

  // 2. Small kana (っ/ッ vs つ/ツ, ゃ/ゅ/ょ vs や/ゆ/よ)
  const uLarge = mapChars(user, SMALL_TO_LARGE_KANA);
  const eLarge = mapChars(expected, SMALL_TO_LARGE_KANA);
  if (uLarge === eLarge && user !== expected) {
    const involvesSokuon = /[っつッツ]/.test(user) || /[っつッツ]/.test(expected);
    if (involvesSokuon) {
      return 'Check small っ / ッ (double consonant).';
    }
    return 'Check small kana size (ゃ/ゅ/ょ/ぁ/ぃ/ぅ/ぇ/ぉ).';
  }

  // 3. Handakuten (゜) vs base/dakuten
  const uHira = katakanaToHiragana(user);
  const eHira = katakanaToHiragana(expected);
  const handaMatch = mapChars(uHira, HANDAKUTEN_BASE) === mapChars(eHira, HANDAKUTEN_BASE);
  if (handaMatch && uHira !== eHira) {
    return 'Check handakuten mark (゜) — e.g. ぱ vs. は.';
  }

  // 4. Dakuten (゛) / voicing vs handakuten/unvoiced
  if (mapChars(user, VOICING_TO_BASE) === mapChars(expected, VOICING_TO_BASE) && user !== expected) {
    const involvesHandakuten = /[ぱぴぷぺぽパピプペポ]/.test(user) || /[ぱぴぷぺぽパピプペポ]/.test(expected);
    if (involvesHandakuten) {
      return 'Check dakuten (゛) vs. handakuten (゜) — e.g. ば vs. ぱ.';
    }
    return 'Check dakuten / voicing mark (゛) — e.g. が vs. か, だ vs. た.';
  }

  // 5. Long vowel mark / vowel lengthening
  if (
    stripLongVowels(user) === stripLongVowels(expected) ||
    normalizeLongVowelReadings(user) === normalizeLongVowelReadings(expected)
  ) {
    return 'Check long vowel (ー / repeated vowel such as おう, えい).';
  }

  // 6. Missing or extra small っ (sokuon)
  if (user.replace(/[っッ]/g, '') === expected.replace(/[っッ]/g, '') && user !== expected) {
    return 'Check small っ / double consonant.';
  }

  // 7. Close edit with mixed kana error
  if (user.length === expected.length) {
    for (let i = 0; i < user.length; i++) {
      if (user[i] !== expected[i]) {
        if ((SMALL_TO_LARGE_KANA[user[i]] ?? user[i]) === (SMALL_TO_LARGE_KANA[expected[i]] ?? expected[i])) {
          return /[っつッツ]/.test(user[i] + expected[i])
            ? 'Check small っ / double consonant.'
            : 'Check small kana (ゃ/ゅ/ょ).';
        }
        if ((VOICING_TO_BASE[user[i]] ?? user[i]) === (VOICING_TO_BASE[expected[i]] ?? expected[i])) {
          return /[ぱぴぷぺぽパピプペポ]/.test(user[i] + expected[i])
            ? 'Check handakuten mark (゜).'
            : 'Check dakuten / voicing mark (゛).';
        }
      }
    }
  }

  // 8. Whitespace difference inside Japanese string
  if (user.replace(/\s+/g, '') === expected.replace(/\s+/g, '') && user !== expected) {
    return 'Check extra spaces inside the Japanese answer.';
  }

  return undefined;
}

/**
 * Grade a Japanese answer strictly against one or more accepted Japanese strings.
 */
export function gradeJapaneseAnswer(
  userInput: string,
  accepted: string | readonly string[],
  opts: GradeOptions = {}
): GradeResult {
  const acceptedList = Array.isArray(accepted) ? accepted : [accepted];
  const strictOpts: GradeOptions = {
    allowKanaScriptSwap: false,
    ignoreEdgePunctuation: true,
    caseInsensitive: false,
    ...opts,
  };
  const normalizedUser = normalizeAnswer(userInput, strictOpts);

  if (!normalizedUser) {
    return {
      isCorrect: false,
      score: 0,
      feedback: 'Please enter an answer.',
      normalizedUserAnswer: normalizedUser,
    };
  }

  for (const candidate of acceptedList) {
    const normalizedAccepted = normalizeAnswer(candidate, strictOpts);
    if (normalizedUser === normalizedAccepted) {
      return {
        isCorrect: true,
        score: 1,
        feedback: 'Correct.',
        normalizedUserAnswer: normalizedUser,
        matchedAccepted: candidate,
      };
    }
  }

  // Check diagnostic mismatch hints against each accepted answer.
  let bestHint: string | undefined;
  for (const candidate of acceptedList) {
    const normalizedAccepted = normalizeAnswer(candidate, strictOpts);
    const hint = detectJapaneseMismatchHint(normalizedUser, normalizedAccepted);
    if (hint) {
      bestHint = hint;
      break;
    }
  }

  const primary = acceptedList[0] ?? '';
  return {
    isCorrect: false,
    score: 0,
    feedback: bestHint
      ? `Not quite — expected "${primary}". ${bestHint}`
      : `Incorrect — expected "${primary}".`,
    mismatchHint: bestHint,
    normalizedUserAnswer: normalizedUser,
  };
}

/**
 * Grade an English / Latin-script meaning answer against one or more accepted answers.
 */
export function gradeEnglishAnswer(
  userInput: string,
  accepted: string | readonly string[],
  opts: GradeOptions = {}
): GradeResult {
  const acceptedList = Array.isArray(accepted) ? accepted : [accepted];
  const enOpts: GradeOptions = {
    allowKanaScriptSwap: false,
    ignoreEdgePunctuation: true,
    caseInsensitive: true,
    ...opts,
  };
  const normalizedUser = normalizeAnswer(userInput, enOpts);

  if (!normalizedUser) {
    return {
      isCorrect: false,
      score: 0,
      feedback: 'Please enter an answer.',
      normalizedUserAnswer: normalizedUser,
    };
  }

  const stripToPrefix = (s: string) => s.replace(/^to\s+/, '').trim();

  for (const candidate of acceptedList) {
    const normAccepted = normalizeAnswer(candidate, enOpts);
    if (normalizedUser === normAccepted) {
      return {
        isCorrect: true,
        score: 1,
        feedback: 'Correct.',
        normalizedUserAnswer: normalizedUser,
        matchedAccepted: candidate,
      };
    }
    // Accept English verb answers with/without leading "to ".
    if (stripToPrefix(normalizedUser) === stripToPrefix(normAccepted)) {
      return {
        isCorrect: true,
        score: 1,
        feedback: 'Correct.',
        normalizedUserAnswer: normalizedUser,
        matchedAccepted: candidate,
      };
    }
  }

  // Optional minor typo tolerance for longer English answers.
  let closestDist = Infinity;
  let closestCandidate = acceptedList[0] ?? '';
  for (const candidate of acceptedList) {
    const normAccepted = normalizeAnswer(candidate, enOpts);
    const dist = levenshtein(normalizedUser, normAccepted);
    if (dist < closestDist) {
      closestDist = dist;
      closestCandidate = candidate;
    }
    if (opts.allowMinorEnglishTypo && normAccepted.length >= 6 && dist === 1) {
      return {
        isCorrect: true,
        score: 0.9,
        feedback: `Accepted (minor typo) — canonical spelling: "${candidate}".`,
        mismatchHint: 'Check spelling.',
        normalizedUserAnswer: normalizedUser,
        matchedAccepted: candidate,
      };
    }
  }

  const primary = acceptedList[0] ?? '';
  const typoHint =
    closestDist > 0 && closestDist <= 2 && closestCandidate.length >= 4
      ? 'Close! Check spelling.'
      : undefined;

  return {
    isCorrect: false,
    score: 0,
    feedback: typoHint
      ? `Not quite — expected "${primary}". ${typoHint}`
      : `Incorrect — expected "${primary}".`,
    mismatchHint: typoHint,
    normalizedUserAnswer: normalizedUser,
  };
}

/**
 * Convenience dispatcher that grades as Japanese if `mode === 'japanese'` or
 * if accepted answers contain Japanese characters.
 */
export function gradeAnswer(
  userInput: string,
  accepted: string | readonly string[],
  opts: GradeOptions = {}
): GradeResult {
  const acceptedList = Array.isArray(accepted) ? accepted : [accepted];
  const mode = opts.mode ?? 'auto';
  const useJapanese =
    mode === 'japanese' ||
    (mode === 'auto' && acceptedList.some((a) => containsJapanese(a)));

  return useJapanese
    ? gradeJapaneseAnswer(userInput, acceptedList, opts)
    : gradeEnglishAnswer(userInput, acceptedList, opts);
}
