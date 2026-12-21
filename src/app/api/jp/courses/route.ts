import { NextResponse } from "next/server";
import { listCourses } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = listCourses();
    return NextResponse.json(data);
  } catch (err) {
    console.error("[GET /api/jp/courses]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load courses." },
      { status: 500 }
    );
  }
}
