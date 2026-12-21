import { NextResponse } from "next/server";
import { searchDictionary } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const data = searchDictionary({
      q: searchParams.get("q"),
      type: searchParams.get("type"),
      level: searchParams.get("level"),
      radical: searchParams.get("radical"),
      minStrokes: searchParams.get("minStrokes"),
      maxStrokes: searchParams.get("maxStrokes"),
      pos: searchParams.get("pos"),
      page: searchParams.get("page"),
      pageSize: searchParams.get("pageSize"),
    });
    return NextResponse.json(data);
  } catch (err) {
    console.error("[GET /api/jp/dictionary]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Dictionary search failed." },
      { status: 500 }
    );
  }
}
