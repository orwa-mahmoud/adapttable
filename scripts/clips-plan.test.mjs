import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import {
  adapterByKey,
  builtAdapters,
  featuresOf,
  MATRIX_FEATURES,
  SHOWCASE_FRAMEWORKS,
} from "../apps/showcase/matrix.mjs";
import {
  emptyManifest,
  manifestFiles,
  recordingOf,
  withLive,
  withResults,
} from "./clips/manifest.mjs";
import {
  clipFeaturesOf,
  clipKits,
  clipPath,
  demoPageUrl,
  kitById,
  localPagePath,
  outputsOf,
  parseRecordArgs,
  playsFor,
  selectClips,
  TOUR,
  TOUR_CUTS,
  toursOf,
  wantsGif,
} from "./clips/plan.mjs";
import { plannedPlays, plannedTours } from "./clips/schedule.mjs";
import { ORIGIN } from "./site.mjs";

const MANTINE = "react/mantine";
const file = (bytes) => ({ bytes, width: 1280, height: 720 });

describe("the kits and clips the recorder records", () => {
  it("names every built kit once, by framework and path", () => {
    const kits = clipKits();
    const built = SHOWCASE_FRAMEWORKS.flatMap((framework) =>
      builtAdapters(framework.key)
    );
    assert.equal(kits.length, built.length);
    assert.equal(new Set(kits.map((kit) => kit.id)).size, kits.length);
    for (const kit of kits) {
      assert.equal(kit.id, `${kit.framework}/${kit.path}`);
    }
  });

  it("tells apart the kits that share a key or a path", () => {
    // `unstyled` is Angular's key and the path of Vue's native kit.
    assert.equal(kitById("angular/unstyled").key, "unstyled");
    assert.equal(kitById("vue/unstyled").key, "vue-unstyled");
    assert.equal(kitById("react/tailwind").pkg, "@adapttable/unstyled");
  });

  it("refuses a name that is not framework/path and says which kit it may be", () => {
    assert.throws(() => kitById("element-plus"), /vue\/element-plus/);
    assert.throws(
      () => kitById("unstyled"),
      (error) =>
        error.message.includes("angular/unstyled") &&
        error.message.includes("vue/unstyled")
    );
    assert.throws(() => kitById("svelte/skeleton"), /The kits are: /);
  });

  it("gives a kit its tour, then a clip of each feature it has a page for", () => {
    for (const kit of clipKits()) {
      const slugs = featuresOf(adapterByKey(kit.key)).map(
        (feature) => feature.slug
      );
      assert.deepEqual(clipFeaturesOf(kit), [TOUR, ...slugs]);
    }
  });

  it("selects everything, one kit, one feature, or one clip", () => {
    const kits = clipKits();
    const everything = kits.reduce(
      (count, kit) => count + clipFeaturesOf(kit).length,
      0
    );
    assert.equal(selectClips().length, everything);
    assert.deepEqual(
      selectClips({ kits: [MANTINE] }).map((clip) => clip.feature),
      clipFeaturesOf(kitById(MANTINE))
    );
    assert.deepEqual(
      selectClips({ features: ["pivot"] }).map((clip) => clip.kit),
      kits
        .filter((kit) => clipFeaturesOf(kit).includes("pivot"))
        .map((kit) => kit.id)
    );
    assert.deepEqual(selectClips({ kits: [MANTINE], features: ["pivot"] }), [
      { kit: MANTINE, feature: "pivot" },
    ]);
  });

  it("refuses a feature or a kit the matrix does not have", () => {
    assert.throws(
      () => selectClips({ features: ["charts"] }),
      /Unknown feature "charts"/
    );
    assert.throws(() => selectClips({ kits: ["mantine"] }), /react\/mantine/);
  });

  it("has steps written for every feature of the matrix", () => {
    for (const feature of MATRIX_FEATURES) {
      const steps = fileURLToPath(
        new URL(`./clips/steps/${feature.slug}.ts`, import.meta.url)
      );
      assert.equal(existsSync(steps), true, `no steps for ${feature.slug}`);
    }
  });
});

