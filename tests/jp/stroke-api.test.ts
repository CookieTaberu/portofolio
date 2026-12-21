import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { GET } from "../../src/app/api/jp/stroke/[char]/route";
import { closeAllDbs, getCanonicalDb } from "../../src/lib/jp/db/sqlite";

function stroke(glyph: string, query = "") {
  const char = encodeURIComponent(glyph);
  return GET(new Request(`https://jlpt.example/api/jp/stroke/${char}${query}`), {
    params: Promise.resolve({ char }),
  });
}

describe("stroke API", () => {
  after(closeAllDbs);

  it("returns three verified strokes for あ and reuses the connection", async () => {
    const response = await stroke("あ");
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.available, true);
    assert.equal(data.character, "あ");
    assert.equal(data.strokes.length, 3);
    for (const path of data.strokes) assert.match(path.d, /^M/);
    const db = getCanonicalDb();
    const katakana = await (await stroke("ア")).json();
    assert.equal(katakana.strokes.length, 2);
    assert.equal(getCanonicalDb(), db);
  });

  it("serves real SVG paths and distinguishes missing characters", async () => {
    const svg = await stroke("あ", "?format=svg");
    assert.equal(svg.status, 200);
    assert.match(svg.headers.get("content-type") ?? "", /image\/svg\+xml/);
    assert.equal((await svg.text()).match(/<path /g)?.length, 3);
    const missing = await stroke("🪐");
    assert.equal(missing.status, 200);
    assert.equal((await missing.json()).available, false);
    assert.equal(missing.headers.get("cache-control"), "no-store");
    assert.equal((await stroke("🪐", "?format=svg")).status, 404);
  });
});
