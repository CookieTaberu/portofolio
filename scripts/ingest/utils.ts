import crypto from "node:crypto";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import type { VerbClass } from "../../src/lib/jp/db/types";

/** Stream-hash a file with SHA-256 without buffering the entire file in RAM. */
export async function sha256File(filePath: string): Promise<{ sha256: string; bytes: number }> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash("sha256");
    let bytes = 0;
    const stream = fs.createReadStream(filePath);
    stream.on("data", (chunk: string | Buffer) => {
      const buf = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
      bytes += buf.length;
      hash.update(buf);
    });
    stream.on("end", () => resolve({ sha256: hash.digest("hex"), bytes }));
    stream.on("error", reject);
  });
}

export function getGitCommit(repoDir: string): string | null {
  try {
    return execFileSync("git", ["-C", repoDir, "rev-parse", "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return null;
  }
}

/**
 * Safely decode XML predefined entities plus numeric character references.
 * Never resolves external entities.
 */
export function decodeXmlBasic(text: string): string {
  if (!text.includes("&")) return text;
  return text.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|amp|lt|gt|quot|apos);/g, (m, code: string) => {
    if (code === "amp") return "&";
    if (code === "lt") return "<";
    if (code === "gt") return ">";
    if (code === "quot") return '"';
    if (code === "apos") return "'";
    if (code.startsWith("#x")) return String.fromCodePoint(parseInt(code.slice(2), 16));
    if (code.startsWith("#")) return String.fromCodePoint(parseInt(code.slice(1), 10));
    return m;
  });
}

/**
 * Extract all `<!ENTITY key "value">` pairs from an inline XML DTD subset.
 * Pure string parsing — never resolves external entities or parameter entities.
 */
export function extractDtdEntities(dtdText: string): {
  entityToDesc: Map<string, string>;
  descToEntity: Map<string, string>;
} {
  const entityToDesc = new Map<string, string>();
  const descToEntity = new Map<string, string>();
  const re = /<!ENTITY\s+([A-Za-z0-9._-]+)\s+"([^"]+)"\s*>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(dtdText)) !== null) {
    const key = m[1];
    const desc = decodeXmlBasic(m[2]);
    entityToDesc.set(key, desc);
    if (!descToEntity.has(desc)) {
      descToEntity.set(desc, key);
    }
  }
  return { entityToDesc, descToEntity };
}

/** Extract the raw entity name from a JMdict tag body like `&v5u;`. */
export function extractEntityCode(raw: string): string {
  const trimmed = raw.trim();
  const m = /^&([A-Za-z0-9._-]+);$/.exec(trimmed);
  return m ? m[1] : decodeXmlBasic(trimmed);
}

/** Extract all occurrences of a simple `<tag>...</tag>` text body. */
export function extractAllTagText(block: string, tag: string): string[] {
  const results: string[] = [];
  const open = `<${tag}>`;
  const close = `</${tag}>`;
  let pos = 0;
  while (true) {
    const start = block.indexOf(open, pos);
    if (start === -1) break;
    const contentStart = start + open.length;
    const end = block.indexOf(close, contentStart);
    if (end === -1) break;
    results.push(block.slice(contentStart, end));
    pos = end + close.length;
  }
  return results;
}

/** Extract the first occurrence of `<tag>...</tag>` text body. */
export function extractFirstTagText(block: string, tag: string): string | null {
  const open = `<${tag}>`;
  const close = `</${tag}>`;
  const start = block.indexOf(open);
  if (start === -1) return null;
  const contentStart = start + open.length;
  const end = block.indexOf(close, contentStart);
  if (end === -1) return null;
  return block.slice(contentStart, end);
}