describe("the pages a selection plays", () => {
  it("plays a feature for its clip, and for its cut when the tour uses it", () => {
    assert.deepEqual(playsFor([{ kit: MANTINE, feature: "pivot" }]), [
      { kit: MANTINE, feature: "pivot", clip: true, tourCut: false },
    ]);
    assert.deepEqual(playsFor([{ kit: MANTINE, feature: "filtering" }]), [
      { kit: MANTINE, feature: "filtering", clip: true, tourCut: true },
    ]);
  });

  it("plays every feature a tour is cut from, for the cut alone", () => {
    assert.deepEqual(
      playsFor([{ kit: MANTINE, feature: TOUR }]),
      TOUR_CUTS.map((cut) => ({
        kit: MANTINE,
        feature: cut.feature,
        clip: false,
        tourCut: true,
      }))
    );
  });

  it("plays a page once when the tour and its feature are both selected", () => {
    const plays = playsFor([
      { kit: MANTINE, feature: TOUR },
      { kit: MANTINE, feature: "filtering" },
    ]);
    assert.equal(plays.length, TOUR_CUTS.length);
    assert.deepEqual(
      plays.filter((play) => play.clip).map((play) => play.feature),
      ["filtering"]
    );
    assert.deepEqual(toursOf(plays), [MANTINE]);
    assert.deepEqual(
      toursOf(playsFor([{ kit: MANTINE, feature: "pivot" }])),
      []
    );
  });
});

describe("the files of a clip", () => {
  it("adds a GIF only to the clips a README shows", () => {
    const kit = kitById(MANTINE);
    assert.deepEqual(outputsOf(kit, "pivot"), ["mp4", "gif", "jpg"]);
    assert.deepEqual(outputsOf(kit, TOUR), ["mp4", "gif", "jpg"]);
    assert.deepEqual(outputsOf(kit, "scale"), ["mp4", "jpg"]);
  });

  it("gives the AI clip a GIF on one kit of each framework", () => {
    const withGif = clipKits().filter((kit) => wantsGif(kit, "ai"));
    const frameworks = new Set(clipKits().map((kit) => kit.framework));
    assert.equal(withGif.length, frameworks.size);
    assert.equal(
      new Set(withGif.map((kit) => kit.framework)).size,
      frameworks.size
    );
  });

  it("names a file by kit, clip and version, with videos in their own folder", () => {
    assert.equal(
      clipPath("vue/element-plus", "pivot", 1, "mp4"),
      "video/vue/element-plus/pivot-v1.mp4"
    );
    assert.equal(
      clipPath("vue/element-plus", "pivot", 12, "gif"),
      "vue/element-plus/pivot-v12.gif"
    );
    assert.equal(
      clipPath("vue/element-plus", TOUR, 2, "jpg"),
      "vue/element-plus/tour-v2.jpg"
    );
  });

  it("finds a page in the built showcase and on the public site", () => {
    assert.equal(localPagePath(kitById(MANTINE), "pivot"), "/mantine/pivot/");
    assert.equal(
      localPagePath(kitById("angular/material"), "pivot"),
      "/material/pivot/"
    );
    assert.equal(
      localPagePath(kitById("vue/unstyled"), "pivot"),
      "/vue/unstyled/pivot/"
    );
    assert.equal(
      demoPageUrl(kitById("vue/unstyled"), "pivot"),
      `${ORIGIN}/vue/demo/unstyled/pivot/`
    );
    assert.equal(
      demoPageUrl(kitById("vue/unstyled"), TOUR),
      `${ORIGIN}/vue/demo/unstyled/`
    );
  });
});

describe("the options of record-clips", () => {
  it("records everything with two workers by default", () => {
    assert.deepEqual(parseRecordArgs([]), {
      help: false,
      kits: [],
      features: [],
      only: [],
      onlyMissing: false,
      dryRun: false,
      workers: 2,
      ai: "auto",
      capture: "screencast",
      headed: false,
    });
  });

  it("reads repeated and comma-separated kits and features", () => {
    const options = parseRecordArgs([
      "--kit",
      "react/mantine, vue/element-plus",
      "--kit",
      "angular/material",
      "--feature",
      "pivot,tour",
      "--only",
      "gif",
      "--only",
      "gif,jpg",
      "--workers",
      "4",
    ]);
    assert.deepEqual(options.kits, [
      "react/mantine",
      "vue/element-plus",
      "angular/material",
    ]);
    assert.deepEqual(options.features, ["pivot", "tour"]);
    assert.deepEqual(options.only, ["gif", "jpg"]);
    assert.equal(options.workers, 4);
  });

  it("refuses values it cannot act on", () => {
    assert.throws(
      () => parseRecordArgs(["--only", "webm"]),
      /--only is one of/
    );
    assert.throws(() => parseRecordArgs(["--ai", "live"]), /--ai is one of/);
    assert.throws(
      () => parseRecordArgs(["--capture", "video"]),
      /--capture is one of/
    );
    assert.throws(() => parseRecordArgs(["--workers", "0"]), /--workers/);
    assert.throws(() => parseRecordArgs(["--workers", "two"]), /--workers/);
    assert.throws(
      () => parseRecordArgs(["--dry-run", "--only", "gif"]),
      /use one/
    );
    assert.throws(
      () => parseRecordArgs(["--only-missing", "--only", "gif"]),
      /use one/
    );
    assert.throws(() => parseRecordArgs(["--kits", "react/mantine"]));
  });
});

