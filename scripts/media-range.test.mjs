import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  IMMUTABLE_CACHE_CONTROL,
  mediaHandler,
  parseRange,
} from "./media-range.mjs";
import mediaWorker from "./media-worker.mjs";
import siteWorker from "./site-worker.mjs";

const ORIGIN = "https://media.example";
const VIDEO = Uint8Array.from({ length: 100 }, (_, index) => index);
const ETAG = '"clip-v1"';

/** Static assets that hold one video and one GIF, and record what was asked. */
function assets() {
  const seen = [];
  return {
    seen,
    ASSETS: {
      fetch(request) {
        seen.push(request);
        const { pathname } = new URL(request.url);
        if (pathname === "/kit/clip-v1.mp4") {
          if (request.headers.get("If-None-Match") === ETAG) {
            return Promise.resolve(
              new Response(null, { status: 304, headers: { ETag: ETAG } })
            );
          }
          return Promise.resolve(
            new Response(request.method === "HEAD" ? null : VIDEO, {
              status: 200,
              headers: {
                "Content-Type": "video/mp4",
                "Content-Length": String(VIDEO.length),
                "Cache-Control": "public, max-age=0, must-revalidate",
                ETag: ETAG,
              },
            })
          );
        }
        if (pathname === "/kit/clip-v1.gif") {
          return Promise.resolve(
            new Response("gif", { headers: { "Content-Type": "image/gif" } })
          );
        }
        return Promise.resolve(new Response("not found", { status: 404 }));
      },
    },
  };
}

const ask = (path, init) => new Request(`${ORIGIN}${path}`, init);
const bytesOf = async (response) => [
  ...new Uint8Array(await response.arrayBuffer()),
];

describe("parseRange", () => {
  it("reads a closed range, an open end and the last bytes", () => {
    assert.deepEqual(parseRange("bytes=0-1", 100), { start: 0, end: 1 });
    assert.deepEqual(parseRange("bytes=40-", 100), { start: 40, end: 99 });
    assert.deepEqual(parseRange("bytes=-10", 100), { start: 90, end: 99 });
    assert.deepEqual(parseRange(" bytes=5-5 ", 100), { start: 5, end: 5 });
  });

  it("stops a range at the end of the file", () => {
    assert.deepEqual(parseRange("bytes=90-500", 100), { start: 90, end: 99 });
    assert.deepEqual(parseRange("bytes=-500", 100), { start: 0, end: 99 });
  });

  it("answers the whole file when the header is not one byte range", () => {
    assert.equal(parseRange(null, 100), null);
    assert.equal(parseRange(undefined, 100), null);
    assert.equal(parseRange("", 100), null);
    assert.equal(parseRange("bytes=-", 100), null);
    assert.equal(parseRange("bytes=0-1,5-6", 100), null);
    assert.equal(parseRange("items=0-1", 100), null);
    assert.equal(parseRange("bytes=9-2", 100), null);
  });

  it("refuses a range that starts past the file", () => {
    assert.equal(parseRange("bytes=100-", 100), "unsatisfiable");
    assert.equal(parseRange("bytes=100-200", 100), "unsatisfiable");
    assert.equal(parseRange("bytes=-0", 100), "unsatisfiable");
    assert.equal(parseRange("bytes=0-", 0), "unsatisfiable");
    assert.equal(parseRange("bytes=-5", 0), "unsatisfiable");
  });
});

