import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { emptyManifest, withLive, withResults } from "./clips/manifest.mjs";
import { kitById } from "./clips/plan.mjs";
import {
  approvalPage,
  escapeHtml,
  formatBytes,
  reportText,
  sizeReport,
} from "./clips/report.mjs";

const MB = 1024 * 1024;
const file = (bytes) => ({ bytes, width: 1280, height: 720 });

const recorded = withResults(emptyManifest(), [
  {
    kit: "react/mantine",
    feature: "pivot",
    version: 2,
    seconds: 8.1,
    files: { mp4: file(200 * 1024), gif: file(1.5 * MB), jpg: file(50 * 1024) },
  },
  {
    kit: "react/mantine",
    feature: "filtering",
    version: 1,
    seconds: 7,
    files: { mp4: file(100 * 1024), gif: file(0.5 * MB), jpg: file(40 * 1024) },
  },
  {
    kit: "vue/element-plus",
    feature: "ai",
    version: 1,
    seconds: 11,
    answers: "scripted",
    files: { mp4: file(300 * 1024), gif: file(2 * MB), jpg: file(60 * 1024) },
  },
  {
    kit: "vue/element-plus",
    feature: "scale",
    version: 1,
    seconds: 7,
    files: { mp4: file(600 * 1024), jpg: file(70 * 1024) },
  },
]);

describe("sizes a person reads", () => {
  it("writes bytes in the unit that fits", () => {
    assert.equal(formatBytes(0), "0 B");
    assert.equal(formatBytes(812), "812 B");
    assert.equal(formatBytes(1024), "1 KB");
    assert.equal(formatBytes(812 * 1024), "812 KB");
    assert.equal(formatBytes(1.5 * MB), "1.5 MB");
    assert.equal(formatBytes(123.4 * MB), "123 MB");
    assert.equal(formatBytes(2.25 * 1024 * MB), "2.3 GB");
  });
});

describe("the size report", () => {
  const report = sizeReport(recorded);

  it("totals the clips, and each kind of file", () => {
    assert.equal(report.clips, 4);
    assert.equal(report.files, 11);
    assert.deepEqual(report.filesOf, { mp4: 4, gif: 3, jpg: 4 });
    assert.equal(report.bytesOf.mp4, 1200 * 1024);
    assert.equal(report.bytesOf.gif, 4 * MB);
    assert.equal(report.bytesOf.jpg, 220 * 1024);
    assert.equal(report.totalBytes, 1420 * 1024 + 4 * MB);
  });

  it("names every GIF over the guide, largest first", () => {
    assert.deepEqual(report.gifsOverGuide, [
      {
        kit: "vue/element-plus",
        feature: "ai",
        path: "vue/element-plus/ai-v1.gif",
        bytes: 2 * MB,
      },
      {
        kit: "react/mantine",
        feature: "pivot",
        path: "react/mantine/pivot-v2.gif",
        bytes: 1.5 * MB,
      },
    ]);
    assert.deepEqual(sizeReport(recorded, 3 * MB).gifsOverGuide, []);
  });

  it("prints the totals and the GIFs over the guide", () => {
    assert.equal(
      reportText(report),
      [
        "4 clips in 11 files, 5.4 MB in all",
        "  mp4: 4 files, 1.2 MB",
        "  gif: 3 files, 4.0 MB",
        "  jpg: 4 files, 220 KB",
        "2 GIFs over 1.0 MB:",
        "  vue/element-plus/ai-v1.gif  2.0 MB",
        "  react/mantine/pivot-v2.gif  1.5 MB",
      ].join("\n")
    );
    assert.match(
      reportText(sizeReport(emptyManifest())),
      /^0 clips in 0 files, 0 B in all\n[\s\S]*No GIF is over 1\.0 MB\.$/
    );
  });
});

describe("the approval page", () => {
  const kits = [kitById("react/mantine"), kitById("vue/element-plus")];
  const page = approvalPage({
    manifest: withLive(
      recorded,
      new Set([
        "video/vue/element-plus/scale-v1.mp4",
        "vue/element-plus/scale-v1.jpg",
      ])
    ),
    kits,
    features: ["pivot", "scale", "ai"],
    filesFolder: "files",
  });

  it("plays each clip from the clips folder, with its poster and its size", () => {
    assert.match(
      page,
      /<video src="files\/video\/react\/mantine\/pivot-v2\.mp4" poster="files\/react\/mantine\/pivot-v2\.jpg" width="1280" height="720" muted loop playsinline preload="none"/
    );
    assert.match(
      page,
      /<a href="files\/video\/vue\/element-plus\/scale-v1\.mp4">mp4 600 KB<\/a>/
    );
    assert.match(page, /v2 · 8\.1 s/);
  });

  it("marks a GIF over the guide, scripted answers and a live clip", () => {
    assert.match(
      page,
      /<a class="over" href="files\/react\/mantine\/pivot-v2\.gif">gif 1\.5 MB<\/a>/
    );
    assert.match(page, /v1 · 11 s · scripted answers/);
    assert.match(page, /v1 · 7 s · live/);
  });

  it("says which clips are not recorded", () => {
    // Mantine has no scale and no AI clip in this record; Element Plus no pivot.
    assert.equal(page.match(/<td class="none">not recorded<\/td>/g).length, 3);
  });

  it("escapes what it prints", () => {
    assert.equal(
      escapeHtml(`<a href="x">Tom & Jerry's</a>`),
      "&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;"
    );
    const odd = approvalPage({
      manifest: emptyManifest(),
      kits: [{ ...kits[0], label: "<Kit & Co>" }],
      features: ["pivot"],
      filesFolder: "files",
    });
    assert.match(odd, /&lt;Kit &amp; Co&gt;/);
    assert.equal(odd.includes("<Kit & Co>"), false);
  });
});
