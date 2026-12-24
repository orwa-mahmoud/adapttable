#!/usr/bin/env node
/**
 * Record the clips of the showcase: every feature on every kit, and a tour
 * of each kit, as a video with a poster, and as a GIF where a README shows
 * the clip.
 *
 *   node scripts/record-clips.mjs                         every clip of every kit
 *   node scripts/record-clips.mjs --kit vue/element-plus  one kit
 *   node scripts/record-clips.mjs --feature pivot         one feature, every kit
 *   node scripts/record-clips.mjs --only-missing          what is left or failed
 *   node scripts/record-clips.mjs --dry-run               play, record nothing
 *
 * A clip that fails stops no other: the run goes on, lists every failure at
 * its end and exits with 1. `--only-missing` then records those clips alone,
 * and goes on where a stopped run ended.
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
  statSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

import { READY_LINE } from "./clip-ai-server.mjs";
import {
  aiModeFor,
  ANSWERS_PATH,
  answersText,
  readAnswers,
} from "./clips/answers.mjs";
import { CLAUDE, FFMPEG, findTool } from "./clips/binaries.mjs";
import {
  MANIFEST_PATH,
  manifestText,
  readManifest,
  withResults,
} from "./clips/manifest.mjs";
import {
  missingClips,
  pendingResult,
  unsavedResults,
} from "./clips/missing.mjs";
import {
  clipsDir,
  filesDir,
  REPO_ROOT,
  resultPath,
  trialDir,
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

/** The signals that ask a run to stop. */
const STOP_SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP"];

/** Somebody stopped the run: nothing after it is played or written. */
class RunStopped extends Error {
  constructor(signal) {
    super(
      `The run was stopped (${signal}). Go on with: node scripts/record-clips.mjs --only-missing`
    );
  }
}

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
 * Start one AI backend and wait until it listens. It has a channel to this
 * process and ends when the channel closes, so none is left on its port
 * however this process ends.
 *
 * @param {"replay" | "record"} mode
 * @param {number} port
 * @param {string} [answers] The file of saved answers it reads or writes.
 * @returns {Promise<{ endpoint: string, stop: () => void }>}
 */
function startAiServer(mode, port, answers = ANSWERS_PATH) {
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
      "--answers",
      answers,
      ...origins,
    ],
    { cwd: REPO_ROOT, stdio: ["ignore", "pipe", "inherit", "ipc"] }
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

/** Write what a page or a tour reported, for this run and a later one. */
function writeResult(directory, result) {
  const file = resultPath(directory, result.kit, result.feature);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(result, null, 2)}\n`);
}

/**
 * What a page or a tour reported last, or `null` when it never ran.
 *
 * @param {string} directory The working folder of the run.
 * @param {string} kit
 * @param {string} feature
 */
function readResult(directory, kit, feature) {
  const file = resultPath(directory, kit, feature);
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    // A run stopped while it wrote the file: the clip is not finished.
    console.error(new Error(`${file} is not a result`, { cause: error }));
    return pendingResult(kit, feature, true);
  }
}

/**
 * Run Playwright over one plan.
 *
 * A run that is asked to stop ends Playwright first: it closes its browsers
 * and the server of the showcase for an interrupt, and for no other signal.
 *
 * @param {object} plan What `clips/types.ts` calls a `RecordPlan`.
 * @param {{ workers: number, headed: boolean }} options
 * @returns {Promise<void>} Rejects when it could not run or was stopped.
 */
function runPlaywright(plan, { workers, headed }) {
  mkdirSync(plan.workDir, { recursive: true });
  const planPath = join(plan.workDir, "plan.json");
  writeFileSync(planPath, `${JSON.stringify(plan, null, 2)}\n`);
  for (const play of plan.plays) {
    writeResult(
      plan.workDir,
      pendingResult(play.kit.id, play.feature, play.clip !== null)
    );
  }
  const cli = createRequire(import.meta.url).resolve("@playwright/test/cli");
  const child = spawn(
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
  return new Promise((resolve, reject) => {
    let stoppedBy;
    // A terminal sends its interrupt to Playwright too, which takes two
    // within a second for one.
    const stop = (signal) => {
      stoppedBy = signal;
      child.kill("SIGINT");
    };
    const settle = (settled) => {
      for (const signal of STOP_SIGNALS) process.off(signal, stop);
      settled();
    };
    for (const signal of STOP_SIGNALS) process.on(signal, stop);
    child.on("error", (error) => settle(() => reject(error)));
    // A page that failed is in its own result, whatever the exit code.
    child.on("close", () =>
      settle(() =>
        stoppedBy === undefined ? resolve() : reject(new RunStopped(stoppedBy))
      )
    );
  });
}

/** What each play of a plan reported. */
const resultsOf = (plan) =>
  plan.plays.map((play) => readResult(plan.workDir, play.kit.id, play.feature));

/**
 * Have a model answer the AI clip's questions once, and save the answers.
 * They are kept in the working folder until all are there: half a set would
 * be replayed as if it were whole.
 *
 * @param {object} base The plan's fixed part.
 * @param {object} play One AI page to ask the questions on.
 * @param {boolean} headed
 */
async function recordAnswers(base, play, headed) {
  const workDir = trialDir(base.workDir, "answers");
  const draft = join(workDir, "ai-answers.json");
  mkdirSync(workDir, { recursive: true });
  rmSync(draft, { force: true });
  const server = await startAiServer("record", AI_PORT, draft);
  let results;
  try {
    const plan = {
      ...base,
      workDir,
      mode: "answers",
      ai: { mode: "record", endpoints: [server.endpoint] },
      plays: [{ ...play, clip: null, tourSeconds: null }],
    };
    await runPlaywright(plan, { workers: 1, headed });
    results = resultsOf(plan);
  } finally {
    server.stop();
  }
  const [result] = results;
  const answers = readAnswers(draft);
  if (!result.ok || !answers) {
    throw new Error(
      `The model's answers were not saved:\n${result.problems.join("\n")}`
    );
  }
  writeFileSync(
    ANSWERS_PATH,
    await formatLikeRepo(ANSWERS_PATH, answersText(answers))
  );
  console.log(
    `\nSaved answers, to read before they are committed (${ANSWERS_PATH}):\n`
  );
  console.log(readFileSync(ANSWERS_PATH, "utf8"));
}

