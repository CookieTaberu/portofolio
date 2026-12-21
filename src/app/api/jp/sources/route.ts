import { NextResponse } from "next/server";
import { getSourcesInfo } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = getSourcesInfo();
    return NextResponse.json(data);
  } catch (err) {
    console.error("[GET /api/jp/sources]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load dataset sources." },
      { status: 500 }
    );
  }
}
