import { NextResponse } from "next/server";
import { generateExercises } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const data = generateExercises({
      mode: searchParams.get("mode"),
      courseId: searchParams.get("courseId"),
      level: searchParams.get("level"),
      category: searchParams.get("category"),
      count: searchParams.get("count"),
      targetIds: searchParams.get("targetIds"),
      seed: searchParams.get("seed"),
    });
    return NextResponse.json(data);
  } catch (err) {
    console.error("[GET /api/jp/exercises]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate exercises." },
      { status: 500 }
    );
  }
}
