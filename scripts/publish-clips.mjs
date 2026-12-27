#!/usr/bin/env node
/**
 * Publish the recorded clips to the media origin (`MEDIA_ORIGIN` in
 * `scripts/site.mjs`), from the developer's laptop, with wrangler signed in.
 *
 *   node scripts/publish-clips.mjs --dry-run --first   what the first publish would upload
 *   node scripts/publish-clips.mjs --first             the first publish, once
 *   node scripts/publish-clips.mjs                     every later publish
 *   node scripts/publish-clips.mjs --pull              fetch the live files the folder lacks
 *
 * A deploy replaces every file the origin serves. So the command first reads
 * the list the origin serves and stops, naming the files, when one of them
 * is missing from the folder or has other bytes under the same name. It also
 * stops on a file a Worker cannot serve, and on one no approved clip names.
 * `--dry-run` ends after that report.
 *
 * After the deploy it checks the origin: the list is the one published, a
 * clip is cached for a year, and a video answers a byte range. Then it marks
 * the published versions as live in `scripts/clips.json`.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import { npxScript } from "./clips/binaries.mjs";
import {
  MANIFEST_PATH,
  manifestFiles,
  manifestText,
  readManifest,
  withLive,
} from "./clips/manifest.mjs";
import {
  comparePublish,
  folderProblems,
  gifsOverGuide,
  HEADERS_FILE,
  headersFile,
  LIVE_MANIFEST,
  liveProblems,
  localManifest,
  parseLiveManifest,
  unapprovedFiles,
  wranglerConfig,
} from "./clips/media-files.mjs";
import { clipsDir, filesDir, REPO_ROOT } from "./clips/paths.mjs";
import { formatBytes } from "./clips/report.mjs";
import { formatLikeRepo } from "./format-like-repo.mjs";
import { MEDIA_ORIGIN, WRANGLER_VERSION } from "./site.mjs";

const USAGE = `Publish the recorded clips to ${MEDIA_ORIGIN}.

  --dry-run   report what a publish would do, and upload nothing
  --first     the first publish: the origin serves no file list yet
  --pull      download the live files the folder lacks, and publish nothing
  --help      this text

The clips are read from CLIPS_DIR, or from .clips in the repository.`;

/** How long the origin gets to serve a new deploy, and how often it is asked. */
const LIVE_CHECK = Object.freeze({ tries: 12, everyMs: 5000 });

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The list the origin serves.
 *
 * @param {{ first: boolean }} options
 * @returns {Promise<import("./clips/media-files.mjs").LiveManifest | null>}
 *   `null` before the first publish.
 */
async function liveManifest({ first }) {
  const address = `${MEDIA_ORIGIN}/${LIVE_MANIFEST}?t=${String(Date.now())}`;
  let answer;
  try {
    answer = await fetch(address, { cache: "no-store" });
  } catch (error) {
    // Before the first publish the host itself does not exist yet.
    if (first) return null;
    throw new Error(
      `Could not reach ${address}: ${error.message}. If nothing was ever published, run the first publish with --first.`,
      { cause: error }
    );
  }
  if (first) {
    if (answer.status === 404) return null;
    throw new Error(
      answer.status === 200
        ? `${MEDIA_ORIGIN} already serves a file list, so this is not the first publish: run without --first`
        : `${address} answered ${String(answer.status)}, so something already answers at that host. A first publish expects no host, or a host with no file list (404).`
    );
  }
  if (answer.status !== 200) {
    throw new Error(
      `${address} answered ${String(answer.status)}. Without the live file list a publish could remove live files. If nothing was ever published, run with --first.`
    );
  }
  return parseLiveManifest(await answer.text());
}

/** Download every live file the folder lacks, and check each one's bytes. */
async function pull(directory) {
  const live = await liveManifest({ first: false });
  let fetched = 0;
  for (const [path, file] of Object.entries(live.files)) {
    const target = join(directory, ...path.split("/"));
    if (existsSync(target)) continue;
    const answer = await fetch(`${MEDIA_ORIGIN}/${path}`, {
      cache: "no-store",
    });
    if (answer.status !== 200) {
      throw new Error(`${path} answered ${String(answer.status)}`);
    }
    const bytes = Buffer.from(await answer.arrayBuffer());
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    if (sha256 !== file.sha256) {
      throw new Error(
        `${path} arrived with other bytes than the live list names (${sha256} for ${file.sha256})`
      );
    }
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes);
    fetched += 1;
    console.log(`fetched ${path}`);
  }
  console.log(
    `${String(fetched)} files fetched; ${String(Object.keys(live.files).length)} are live.`
  );
}

