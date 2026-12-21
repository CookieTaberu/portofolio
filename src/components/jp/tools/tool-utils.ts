import type { CourseId, JlptLevel } from "@/lib/jp/db/types";

/**
 * Shared constants and helpers for global JP learning tools.
 * Strictly zero audio / listening / TTS / STT helpers.
 */

export const JLPT_LEVELS: readonly JlptLevel[] = ["N5", "N4", "N3", "N2", "N1"] as const;

export const JLPT_LEVEL_COLORS: Record<JlptLevel, string> = {
  N5: "var(--jp-course-n5)",
  N4: "var(--jp-course-n4)",
  N3: "var(--jp-course-n3)",
  N2: "var(--jp-course-n2)",
  N1: "var(--jp-course-n1)",
};

/** Subset of the 214 Kangxi radicals for quick picking in the Dictionary filter. */
export const KANGXI_RADICALS: ReadonlyArray<{ number: number; char: string; name: string }> = [
  { number: 1, char: "一", name: "one" },
  { number: 2, char: "丨", name: "line" },
  { number: 3, char: "丶", name: "dot" },
  { number: 4, char: "丿", name: "slash" },
  { number: 5, char: "乙", name: "second" },
  { number: 6, char: "亅", name: "hook" },
  { number: 7, char: "二", name: "two" },
  { number: 8, char: "亠", name: "lid" },
  { number: 9, char: "人", name: "person" },
  { number: 10, char: "儿", name: "legs" },
  { number: 11, char: "入", name: "enter" },
  { number: 12, char: "八", name: "eight" },
  { number: 13, char: "冂", name: "down box" },
  { number: 14, char: "冖", name: "cover" },
  { number: 15, char: "冫", name: "ice" },
  { number: 16, char: "几", name: "table" },
  { number: 17, char: "凵", name: "open box" },
  { number: 18, char: "刀", name: "knife" },
  { number: 19, char: "力", name: "power" },
  { number: 20, char: "勹", name: "wrap" },
  { number: 21, char: "匕", name: "spoon" },
  { number: 22, char: "匚", name: "right box" },
  { number: 24, char: "十", name: "ten" },
  { number: 26, char: "卩", name: "seal" },
  { number: 27, char: "厂", name: "cliff" },
  { number: 29, char: "又", name: "again" },
  { number: 30, char: "口", name: "mouth" },
  { number: 31, char: "囗", name: "enclosure" },
  { number: 32, char: "土", name: "earth" },
  { number: 33, char: "士", name: "scholar" },
  { number: 36, char: "夕", name: "evening" },
  { number: 37, char: "大", name: "big" },
  { number: 38, char: "女", name: "woman" },
  { number: 39, char: "子", name: "child" },
  { number: 40, char: "宀", name: "roof" },
  { number: 41, char: "寸", name: "inch" },
  { number: 42, char: "小", name: "small" },
  { number: 44, char: "尸", name: "corpse" },
  { number: 46, char: "山", name: "mountain" },
  { number: 47, char: "川", name: "river" },
  { number: 48, char: "工", name: "work" },
  { number: 49, char: "己", name: "oneself" },
  { number: 50, char: "巾", name: "turban" },
  { number: 51, char: "干", name: "dry" },
  { number: 53, char: "广", name: "shelter" },
  { number: 54, char: "廴", name: "stride" },
  { number: 57, char: "弓", name: "bow" },
  { number: 60, char: "彳", name: "step" },
  { number: 61, char: "心", name: "heart" },
  { number: 62, char: "戈", name: "halberd" },
  { number: 63, char: "戸", name: "door" },
  { number: 64, char: "手", name: "hand" },
  { number: 66, char: "攵", name: "rap" },
  { number: 67, char: "文", name: "script" },
  { number: 69, char: "斤", name: "axe" },
  { number: 70, char: "方", name: "square" },
  { number: 72, char: "日", name: "sun" },
  { number: 73, char: "曰", name: "say" },
  { number: 74, char: "月", name: "moon" },
  { number: 75, char: "木", name: "tree" },
  { number: 76, char: "欠", name: "lack" },
  { number: 77, char: "止", name: "stop" },
  { number: 78, char: "歹", name: "death" },
  { number: 80, char: "毋", name: "do not" },
  { number: 81, char: "比", name: "compare" },
  { number: 82, char: "毛", name: "fur" },
  { number: 84, char: "气", name: "steam" },
  { number: 85, char: "水", name: "water" },
  { number: 86, char: "火", name: "fire" },
  { number: 87, char: "爪", name: "claw" },
  { number: 93, char: "牛", name: "cow" },
  { number: 94, char: "犬", name: "dog" },
  { number: 96, char: "玉", name: "jade" },
  { number: 100, char: "生", name: "life" },
  { number: 102, char: "田", name: "field" },
  { number: 104, char: "疒", name: "sickness" },
  { number: 106, char: "白", name: "white" },
  { number: 107, char: "皮", name: "skin" },
  { number: 109, char: "目", name: "eye" },
  { number: 111, char: "矢", name: "arrow" },
  { number: 112, char: "石", name: "stone" },
  { number: 113, char: "示", name: "spirit" },
  { number: 115, char: "禾", name: "grain" },
  { number: 116, char: "穴", name: "cave" },
  { number: 117, char: "立", name: "stand" },
  { number: 118, char: "竹", name: "bamboo" },
  { number: 119, char: "米", name: "rice" },
  { number: 120, char: "糸", name: "thread" },
  { number: 125, char: "老", name: "old" },
  { number: 128, char: "耳", name: "ear" },
  { number: 130, char: "肉", name: "meat" },
  { number: 132, char: "自", name: "self" },
  { number: 134, char: "臼", name: "mortar" },
  { number: 135, char: "舌", name: "tongue" },
  { number: 137, char: "舟", name: "boat" },
  { number: 140, char: "艸", name: "grass" },
  { number: 142, char: "虫", name: "insect" },
  { number: 145, char: "衣", name: "clothes" },
  { number: 146, char: "襾", name: "west" },
  { number: 147, char: "見", name: "see" },
  { number: 148, char: "角", name: "horn" },
  { number: 149, char: "言", name: "speech" },
  { number: 151, char: "豆", name: "bean" },
  { number: 154, char: "貝", name: "shell" },
  { number: 156, char: "走", name: "run" },
  { number: 157, char: "足", name: "foot" },
  { number: 158, char: "身", name: "body" },
  { number: 159, char: "車", name: "cart" },
  { number: 162, char: "辵", name: "walk" },
  { number: 163, char: "邑", name: "city" },
  { number: 164, char: "酉", name: "wine" },
  { number: 166, char: "里", name: "village" },
  { number: 167, char: "金", name: "metal" },
  { number: 169, char: "門", name: "gate" },
  { number: 170, char: "阜", name: "mound" },
  { number: 172, char: "隹", name: "short-tailed bird" },
  { number: 173, char: "雨", name: "rain" },
  { number: 174, char: "靑", name: "blue" },
  { number: 175, char: "非", name: "wrong" },
  { number: 177, char: "革", name: "leather" },
  { number: 181, char: "頁", name: "leaf/head" },
  { number: 182, char: "風", name: "wind" },
  { number: 183, char: "飛", name: "fly" },
  { number: 184, char: "食", name: "eat" },
  { number: 187, char: "馬", name: "horse" },
  { number: 190, char: "髟", name: "hair" },
  { number: 195, char: "魚", name: "fish" },
  { number: 196, char: "鳥", name: "bird" },
  { number: 201, char: "黄", name: "yellow" },
  { number: 203, char: "黒", name: "black" },
  { number: 208, char: "鼠", name: "rat" },
  { number: 211, char: "歯", name: "tooth" },
  { number: 212, char: "龍", name: "dragon" },
];

