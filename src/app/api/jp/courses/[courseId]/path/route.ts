import { NextResponse } from "next/server";
import { getCoursePath } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ courseId: string }> }
) {
  try {
    const { courseId } = await context.params;
    const pathData = getCoursePath(courseId);
    if (!pathData) {
      return NextResponse.json({ error: `Course "${courseId}" not found.` }, { status: 404 });
    }
    return NextResponse.json(pathData);
  } catch (err) {
    console.error("[GET /api/jp/courses/[courseId]/path]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load course path." },
      { status: 500 }
    );
  }
}