/** The date the site's Worker is built for: the media Worker uses the same. */
function compatibilityDate() {
  const config = readFileSync(join(REPO_ROOT, "wrangler.jsonc"), "utf8");
  const match = /"compatibility_date":\s*"(\d{4}-\d{2}-\d{2})"/.exec(config);
  if (!match) {
    throw new Error("wrangler.jsonc names no compatibility_date");
  }
  return match[1];
}

/** Print a titled list, when it has entries. */
function printList(title, paths) {
  if (paths.length === 0) return;
  console.log(`${title}:`);
  for (const path of paths) console.log(`  ${path}`);
}

/** Ask the origin until it serves what was published, or time runs out. */
async function checkLive(local) {
  let problems = [];
  let failure;
  for (let attempt = 1; attempt <= LIVE_CHECK.tries; attempt++) {
    failure = undefined;
    try {
      problems = await liveProblems({ fetch, origin: MEDIA_ORIGIN, local });
    } catch (error) {
      // A new host takes a moment to answer: ask again, and keep the error.
      failure = error;
      problems = [`the origin could not be read: ${error.message}`];
    }
    if (problems.length === 0) return problems;
    if (attempt < LIVE_CHECK.tries) await wait(LIVE_CHECK.everyMs);
  }
  if (failure) console.error(failure);
  return problems;
}

async function main() {
  const { values } = parseArgs({
    options: {
      "dry-run": { type: "boolean", default: false },
      first: { type: "boolean", default: false },
      pull: { type: "boolean", default: false },
      help: { type: "boolean", default: false },
    },
    strict: true,
  });
  if (values.help) {
    console.log(USAGE);
    return;
  }
  const directory = clipsDir();
  const published = filesDir(directory);

  if (values.pull) {
    if (values.first || values["dry-run"]) {
      throw new Error("--pull stands alone");
    }
    mkdirSync(published, { recursive: true });
    await pull(published);
    return;
  }

  const local = localManifest(published);
  const recorded = readManifest();
  const live = await liveManifest({ first: values.first });
  const change = comparePublish(local, live);
  const recordedPaths = manifestFiles(recorded).map((file) => file.path);
  const problems = folderProblems(local, recordedPaths);
  const unapproved = unapprovedFiles(local, recordedPaths, live);
  const paths = Object.keys(local.files);
  const bytes = Object.values(local.files).reduce(
    (total, file) => total + file.bytes,
    0
  );

  console.log(
    `${String(paths.length)} files, ${formatBytes(bytes)}: ${String(change.added.length)} new, ${String(change.unchanged.length)} already live.`
  );
  printList(
    "GIFs over the size guide",
    gifsOverGuide(local).map((gif) => `${gif.path}  ${formatBytes(gif.bytes)}`)
  );
  printList(
    "Live files the folder lacks (a publish would remove them; fetch them with --pull)",
    change.missing
  );
  printList(
    "Live files whose bytes changed (a published name never changes: record a new version)",
    change.changed
  );
  printList(
    "Files no recorded clip names (left by a recording that failed or was replaced: remove them)",
    unapproved
  );
  printList("The folder cannot be published", problems);
  const stops = [change.missing, change.changed, unapproved, problems];
  if (stops.some((found) => found.length > 0)) {
    process.exitCode = 1;
    return;
  }
  if (values["dry-run"]) {
    console.log("Dry run: nothing was uploaded.");
    return;
  }

  writeFileSync(
    join(published, LIVE_MANIFEST),
    `${JSON.stringify(local, null, 2)}\n`
  );
  writeFileSync(join(published, HEADERS_FILE), headersFile(local));
  const config = join(directory, "wrangler.json");
  writeFileSync(
    config,
    `${JSON.stringify(
      wranglerConfig({
        origin: MEDIA_ORIGIN,
        worker: fileURLToPath(new URL("./media-worker.mjs", import.meta.url)),
        assets: "./files",
        compatibilityDate: compatibilityDate(),
      }),
      null,
      2
    )}\n`
  );

  const deploy = spawnSync(
    process.execPath,
    [
      npxScript(),
      "--yes",
      `wrangler@${WRANGLER_VERSION}`,
      "deploy",
      "--config",
      config,
    ],
    { cwd: directory, stdio: "inherit" }
  );
  if (deploy.error) throw deploy.error;
  if (deploy.status !== 0) {
    throw new Error(`wrangler deploy ended with ${String(deploy.status)}`);
  }

  const wrong = await checkLive(local);
  if (wrong.length > 0) {
    printList(`${MEDIA_ORIGIN} does not serve what was published`, wrong);
    process.exitCode = 1;
    return;
  }

  writeFileSync(
    MANIFEST_PATH,
    await formatLikeRepo(
      MANIFEST_PATH,
      manifestText(withLive(recorded, new Set(paths)))
    )
  );
  console.log(
    `Published. ${MEDIA_ORIGIN} serves ${String(paths.length)} files, and scripts/clips.json marks the live versions.`
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
