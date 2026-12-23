#!/usr/bin/env node
/**
 * Record the clips of the showcase: every feature on every kit, and a tour
 * of each kit, as a video with a poster, and as a GIF where a README shows
 * the clip.
 *
 *   node scripts/record-clips.mjs                         every clip of every kit
 *   node scripts/record-clips.mjs --kit vue/element-plus  one kit
 *   node scripts/record-clips.mjs --feature pivot         one feature, every kit
 *   node scripts/record-clips.mjs --dry-run               play, record nothing
 *
 * The run serves its own build on port 4321, or on the port `CLIPS_PORT`
 * names, and stops when another server holds that port.
 *
 * The kits and features come from `apps/showcase/matrix.mjs`. Each page of
 * the built showcase is played by Playwright with a visible pointer, its
 * frames are cropped to the table, and ffmpeg (in a package manager's folder,
 * or at the absolute path `FFMPEG` names) writes the files into the clips
 * folder, which Git ignores: `CLIPS_DIR`, or `.clips` in the repository.
 * `scripts/clips.json` records each clip's
 * version and sizes, and `index.html` in the clips folder plays every clip
 * for a person to approve.
 *
 * The AI clips replay answers a model gave once (`clip-ai-server.mjs`).
 * Nothing is uploaded: `scripts/publish-clips.mjs` does that.
 */
import { spawn, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

import { READY_LINE } from "./clip-ai-server.mjs";
import { aiModeFor, ANSWERS_PATH, readAnswers } from "./clips/answers.mjs";
import { CLAUDE, FFMPEG, findTool } from "./clips/binaries.mjs";
import {
  MANIFEST_PATH,
  manifestText,
  readManifest,
  withResults,
} from "./clips/manifest.mjs";
import {
  clipsDir,
  filesDir,
  REPO_ROOT,
  resultPath,
  workDir,
} from "./clips/paths.mjs";
import {
  AI_FEATURE,
  allClipFeatures,
  clipKits,
  parseRecordArgs,
  selectClips,
  TOUR,
  TOUR_CUTS,
  USAGE,
} from "./clips/plan.mjs";
import { approvalPage, reportText, sizeReport } from "./clips/report.mjs";
import { plannedPlays, plannedTours } from "./clips/schedule.mjs";
import { missingTourCuts, writeTour } from "./clips/write-clip.mjs";
import { formatLikeRepo } from "./format-like-repo.mjs";

/** The port the built showcase is served on while recording. */
const SHOWCASE_PORT = Number(process.env.CLIPS_PORT ?? 4321);

/** The first port of the AI backends; each worker has the next one. */
const AI_PORT = Number(process.env.CLIPS_AI_PORT ?? 8787);

/** How long an AI backend gets to start, in milliseconds. */
const AI_START_MS = 30_000;

const CONFIG = fileURLToPath(
  new URL("./clips/clips.config.ts", import.meta.url)
);
const AI_SERVER = fileURLToPath(
  new URL("./clip-ai-server.mjs", import.meta.url)
);

/** Whether the Claude CLI is installed and signed in on the developer's laptop. */
function claudeSignedIn() {
  let claude;
  try {
    claude = findTool(CLAUDE);
  } catch (error) {
    // No CLI is the same answer as a CLI that is signed out: no model.
    console.log(error.message);
    return false;
  }
  return (
    spawnSync(claude, ["auth", "status"], { stdio: "ignore" }).status === 0
  );
}

/**
 * Start one AI backend and wait until it listens.
 *
 * @param {"replay" | "record"} mode
 * @param {number} port
 * @returns {Promise<{ endpoint: string, stop: () => void }>}
 */
function startAiServer(mode, port) {
  const origins = ["localhost", "127.0.0.1"].flatMap((host) => [
    "--origin",
    `http://${host}:${String(SHOWCASE_PORT)}`,
  ]);
  const child = spawn(
    process.execPath,
    [
      "--experimental-strip-types",
      AI_SERVER,
      "--mode",
      mode,
      "--port",
      String(port),
      ...origins,
    ],
    { cwd: REPO_ROOT, stdio: ["ignore", "pipe", "inherit"] }
  );
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      child.kill();
      reject(
        new Error(
          `The AI backend on port ${String(port)} did not start in ${String(AI_START_MS)} ms`
        )
      );
    }, AI_START_MS);
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(new Error("The AI backend could not start", { cause: error }));
    });
    child.on("exit", (code) => {
      clearTimeout(timer);
      reject(
        new Error(
          `The AI backend on port ${String(port)} ended with ${String(code)} before it was ready`
        )
      );
    });
    createInterface({ input: child.stdout }).on("line", (line) => {
      console.log(line);
      if (!line.startsWith(READY_LINE)) return;
      clearTimeout(timer);
      resolve({
        endpoint: `http://127.0.0.1:${String(port)}`,
        stop: () => child.kill(),
      });
    });
  });
}

