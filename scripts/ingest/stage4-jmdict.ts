import fs from "node:fs";
import zlib from "node:zlib";
import { StringDecoder } from "node:string_decoder";
import type { SqliteDatabase as DatabaseSync } from "../../src/lib/jp/db/sqlite-driver";
import { PATHS, SOURCE_IDS } from "./config";
import {
  computePriority,
  decodeXmlBasic,
  deriveTransitivity,
  deriveVerbClass,
  extractAllTagText,
  extractDtdEntities,
  extractEntityCode,
  extractFirstTagText,
  kanaToRomaji,
} from "./utils";

export interface Stage4Result {
  entryCount: number;
  writtenFormsCount: number;
  readingsCount: number;
  sensesCount: number;
  sensesWithIdGloss: number;
  indLsourceCount: number;
  dtdEntityCount: number;
  createdDate: string | null;
}

const BATCH_SIZE = 5000;

export async function runStage4Jmdict(db: DatabaseSync): Promise<Stage4Result> {
  let entryCount = 0;
  let writtenFormsCount = 0;
  let readingsCount = 0;
  let sensesCount = 0;
  let sensesWithIdGloss = 0;
  let indLsourceCount = 0;
  let dtdEntityCount = 0;
  let createdDate: string | null = null;

  const insertEntry = db.prepare(`
    INSERT OR REPLACE INTO vocabulary_entries (
      id, jmdict_id, is_synthetic_id, openjlpt_id, headword, primary_reading, romaji,
      primary_gloss_en, primary_gloss_id, jlpt_level, is_jlpt_core, is_common,
      priority_score, primary_pos, pos_json, verb_class, transitivity, register_note,
      classification_source_id, source_id, validation_status
    ) VALUES (?, ?, 0, NULL, ?, ?, ?, ?, ?, NULL, 0, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, 'verified')
  `);

  const insertWritten = db.prepare(`
    INSERT OR IGNORE INTO vocabulary_written_forms
      (vocab_id, written_form, is_primary, info_json, priority_json, sort_order)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertReading = db.prepare(`
    INSERT OR IGNORE INTO vocabulary_readings
      (vocab_id, reading, romaji, is_primary, no_kanji, restrict_json, info_json, priority_json, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertSense = db.prepare(`
    INSERT OR IGNORE INTO vocabulary_senses (
      vocab_id, sense_index, pos_json, misc_json, field_json, dial_json,
      glosses_en_json, glosses_id_json, xref_json, ant_json, stagk_json, stagr_json,
      info_note, is_curriculum_sense
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
  `);

  let inTx = false;
  let batchCount = 0;

  const beginTx = () => {
    if (!inTx) {
      db.exec("BEGIN");
      inTx = true;
    }
  };

  const commitTx = () => {
    if (inTx) {
      db.exec("COMMIT");
      inTx = false;
      batchCount = 0;
    }
  };

  const processEntry = (block: string) => {
    const seqStr = extractFirstTagText(block, "ent_seq");
    if (!seqStr) return;
    const jmdictId = parseInt(seqStr.trim(), 10);
    if (!Number.isFinite(jmdictId)) return;
    const vocabId = `jm_${jmdictId}`;

    // Parse written forms (<k_ele>)
    const kEleBlocks = extractAllTagText(block, "k_ele");
    const writtenForms: Array<{ keb: string; info: string[]; pri: string[] }> = [];
    for (const kb of kEleBlocks) {
      const keb = extractFirstTagText(kb, "keb");
      if (!keb) continue;
      writtenForms.push({
        keb: decodeXmlBasic(keb),
        info: extractAllTagText(kb, "ke_inf").map(extractEntityCode),
        pri: extractAllTagText(kb, "ke_pri").map((s) => s.trim()),
      });
    }

    // Parse reading forms (<r_ele>)
    const rEleBlocks = extractAllTagText(block, "r_ele");
    const readings: Array<{
      reb: string;
      noKanji: 0 | 1;
      restr: string[];
      info: string[];
      pri: string[];
    }> = [];
    for (const rb of rEleBlocks) {
      const reb = extractFirstTagText(rb, "reb");
      if (!reb) continue;
      readings.push({
        reb: decodeXmlBasic(reb),
        noKanji: rb.includes("<re_nokanji/>") ? 1 : 0,
        restr: extractAllTagText(rb, "re_restr").map(decodeXmlBasic),
        info: extractAllTagText(rb, "re_inf").map(extractEntityCode),
        pri: extractAllTagText(rb, "re_pri").map((s) => s.trim()),
      });
    }

    if (readings.length === 0) return;

    const headword = writtenForms.length > 0 ? writtenForms[0].keb : readings[0].reb;
    const primaryReading = readings[0].reb;
    const romaji = kanaToRomaji(primaryReading);

    const allPri = [
      ...writtenForms.flatMap((w) => w.pri),
      ...readings.flatMap((r) => r.pri),
    ];
    const { isCommon, score: priorityScore } = computePriority(allPri);

    // Parse senses (<sense>) keeping ONLY English (default / eng) and Indonesian (ind) glosses
    const senseBlocks = extractAllTagText(block, "sense");
    const parsedSenses: Array<{
      pos: string[];
      misc: string[];
      field: string[];
      dial: string[];
      glossEn: string[];
      glossId: string[];
      xref: string[];
      ant: string[];
      stagk: string[];
      stagr: string[];
      infoNote: string | null;
    }> = [];

    let inheritedPos: string[] = [];
    for (const sb of senseBlocks) {
      if (sb.includes('xml:lang="ind"')) {
        const lsrcInd = sb.match(/<lsource[^>]*xml:lang="ind"/g);
        if (lsrcInd) indLsourceCount += lsrcInd.length;
      }

      // Extract glosses strictly for default (EN), eng, or ind
      const glossEn: string[] = [];
      const glossId: string[] = [];
      const gRe = /<gloss([^>]*)>([^<]*)<\/gloss>/g;
      let gm: RegExpExecArray | null;
      while ((gm = gRe.exec(sb)) !== null) {
        const attrs = gm[1];
        const text = decodeXmlBasic(gm[2].trim());
        if (!text) continue;
        const langMatch = /xml:lang="([^"]+)"/.exec(attrs);
        const lang = langMatch ? langMatch[1] : "eng";
        if (lang === "eng") {
          glossEn.push(text);
        } else if (lang === "ind") {
          glossId.push(text);
        }
      }

      const rawPos = extractAllTagText(sb, "pos").map(extractEntityCode);
      if (rawPos.length > 0) inheritedPos = rawPos;

      // Skip foreign-only senses (dut, ger, rus, spa, hun, swe, fre, slv)
      if (glossEn.length === 0 && glossId.length === 0) continue;

      const sInf = extractAllTagText(sb, "s_inf").map(decodeXmlBasic);
      parsedSenses.push({
        pos: rawPos.length > 0 ? rawPos : inheritedPos,
        misc: extractAllTagText(sb, "misc").map(extractEntityCode),
        field: extractAllTagText(sb, "field").map(extractEntityCode),
        dial: extractAllTagText(sb, "dial").map(extractEntityCode),
        glossEn,
        glossId,
        xref: extractAllTagText(sb, "xref").map(decodeXmlBasic),
        ant: extractAllTagText(sb, "ant").map(decodeXmlBasic),
        stagk: extractAllTagText(sb, "stagk").map(decodeXmlBasic),
        stagr: extractAllTagText(sb, "stagr").map(decodeXmlBasic),
        infoNote: sInf.length > 0 ? sInf.join("; ") : null,
      });
    }

    if (parsedSenses.length === 0) return;

    const primaryGlossEn = parsedSenses[0].glossEn[0] ?? parsedSenses[0].glossId[0] ?? "";
    const primaryGlossId = parsedSenses.find((s) => s.glossId.length > 0)?.glossId[0] ?? null;

    const entryPosSet = new Set<string>();
    for (const s of parsedSenses) {
      for (const p of s.pos) entryPosSet.add(p);
    }
    const entryPos = [...entryPosSet];
    const primaryPos = parsedSenses[0].pos[0] ?? entryPos[0] ?? null;
    const verbClass = deriveVerbClass(entryPos, headword);
    const transitivity = deriveTransitivity(entryPos);

    beginTx();
    insertEntry.run(
      vocabId,
      jmdictId,
      headword,
      primaryReading,
      romaji,
      primaryGlossEn,
      primaryGlossId,
      isCommon,
      priorityScore,
      primaryPos,
      JSON.stringify(entryPos),
      verbClass,
      transitivity,
      SOURCE_IDS.jmdict
    );
    entryCount++;

    for (let i = 0; i < writtenForms.length; i++) {
      const w = writtenForms[i];
      insertWritten.run(
        vocabId,
        w.keb,
        i === 0 ? 1 : 0,
        w.info.length > 0 ? JSON.stringify(w.info) : null,
        w.pri.length > 0 ? JSON.stringify(w.pri) : null,
        i
      );
      writtenFormsCount++;
    }

    for (let i = 0; i < readings.length; i++) {
      const r = readings[i];
      insertReading.run(
        vocabId,
        r.reb,
        kanaToRomaji(r.reb),
        i === 0 ? 1 : 0,
        r.noKanji,
        r.restr.length > 0 ? JSON.stringify(r.restr) : null,
        r.info.length > 0 ? JSON.stringify(r.info) : null,
        r.pri.length > 0 ? JSON.stringify(r.pri) : null,
        i
      );
      readingsCount++;
    }

    for (let i = 0; i < parsedSenses.length; i++) {
      const s = parsedSenses[i];
      if (s.glossId.length > 0) sensesWithIdGloss++;
      insertSense.run(
        vocabId,
        i,
        s.pos.length > 0 ? JSON.stringify(s.pos) : null,
        s.misc.length > 0 ? JSON.stringify(s.misc) : null,
        s.field.length > 0 ? JSON.stringify(s.field) : null,
        s.dial.length > 0 ? JSON.stringify(s.dial) : null,
        JSON.stringify(s.glossEn),
        s.glossId.length > 0 ? JSON.stringify(s.glossId) : null,
        s.xref.length > 0 ? JSON.stringify(s.xref) : null,
        s.ant.length > 0 ? JSON.stringify(s.ant) : null,
        s.stagk.length > 0 ? JSON.stringify(s.stagk) : null,
        s.stagr.length > 0 ? JSON.stringify(s.stagr) : null,
        s.infoNote
      );
      sensesCount++;
    }

    batchCount++;
    if (batchCount >= BATCH_SIZE) {
      commitTx();
    }
  };

  try {
    const fileStream = fs.createReadStream(PATHS.jmdictGz);
    const gunzip = zlib.createGunzip();
    const decoder = new StringDecoder("utf8");
    let buffer = "";
    let dtdParsed = false;

    await new Promise<void>((resolve, reject) => {
      gunzip.on("data", (chunk: Buffer) => {
        buffer += decoder.write(chunk);

        if (!dtdParsed) {
          const jmStart = buffer.indexOf("<JMdict>");
          if (jmStart === -1) return; // keep buffering DTD prefix (only ~20KB)
          const dtdPart = buffer.slice(0, jmStart);
          const entities = extractDtdEntities(dtdPart);
          dtdEntityCount = entities.entityToDesc.size;
          const dateMatch = /<!--\s*JMdict created:\s*([^->]+?)\s*-->/.exec(dtdPart);
          if (dateMatch) createdDate = dateMatch[1].trim();
          buffer = buffer.slice(jmStart + 8);
          dtdParsed = true;
        }

        let start = buffer.indexOf("<entry>");
        while (start !== -1) {
          const end = buffer.indexOf("</entry>", start);
          if (end === -1) break;
          processEntry(buffer.slice(start, end + 8));
          start = buffer.indexOf("<entry>", end + 8);
        }

        if (start !== -1) {
          buffer = buffer.slice(start);
        } else {
          const keep = Math.max(0, buffer.length - 64);
          buffer = buffer.slice(keep);
        }
      });

      gunzip.on("end", () => {
        buffer += decoder.end();
        let start = buffer.indexOf("<entry>");
        while (start !== -1) {
          const end = buffer.indexOf("</entry>", start);
          if (end === -1) break;
          processEntry(buffer.slice(start, end + 8));
          start = buffer.indexOf("<entry>", end + 8);
        }
        resolve();
      });

      gunzip.on("error", reject);
      fileStream.on("error", reject);
      fileStream.pipe(gunzip);
    });

    commitTx();
    db.prepare(
      `UPDATE dataset_versions SET record_count = ?, release_date = COALESCE(?, release_date), metadata_json = ? WHERE id = 'ver_jmdict_2025_03_29'`
    ).run(
      entryCount,
      createdDate,
      JSON.stringify({ archive: "JMdict.gz", dtdEntityCount, sensesWithIdGloss, indLsourceCount })
    );
  } catch (err) {
    if (inTx) db.exec("ROLLBACK");
    throw err;
  }

  return {
    entryCount,
    writtenFormsCount,
    readingsCount,
    sensesCount,
    sensesWithIdGloss,
    indLsourceCount,
    dtdEntityCount,
    createdDate,
  };
}