/** Derive platform VerbClass from JMdict POS entity codes. */
export function deriveVerbClass(posCodes: string[], headword: string): VerbClass | null {
  const set = new Set(posCodes);
  if (set.has("v1") || set.has("v1-s") || set.has("vz")) return "ichidan";
  if (set.has("v5k-s")) return "godan-iku";
  if (set.has("v5u") || set.has("v5u-s")) return "godan-u";
  if (set.has("v5k")) return "godan-ku";
  if (set.has("v5g")) return "godan-gu";
  if (set.has("v5s")) return "godan-su";
  if (set.has("v5t")) return "godan-tsu";
  if (set.has("v5n")) return "godan-nu";
  if (set.has("v5b")) return "godan-bu";
  if (set.has("v5m")) return "godan-mu";
  if (set.has("v5r") || set.has("v5r-i") || set.has("v5aru")) return "godan-ru";
  if (set.has("vk")) return "kuru";
  if (set.has("vs-i") || set.has("vs-s")) return "suru";
  if (set.has("vs") && headword.endsWith("する")) return "suru";
  if (set.has("cop")) return "copula";
  if (set.has("adj-ix")) return "adj-ix";
  if (set.has("adj-i")) return "adj-i";
  if (set.has("adj-na")) return "adj-na";
  return null;
}

export function deriveTransitivity(posCodes: string[]): "transitive" | "intransitive" | "both" | "none" {
  const vt = posCodes.includes("vt");
  const vi = posCodes.includes("vi");
  if (vt && vi) return "both";
  if (vt) return "transitive";
  if (vi) return "intransitive";
  return "none";
}

/** Convert JMdict priority tags (`news1`, `ichi1`, `spec1`, `gai1`, `nf01`..`nf48`) to score + common flag. */
export function computePriority(tags: string[]): { isCommon: 0 | 1; score: number } {
  if (tags.length === 0) return { isCommon: 0, score: 0 };
  let isCommon: 0 | 1 = 0;
  let score = 0;
  for (const t of tags) {
    if (t === "ichi1" || t === "news1" || t === "spec1" || t === "gai1") {
      isCommon = 1;
      score += 40;
    } else if (t === "ichi2" || t === "news2" || t === "spec2" || t === "gai2") {
      score += 20;
    } else if (t.startsWith("nf")) {
      const nf = parseInt(t.slice(2), 10);
      if (Number.isFinite(nf) && nf >= 1 && nf <= 48) {
        score += Math.max(1, 50 - nf);
      }
    }
  }
  return { isCommon, score };
}

/** Check if a code point is a CJK Unified Ideograph (common + extension A + iteration 々). */
export function isKanjiChar(ch: string): boolean {
  const cp = ch.codePointAt(0);
  if (cp === undefined) return false;
  return (
    (cp >= 0x4e00 && cp <= 0x9fff) ||
    (cp >= 0x3400 && cp <= 0x4dbf) ||
    (cp >= 0x20000 && cp <= 0x2a6df)
  );
}

export function extractKanjiChars(text: string): string[] {
  const out: string[] = [];
  for (const ch of text) {
    if (isKanjiChar(ch)) out.push(ch);
  }
  return out;
}

export function charToUnicodeHex(ch: string): string {
  const cp = ch.codePointAt(0);
  return cp === undefined ? "" : cp.toString(16).toLowerCase().padStart(4, "0");
}

export function toSlug(input: string, fallback: string): string {
  const cleaned = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || fallback;
}

// Lightweight Hepburn kana -> romaji converter for indexing & display
const DIGRAPH_MAP: Record<string, string> = {
  きゃ: "kya", きゅ: "kyu", きょ: "kyo",
  しゃ: "sha", しゅ: "shu", しょ: "sho",
  ちゃ: "cha", ちゅ: "chu", ちょ: "cho",
  にゃ: "nya", にゅ: "nyu", にょ: "nyo",
  ひゃ: "hya", ひゅ: "hyu", ひょ: "hyo",
  みゃ: "mya", みゅ: "myu", みょ: "myo",
  りゃ: "rya", りゅ: "ryu", りょ: "ryo",
  ぎゃ: "gya", ぎゅ: "gyu", ぎょ: "gyo",
  じゃ: "ja", じゅ: "ju", じょ: "jo",
  びゃ: "bya", びゅ: "byu", びょ: "byo",
  ぴゃ: "pya", ぴゅ: "pyu", ぴょ: "pyo",
  ふぁ: "fa", ふぃ: "fi", ふぇ: "fe", ふぉ: "fo",
  てぃ: "ti", でぃ: "di", とぅ: "tu", どぅ: "du",
  うぃ: "wi", うぇ: "we", うぉ: "wo",
  しぇ: "she", じぇ: "je", ちぇ: "che",
  ゔぁ: "va", ゔぃ: "vi", ゔぇ: "ve", ゔぉ: "vo",
};

