import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { middleware } from "../../src/middleware";
import { studyOrigin } from "../../src/lib/jp/routing";

const study = new URL(studyOrigin).host;
const portal = study.replace(/^jlpt\./, "");

function route(host: string, path: string) {
  return middleware(new NextRequest(`https://${host}${path}`, { headers: { host } }));
}

describe("JLPT public URLs", () => {
  it("redirects old URLs once, preserving paths and repeated query parameters", () => {
    for (const host of [portal, `www.${portal}`, study, `jp.${portal}`]) {
      for (const path of ["/", "/foundations/hiragana", "/dictionary?q=%E7%8C%AB&k=a&k=b"]) {
        const res = route(host, path === "/" ? "/jp" : `/jp${path}`);
        assert.equal(res.status, 308);
        assert.equal(res.headers.get("location"), studyOrigin + path);
        const next = route(study, path);
        assert.equal(next.headers.get("location"), null);
        assert.equal(next.headers.get("x-middleware-rewrite"),
          studyOrigin + (path === "/" ? "/jp" : `/jp${path}`));
      }
    }
  });

  it("canonicalizes the legacy subdomain without dropping the course path", () => {
    assert.equal(route(`jp.${portal}`, "/learn/n5").headers.get("location"),
      studyOrigin + "/learn/n5");
  });

  it("leaves the portal, previews, API and assets alone", () => {
    for (const [host, path] of [
      [portal, "/"], [portal, "/home"], [portal, "/jpx"],
      ["localhost:3000", "/jp"], ["preview.vercel.app", "/jp/dashboard"],
      [portal, "/api/jp/learner"], [study, "/api/jp/dictionary?q=test"],
      [`jp.${portal}`, "/api/jp/courses"], [study, "/_next/static/app.js"],
      [study, "/favicon.svg"], [study, "/robots.txt"],
    ]) {
      assert.equal(route(host, path).headers.get("x-middleware-next"), "1", host + path);
    }
  });
});