/**
 * Run Playwright over one plan.
 *
 * @param {object} plan What `clips/types.ts` calls a `RecordPlan`.
 * @param {{ workers: number, headed: boolean }} options
 * @returns {number} Playwright's exit code.
 */
function runPlaywright(plan, { workers, headed }) {
  mkdirSync(plan.workDir, { recursive: true });
  const planPath = join(plan.workDir, "plan.json");
  writeFileSync(planPath, `${JSON.stringify(plan, null, 2)}\n`);
  for (const play of plan.plays) {
    rmSync(resultPath(plan.workDir, play.kit.id, play.feature), {
      force: true,
    });
  }
  const cli = createRequire(import.meta.url).resolve("@playwright/test/cli");
  const run = spawnSync(
    process.execPath,
    [
      cli,
      "test",
      "--config",
      CONFIG,
      "--workers",
      String(workers),
      ...(headed ? ["--headed"] : []),
    ],
    {
      cwd: REPO_ROOT,
      stdio: "inherit",
      env: {
        ...process.env,
        CLIPS_PLAN: planPath,
        CLIPS_PORT: String(SHOWCASE_PORT),
        CLIPS_WORKERS: String(workers),
      },
    }
  );
  if (run.error) throw run.error;
  return run.status ?? 1;
}

/** What each play of a plan reported. A play with no report did not run. */
function resultsOf(plan) {
  return plan.plays.map((play) => {
    const file = resultPath(plan.workDir, play.kit.id, play.feature);
    if (!existsSync(file)) {
      return {
        kit: play.kit.id,
        feature: play.feature,
        ok: false,
        problems: ["the page was not played: see Playwright's report above"],
      };
    }
    return JSON.parse(readFileSync(file, "utf8"));
  });
}

/**
 * Have a model answer the AI clip's questions once, and save the answers.
 *
 * @param {object} base The plan's fixed part.
 * @param {object} play One AI page to ask the questions on.
 * @param {boolean} headed
 */
async function recordAnswers(base, play, headed) {
  rmSync(ANSWERS_PATH, { force: true });
  const server = await startAiServer("record", AI_PORT);
  let results;
  try {
    const plan = {
      ...base,
      mode: "answers",
      ai: { mode: "record", endpoints: [server.endpoint] },
      plays: [{ ...play, clip: null, tourSeconds: null }],
    };
    runPlaywright(plan, { workers: 1, headed });
    results = resultsOf(plan);
  } finally {
    server.stop();
  }
  const [result] = results;
  if (!result.ok || !readAnswers()) {
    // Half a set of answers would be replayed as if it were whole.
    rmSync(ANSWERS_PATH, { force: true });
    throw new Error(
      `The model's answers were not saved:\n${result.problems.join("\n")}`
    );
  }
  console.log(
    `\nSaved answers, to read before they are committed (${ANSWERS_PATH}):\n`
  );
  console.log(readFileSync(ANSWERS_PATH, "utf8"));
}

/**
 * Settle how the AI clips get their answers, and start the backends they
 * talk to.
 *
 * @returns {Promise<{ ai: { mode: string, endpoints: string[] }, stop: () => void }>}
 */
async function prepareAi(options, base, plays) {
  const aiPlay = plays.find((play) => play.feature === AI_FEATURE);
  if (!aiPlay) return { ai: { mode: "scripted", endpoints: [] }, stop() {} };
  let mode = aiModeFor(options.ai, {
    hasAnswers: readAnswers() !== null,
    signedIn: claudeSignedIn,
    dryRun: options.dryRun,
  });
  if (mode === "record") {
    await recordAnswers(base, aiPlay, options.headed);
    mode = "replay";
  }
  if (mode === "scripted") {
    console.log(
      "The AI clips use the demo's own script: there are no saved answers. Their captions must say the answers are scripted."
    );
    return { ai: { mode, endpoints: [] }, stop() {} };
  }
  const servers = [];
  try {
    for (let worker = 0; worker < options.workers; worker++) {
      servers.push(await startAiServer("replay", AI_PORT + worker));
    }
  } catch (error) {
    for (const server of servers) server.stop();
    throw error;
  }
  return {
    ai: { mode, endpoints: servers.map((server) => server.endpoint) },
    stop() {
      for (const server of servers) server.stop();
    },
  };
}

