import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";

import {
  comparePublish,
  folderProblems,
  gifsOverGuide,
  headersFile,
  LIVE_MANIFEST,
  LIVE_MANIFEST_VERSION,
  liveProblems,
  localManifest,
  MAX_FILE_BYTES,
  MAX_FILES,
  parseLiveManifest,
  unapprovedFiles,
  wranglerConfig,
} from "./clips/media-files.mjs";
import { clipsDir, filesDir, REPO_ROOT, workDir } from "./clips/paths.mjs";
import { IMMUTABLE_CACHE_CONTROL } from "./media-range.mjs";

const ORIGIN = "https://adapttable-media.example.com";
const sha = (text) => createHash("sha256").update(text).digest("hex");
const entry = (text) => ({ bytes: Buffer.byteLength(text), sha256: sha(text) });
const list = (files) => ({ version: LIVE_MANIFEST_VERSION, files });

const VIDEO = "video/vue/element-plus/pivot-v1.mp4";
const GIF = "vue/element-plus/pivot-v1.gif";
const POSTER = "vue/element-plus/pivot-v1.jpg";

/** A folder of clips on disk, removed when the test ends. */
function folder(t, files) {
  const directory = mkdtempSync(join(tmpdir(), "clip-files-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  for (const [path, text] of Object.entries(files)) {
    const file = join(directory, ...path.split("/"));
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  return directory;
}

describe("where the clips are kept", () => {
  it("uses .clips in the repository unless CLIPS_DIR names a folder", () => {
    assert.equal(clipsDir({}), join(REPO_ROOT, ".clips"));
    assert.equal(clipsDir({ CLIPS_DIR: "  " }), join(REPO_ROOT, ".clips"));
    assert.equal(clipsDir({ CLIPS_DIR: "/srv/clips" }), "/srv/clips");
    assert.equal(
      clipsDir({ CLIPS_DIR: "../clips" }),
      join(REPO_ROOT, "..", "clips")
    );
  });

  it("keeps what is published apart from the recorder's working files", () => {
    assert.equal(filesDir("/srv/clips"), join("/srv/clips", "files"));
    assert.equal(workDir("/srv/clips"), join("/srv/clips", "work"));
  });
});

describe("the list of the folder", () => {
  it("lists every clip with its size and hash, and not its own two files", (t) => {
    const directory = folder(t, {
      [VIDEO]: "video",
      [GIF]: "gif bytes",
      [POSTER]: "poster",
      [LIVE_MANIFEST]: "{}",
      _headers: "/vue/*",
    });
    assert.deepEqual(
      localManifest(directory),
      list({
        [POSTER]: entry("poster"),
        [GIF]: entry("gif bytes"),
        [VIDEO]: entry("video"),
      })
    );
    // In path order, so the published list reads the same each time.
    assert.deepEqual(Object.keys(localManifest(directory).files), [
      VIDEO,
      GIF,
      POSTER,
    ]);
  });

  it("says that nothing is recorded when the folder does not exist", () => {
    assert.throws(
      () => localManifest(join(tmpdir(), "no-such-clips-folder", "files")),
      /record the clips first/
    );
  });
});

describe("the list the origin serves", () => {
  it("reads a valid list", () => {
    const live = list({ [GIF]: entry("gif") });
    assert.deepEqual(parseLiveManifest(JSON.stringify(live)), live);
  });

  it("refuses anything else, so a publish cannot mistake it for an empty origin", () => {
    const refuse = (text) =>
      assert.throws(() => parseLiveManifest(text), /live manifest/);
    refuse("<html>not found</html>");
    refuse("{}");
    refuse(JSON.stringify({ version: 2, files: {} }));
    refuse(JSON.stringify({ version: LIVE_MANIFEST_VERSION, files: [] }));
    refuse(JSON.stringify(list({ [GIF]: { bytes: 3, sha256: "abc" } })));
    refuse(JSON.stringify(list({ [GIF]: { bytes: "3", sha256: sha("x") } })));
    // A path that would be written outside the folder when it is pulled.
    refuse(JSON.stringify(list({ "../outside.gif": entry("x") })));
    refuse(JSON.stringify(list({ "/etc/outside.gif": entry("x") })));
    refuse(JSON.stringify(list({ "vue//pivot.gif": entry("x") })));
  });
});

describe("what a publish would change", () => {
  const live = list({ [VIDEO]: entry("video"), [GIF]: entry("gif") });

  it("adds new files and leaves live ones as they are", () => {
    const local = list({
      [VIDEO]: entry("video"),
      [GIF]: entry("gif"),
      [POSTER]: entry("poster"),
    });
    assert.deepEqual(comparePublish(local, live), {
      added: [POSTER],
      unchanged: [VIDEO, GIF],
      missing: [],
      changed: [],
    });
  });

  it("names a live file that would disappear", () => {
    const local = list({ [VIDEO]: entry("video") });
    assert.deepEqual(comparePublish(local, live).missing, [GIF]);
  });

  it("names a live file whose bytes changed under the same name", () => {
    const local = list({
      [VIDEO]: entry("video"),
      [GIF]: entry("another gif"),
    });
    const change = comparePublish(local, live);
    assert.deepEqual(change.changed, [GIF]);
    assert.deepEqual(change.unchanged, [VIDEO]);
  });

  it("treats everything as new on the first publish", () => {
    const local = list({ [VIDEO]: entry("video"), [GIF]: entry("gif") });
    assert.deepEqual(comparePublish(local, null), {
      added: [VIDEO, GIF],
      unchanged: [],
      missing: [],
      changed: [],
    });
  });
});

describe("a folder that can be published", () => {
  const good = list({
    [VIDEO]: entry("video"),
    [GIF]: entry("gif"),
    [POSTER]: entry("poster"),
  });

  it("finds nothing wrong with clips that are all there", () => {
    assert.deepEqual(folderProblems(good, [VIDEO, GIF, POSTER]), []);
  });

  it("names a clip the record has and the folder lacks", () => {
    const problems = folderProblems(good, [VIDEO, "react/mantine/tour-v1.gif"]);
    assert.equal(problems.length, 1);
    assert.match(problems[0], /react\/mantine\/tour-v1\.gif is in the record/);
  });

  it("names a file that is not a clip, too large, or in the wrong folder", () => {
    const stray = folderProblems(
      list({ ".DS_Store": entry("x"), "vue/notes.txt": entry("x") }),
      []
    );
    assert.equal(stray.length, 2);
    assert.match(stray[0], /\.DS_Store is not a clip/);

    const large = folderProblems(
      list({ [GIF]: { bytes: MAX_FILE_BYTES + 1, sha256: sha("x") } }),
      []
    );
    assert.equal(large.length, 1);
    assert.match(large[0], /over the/);

    const misplaced = folderProblems(
      list({
        "vue/element-plus/pivot-v1.mp4": entry("video"),
        "video/vue/element-plus/pivot-v1.gif": entry("gif"),
      }),
      []
    );
    assert.equal(misplaced.length, 2);
    assert.match(misplaced[0], /wrong folder/);
  });

  it("refuses more files than a Worker holds", () => {
    const files = {};
    for (let index = 0; index < MAX_FILES - 1; index++) {
      files[`vue/kit/clip-v${String(index)}.gif`] = { bytes: 1, sha256: "x" };
    }
    // With the list and the headers file, one more than fits.
    const problems = folderProblems(list(files), []);
    assert.equal(problems.length, 1);
    assert.match(problems[0], /a Worker holds/);
    delete files["vue/kit/clip-v0.gif"];
    assert.deepEqual(folderProblems(list(files), []), []);
  });

  it("names a file a failed recording left, and none that is recorded or live", () => {
    const left = "vue/element-plus/tree-v1.jpg";
    const local = list({ ...good.files, [left]: entry("poster") });
    assert.deepEqual(unapprovedFiles(local, [VIDEO, GIF], null), [
      POSTER,
      left,
    ]);
    assert.deepEqual(
      unapprovedFiles(local, [VIDEO, GIF], list({ [POSTER]: entry("poster") })),
      [left]
    );
  });

  it("lists the GIFs over the size guide, largest first", () => {
    const sized = list({
      "a/one-v1.gif": { bytes: 900, sha256: "x" },
      "a/two-v1.gif": { bytes: 1500, sha256: "x" },
      "a/three-v1.gif": { bytes: 3000, sha256: "x" },
      "video/a/three-v1.mp4": { bytes: 9000, sha256: "x" },
    });
    assert.deepEqual(gifsOverGuide(sized, 1000), [
      { path: "a/three-v1.gif", bytes: 3000 },
      { path: "a/two-v1.gif", bytes: 1500 },
    ]);
  });
});

describe("what the publish writes for the Worker", () => {
  it("caches every folder of clips for a year, and not the list", () => {
    const headers = headersFile(
      list({
        [VIDEO]: entry("video"),
        [GIF]: entry("gif"),
        "react/mantine/tour-v1.gif": entry("gif"),
      })
    );
    assert.equal(
      headers,
      ["react", "video", "vue"]
        .map(
          (name) => `/${name}/*\n  Cache-Control: ${IMMUTABLE_CACHE_CONTROL}\n`
        )
        .join("")
    );
    assert.equal(headers.includes(LIVE_MANIFEST), false);
  });

  it("configures a Worker that only serves the folder, on the media host", () => {
    const config = wranglerConfig({
      origin: ORIGIN,
      worker: "/repo/scripts/media-worker.mjs",
      assets: "./files",
      compatibilityDate: "2026-09-24",
    });
    assert.equal(config.name, "adapttable-media");
    assert.deepEqual(config.routes, [
      { pattern: "adapttable-media.example.com", custom_domain: true },
    ]);
    assert.equal(config.main, "/repo/scripts/media-worker.mjs");
    assert.equal(config.compatibility_date, "2026-09-24");
    assert.equal(config.workers_dev, false);
    assert.equal(config.assets.directory, "./files");
    assert.equal(config.assets.binding, "ASSETS");
    // Only the videos run the Worker; the GIFs and posters are plain files.
    assert.deepEqual(config.assets.run_worker_first, ["/video/*"]);
  });
});

describe("checking the origin after a deploy", () => {
  const local = list({
    [VIDEO]: { bytes: 5000, sha256: sha("video") },
    [GIF]: entry("gif"),
  });

  /** An origin that serves `local`, with what a test changes about it. */
  function origin(changes = {}) {
    const answers = {
      manifest: () => new Response(JSON.stringify(local)),
      image: () =>
        new Response("gif", {
          headers: { "Cache-Control": IMMUTABLE_CACHE_CONTROL },
        }),
      video: () =>
        new Response(Uint8Array.from([0, 1]), {
          status: 206,
          headers: { "Content-Range": "bytes 0-1/5000" },
        }),
      ...changes,
    };
    const asked = [];
    const fetch = (address, init = {}) => {
      asked.push({ address, init });
      const { pathname } = new URL(address);
      if (pathname === `/${LIVE_MANIFEST}`)
        return Promise.resolve(answers.manifest());
      if (pathname.endsWith(".mp4")) return Promise.resolve(answers.video());
      return Promise.resolve(answers.image());
    };
    return { fetch, asked };
  }

  it("finds nothing wrong with an origin that serves what was published", async () => {
    const { fetch, asked } = origin();
    assert.deepEqual(await liveProblems({ fetch, origin: ORIGIN, local }), []);
    assert.equal(asked.length, 3);
    assert.equal(asked[2].address, `${ORIGIN}/${VIDEO}`);
    assert.equal(asked[2].init.headers.Range, "bytes=0-1");
  });

  it("names a list that is missing or is not the one published", async () => {
    const missing = origin({
      manifest: () => new Response("not found", { status: 404 }),
    });
    assert.match(
      (await liveProblems({ fetch: missing.fetch, origin: ORIGIN, local }))[0],
      /manifest\.json answers 404/
    );
    const stale = origin({
      manifest: () =>
        new Response(JSON.stringify(list({ [GIF]: entry("gif") }))),
    });
    assert.match(
      (await liveProblems({ fetch: stale.fetch, origin: ORIGIN, local }))[0],
      /not the list that was published \(1 not live, 0 only live, 0 different\)/
    );
  });

  it("names a clip that is not cached for a year", async () => {
    const { fetch } = origin({
      image: () =>
        new Response("gif", {
          headers: { "Cache-Control": "public, max-age=0, must-revalidate" },
        }),
    });
    const problems = await liveProblems({ fetch, origin: ORIGIN, local });
    assert.equal(problems.length, 1);
    assert.match(problems[0], /pivot-v1\.gif answers 200 with Cache-Control/);
  });

  it("names a video that is not answered in byte ranges", async () => {
    const { fetch } = origin({
      video: () => new Response(new Uint8Array(5000), { status: 200 }),
    });
    const problems = await liveProblems({ fetch, origin: ORIGIN, local });
    assert.equal(problems.length, 1);
    assert.match(problems[0], /answers a range with 200, 5000 bytes/);
  });
});
