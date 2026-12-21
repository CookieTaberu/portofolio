import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { hasJpPrefix, publicStudyPath, studyOrigin } from "./lib/jp/routing";

const studyHost = new URL(studyOrigin).hostname;
const portalHost = studyHost.replace(/^(jlpt|jp)\./, "");

const BYPASS_PREFIXES = [
  "/_next",
  "/api",
  "/favicon.svg",
  "/tatak-wordmark.svg",
  "/robots.txt",
  "/sitemap.xml",
  "/opengraph-image",
];

export function middleware(request: NextRequest) {
  const host = (request.headers.get("host") || "").toLowerCase().split(":")[0];
  const { pathname } = request.nextUrl;
  const isStudyHost = host === studyHost || host.startsWith("jlpt.") || host.startsWith("jp.");
  const isPortal = host === portalHost || host === `www.${portalHost}`;
  const isAlias = host === `jp.${portalHost}` && host !== studyHost;
  const prefixed = hasJpPrefix(pathname);

  // Keep direct /jp routes usable on local and preview deployments.
  if (!isStudyHost && !(isPortal && prefixed)) return NextResponse.next();
  if (
    BYPASS_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    )
  ) {
    return NextResponse.next();
  }

  if (prefixed || isAlias) {
    const target = new URL(isPortal || isAlias || host === studyHost ? studyOrigin : request.url);
    target.pathname = publicStudyPath(pathname);
    target.search = request.nextUrl.search;
    return NextResponse.redirect(target, 308);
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
