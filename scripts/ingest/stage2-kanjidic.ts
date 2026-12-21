import fs from "node:fs";
import zlib from "node:zlib";
import { StringDecoder } from "node:string_decoder";
import type { SqliteDatabase as DatabaseSync } from "../../src/lib/jp/db/sqlite-driver";
import { CLASSIFICATION_SOURCE_IDS, PATHS, SOURCE_IDS } from "./config";
import {
  charToUnicodeHex,
  decodeXmlBasic,
  extractFirstTagText,
  kanaToRomaji,
} from "./utils";

export interface Stage2Result {
  kanjiCount: number;
  readingsCount: number;
  meaningsCount: number;
  historicalJlptCount: number;
  kanjiIdByChar: Map<string, string>;
  databaseVersion: string | null;
  createdDate: string | null;
}

export async function runStage2Kanjidic(db: DatabaseSync): Promise<Stage2Result> {
  const kanjiIdByChar = new Map<string, string>();
  let kanjiCount = 0;
  let readingsCount = 0;
  let meaningsCount = 0;
  let historicalJlptCount = 0;
  let databaseVersion: string | null = null;
  let createdDate: string | null = null;

  const insertKanji = db.prepare(`
    INSERT OR REPLACE INTO kanji_entries (
      id, character, unicode_hex, jlpt_level, historical_jlpt_4level, is_supplementary,
      stroke_count, grade, frequency_rank, classical_radical_number, classical_radical_char,
      kangxi_radical_id, primary_on_reading, primary_kun_reading, primary_meaning_en,
      meaning_id, codepoints_json, dict_refs_json, mnemonic_hint,
      classification_source_id, source_id, validation_status
    ) VALUES (?, ?, ?, NULL, ?, 0, ?, ?, ?, ?, NULL, NULL, ?, ?, ?, NULL, ?, ?, NULL, NULL, ?, 'verified')
  `);

  const insertReading = db.prepare(`
    INSERT OR IGNORE INTO kanji_readings
      (kanji_id, type, reading, romaji, okurigana_stem, is_primary, is_common, sort_order, source_id)
    VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  const insertMeaning = db.prepare(`
    INSERT OR IGNORE INTO kanji_meanings
      (kanji_id, language, meaning, is_primary, sort_order, source_id)
    VALUES (?, 'en', ?, ?, ?, ?)
  `);

  const insertHistClass = db.prepare(`
    INSERT OR IGNORE INTO jlpt_classifications
      (entity_type, entity_id, assigned_level, classification_source_id, confidence, is_primary, notes)
    VALUES ('kanji', ?, ?, ?, 'community_standard', 0, 'Pre-2010 4-level KANJIDIC2 <jlpt> field (isolated from modern 5-level JLPT).')
  `);

  db.exec("BEGIN");
  try {
    const fileStream = fs.createReadStream(PATHS.kanjidicGz);
    const gunzip = zlib.createGunzip();
    const decoder = new StringDecoder("utf8");
    let buffer = "";
    let headerParsed = false;

    const processCharacter = (block: string) => {
      const literalRaw = extractFirstTagText(block, "literal");
      if (!literalRaw) return;
      const ch = decodeXmlBasic(literalRaw.trim());
      if (!ch) return;

      const ucsMatch = /<cp_value\s+cp_type="ucs">([^<]+)<\/cp_value>/.exec(block);
      const unicodeHex = (ucsMatch ? ucsMatch[1].trim() : charToUnicodeHex(ch)).toLowerCase();
      const kanjiId = `k_${unicodeHex}`;

      // Codepoints
      const codepoints: Record<string, string> = {};
      const cpRe = /<cp_value\s+cp_type="([^"]+)">([^<]+)<\/cp_value>/g;
      let m: RegExpExecArray | null;
      while ((m = cpRe.exec(block)) !== null) {
        codepoints[m[1]] = m[2].trim();
      }

      // Classical radical number
      const radMatch = /<rad_value\s+rad_type="classical">(\d+)<\/rad_value>/.exec(block);
      const classicalRadNum = radMatch ? parseInt(radMatch[1], 10) : null;

      // Misc
      const gradeRaw = extractFirstTagText(block, "grade");
      const grade = gradeRaw ? parseInt(gradeRaw, 10) : null;
      const strokeRaw = extractFirstTagText(block, "stroke_count");
      const strokeCount = strokeRaw ? parseInt(strokeRaw, 10) : 0;
      const freqRaw = extractFirstTagText(block, "freq");
      const freq = freqRaw ? parseInt(freqRaw, 10) : null;
      const jlptRaw = extractFirstTagText(block, "jlpt");
      const histJlpt = jlptRaw ? parseInt(jlptRaw, 10) : null;
      const validHistJlpt =
        histJlpt !== null && histJlpt >= 1 && histJlpt <= 4 ? histJlpt : null;

      // Compact subset of dictionary refs useful for learners
      const dictRefs: Record<string, string> = {};
      const drRe = /<dic_ref\s+dr_type="(nelson_c|nelson_n|heisig|heisig6|halpern_njecd|henshall)">([^<]+)<\/dic_ref>/g;
      while ((m = drRe.exec(block)) !== null) {
        dictRefs[m[1]] = m[2].trim();
      }

      // Readings
      const onReadings: string[] = [];
      const kunReadings: string[] = [];
      const nanoriReadings: string[] = [];
      const rRe = /<reading\s+r_type="(ja_on|ja_kun)">([^<]+)<\/reading>/g;
      while ((m = rRe.exec(block)) !== null) {
        const val = decodeXmlBasic(m[2].trim());
        if (!val) continue;
        if (m[1] === "ja_on") onReadings.push(val);
        else kunReadings.push(val);
      }
      const nanRe = /<nanori>([^<]+)<\/nanori>/g;
      while ((m = nanRe.exec(block)) !== null) {
        const val = decodeXmlBasic(m[1].trim());
        if (val) nanoriReadings.push(val);
      }

      // English meanings only (no m_lang attr or m_lang="en")
      const meaningsEn: string[] = [];
      const meanRe = /<meaning(?:\s+m_lang="([^"]+)")?>([^<]+)<\/meaning>/g;
      while ((m = meanRe.exec(block)) !== null) {
        const lang = m[1];
        if (!lang || lang === "en") {
          const val = decodeXmlBasic(m[2].trim());
          if (val) meaningsEn.push(val);
        }
      }

      insertKanji.run(
        kanjiId,
        ch,
        unicodeHex,
        validHistJlpt,
        Number.isFinite(strokeCount) ? strokeCount : 0,
        Number.isFinite(grade ?? NaN) ? grade : null,
        Number.isFinite(freq ?? NaN) ? freq : null,
        Number.isFinite(classicalRadNum ?? NaN) ? classicalRadNum : null,
        onReadings[0] ?? null,
        kunReadings[0] ?? null,
        meaningsEn[0] ?? null,
        Object.keys(codepoints).length ? JSON.stringify(codepoints) : null,
        Object.keys(dictRefs).length ? JSON.stringify(dictRefs) : null,
        SOURCE_IDS.kanjidic2
      );

      kanjiIdByChar.set(ch, kanjiId);
      kanjiCount++;

      if (validHistJlpt !== null) {
        insertHistClass.run(kanjiId, `hist_${validHistJlpt}`, CLASSIFICATION_SOURCE_IDS.kanjidicHistorical);
        historicalJlptCount++;
      }

      const seenOn = new Set<string>();
      for (let i = 0; i < onReadings.length; i++) {
        const r = onReadings[i];
        if (seenOn.has(r)) continue;
        seenOn.add(r);
        insertReading.run(kanjiId, "on", r, kanaToRomaji(r), null, i === 0 ? 1 : 0, i, SOURCE_IDS.kanjidic2);
        readingsCount++;
      }
      const seenKun = new Set<string>();
      for (let i = 0; i < kunReadings.length; i++) {
        const r = kunReadings[i];
        if (seenKun.has(r)) continue;
        seenKun.add(r);
        const dotIdx = r.indexOf(".");
        const stem = dotIdx > 0 ? r.slice(0, dotIdx).replace(/^-/, "") : null;
        insertReading.run(kanjiId, "kun", r, kanaToRomaji(r), stem, i === 0 ? 1 : 0, i, SOURCE_IDS.kanjidic2);
        readingsCount++;
      }
      const seenNan = new Set<string>();
      for (let i = 0; i < nanoriReadings.length; i++) {
        const r = nanoriReadings[i];
        if (seenNan.has(r)) continue;
        seenNan.add(r);
        insertReading.run(kanjiId, "nanori", r, kanaToRomaji(r), null, 0, i, SOURCE_IDS.kanjidic2);
        readingsCount++;
      }

      const seenM = new Set<string>();
      for (let i = 0; i < meaningsEn.length; i++) {
        const val = meaningsEn[i];
        if (seenM.has(val)) continue;
        seenM.add(val);
        insertMeaning.run(kanjiId, val, i === 0 ? 1 : 0, i, SOURCE_IDS.kanjidic2);
        meaningsCount++;
      }
    };

    await new Promise<void>((resolve, reject) => {
      gunzip.on("data", (chunk: Buffer) => {
        buffer += decoder.write(chunk);

        if (!headerParsed && buffer.includes("<header>")) {
          const hEnd = buffer.indexOf("</header>");
          if (hEnd !== -1) {
            const header = buffer.slice(0, hEnd);
            databaseVersion = extractFirstTagText(header, "database_version")?.trim() ?? null;
            createdDate = extractFirstTagText(header, "date_of_creation")?.trim() ?? null;
            headerParsed = true;
          }
        }

        let start = buffer.indexOf("<character>");
        while (start !== -1) {
          const end = buffer.indexOf("</character>", start);
          if (end === -1) break;
          const block = buffer.slice(start, end + 12);
          processCharacter(block);
          start = buffer.indexOf("<character>", end + 12);
        }

        if (start !== -1) {
          buffer = buffer.slice(start);
        } else {
          // Keep tail safely if partial `<character` tag is at boundary
          const keep = Math.max(0, buffer.length - 64);
          buffer = buffer.slice(keep);
        }
      });

      gunzip.on("end", () => {
        buffer += decoder.end();
        let start = buffer.indexOf("<character>");
        while (start !== -1) {
          const end = buffer.indexOf("</character>", start);
          if (end === -1) break;
          processCharacter(buffer.slice(start, end + 12));
          start = buffer.indexOf("<character>", end + 12);
        }
        resolve();
      });

      gunzip.on("error", reject);
      fileStream.on("error", reject);
      fileStream.pipe(gunzip);
    });

    db.prepare(`UPDATE dataset_versions SET record_count = ?, release_date = COALESCE(?, release_date) WHERE id = 'ver_kanjidic2_2026_355'`).run(
      kanjiCount,
      createdDate
    );

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return {
    kanjiCount,
    readingsCount,
    meaningsCount,
    historicalJlptCount,
    kanjiIdByChar,
    databaseVersion,
    createdDate,
  };
}
