import { NextResponse } from "next/server";
import { decodeCharParam, getStrokeAsset } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ char: string }> }
) {
  try {
    const { char } = await context.params;
    const { searchParams } = new URL(request.url);
    const decoded = decodeCharParam(char);
    const format = searchParams.get("format")?.toLowerCase();
    const showNumbers = searchParams.get("numbers") !== "0";

    const asset = getStrokeAsset(decoded, { showNumbers });

    if (format === "svg") {
      if (!asset.available) {
        return NextResponse.json(asset, { status: 404 });
      }
      return new NextResponse(asset.svg, {
        status: 200,
        headers: {
          "Content-Type": "image/svg+xml; charset=utf-8",
          "Cache-Control": "public, max-age=86400, immutable",
        },
      });
    }

    return NextResponse.json(asset, {
      headers: { "Cache-Control": asset.available ? "public, max-age=86400" : "no-store" },
    });
  } catch (err) {
    console.error("[GET /api/jp/stroke/[char]]", err);
    return NextResponse.json(
      { error: "Could not load stroke data. Please try again." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
