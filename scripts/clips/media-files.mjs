/**
 * What a publish of the clips would change on the media origin, decided
 * before anything is uploaded.
 *
 * A deploy replaces every file the Worker serves, and a published README
 * keeps its links for ever. So the origin serves a list of its own files,
 * `manifest.json`, and a publish first compares the folder with that list:
 * a live file that is missing from the folder, or that has other bytes under
 * the same name, stops the publish.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";

import { IMMUTABLE_CACHE_CONTROL } from "../media-range.mjs";
import { GIF_GUIDE_BYTES } from "./encode.mjs";
import { OUTPUTS, VIDEO_FOLDER } from "./plan.mjs";

/** The list of live files, served beside them and never cached. */
export const LIVE_MANIFEST = "manifest.json";

/** The file that gives the static assets their cache header. */
export const HEADERS_FILE = "_headers";

/** The shape version of the live list. */
export const LIVE_MANIFEST_VERSION = 1;

/** The largest file a Worker serves from its static assets. */
export const MAX_FILE_BYTES = 25 * 1024 * 1024;

/** The most files one version of a Worker holds. */
export const MAX_FILES = 20_000;

/** The files the publish command writes into the folder itself. */
const GENERATED = new Set([LIVE_MANIFEST, HEADERS_FILE]);

const PUBLISHED_EXTENSIONS = OUTPUTS.map((output) => `.${output}`);

/**
 * @typedef {object} LiveManifest
 * @property {number} version
 * @property {Record<string, { bytes: number, sha256: string }>} files By
 *   path below the origin.
 */

/** Every file below a folder, as paths with forward slashes. */
function filesBelow(directory, prefix = "") {
  const found = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) {
      found.push(...filesBelow(join(directory, entry.name), path));
    } else found.push(path);
  }
  return found;
}

/**
 * The list of the files in the folder that is published.
 *
 * @param {string} directory The folder.
 * @returns {LiveManifest}
 */
export function localManifest(directory) {
  if (!existsSync(directory)) {
    throw new Error(`${directory} does not exist: record the clips first`);
  }
  const files = {};
  for (const path of filesBelow(directory).sort()) {
    if (GENERATED.has(path)) continue;
    const file = join(directory, path);
    files[path] = {
      bytes: statSync(file).size,
      sha256: createHash("sha256").update(readFileSync(file)).digest("hex"),
    };
  }
  return { version: LIVE_MANIFEST_VERSION, files };
}

/** Whether a path names a file below the origin and nothing outside it. */
function safePath(path) {
  return (
    path !== "" &&
    !path.startsWith("/") &&
    !path.includes("\\") &&
    !path.includes("\0") &&
    path
      .split("/")
      .every((part) => part !== "" && part !== "." && part !== "..")
  );
}

/**
 * Read the list the origin serves.
 *
 * @param {string} text The body of `manifest.json`.
 * @returns {LiveManifest}
 */
export function parseLiveManifest(text) {
  let manifest;
  try {
    manifest = JSON.parse(text);
  } catch (error) {
    throw new Error("The live manifest is not JSON", { cause: error });
  }
  const files = manifest?.files;
  const valid =
    manifest?.version === LIVE_MANIFEST_VERSION &&
    typeof files === "object" &&
    files !== null &&
    !Array.isArray(files) &&
    Object.entries(files).every(
      ([path, file]) =>
        safePath(path) &&
        Number.isInteger(file?.bytes) &&
        /^[0-9a-f]{64}$/.test(file?.sha256 ?? "")
    );
  if (!valid) {
    throw new Error(
      `The live manifest is not a file list of version ${String(LIVE_MANIFEST_VERSION)}`
    );
  }
  return manifest;
}

/**
 * What a publish would do to the origin.
 *
 * @param {LiveManifest} local The folder.
 * @param {LiveManifest | null} live What the origin serves; `null` before
 *   the first publish.
 * @returns {{ added: string[], unchanged: string[], missing: string[], changed: string[] }}
 *   `missing` are live files the folder lacks, `changed` live files whose
 *   bytes differ: either stops a publish.
 */
export function comparePublish(local, live) {
  const added = [];
  const unchanged = [];
  const changed = [];
  for (const [path, file] of Object.entries(local.files)) {
    const before = live?.files[path];
    if (!before) added.push(path);
    else if (before.sha256 === file.sha256) unchanged.push(path);
    else changed.push(path);
  }
  const missing = Object.keys(live?.files ?? {}).filter(
    (path) => !(path in local.files)
  );
  return { added, unchanged, missing, changed };
}

/**
 * What is wrong with the folder itself, whatever is live.
 *
 * @param {LiveManifest} local
 * @param {readonly string[]} recorded The paths the record of the clips
 *   names.
 * @returns {string[]} One line for each problem; none when it can publish.
 */
export function folderProblems(local, recorded) {
  const problems = [];
  const paths = Object.keys(local.files);
  // The list and the headers file are published too.
  if (paths.length + GENERATED.size > MAX_FILES) {
    problems.push(
      `${String(paths.length)} files, and a Worker holds ${String(MAX_FILES)}`
    );
  }
  for (const [path, file] of Object.entries(local.files)) {
    if (!PUBLISHED_EXTENSIONS.includes(extname(path))) {
      problems.push(
        `${path} is not a clip (${PUBLISHED_EXTENSIONS.join(", ")}): remove it from the folder`
      );
    }
    if (file.bytes > MAX_FILE_BYTES) {
      problems.push(
        `${path} is ${String(file.bytes)} bytes, over the ${String(MAX_FILE_BYTES)} a Worker serves`
      );
    }
    const video = path.startsWith(`${VIDEO_FOLDER}/`);
    if (video !== (extname(path) === ".mp4")) {
      problems.push(
        `${path} is in the wrong folder: videos, and only videos, sit in ${VIDEO_FOLDER}/`
      );
    }
  }
  for (const path of recorded) {
    if (!(path in local.files)) {
      problems.push(
        `${path} is in the record of the clips and not in the folder`
      );
    }
  }
  return problems;
}