describe("the record of the clips", () => {
  const all = ["mp4", "gif", "jpg"];

  it("starts a clip at version 1 and writes a recorded one again in place", () => {
    assert.deepEqual(recordingOf(undefined, all, [], "clip"), {
      version: 1,
      outputs: all,
    });
    assert.deepEqual(
      recordingOf({ version: 2, live: false, seconds: 8 }, all, [], "clip"),
      { version: 2, outputs: all }
    );
  });

  it("makes the next version of a clip that is live", () => {
    assert.deepEqual(
      recordingOf({ version: 2, live: true, seconds: 8 }, all, [], "clip"),
      { version: 3, outputs: all }
    );
  });

  it("writes only the asked files of a clip that is recorded and not live", () => {
    const entry = { version: 2, live: false, seconds: 8 };
    assert.deepEqual(recordingOf(entry, all, ["gif"], "clip"), {
      version: 2,
      outputs: ["gif"],
    });
    assert.throws(
      () => recordingOf(undefined, all, ["gif"], "react/mantine pivot"),
      /react\/mantine pivot is not recorded yet/
    );
    assert.throws(
      () => recordingOf({ ...entry, live: true }, all, ["gif"], "clip"),
      /is live and never changes/
    );
    assert.throws(
      () => recordingOf(entry, ["mp4", "jpg"], ["gif"], "clip"),
      /has no gif/
    );
  });

  it("writes results in, kits and clips in order, and leaves the old record", () => {
    const before = emptyManifest();
    const after = withResults(before, [
      {
        kit: "vue/element-plus",
        feature: "pivot",
        version: 1,
        seconds: 8.1,
        files: { mp4: file(200), gif: file(900), jpg: file(50) },
      },
      {
        kit: MANTINE,
        feature: "ai",
        version: 1,
        seconds: 11,
        answers: "scripted",
        files: { mp4: file(300), jpg: file(60) },
      },
      {
        kit: "vue/element-plus",
        feature: "filtering",
        version: 1,
        seconds: 7,
        files: { mp4: file(100), jpg: file(40) },
      },
    ]);
    assert.deepEqual(before, emptyManifest());
    assert.deepEqual(Object.keys(after.clips), [MANTINE, "vue/element-plus"]);
    assert.deepEqual(Object.keys(after.clips["vue/element-plus"]), [
      "filtering",
      "pivot",
    ]);
    assert.deepEqual(after.clips[MANTINE].ai, {
      version: 1,
      live: false,
      seconds: 11,
      answers: "scripted",
      mp4: file(300),
      jpg: file(60),
    });
  });

  it("adds files to the same version and starts a new version clean", () => {
    const recorded = withResults(emptyManifest(), [
      {
        kit: MANTINE,
        feature: "pivot",
        version: 1,
        seconds: 8,
        files: { mp4: file(200), gif: file(900), jpg: file(50) },
      },
    ]);
    const smaller = withResults(recorded, [
      {
        kit: MANTINE,
        feature: "pivot",
        version: 1,
        seconds: 8,
        files: { gif: file(700) },
      },
    ]);
    assert.deepEqual(smaller.clips[MANTINE].pivot.gif, file(700));
    assert.deepEqual(smaller.clips[MANTINE].pivot.mp4, file(200));

    const next = withResults(recorded, [
      {
        kit: MANTINE,
        feature: "pivot",
        version: 2,
        seconds: 6,
        files: { mp4: file(180), jpg: file(45) },
      },
    ]);
    assert.deepEqual(next.clips[MANTINE].pivot, {
      version: 2,
      live: false,
      seconds: 6,
      mp4: file(180),
      jpg: file(45),
    });
  });

  it("lists its files and marks a clip live when all of them are", () => {
    const recorded = withResults(emptyManifest(), [
      {
        kit: MANTINE,
        feature: "pivot",
        version: 3,
        seconds: 8,
        files: { mp4: file(200), gif: file(900), jpg: file(50) },
      },
      {
        kit: MANTINE,
        feature: "scale",
        version: 1,
        seconds: 7,
        files: { mp4: file(400), jpg: file(70) },
      },
    ]);
    const paths = manifestFiles(recorded).map((entry) => entry.path);
    assert.deepEqual(paths, [
      "video/react/mantine/pivot-v3.mp4",
      "react/mantine/pivot-v3.gif",
      "react/mantine/pivot-v3.jpg",
      "video/react/mantine/scale-v1.mp4",
      "react/mantine/scale-v1.jpg",
    ]);
    const live = withLive(
      recorded,
      new Set(paths.filter((path) => path !== "react/mantine/scale-v1.jpg"))
    );
    assert.equal(live.clips[MANTINE].pivot.live, true);
    assert.equal(live.clips[MANTINE].scale.live, false);
    assert.equal(recorded.clips[MANTINE].pivot.live, false);
  });
});

