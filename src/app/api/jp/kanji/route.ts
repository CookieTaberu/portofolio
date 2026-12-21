import { NextResponse } from "next/server";
import { listKanji } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const data = listKanji({
      level: searchParams.get("level"),
      radical: searchParams.get("radical"),
      minStrokes: searchParams.get("minStrokes"),
      maxStrokes: searchParams.get("maxStrokes"),
      grade: searchParams.get("grade"),
      q: searchParams.get("q"),
      limit: searchParams.get("limit"),
      offset: searchParams.get("offset"),
    });
    return NextResponse.json(data);
  } catch (err) {
    console.error("[GET /api/jp/kanji]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load kanji list." },
      { status: 500 }
    );
  }
}
