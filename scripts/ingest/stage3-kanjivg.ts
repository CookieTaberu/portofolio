import fs from "node:fs";
import path from "node:path";
import type { SqliteDatabase as DatabaseSync } from "../../src/lib/jp/db/sqlite-driver";
import type { ComponentTreeNode, StrokePath } from "../../src/lib/jp/db/types";
import { LICENSE_IDS, PATHS, SOURCE_IDS } from "./config";
import { charToUnicodeHex, isKanjiChar } from "./utils";

export interface Stage3Result {
  assetCount: number;
  kanjiMatchedCount: number;
  hiraganaCount: number;
  katakanaCount: number;
  componentsInserted: number;
  requiredAssetsPresent: {
    sun: boolean; // 065e5 (日)
    hiraA: boolean; // 03042 (あ)
    kataA: boolean; // 030a2 (ア)
  };
  assetKeyByChar: Map<string, { assetKey: string; strokeCount: number }>;
}

function classifyEntityType(ch: string, kanjiId: string | null): "kanji" | "hiragana" | "katakana" | "radical" | "component" {
  const cp = ch.codePointAt(0) ?? 0;
  if (cp >= 0x3040 && cp <= 0x309f) return "hiragana";
  if (cp >= 0x30a0 && cp <= 0x30ff) return "katakana";
  if (kanjiId || isKanjiChar(ch)) return "kanji";
  return "component";
}

function parseAttrs(attrStr: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([A-Za-z_:][A-Za-z0-9_.:-]*)\s*=\s*"([^"]*)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(attrStr)) !== null) {
    attrs[m[1]] = m[2];
  }
  return attrs;
}

