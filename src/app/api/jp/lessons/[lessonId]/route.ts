import { NextResponse } from "next/server";
import { getLessonDetail } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ lessonId: string }> }
) {
  try {
    const { lessonId } = await context.params;
    const lesson = getLessonDetail(decodeURIComponent(lessonId));
    if (!lesson) {
      return NextResponse.json({ error: `Lesson "${lessonId}" not found.` }, { status: 404 });
    }
    return NextResponse.json(lesson);
  } catch (err) {
    console.error("[GET /api/jp/lessons/[lessonId]]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load lesson." },
      { status: 500 }
    );
  }
}