/**
 * Files nobody approved: in the folder, in no record of the clips, and not
 * live. A recording that failed half way leaves such a file, which the
 * approval page does not show.
 *
 * @param {LiveManifest} local
 * @param {readonly string[]} recorded The paths the record of the clips
 *   names.
 * @param {LiveManifest | null} live What the origin serves.
 * @returns {string[]}
 */
export function unapprovedFiles(local, recorded, live) {
  const known = new Set([...recorded, ...Object.keys(live?.files ?? {})]);
  return Object.keys(local.files).filter((path) => !known.has(path));
}

/**
 * The GIFs over the size guide.
 *
 * @param {LiveManifest} local
 * @param {number} [guide]
 * @returns {{ path: string, bytes: number }[]} Largest first.
 */
export function gifsOverGuide(local, guide = GIF_GUIDE_BYTES) {
  return Object.entries(local.files)
    .filter(([path, file]) => extname(path) === ".gif" && file.bytes > guide)
    .map(([path, file]) => ({ path, bytes: file.bytes }))
    .sort((a, b) => b.bytes - a.bytes);
}

/**
 * The `_headers` file of the folder: every clip is cached for a year, one
 * rule for each top-level folder. The list of files has no rule, so a
 * browser asks for it again each time.
 *
 * @param {LiveManifest} local
 * @returns {string}
 */
export function headersFile(local) {
  const folders = [
    ...new Set(
      Object.keys(local.files)
        .filter((path) => path.includes("/"))
        .map((path) => path.split("/")[0])
    ),
  ].sort();
  return folders
    .map(
      (folder) => `/${folder}/*\n  Cache-Control: ${IMMUTABLE_CACHE_CONTROL}\n`
    )
    .join("");
}

/**
 * The wrangler config of the media Worker.
 *
 * @param {object} options
 * @param {string} options.origin The media origin.
 * @param {string} options.worker The absolute path of the Worker's script.
 * @param {string} options.assets The published folder, as the config names
 *   it.
 * @param {string} options.compatibilityDate
 * @returns {object}
 */
export function wranglerConfig({ origin, worker, assets, compatibilityDate }) {
  const { hostname } = new URL(origin);
  return {
    // The Worker carries the name of its host: one level below the domain.
    name: hostname.split(".")[0],
    main: worker,
    compatibility_date: compatibilityDate,
    workers_dev: false,
    preview_urls: false,
    routes: [{ pattern: hostname, custom_domain: true }],
    assets: {
      directory: assets,
      binding: "ASSETS",
      html_handling: "none",
      not_found_handling: "none",
      // Only the videos run the Worker, which answers them in byte ranges.
      // Every other file is served straight from the assets, at no count.
      run_worker_first: [`/${VIDEO_FOLDER}/*`],
    },
  };
}

/**
 * Check what the origin serves after a deploy.
 *
 * @param {object} options
 * @param {typeof fetch} options.fetch
 * @param {string} options.origin
 * @param {LiveManifest} options.local What was published.
 * @returns {Promise<string[]>} One line for each thing that is wrong.
 */
export async function liveProblems({ fetch, origin, local }) {
  const problems = [];
  const fresh = { cache: "no-store" };

  const listed = await fetch(
    `${origin}/${LIVE_MANIFEST}?t=${String(Date.now())}`,
    fresh
  );
  if (listed.status !== 200) {
    problems.push(`${LIVE_MANIFEST} answers ${String(listed.status)}`);
  } else {
    const live = parseLiveManifest(await listed.text());
    const { added, missing, changed } = comparePublish(local, live);
    if (added.length + missing.length + changed.length > 0) {
      problems.push(
        `${LIVE_MANIFEST} is not the list that was published (${String(added.length)} not live, ${String(missing.length)} only live, ${String(changed.length)} different)`
      );
    }
  }

  const paths = Object.keys(local.files);
  const image = paths.find((path) => extname(path) !== ".mp4");
  if (image) {
    const answer = await fetch(`${origin}/${image}`, fresh);
    const cache = answer.headers.get("Cache-Control");
    if (answer.status !== 200 || cache !== IMMUTABLE_CACHE_CONTROL) {
      problems.push(
        `${image} answers ${String(answer.status)} with Cache-Control "${String(cache)}"`
      );
    }
    await answer.arrayBuffer();
  }

  const video = paths.find((path) => extname(path) === ".mp4");
  if (video) {
    const answer = await fetch(`${origin}/${video}`, {
      ...fresh,
      headers: { Range: "bytes=0-1" },
    });
    const body = await answer.arrayBuffer();
    const range = answer.headers.get("Content-Range");
    const expected = `bytes 0-1/${String(local.files[video].bytes)}`;
    if (answer.status !== 206 || body.byteLength !== 2 || range !== expected) {
      problems.push(
        `${video} answers a range with ${String(answer.status)}, ${String(body.byteLength)} bytes and Content-Range "${String(range)}"; expected 206, 2 bytes and "${expected}"`
      );
    }
  }
  return problems;
}
