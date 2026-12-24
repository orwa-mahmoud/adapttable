/**
 * What an earlier run left to record.
 *
 * Every page a run is about to play gets a result that says it was not
 * played, and the play writes its own over it. So after a run with failures,
 * or one that was stopped half way, the results and the files on disk tell
 * which clips are done: `--only-missing` takes the finished ones into the
 * record and records the others.
 */
import { entryOf } from "./manifest.mjs";
import { clipPath, kitById, outputsOf } from "./plan.mjs";

/**
 * What one play, or one joined tour, reported last.
 *
 * @typedef {object} LastResult
 * @property {string} kit
 * @property {string} feature
 * @property {boolean} ok
 * @property {boolean} [forClip] Whether it was to write the clip itself, and
 *   not only a cut of the tour.
 * @property {number} [version]
 * @property {number} [seconds]
 * @property {"recorded" | "scripted"} [answers]
 * @property {Record<string, import("./manifest.mjs").ClipFile>} [files]
 */

/**
 * The size of a file of the clips folder, in bytes, or `null` when it is not
 * there.
 *
 * @callback SizeOf
 * @param {string} path Below the clips folder, as `clipPath` gives it.
 * @returns {number | null}
 */

/** The result of a page, or a tour, that is about to be made. */
export const pendingResult = (kit, feature, forClip) => ({
  kit,
  feature,
  ok: false,
  forClip,
  problems: ["it was not played: see Playwright's report"],
});

/** Whether each of these files is on disk as it was written. */
const onDisk = (kit, feature, version, files, sizeOf) =>
  Object.entries(files).every(
    ([output, file]) =>
      sizeOf(clipPath(kit, feature, version, output)) === file.bytes
  );

/**
 * The finished recordings the record does not hold yet, because the run that
 * made them was stopped before it wrote the record.
 *
 * @param {readonly LastResult[]} results
 * @param {import("./manifest.mjs").ClipManifest} manifest
 * @param {SizeOf} sizeOf
 * @returns {LastResult[]}
 */
export function unsavedResults(results, manifest, sizeOf) {
  return results.filter((result) => {
    const { kit, feature, ok, version, files } = result;
    if (!ok || version === undefined || !files) return false;
    const entry = entryOf(manifest, kit, feature);
    const newer =
      !entry ||
      entry.version < version ||
      (entry.version === version && !entry.live);
    return newer && onDisk(kit, feature, version, files, sizeOf);
  });
}

/** Whether a clip is published, or recorded with all its files on disk. */
function isWhole(manifest, { kit, feature }, sizeOf) {
  const entry = entryOf(manifest, kit, feature);
  if (!entry) return false;
  if (entry.live) return true;
  const outputs = outputsOf(kitById(kit), feature);
  if (!outputs.every((output) => entry[output])) return false;
  const files = Object.fromEntries(
    outputs.map((output) => [output, entry[output]])
  );
  return onDisk(kit, feature, entry.version, files, sizeOf);
}

/**
 * The clips of a selection that are not recorded, or whose last recording
 * failed.
 *
 * @param {readonly import("./plan.mjs").ClipRef[]} clips
 * @param {readonly LastResult[]} results What each reported last.
 * @param {import("./manifest.mjs").ClipManifest} manifest
 * @param {SizeOf} sizeOf
 * @returns {import("./plan.mjs").ClipRef[]}
 */
export function missingClips(clips, results, manifest, sizeOf) {
  const failed = new Set(
    results
      .filter((result) => !result.ok && result.forClip !== false)
      .map((result) => `${result.kit} ${result.feature}`)
  );
  return clips.filter(
    (clip) =>
      failed.has(`${clip.kit} ${clip.feature}`) ||
      !isWhole(manifest, clip, sizeOf)
  );
}