/**
 * Settle how the AI clips get their answers, and start the backends they
 * talk to. Where that fails, only the AI clips are lost: `failure` says why.
 *
 * @returns {Promise<{ ai: { mode: string, endpoints: string[] }, stop: () => void, failure?: string }>}
 */
async function prepareAi(options, base, plays) {
  const servers = [];
  const stop = () => {
    for (const server of servers) server.stop();
  };
  const aiPlay = plays.find((play) => play.feature === AI_FEATURE);
  if (!aiPlay) return { ai: { mode: "scripted", endpoints: [] }, stop };
  let mode = aiModeFor(options.ai, {
    hasAnswers: readAnswers() !== null,
    signedIn: claudeSignedIn,
    dryRun: options.dryRun,
  });
  if (mode === "scripted") {
    console.log(
      "The AI clips use the demo's own script: there are no saved answers. Their captions must say the answers are scripted."
    );
    return { ai: { mode, endpoints: [] }, stop };
  }
  try {
    if (mode === "record") {
      await recordAnswers(base, aiPlay, options.headed);
      mode = "replay";
    }
    for (let worker = 0; worker < options.workers; worker++) {
      servers.push(await startAiServer("replay", AI_PORT + worker));
    }
  } catch (error) {
    stop();
    if (error instanceof RunStopped) throw error;
    console.error(error);
    return {
      ai: { mode: "scripted", endpoints: [] },
      stop,
      failure: `the assistant had no answers: ${error.message}`,
    };
  }
  return {
    ai: { mode, endpoints: servers.map((server) => server.endpoint) },
    stop,
  };
}

/**
 * Join one kit's tour from its cuts.
 *
 * @returns {Promise<object>} What it reports, as a play does.
 */
async function joinTour(tour, results, directories) {
  const base = { kit: tour.kit, feature: TOUR, forClip: true };
  const failed = (problem) => ({ ...base, ok: false, problems: [problem] });
  const failedCut = results.find(
    (result) =>
      result.kit === tour.kit &&
      !result.ok &&
      TOUR_CUTS.some((cut) => cut.feature === result.feature)
  );
  if (failedCut) {
    return failed(`not joined, because ${failedCut.feature} was not recorded`);
  }
  const missing = missingTourCuts(directories.workDir, tour.kit);
  if (missing.length > 0) {
    return failed(
      `not joined, its cuts of ${missing.join(", ")} are missing. Record them with --kit ${tour.kit} --feature ${TOUR}`
    );
  }
  try {
    return {
      ...base,
      ok: true,
      problems: [],
      version: tour.version,
      ...(await writeTour({ ...tour, ...directories })),
    };
  } catch (error) {
    console.error(error);
    return failed(`not joined, ${error.message}`);
  }
}

/** Join the tours of a run, and keep what each reports. */
async function joinTours(tours, results, directories) {
  const joined = [];
  for (const tour of tours) {
    const result = await joinTour(tour, results, directories);
    writeResult(directories.workDir, result);
    joined.push(result);
  }
  return joined;
}

