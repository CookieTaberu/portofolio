import { NextResponse } from "next/server";
import { listVocabulary } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const curatedParam = searchParams.get("curatedOnly");
    const data = listVocabulary({
      level: searchParams.get("level"),
      courseId: searchParams.get("courseId"),
      mode: searchParams.get("mode"),
      q: searchParams.get("q"),
      pos: searchParams.get("pos"),
      commonOnly: searchParams.get("commonOnly") === "1" || searchParams.get("commonOnly") === "true",
      curatedOnly: curatedParam === null ? undefined : curatedParam !== "0" && curatedParam !== "false",
      limit: searchParams.get("limit"),
      offset: searchParams.get("offset"),
    });
    return NextResponse.json(data);
  } catch (err) {
    console.error("[GET /api/jp/vocabulary]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load vocabulary." },
      { status: 500 }
    );
  }
}
