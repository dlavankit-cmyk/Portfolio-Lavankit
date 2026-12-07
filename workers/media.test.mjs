import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "./media.mjs";

const bytes = Uint8Array.of(10, 20, 30, 40, 50);
const base = "https://example.com";
function request(range, { length = true, method = "GET", path = "/media/demo.mp4", ifRange } = {}) {
  const headers = new Headers();
  if (range) headers.set("Range", range);
  if (ifRange) headers.set("If-Range", ifRange);
  return worker.fetch(new Request(base + path, { headers, method }), {
    ASSETS: {
      async fetch(req) {
        if (req.headers.has("Range")) return new Response("unchanged");
        const headers = { "ETag": '"v1"', "Content-Type": "video/mp4" };
        if (length) headers["Content-Length"] = bytes.length;
        return new Response(req.method === "HEAD" ? null : new ReadableStream({
          start(c) {
            c.enqueue(bytes.slice(0, 2));
            c.enqueue(bytes.slice(2));
            c.close();
          },
        }), { headers });
      },
    },
  });
}

test("serves Safari's two-byte probe and valid byte ranges", async () => {
  for (const [range, contentRange, expected] of [
    ["bytes=0-1", "bytes 0-1/5", [10, 20]],
    ["bytes=1-3", "bytes 1-3/5", [20, 30, 40]],
    ["bytes=3-", "bytes 3-4/5", [40, 50]],
    ["bytes=-2", "bytes 3-4/5", [40, 50]],
    ["bytes=2-10", "bytes 2-4/5", [30, 40, 50]],
  ]) {
    for (const length of [false, true]) {
      const r = await request(range, { length });
      assert.equal(r.status, 206);
      assert.equal(r.headers.get("Content-Range"), contentRange);
      assert.equal(r.headers.get("Content-Length"), String(expected.length));
      assert.equal(r.headers.get("Accept-Ranges"), "bytes");
      assert.deepEqual([...new Uint8Array(await r.arrayBuffer())], expected);
    }
  }
});

test("handles an unsatisfiable range and leaves other requests alone", async () => {
  for (const range of ["bytes=5-", "bytes=-0", "bytes=3-1"]) {
    const r = await request(range);
    assert.equal(r.status, 416);
    assert.equal(r.headers.get("Content-Range"), "bytes */5");
  }
  assert.equal((await request(undefined)).status, 200);
  assert.equal(await (await request("bytes=0-1", { path: "/other" })).text(), "unchanged");
  assert.equal(await (await request("bytes=0-1,3-4")).text(), "unchanged");
  assert.equal((await request("bytes=0-1", { ifRange: '"outdated"' })).status, 200);
  assert.equal((await request("bytes=0-1", { ifRange: '"v1"' })).status, 206);
});