function sanitizeInlineStyle(style: string | undefined): string | null {
  if (!style) return null;
  const allowedProps = new Set([
    "fill",
    "stroke",
    "stroke-width",
    "stroke-linecap",
    "stroke-linejoin",
    "font-size",
    "font-family",
  ]);
  const safeParts: string[] = [];
  for (const decl of style.split(";")) {
    const colon = decl.indexOf(":");
    if (colon === -1) continue;
    const prop = decl.slice(0, colon).trim().toLowerCase();
    const val = decl.slice(colon + 1).trim();
    if (!allowedProps.has(prop)) continue;
    if (/url\s*\(|expression|javascript/i.test(val)) continue;
    if (!/^[#a-zA-Z0-9.,\s%-]+$/.test(val)) continue;
    safeParts.push(`${prop}:${val}`);
  }
  return safeParts.length > 0 ? safeParts.join(";") : null;
}

function escapeAttr(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

interface ParsedSvgResult {
  viewBox: string;
  strokes: StrokePath[];
  sanitizedSvg: string;
  componentTree: ComponentTreeNode | null;
  flatComponents: Array<{
    componentChar: string;
    isFormalRadical: 0 | 1;
    isPrimaryRadical: 0 | 1;
    position: string | null;
    kanjivgElement: string;
    strokeIndices: number[];
    depth: number;
  }>;
}

/**
 * Strict whitelist SVG sanitizer + recursive KanjiVG stroke/component extractor.
 * Strips XML declarations, DOCTYPE (including internal subset), comments,
 * <script>, <style>, <foreignObject>, all event handlers (on*), and non-whitelisted tags.
 */
function parseAndSanitizeKanjiVgSvg(rawSvg: string): ParsedSvgResult | null {
  // 1. Strip XML declaration, comments, DOCTYPE (including [...] subset), and dangerous elements
  let cleaned = rawSvg
    .replace(/<\?xml[\s\S]*?\?>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!DOCTYPE[\s\S]*?(?:\]\s*>|>)/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "");

  const svgStart = cleaned.indexOf("<svg");
  const svgEnd = cleaned.lastIndexOf("</svg>");
  if (svgStart === -1 || svgEnd === -1) return null;
  cleaned = cleaned.slice(svgStart, svgEnd + 6);

  // Extract stroke numbers coordinates from `<text transform="matrix(... x y)">N</text>`
  const strokeNums = new Map<number, { numX: number; numY: number }>();
  const textRe = /<text\s+([^>]*)>\s*(\d+)\s*<\/text>/gi;
  let tm: RegExpExecArray | null;
  while ((tm = textRe.exec(cleaned)) !== null) {
    const attrs = parseAttrs(tm[1]);
    const idx = parseInt(tm[2], 10);
    const mat = /matrix\([^)]*\s+([-0-9.]+)\s+([-0-9.]+)\s*\)/.exec(attrs.transform ?? "");
    if (Number.isFinite(idx) && mat) {
      strokeNums.set(idx, {
        numX: Math.round(parseFloat(mat[1]) * 100) / 100,
        numY: Math.round(parseFloat(mat[2]) * 100) / 100,
      });
    }
  }

  // Tokenize tags strictly for `<svg>`, `<g>`, `<path>`, `<text>`
  const tokenRe = /<(\/?)([A-Za-z][A-Za-z0-9:_-]*)([^>]*?)(\/?)>/g;
  const outParts: string[] = [];
  let viewBox = "0 0 109 109";
  const strokes: StrokePath[] = [];

  interface GroupFrame {
    tagId: string;
    isComponentRoot: boolean;
    node: ComponentTreeNode;
    isStrokeNumbers: boolean;
    depth: number;
  }
  const stack: GroupFrame[] = [];
  let rootComponent: ComponentTreeNode | null = null;
  const flatComponents: ParsedSvgResult["flatComponents"] = [];
  let lastIndex = 0;

  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(cleaned)) !== null) {
    const isClose = m[1] === "/";
    const tag = m[2].toLowerCase();
    const rawAttrStr = m[3];
    const selfClose = m[4] === "/";

    // Capture numeric text inside `<text>...</text>`
    if (isClose && tag === "text") {
      const textContent = cleaned.slice(lastIndex, m.index).trim();
      if (/^\d+$/.test(textContent)) {
        outParts.push(textContent);
      }
      outParts.push("</text>");
      lastIndex = tokenRe.lastIndex;
      continue;
    }

    lastIndex = tokenRe.lastIndex;

    if (tag !== "svg" && tag !== "g" && tag !== "path" && tag !== "text") {
      continue;
    }

    if (isClose) {
      if (tag === "g") {
        const frame = stack.pop();
        if (frame && frame.node.element && frame.depth > 0) {
          // Record component (skip root character itself if it has children AND is depth 0)
          const hasRadical = Boolean(frame.node.radical);
          flatComponents.push({
            componentChar: frame.node.original ?? frame.node.element,
            isFormalRadical: hasRadical ? 1 : 0,
            isPrimaryRadical:
              frame.node.radical === "general" || frame.node.radical === "tradit" ? 1 : 0,
            position: frame.node.position ?? null,
            kanjivgElement: frame.node.element,
            strokeIndices: frame.node.strokeIndices ?? [],
            depth: frame.depth,
          });
        }
      }
      outParts.push(`</${tag}>`);
      continue;
    }

    const attrs = parseAttrs(rawAttrStr);
    // Filter out all on* attributes and unsafe values automatically via strict whitelist
    const safeAttrs: string[] = [];

    if (tag === "svg") {
      if (attrs.viewBox && /^[-0-9.\s]+$/.test(attrs.viewBox)) {
        viewBox = attrs.viewBox.trim();
      }
      safeAttrs.push('xmlns="http://www.w3.org/2000/svg"');
      safeAttrs.push(`viewBox="${escapeAttr(viewBox)}"`);
      if (attrs.width && /^[0-9.]+$/.test(attrs.width)) safeAttrs.push(`width="${attrs.width}"`);
      if (attrs.height && /^[0-9.]+$/.test(attrs.height)) safeAttrs.push(`height="${attrs.height}"`);
      outParts.push(`<svg ${safeAttrs.join(" ")}>`);
      continue;
    }

    if (tag === "g") {
      if (attrs.id && /^[A-Za-z0-9:_-]+$/.test(attrs.id)) {
        safeAttrs.push(`id="${escapeAttr(attrs.id)}"`);
      }
      const safeStyle = sanitizeInlineStyle(attrs.style);
      if (safeStyle) safeAttrs.push(`style="${escapeAttr(safeStyle)}"`);

      const isStrokePathsWrapper = (attrs.id ?? "").startsWith("kvg:StrokePaths_");
      const isStrokeNumbers = (attrs.id ?? "").startsWith("kvg:StrokeNumbers_");
      const el = attrs["kvg:element"];
      const orig = attrs["kvg:original"];
      const pos = attrs["kvg:position"];
      const rad = attrs["kvg:radical"];
      const phon = attrs["kvg:phon"];
      const part = attrs["kvg:part"] ? parseInt(attrs["kvg:part"], 10) : undefined;

      // Preserve semantic kvg attrs only if clean
      if (el) safeAttrs.push(`data-element="${escapeAttr(el)}"`);
      if (pos && /^[a-z]+$/.test(pos)) safeAttrs.push(`data-position="${pos}"`);
      if (rad && /^[a-z]+$/.test(rad)) safeAttrs.push(`data-radical="${rad}"`);

      if (!selfClose) {
        const parentDepth = stack.length > 0 ? stack[stack.length - 1].depth : -1;
        const depth = isStrokePathsWrapper || isStrokeNumbers ? -1 : parentDepth + 1;
        const node: ComponentTreeNode = {
          ...(el ? { element: el } : {}),
          ...(orig ? { original: orig } : {}),
          ...(pos ? { position: pos } : {}),
          ...(rad ? { radical: rad } : {}),
          ...(phon ? { phon } : {}),
          ...(part !== undefined && Number.isFinite(part) ? { part } : {}),
          strokeIndices: [],
          children: [],
        };
        if (el && !isStrokeNumbers) {
          if (!rootComponent && depth === 0) {
            rootComponent = node;
          } else {
            // Find nearest ancestor frame with an element
            for (let i = stack.length - 1; i >= 0; i--) {
              if (stack[i].node.element) {
                stack[i].node.children!.push(node);
                break;
              }
            }
          }
        }
        stack.push({
          tagId: attrs.id ?? "",
          isComponentRoot: Boolean(el),
          node,
          isStrokeNumbers,
          depth,
        });
      }

      outParts.push(safeAttrs.length ? `<g ${safeAttrs.join(" ")}${selfClose ? "/>" : ">"}` : `<g${selfClose ? "/>" : ">"}`);
      continue;
    }

    if (tag === "path") {
      const d = attrs.d ?? "";
      if (!d || /javascript|expression|url/i.test(d)) continue;
      if (attrs.id && /^[A-Za-z0-9:_-]+$/.test(attrs.id)) {
        safeAttrs.push(`id="${escapeAttr(attrs.id)}"`);
      }
      safeAttrs.push(`d="${escapeAttr(d)}"`);
      const ktype = attrs["kvg:type"];
      if (ktype) safeAttrs.push(`data-type="${escapeAttr(ktype)}"`);

      const inStrokeNums = stack.some((f) => f.isStrokeNumbers);
      if (!inStrokeNums) {
        const strokeIdx = strokes.length;
        const numInfo = strokeNums.get(strokeIdx + 1);
        strokes.push({
          d,
          ...(ktype ? { type: ktype } : {}),
          ...(numInfo ? { numX: numInfo.numX, numY: numInfo.numY } : {}),
        });
        for (const frame of stack) {
          if (frame.node.element) {
            frame.node.strokeIndices!.push(strokeIdx);
          }
        }
      }
      outParts.push(`<path ${safeAttrs.join(" ")}/>`);
      continue;
    }

    if (tag === "text") {
      if (attrs.transform && /^[A-Za-z0-9.\s(),-]+$/.test(attrs.transform)) {
        safeAttrs.push(`transform="${escapeAttr(attrs.transform)}"`);
      }
      outParts.push(safeAttrs.length ? `<text ${safeAttrs.join(" ")}${selfClose ? "/>" : ">"}` : `<text${selfClose ? "/>" : ">"}`);
    }
  }

  // Clean empty arrays on component tree to save JSON bytes
  const pruneNode = (n: ComponentTreeNode): ComponentTreeNode => {
    const copy: ComponentTreeNode = { ...n };
    if (copy.strokeIndices && copy.strokeIndices.length === 0) delete copy.strokeIndices;
    if (copy.children && copy.children.length === 0) {
      delete copy.children;
    } else if (copy.children) {
      copy.children = copy.children.map(pruneNode);
    }
    return copy;
  };

  return {
    viewBox,
    strokes,
    sanitizedSvg: outParts.join(""),
    componentTree: rootComponent ? pruneNode(rootComponent) : null,
    flatComponents,
  };
}

