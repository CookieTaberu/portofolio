import { NextResponse } from "next/server";
import { listGrammar } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limitRaw = searchParams.get("limit");
    const offsetRaw = searchParams.get("offset");
    const data = listGrammar({
      level: searchParams.get("level"),
      mode: searchParams.get("mode"),
      category: searchParams.get("category"),
      q: searchParams.get("q"),
      limit: limitRaw ? Number.parseInt(limitRaw, 10) : undefined,
      offset: offsetRaw ? Number.parseInt(offsetRaw, 10) : undefined,
    });
    return NextResponse.json(data);
  } catch (err) {
    console.error("[GET /api/jp/grammar]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load grammar patterns." },
      { status: 500 }
    );
  }
}
