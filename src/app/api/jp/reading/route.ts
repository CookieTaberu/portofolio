import { NextResponse } from "next/server";
import { listReadingPassages } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const data = listReadingPassages({
      level: searchParams.get("level"),
      textType: searchParams.get("textType"),
      unitId: searchParams.get("unitId"),
    });
    return NextResponse.json(data);
  } catch (err) {
    console.error("[GET /api/jp/reading]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load reading passages." },
      { status: 500 }
    );
  }
}