/** Join the tours of the kits whose cuts were refreshed. */
async function writeTours(tours, results, directories) {
  const written = [];
  const notes = [];
  for (const tour of tours) {
    const failedCut = results.find(
      (result) =>
        result.kit === tour.kit &&
        !result.ok &&
        TOUR_CUTS.some((cut) => cut.feature === result.feature)
    );
    if (failedCut) {
      notes.push(
        `${tour.kit} ${TOUR}: not joined, because ${failedCut.feature} was not recorded`
      );
      continue;
    }
    const missing = missingTourCuts(directories.workDir, tour.kit);
    if (missing.length > 0) {
      notes.push(
        `${tour.kit} ${TOUR}: not joined, its cuts of ${missing.join(", ")} are missing. Record them with --kit ${tour.kit} --feature ${TOUR}`
      );
      continue;
    }
    try {
      written.push({
        kit: tour.kit,
        feature: TOUR,
        version: tour.version,
        ...(await writeTour({ ...tour, ...directories })),
      });
    } catch (error) {
      console.error(error);
      notes.push(`${tour.kit} ${TOUR}: not joined, ${error.message}`);
    }
  }
  return { written, notes };
}

/** Print what stopped pages from being recorded. */
function printFailures(results) {
  const failures = results.filter((result) => !result.ok);
  if (failures.length === 0) return 0;
  console.log(`\n${String(failures.length)} pages were not recorded:`);
  for (const failure of failures) {
    const step = failure.failedStep ? ` (step: ${failure.failedStep})` : "";
    console.log(`  ${failure.kit} ${failure.feature}${step}`);
    for (const problem of failure.problems) {
      console.log(`    ${problem.split("\n")[0]}`);
    }
  }
  return failures.length;
}

/** Print what a dry run found: each page's crop, and what failed. */
function printDryRun(results) {
  for (const result of results.filter((entry) => entry.ok)) {
    const { crop } = result;
    console.log(
      `  ${result.kit} ${result.feature}: crop ${String(crop.width)}×${String(crop.height)} at ${String(crop.x)},${String(crop.y)}`
    );
  }
  if (printFailures(results) > 0) process.exitCode = 1;
  else console.log("Every page plays. Nothing was recorded.");
}

async function main() {
  const options = parseRecordArgs(process.argv.slice(2));
  if (options.help) {
    console.log(USAGE);
    return;
  }
  const directory = clipsDir();
  const directories = {
    filesDir: filesDir(directory),
    workDir: workDir(directory),
  };
  const manifest = readManifest();
  const clips = selectClips({ kits: options.kits, features: options.features });
  const plays = plannedPlays(clips, manifest, options.only);
  const tours = options.dryRun
    ? []
    : plannedTours(plays, manifest, options.only);

  // Found before a page is played, so a missing ffmpeg costs no recording.
  if (!options.dryRun) findTool(FFMPEG);

  const base = {
    capture: options.capture,
    baseUrl: `http://localhost:${String(SHOWCASE_PORT)}`,
    ...directories,
  };
  const backends = await prepareAi(options, base, plays);
  let results;
  try {
    const plan = {
      ...base,
      mode: options.dryRun ? "dry-run" : "record",
      ai: backends.ai,
      plays,
    };
    console.log(
      `${options.dryRun ? "Playing" : "Recording"} ${String(plays.length)} pages with ${String(options.workers)} workers.`
    );
    runPlaywright(plan, options);
    results = resultsOf(plan);
  } finally {
    backends.stop();
  }

  if (options.dryRun) {
    printDryRun(results);
    return;
  }

  const joined = await writeTours(tours, results, directories);
  const recorded = [
    ...results.filter((result) => result.ok && result.version !== undefined),
    ...joined.written,
  ];
  const next = withResults(manifest, recorded);
  writeFileSync(
    MANIFEST_PATH,
    await formatLikeRepo(MANIFEST_PATH, manifestText(next))
  );
  mkdirSync(directory, { recursive: true });
  const page = join(directory, "index.html");
  writeFileSync(
    page,
    approvalPage({
      manifest: next,
      kits: clipKits(),
      features: allClipFeatures(),
      filesFolder: "files",
    })
  );

  console.log(`\n${reportText(sizeReport(next))}`);
  for (const note of joined.notes) console.log(note);
  console.log(
    `\n${String(recorded.length)} clips written. Look at them: ${page}`
  );
  if (printFailures(results) + joined.notes.length > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
