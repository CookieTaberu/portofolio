import { NextResponse } from "next/server";
import { analyzeJapaneseText } from "@/lib/jp/engine";
import { createAnalyzerKanjiLookup, createAnalyzerVocabLookup } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_TEXT_LENGTH = 4000;

interface AnalyzeBody {
  text?: unknown;
  masteredIds?: unknown;
  masteredKanji?: unknown;
  heuristicCoverageThreshold?: unknown;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as AnalyzeBody | null;
    if (!body || typeof body.text !== "string") {
      return NextResponse.json(
        { error: 'Request body must include a string "text" field.' },
        { status: 400 }
      );
    }

    const text = body.text.trim();
    if (!text) {
      return NextResponse.json(
        { error: 'Field "text" must not be empty.' },
        { status: 400 }
      );
    }
    if (text.length > MAX_TEXT_LENGTH) {
      return NextResponse.json(
        { error: `Text exceeds maximum length of ${MAX_TEXT_LENGTH} characters.` },
        { status: 400 }
      );
    }

    const knownVocabIds = Array.isArray(body.masteredIds)
      ? new Set(body.masteredIds.filter((x): x is string => typeof x === "string" && x.length > 0))
      : undefined;

    const knownKanjiChars = Array.isArray(body.masteredKanji)
      ? new Set(body.masteredKanji.filter((x): x is string => typeof x === "string" && x.length > 0))
      : undefined;

    const thresholdRaw =
      typeof body.heuristicCoverageThreshold === "number" &&
      body.heuristicCoverageThreshold > 0 &&
      body.heuristicCoverageThreshold <= 1
        ? body.heuristicCoverageThreshold
        : undefined;

    const lookupVocab = createAnalyzerVocabLookup();
    const lookupKanji = createAnalyzerKanjiLookup();

    const result = analyzeJapaneseText(text, lookupVocab, lookupKanji, {
      knownVocabIds,
      knownKanjiChars,
      ...(thresholdRaw !== undefined ? { heuristicCoverageThreshold: thresholdRaw } : {}),
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("[POST /api/jp/analyze]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to analyze text." },
      { status: 500 }
    );
  }
}
