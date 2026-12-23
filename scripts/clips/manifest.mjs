/**
 * The record of the clips: `scripts/clips.json`.
 *
 * It holds, for each kit and clip, the current version, the length, and the
 * size and dimensions of each file. READMEs and docs pages take every clip
 * address from it, so an address is typed nowhere. The recorder writes it
 * and the publish command marks which versions are live.
 *
 * A published file is cached for a year and a published README keeps its
 * links for ever, so a live version is never written again: recording a live
 * clip makes the next version, and the old files stay where they are.
 */
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { clipPath, OUTPUTS } from "./plan.mjs";

/** The committed record. */
export const MANIFEST_PATH = fileURLToPath(
  new URL("../clips.json", import.meta.url)
);

/** The shape version of the record. */
export const MANIFEST_VERSION = 1;

/**
 * One file of a clip.
 *
 * @typedef {object} ClipFile
 * @property {number} bytes
 * @property {number} width
 * @property {number} height
 */

/**
 * One clip of one kit.
 *
 * @typedef {object} ClipEntry
 * @property {number} version The version in the file names.
 * @property {boolean} live Whether this version is published.
 * @property {number} seconds The clip's length.
 * @property {"recorded" | "scripted"} [answers] For an AI clip: whether a
 *   model's saved answers were replayed, or the demo's own script answered.
 * @property {ClipFile} [mp4]
 * @property {ClipFile} [gif]
 * @property {ClipFile} [jpg]
 */

/**
 * @typedef {object} ClipManifest
 * @property {number} version
 * @property {Record<string, Record<string, ClipEntry>>} clips By kit id,
 *   then by feature.
 */

/** @returns {ClipManifest} A record with no clip. */
export const emptyManifest = () => ({ version: MANIFEST_VERSION, clips: {} });

/**
 * Read the record.
 *
 * @param {string} [path]
 * @returns {ClipManifest}
 */
export function readManifest(path = MANIFEST_PATH) {
  if (!existsSync(path)) return emptyManifest();
  const manifest = JSON.parse(readFileSync(path, "utf8"));
  if (
    manifest?.version !== MANIFEST_VERSION ||
    typeof manifest.clips !== "object" ||
    manifest.clips === null
  ) {
    throw new Error(
      `${path} is not a clips record of version ${String(MANIFEST_VERSION)}`
    );
  }
  return manifest;
}

/**
 * @param {ClipManifest} manifest
 * @param {string} kit
 * @param {string} feature
 * @returns {ClipEntry | undefined}
 */
export const entryOf = (manifest, kit, feature) =>
  manifest.clips[kit]?.[feature];

/**
 * The version a recording of a clip writes, and the files it may write.
 *
 * @param {ClipEntry | undefined} entry The clip as recorded so far.
 * @param {readonly string[]} wanted The files this clip has.
 * @param {readonly string[]} only The files asked for; none means all.
 * @param {string} name The clip's name, for an error.
 * @returns {{ version: number, outputs: string[] }}
 */
export function recordingOf(entry, wanted, only, name) {
  if (only.length === 0) {
    const version = entry?.live ? entry.version + 1 : (entry?.version ?? 1);
    return { version, outputs: [...wanted] };
  }
  const outputs = wanted.filter((output) => only.includes(output));
  if (outputs.length === 0) {
    throw new Error(
      `${name} has no ${only.join(" or ")}: its files are ${wanted.join(", ")}`
    );
  }
  if (!entry) {
    throw new Error(
      `${name} is not recorded yet, so --only has nothing to add to: record it whole first`
    );
  }
  if (entry.live) {
    throw new Error(
      `version ${String(entry.version)} of ${name} is live and never changes: record the clip whole to make version ${String(entry.version + 1)}`
    );
  }
  return { version: entry.version, outputs };
}

/**
 * What one finished recording reports.
 *
 * @typedef {object} ClipResult
 * @property {string} kit
 * @property {string} feature
 * @property {number} version
 * @property {number} seconds
 * @property {"recorded" | "scripted"} [answers]
 * @property {Partial<Record<string, ClipFile>>} files By output.
 */

/** Order two entries by key, by code unit, the same on every computer. */
function byKey([a], [b]) {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}

/** An object with its keys in order, so the record reads the same each time. */
const sorted = (object) =>
  Object.fromEntries(Object.entries(object).sort(byKey));

/**
 * The record with finished recordings written in. A recording of the version
 * already in the record adds to its files; a new version replaces the entry.
 *
 * @param {ClipManifest} manifest
 * @param {readonly ClipResult[]} results
 * @returns {ClipManifest} A new record; `manifest` is left as it was.
 */
export function withResults(manifest, results) {
  const clips = structuredClone(manifest.clips);
  for (const result of results) {
    const kit = (clips[result.kit] ??= {});
    const before = kit[result.feature];
    const same = before?.version === result.version;
    /** @type {ClipEntry} */
    const entry = {
      version: result.version,
      live: false,
      seconds: result.seconds,
      ...(result.answers ? { answers: result.answers } : {}),
    };
    for (const output of OUTPUTS) {
      const file = result.files[output] ?? (same ? before[output] : undefined);
      if (file) entry[output] = file;
    }
    kit[result.feature] = entry;
  }
  return {
    version: MANIFEST_VERSION,
    clips: sorted(
      Object.fromEntries(
        Object.entries(clips).map(([kit, entries]) => [kit, sorted(entries)])
      )
    ),
  };
}

/**
 * The files of the record's current versions, as paths below the clips
 * folder.
 *
 * @param {ClipManifest} manifest
 * @returns {{ path: string, kit: string, feature: string, output: string, bytes: number }[]}
 */
export function manifestFiles(manifest) {
  const files = [];
  for (const [kit, entries] of Object.entries(manifest.clips)) {
    for (const [feature, entry] of Object.entries(entries)) {
      for (const output of OUTPUTS) {
        const file = entry[output];
        if (!file) continue;
        files.push({
          path: clipPath(kit, feature, entry.version, output),
          kit,
          feature,
          output,
          bytes: file.bytes,
        });
      }
    }
  }
  return files;
}

/**
 * The record after a publish: a clip is live when every one of its files is.
 *
 * @param {ClipManifest} manifest
 * @param {ReadonlySet<string>} livePaths The paths the media origin serves.
 * @returns {ClipManifest} A new record.
 */
export function withLive(manifest, livePaths) {
  const clips = structuredClone(manifest.clips);
  for (const [kit, entries] of Object.entries(clips)) {
    for (const [feature, entry] of Object.entries(entries)) {
      const paths = OUTPUTS.filter((output) => entry[output]).map((output) =>
        clipPath(kit, feature, entry.version, output)
      );
      entry.live =
        paths.length > 0 && paths.every((path) => livePaths.has(path));
    }
  }
  return { version: MANIFEST_VERSION, clips };
}

/**
 * The record as the committed file holds it, before formatting.
 *
 * @param {ClipManifest} manifest
 * @returns {string}
 */
export const manifestText = (manifest) =>
  `${JSON.stringify(manifest, null, 2)}\n`;