export const COMMON_POS_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: "", label: "All Parts of Speech" },
  { value: "n", label: "Noun (n)" },
  { value: "v1", label: "Ichidan verb (v1)" },
  { value: "v5", label: "Godan verb (v5*)" },
  { value: "vs", label: "Suru verb (vs)" },
  { value: "vk", label: "Kuru verb (vk)" },
  { value: "adj-i", label: "I-adjective (adj-i)" },
  { value: "adj-na", label: "Na-adjective (adj-na)" },
  { value: "adv", label: "Adverb (adv)" },
  { value: "prt", label: "Particle (prt)" },
  { value: "exp", label: "Expression (exp)" },
];

/** Heuristic check for common Indonesian search terms to display an honest coverage notice. */
const INDONESIAN_HINT_WORDS = new Set([
  "makan", "minum", "tidur", "pergi", "pulang", "datang", "sekolah", "rumah",
  "buku", "teman", "air", "nasi", "kucing", "anjing", "merah", "biru", "putih",
  "hitam", "besar", "kecil", "baru", "lama", "bagus", "cantik", "enak", "pagi",
  "siang", "malam", "besok", "kemarin", "sekarang", "apa", "siapa", "dimana",
  "kapan", "kenapa", "mengapa", "bagaimana", "terima", "kasih", "selamat", "cinta",
  "belajar", "bekerja", "membaca", "menulis", "melihat", "berbicara", "uang",
  "mobil", "kereta", "jalan", "kota", "negara", "orang", "anak", "ibu", "ayah",
  "kakak", "adik", "guru", "murid", "dokter", "sakit", "sehat", "lapar", "haus",
]);

export function looksLikeIndonesianQuery(query: string): boolean {
  const cleaned = query.trim().toLowerCase();
  if (!cleaned || /[\u3040-\u30ff\u4e00-\u9faf]/.test(cleaned)) return false;
  const words = cleaned.split(/\s+/);
  return words.some((w) => INDONESIAN_HINT_WORDS.has(w));
}

export function jlptToCourseId(level: JlptLevel | null | undefined): CourseId {
  if (!level) return "n5";
  return level.toLowerCase() as CourseId;
}

export function formatRelativeDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "—";
  const diffMin = Math.round((Date.now() - ms) / 60000);
  if (Math.abs(diffMin) < 1) return "just now";
  if (diffMin > 0) {
    if (diffMin < 60) return `${diffMin}m ago`;
    const h = Math.round(diffMin / 60);
    if (h < 24) return `${h}h ago`;
    const d = Math.round(h / 24);
    if (d < 30) return `${d}d ago`;
    return new Date(ms).toLocaleDateString();
  }
  const absMin = Math.abs(diffMin);
  if (absMin < 60) return `in ${absMin}m`;
  const h = Math.round(absMin / 60);
  if (h < 24) return `in ${h}h`;
  return `in ${Math.round(h / 24)}d`;
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m < 60) return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}