describe("the work of one run", () => {
  const selection = [{ kit: MANTINE, feature: "filtering" }];
  const recorded = withResults(emptyManifest(), [
    {
      kit: MANTINE,
      feature: "filtering",
      version: 1,
      seconds: 8,
      files: { mp4: file(200), gif: file(900), jpg: file(50) },
    },
    {
      kit: MANTINE,
      feature: TOUR,
      version: 1,
      seconds: 13,
      files: { mp4: file(400), gif: file(1100), jpg: file(60) },
    },
  ]);

  it("records a feature whole and refreshes its cut of the tour", () => {
    const plays = plannedPlays(selection, emptyManifest(), []);
    assert.deepEqual(plays, [
      {
        kit: kitById(MANTINE),
        feature: "filtering",
        page: "/mantine/filtering/",
        clip: { version: 1, outputs: ["mp4", "gif", "jpg"] },
        tourSeconds: TOUR_CUTS.find((cut) => cut.feature === "filtering")
          .seconds,
      },
    ]);
    assert.deepEqual(plannedTours(plays, emptyManifest(), []), [
      { kit: MANTINE, version: 1, outputs: ["mp4", "gif", "jpg"] },
    ]);
  });

  it("leaves the tour alone when only some files of a clip are written", () => {
    const plays = plannedPlays(selection, recorded, ["gif"]);
    assert.deepEqual(plays, [
      {
        kit: kitById(MANTINE),
        feature: "filtering",
        page: "/mantine/filtering/",
        clip: { version: 1, outputs: ["gif"] },
        tourSeconds: null,
      },
    ]);
    assert.deepEqual(plannedTours(plays, recorded, ["gif"]), []);
  });

  it("plays a tour's features for their cuts and joins the next version of a live tour", () => {
    const live = withLive(
      recorded,
      new Set(manifestFiles(recorded).map((entry) => entry.path))
    );
    const plays = plannedPlays([{ kit: MANTINE, feature: TOUR }], live, []);
    assert.deepEqual(
      plays.map((play) => [play.feature, play.clip, play.tourSeconds]),
      TOUR_CUTS.map((cut) => [cut.feature, null, cut.seconds])
    );
    assert.deepEqual(plannedTours(plays, live, []), [
      { kit: MANTINE, version: 2, outputs: ["mp4", "gif", "jpg"] },
    ]);
  });

  it("joins only the asked files of a selected tour that is not live", () => {
    const plays = plannedPlays([{ kit: MANTINE, feature: TOUR }], recorded, [
      "gif",
    ]);
    assert.deepEqual(
      plays.map((play) => [play.feature, play.clip, play.tourSeconds]),
      TOUR_CUTS.map((cut) => [cut.feature, null, cut.seconds])
    );
    assert.deepEqual(plannedTours(plays, recorded, ["gif"]), [
      { kit: MANTINE, version: 1, outputs: ["gif"] },
    ]);
  });
});