const MONOGRAPH_MAP: Record<string, string> = {
  あ: "a", い: "i", う: "u", え: "e", お: "o",
  か: "ka", き: "ki", く: "ku", け: "ke", こ: "ko",
  さ: "sa", し: "shi", す: "su", せ: "se", そ: "so",
  た: "ta", ち: "chi", つ: "tsu", て: "te", と: "to",
  な: "na", に: "ni", ぬ: "nu", ね: "ne", の: "no",
  は: "ha", ひ: "hi", ふ: "fu", へ: "he", ほ: "ho",
  ま: "ma", み: "mi", む: "mu", め: "me", も: "mo",
  や: "ya", ゆ: "yu", よ: "yo",
  ら: "ra", り: "ri", る: "ru", れ: "re", ろ: "ro",
  わ: "wa", ゐ: "wi", ゑ: "we", を: "o", ん: "n",
  が: "ga", ぎ: "gi", ぐ: "gu", げ: "ge", ご: "go",
  ざ: "za", じ: "ji", ず: "zu", ぜ: "ze", ぞ: "zo",
  だ: "da", ぢ: "ji", づ: "zu", で: "de", ど: "do",
  ば: "ba", び: "bi", ぶ: "bu", べ: "be", ぼ: "bo",
  ぱ: "pa", ぴ: "pi", ぷ: "pu", ぺ: "pe", ぽ: "po",
  ゔ: "vu",
  ぁ: "a", ぃ: "i", ぅ: "u", ぇ: "e", ぉ: "o",
  ゃ: "ya", ゅ: "yu", ょ: "yo", ゎ: "wa",
};

function katakanaToHiragana(str: string): string {
  let out = "";
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code >= 0x30a1 && code <= 0x30f6) {
      out += String.fromCharCode(code - 0x60);
    } else {
      out += str[i];
    }
  }
  return out;
}

export function kanaToRomaji(input: string): string {
  const hira = katakanaToHiragana(input.trim().replace(/[.\-]/g, ""));
  let out = "";
  let sokuon = false;
  for (let i = 0; i < hira.length; i++) {
    const ch = hira[i];
    if (ch === "っ") {
      sokuon = true;
      continue;
    }
    if (ch === "ー") {
      const last = out[out.length - 1];
      if (last && "aiueo".includes(last)) out += last;
      continue;
    }
    const pair = hira.slice(i, i + 2);
    let mapped = DIGRAPH_MAP[pair];
    if (mapped) {
      i++;
    } else {
      mapped = MONOGRAPH_MAP[ch] ?? ch;
    }
    if (sokuon && mapped.length > 0 && /^[bcdfghjklmnpqrstvwxyz]/.test(mapped)) {
      out += mapped.startsWith("ch") ? "t" : mapped[0];
      sokuon = false;
    } else {
      sokuon = false;
    }
    out += mapped;
  }
  return out;
}

export function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

/**
 * Partition `items` into balanced bite-sized chunks each in `[12, maxSize]` when possible.
 * Guarantees NO chunk exceeds `maxSize`.
 */
export function balancedChunks<T>(items: T[], targetSize = 18, maxSize = 25): T[][] {
  if (items.length === 0) return [];
  if (items.length <= maxSize) return [items];
  const count = Math.ceil(items.length / targetSize);
  const adjustedCount = Math.max(count, Math.ceil(items.length / maxSize));
  const base = Math.floor(items.length / adjustedCount);
  const rem = items.length % adjustedCount;
  const result: T[][] = [];
  let offset = 0;
  for (let i = 0; i < adjustedCount; i++) {
    const size = base + (i < rem ? 1 : 0);
    result.push(items.slice(offset, offset + size));
    offset += size;
  }
  return result;
}
