import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  emptyManifest,
  manifestFiles,
  withLive,
  withResults,
} from "./clips/manifest.mjs";
import {
  missingClips,
  pendingResult,
  unsavedResults,
} from "./clips/missing.mjs";
import { clipPath, selectClips, TOUR, TOUR_CUTS } from "./clips/plan.mjs";
import { plannedPlays, plannedTours } from "./clips/schedule.mjs";

const KIT = "react/mantine";
const file = (bytes) => ({ bytes, width: 1280, height: 720 });

/** A finished recording of one clip. */
const done = (feature, version = 1) => ({
  kit: KIT,
  feature,
  ok: true,
  forClip: true,
  version,
  seconds: 8,
  files: { mp4: file(200), gif: file(900), jpg: file(50) },
});

/** The clips folder with the files of these recordings in it. */
const folderOf = (...results) => {
  const sizes = new Map(
    results.flatMap(({ kit, feature, version, files }) =>
      Object.entries(files).map(([output, { bytes }]) => [
        clipPath(kit, feature, version, output),
        bytes,
      ])
    )
  );
  return (path) => sizes.get(path) ?? null;
};

const clip = (feature) => ({ kit: KIT, feature });
const recordOf = (...results) => withResults(emptyManifest(), results);

describe("the finished clips a stopped run left out of the record", () => {
  it("takes those whose files are on disk as they were written", () => {
    const kept = done("filtering");
    const cut = done("pivot");
    const sizeOf = folderOf(kept, {
      ...cut,
      files: { ...cut.files, mp4: file(90) },
    });
    assert.deepEqual(
      unsavedResults([kept, cut], emptyManifest(), sizeOf).map(
        (result) => result.feature
      ),
      ["filtering"]
    );
  });

  it("leaves out a failure, a cut of a tour, and a clip that is live", () => {
    const live = done("filtering");
    const recorded = recordOf(live);
    const published = withLive(
      recorded,
      new Set(manifestFiles(recorded).map((entry) => entry.path))
    );
    const cutOnly = { ...done("columns"), version: undefined, files: {} };
    assert.deepEqual(
      unsavedResults(
        [live, cutOnly, pendingResult(KIT, "pivot", true)],
        published,
        folderOf(live)
      ),
      []
    );
  });
});

describe("the clips that are missing", () => {
  it("names those with no recording, and those with a file gone", () => {
    const whole = done("filtering");
    const gone = done("pivot");
    assert.deepEqual(
      missingClips(
        [clip("filtering"), clip("pivot"), clip("editing")],
        [whole, gone],
        recordOf(whole, gone),
        folderOf(whole)
      ),
      [clip("pivot"), clip("editing")]
    );
  });

  it("names a recorded clip whose last recording failed or never came", () => {
    const old = done("filtering");
    const missing = (result) =>
      missingClips([clip("filtering")], [result], recordOf(old), folderOf(old));
    assert.deepEqual(missing(pendingResult(KIT, "filtering", true)), [
      clip("filtering"),
    ]);
    // The play was for the tour alone: the clip itself stands.
    assert.deepEqual(missing(pendingResult(KIT, "filtering", false)), []);
  });

  it("takes a live clip as done when its files are not in the folder", () => {
    const recorded = recordOf(done("filtering"));
    const live = withLive(
      recorded,
      new Set(manifestFiles(recorded).map((entry) => entry.path))
    );
    assert.deepEqual(
      missingClips([clip("filtering")], [], live, () => null),
      []
    );
  });

  it("is every clip before the first run", () => {
    const all = selectClips();
    assert.deepEqual(
      missingClips(all, [], emptyManifest(), () => null),
      all
    );
  });
});

describe("a tour that is missing", () => {
  const tour = [clip(TOUR)];

  it("plays only the features whose cut is not there", () => {
    const plays = plannedPlays(tour, emptyManifest(), [], () => ["editing"]);
    assert.deepEqual(
      plays.map((play) => [play.feature, play.clip]),
      [["editing", null]]
    );
    assert.deepEqual(
      plannedTours(plays, emptyManifest(), [], tour).map((t) => t.kit),
      [KIT]
    );
  });

  it("is joined without a play when every cut is there", () => {
    const plays = plannedPlays(tour, emptyManifest(), [], () => []);
    assert.deepEqual(plays, []);
    assert.deepEqual(
      plannedTours(plays, emptyManifest(), [], tour).map((t) => t.kit),
      [KIT]
    );
  });

  it("plays every feature it is cut from when nothing is said", () => {
    assert.equal(
      plannedPlays(tour, emptyManifest(), []).length,
      TOUR_CUTS.length
    );
  });
});
