import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const BYPASS_PREFIXES = [
  "/_next",
  "/api",
  "/jp",
  "/favicon.svg",
  "/tatak-wordmark.svg",
  "/robots.txt",
  "/sitemap.xml",
  "/opengraph-image",
];

export function middleware(request: NextRequest) {
  const host = (request.headers.get("host") || "").toLowerCase().split(":")[0];
  if (!host.startsWith("jlpt.") && !host.startsWith("jp.")) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  if (
    BYPASS_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    )
  ) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? "/jp" : `/jp${pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.svg|tatak-wordmark.svg|.*\\.(?:svg|png|jpg|jpeg|webp|ico|css|js|map|woff2?)$).*)",
  ],
};