function pickCanonicalSvgFile(ch: string, candidates: string[]): string {
  const exactHex = `${charToUnicodeHex(ch).padStart(5, "0")}.svg`;
  if (candidates.includes(exactHex)) return exactHex;
  // Prefer files without a variant suffix `-...`
  const plain = candidates.find((f) => /^[0-9a-f]+\.svg$/i.test(f));
  if (plain) return plain;
  // Fallback: shortest filename
  return [...candidates].sort((a, b) => a.length - b.length)[0];
}

export function runStage3Kanjivg(
  db: DatabaseSync,
  kanjiIdByChar: Map<string, string>
): Stage3Result {
  const index = JSON.parse(fs.readFileSync(PATHS.kanjivgIndex, "utf8")) as Record<string, string[]>;
  const assetKeyByChar = new Map<string, { assetKey: string; strokeCount: number }>();

  let assetCount = 0;
  let kanjiMatchedCount = 0;
  let hiraganaCount = 0;
  let katakanaCount = 0;
  let componentsInserted = 0;

  const insertAsset = db.prepare(`
    INSERT OR REPLACE INTO kanji_stroke_assets (
      asset_key, character, unicode_hex, entity_type, kanji_id, variant_label,
      stroke_count, view_box, strokes_json, sanitized_svg, component_tree_json,
      license_id, source_id
    ) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertComponent = db.prepare(`
    INSERT INTO kanji_components (
      kanji_id, component_char, radical_id, component_kind,
      is_formal_radical, is_primary_radical, position, kanjivg_element,
      stroke_indices_json, depth, source_id
    ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const entries = Object.entries(index);

  db.exec("BEGIN");
  try {
    for (const [ch, files] of entries) {
      if (!files || files.length === 0) continue;
      const chosenFile = pickCanonicalSvgFile(ch, files);
      const svgPath = path.join(PATHS.kanjivgKanjiDir, chosenFile);
      if (!fs.existsSync(svgPath)) continue;

      const rawSvg = fs.readFileSync(svgPath, "utf8");
      const parsed = parseAndSanitizeKanjiVgSvg(rawSvg);
      if (!parsed || parsed.strokes.length === 0) continue;

      const assetKey = chosenFile.replace(/\.svg$/i, "").toLowerCase();
      const unicodeHex = charToUnicodeHex(ch);
      const kanjiId = kanjiIdByChar.get(ch) ?? null;
      const entityType = classifyEntityType(ch, kanjiId);

      insertAsset.run(
        assetKey,
        ch,
        unicodeHex,
        entityType,
        kanjiId,
        parsed.strokes.length,
        parsed.viewBox,
        JSON.stringify(parsed.strokes),
        null, // synthesized on demand via renderSvgFromStrokes()
        parsed.componentTree ? JSON.stringify(parsed.componentTree) : null,
        LICENSE_IDS.ccBySa3,
        SOURCE_IDS.kanjivg
      );

      assetKeyByChar.set(ch, { assetKey, strokeCount: parsed.strokes.length });
      assetCount++;
      if (kanjiId) kanjiMatchedCount++;
      if (entityType === "hiragana") hiraganaCount++;
      if (entityType === "katakana") katakanaCount++;

      // Populate kanji_components strictly for matched KANJIDIC2 kanji
      if (kanjiId && parsed.flatComponents.length > 0) {
        const seen = new Set<string>();
        for (const comp of parsed.flatComponents) {
          const dedupKey = `${comp.kanjivgElement}|${comp.position ?? ""}|${comp.isFormalRadical}|${comp.depth}`;
          if (seen.has(dedupKey)) continue;
          seen.add(dedupKey);
          insertComponent.run(
            kanjiId,
            comp.componentChar,
            comp.isFormalRadical ? "formal_radical" : "visual_component",
            comp.isFormalRadical,
            comp.isPrimaryRadical,
            comp.position,
            comp.kanjivgElement,
            comp.strokeIndices.length > 0 ? JSON.stringify(comp.strokeIndices) : null,
            comp.depth,
            SOURCE_IDS.kanjivg
          );
          componentsInserted++;
        }
      }
    }

    db.prepare(`UPDATE dataset_versions SET record_count = ? WHERE id = 'ver_kanjivg_head'`).run(assetCount);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return {
    assetCount,
    kanjiMatchedCount,
    hiraganaCount,
    katakanaCount,
    componentsInserted,
    requiredAssetsPresent: {
      sun: assetKeyByChar.has("日"),
      hiraA: assetKeyByChar.has("あ"),
      kataA: assetKeyByChar.has("ア"),
    },
    assetKeyByChar,
  };
}