describe("mediaHandler", () => {
  it("answers the first bytes of a video as a partial response", async () => {
    const { ASSETS, seen } = assets();
    const response = await mediaHandler()(
      ask("/kit/clip-v1.mp4", { headers: { Range: "bytes=0-1" } }),
      { ASSETS }
    );
    assert.equal(response.status, 206);
    assert.equal(response.headers.get("Content-Range"), "bytes 0-1/100");
    assert.equal(response.headers.get("Content-Length"), "2");
    assert.equal(response.headers.get("Accept-Ranges"), "bytes");
    assert.equal(response.headers.get("Content-Type"), "video/mp4");
    assert.deepEqual(await bytesOf(response), [0, 1]);
    // The assets are asked for the whole file, never for the range.
    assert.equal(seen[0].headers.get("Range"), null);
  });

  it("answers an open range and the last bytes", async () => {
    const { ASSETS } = assets();
    const handler = mediaHandler();
    const tail = await handler(
      ask("/kit/clip-v1.mp4", { headers: { Range: "bytes=97-" } }),
      { ASSETS }
    );
    assert.equal(tail.status, 206);
    assert.equal(tail.headers.get("Content-Range"), "bytes 97-99/100");
    assert.deepEqual(await bytesOf(tail), [97, 98, 99]);

    const suffix = await handler(
      ask("/kit/clip-v1.mp4", { headers: { Range: "bytes=-2" } }),
      { ASSETS }
    );
    assert.equal(suffix.headers.get("Content-Range"), "bytes 98-99/100");
    assert.deepEqual(await bytesOf(suffix), [98, 99]);

    const past = await handler(
      ask("/kit/clip-v1.mp4", { headers: { Range: "bytes=90-999" } }),
      { ASSETS }
    );
    assert.equal(past.headers.get("Content-Range"), "bytes 90-99/100");
    assert.equal(past.headers.get("Content-Length"), "10");
  });

  it("refuses a range that starts past the file", async () => {
    const { ASSETS } = assets();
    const response = await mediaHandler()(
      ask("/kit/clip-v1.mp4", { headers: { Range: "bytes=100-" } }),
      { ASSETS }
    );
    assert.equal(response.status, 416);
    assert.equal(response.headers.get("Content-Range"), "bytes */100");
    assert.deepEqual(await bytesOf(response), []);
  });

  it("answers the whole video for several ranges or a reversed one", async () => {
    const { ASSETS } = assets();
    const handler = mediaHandler();
    for (const range of ["bytes=0-1,5-6", "bytes=9-2"]) {
      const response = await handler(
        ask("/kit/clip-v1.mp4", { headers: { Range: range } }),
        { ASSETS }
      );
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("Content-Range"), null);
      assert.equal((await bytesOf(response)).length, 100);
    }
  });

  it("answers the whole video, marked as rangeable, without a Range", async () => {
    const { ASSETS } = assets();
    const response = await mediaHandler()(ask("/kit/clip-v1.mp4"), { ASSETS });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Accept-Ranges"), "bytes");
    assert.equal((await bytesOf(response)).length, 100);
  });

  it("answers HEAD without a body and without cutting a range", async () => {
    const { ASSETS } = assets();
    const response = await mediaHandler()(
      ask("/kit/clip-v1.mp4", {
        method: "HEAD",
        headers: { Range: "bytes=0-1" },
      }),
      { ASSETS }
    );
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Accept-Ranges"), "bytes");
    assert.equal(response.headers.get("Content-Length"), "100");
    assert.deepEqual(await bytesOf(response), []);
  });

  it("honours If-Range: the range when it matches, the file when not", async () => {
    const { ASSETS } = assets();
    const handler = mediaHandler();
    const fresh = await handler(
      ask("/kit/clip-v1.mp4", {
        headers: { Range: "bytes=0-1", "If-Range": ETAG },
      }),
      { ASSETS }
    );
    assert.equal(fresh.status, 206);
    const stale = await handler(
      ask("/kit/clip-v1.mp4", {
        headers: { Range: "bytes=0-1", "If-Range": '"clip-v0"' },
      }),
      { ASSETS }
    );
    assert.equal(stale.status, 200);
    assert.equal((await bytesOf(stale)).length, 100);
  });

  it("passes a revalidation through as not modified", async () => {
    const { ASSETS } = assets();
    const response = await mediaHandler()(
      ask("/kit/clip-v1.mp4", {
        headers: { Range: "bytes=0-1", "If-None-Match": ETAG },
      }),
      { ASSETS }
    );
    assert.equal(response.status, 304);
    assert.deepEqual(await bytesOf(response), []);
  });

  it("passes a missing video through as the assets answered it", async () => {
    const { ASSETS } = assets();
    const response = await mediaHandler()(
      ask("/kit/gone-v1.mp4", { headers: { Range: "bytes=0-1" } }),
      { ASSETS }
    );
    assert.equal(response.status, 404);
    assert.equal(await response.text(), "not found");
  });

  it("leaves other files and other methods to the assets", async () => {
    const { ASSETS, seen } = assets();
    const handler = mediaHandler();
    const gif = ask("/kit/clip-v1.gif", { headers: { Range: "bytes=0-1" } });
    const response = await handler(gif, { ASSETS });
    assert.equal(response.status, 200);
    assert.equal(await response.text(), "gif");
    assert.equal(seen[0], gif);

    const post = ask("/kit/clip-v1.mp4", { method: "POST", body: "x" });
    await handler(post, { ASSETS });
    assert.equal(seen[1], post);
  });
});

describe("the two Workers", () => {
  it("caches a versioned clip for a year on the media origin", async () => {
    const { ASSETS } = assets();
    const whole = await mediaWorker.fetch(ask("/kit/clip-v1.mp4"), { ASSETS });
    assert.equal(whole.headers.get("Cache-Control"), IMMUTABLE_CACHE_CONTROL);
    const part = await mediaWorker.fetch(
      ask("/kit/clip-v1.mp4", { headers: { Range: "bytes=0-1" } }),
      { ASSETS }
    );
    assert.equal(part.status, 206);
    assert.equal(part.headers.get("Cache-Control"), IMMUTABLE_CACHE_CONTROL);
  });

  it("keeps the assets' cache header on the site's videos", async () => {
    const { ASSETS } = assets();
    const part = await siteWorker.fetch(
      ask("/kit/clip-v1.mp4", { headers: { Range: "bytes=0-1" } }),
      { ASSETS }
    );
    assert.equal(part.status, 206);
    assert.equal(
      part.headers.get("Cache-Control"),
      "public, max-age=0, must-revalidate"
    );
  });
});