/** Write the record of the clips. */
async function saveManifest(manifest) {
  writeFileSync(
    MANIFEST_PATH,
    await formatLikeRepo(MANIFEST_PATH, manifestText(manifest))
  );
}

/**
 * What an earlier run left of a selection.
 *
 * @param {import("./clips/plan.mjs").ClipRef[]} selected
 * @param {import("./clips/manifest.mjs").ClipManifest} recorded
 * @param {{ filesDir: string, workDir: string }} directories
 * @returns {{ clips: import("./clips/plan.mjs").ClipRef[], manifest: import("./clips/manifest.mjs").ClipManifest }}
 *   The clips to record, and the record with every finished clip in it.
 */
function leftOver(selected, recorded, directories) {
  const sizeOf = (path) =>
    statSync(join(directories.filesDir, ...path.split("/")), {
      throwIfNoEntry: false,
    })?.size ?? null;
  const results = selected
    .map(({ kit, feature }) => readResult(directories.workDir, kit, feature))
    .filter((result) => result !== null);
  const manifest = withResults(
    recorded,
    unsavedResults(results, recorded, sizeOf)
  );
  return { clips: missingClips(selected, results, manifest, sizeOf), manifest };
}

/** Print what stopped pages from being recorded. */
function printFailures(results) {
  const failures = results.filter((result) => !result.ok);
  if (failures.length === 0) return 0;
  console.log(`\n${String(failures.length)} clips failed:`);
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

/** Play the pages of a run, and say what each reported. */
async function playAll(options, base, plays) {
  const backends = await prepareAi(options, base, plays);
  try {
    const { failure } = backends;
    const played =
      failure === undefined
        ? plays
        : plays.filter((play) => play.feature !== AI_FEATURE);
    const lost = plays
      .filter((play) => !played.includes(play))
      .map((play) => ({
        ...pendingResult(play.kit.id, play.feature, play.clip !== null),
        problems: [failure],
      }));
    for (const result of lost) writeResult(base.workDir, result);
    if (played.length === 0) return lost;
    const plan = {
      ...base,
      mode: options.dryRun ? "dry-run" : "record",
      ai: backends.ai,
      plays: played,
    };
    console.log(
      `${options.dryRun ? "Playing" : "Recording"} ${String(played.length)} pages with ${String(options.workers)} workers.`
    );
    await runPlaywright(plan, options);
    return [...resultsOf(plan), ...lost];
  } finally {
    backends.stop();
  }
}

/** What a run plays and which tours it joins, or nothing left to do. */
async function planRun(options, directories) {
  let manifest = readManifest();
  let clips = selectClips({ kits: options.kits, features: options.features });
  if (options.onlyMissing) {
    ({ clips, manifest } = leftOver(clips, manifest, directories));
    if (!options.dryRun) await saveManifest(manifest);
    console.log(`${String(clips.length)} clips are missing.`);
    if (clips.length === 0) return undefined;
  }
  const plays = plannedPlays(
    clips,
    manifest,
    options.only,
    options.onlyMissing
      ? (kit) => missingTourCuts(directories.workDir, kit)
      : undefined
  );
  const tours = options.dryRun
    ? []
    : plannedTours(plays, manifest, options.only, clips);
  return { manifest, plays, tours };
}

/** Keep what was recorded, write the page to look at, and name what failed. */
async function finishRun(directory, manifest, results) {
  const recorded = results.filter(
    (result) => result.ok && result.version !== undefined
  );
  const next = withResults(manifest, recorded);
  await saveManifest(next);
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
  console.log(
    `\n${String(recorded.length)} clips written. Look at them: ${page}`
  );
  if (printFailures(results) === 0) return;
  console.log(
    "\nRecord them again: node scripts/record-clips.mjs --only-missing"
  );
  process.exitCode = 1;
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
  const run = await planRun(options, directories);
  if (!run) return;
  const { manifest, plays, tours } = run;

  // Found before a page is played, so a missing ffmpeg costs no recording.
  if (!options.dryRun) findTool(FFMPEG);

  const base = {
    capture: options.capture,
    baseUrl: `http://localhost:${String(SHOWCASE_PORT)}`,
    filesDir: directories.filesDir,
    workDir: options.dryRun
      ? trialDir(directories.workDir, "dry-run")
      : directories.workDir,
  };
  // A run that is stopped before it joins a tour leaves the tour to do.
  for (const { kit } of tours) {
    writeResult(base.workDir, pendingResult(kit, TOUR, true));
  }
  const results = plays.length > 0 ? await playAll(options, base, plays) : [];
  if (options.dryRun) {
    printDryRun(results);
    return;
  }
  const joined = await joinTours(tours, results, directories);
  await finishRun(directory, manifest, [...results, ...joined]);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
