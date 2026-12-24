/**
 * Record one page.
 *
 * A page is played twice. The first play records nothing: it finds every
 * box the clip shows, so the whole clip can be cropped to one fixed
 * rectangle, and it is where a failing step, an error on the page or a text
 * that must not be shown is found. The second play, on a fresh page, is the
 * one whose frames are kept and encoded.
 */
import { rmSync } from "node:fs";

import type { Browser } from "@playwright/test";

import { type Captured, startCapture } from "./capture";
import { cropProblems, recordingProblems, textProblems } from "./checks.mjs";
import { CROP_MAX_HEIGHT, cropRect, secondsOf, tourRect } from "./encode.mjs";
import { framesPath } from "./paths.mjs";
import { AI_FEATURE } from "./plan.mjs";
import { installPointer } from "./pointer";
import { Stage } from "./stage";
import { STEPS } from "./steps";
import type { ClipStep } from "./steps/step";
import type { PlannedPlay, PlayResult, RecordPlan, Rect } from "./types";
import { writeClip } from "./write-clip.mjs";

/** The window every clip is recorded in, unless its feature names another. */
const VIEWPORT = { width: 960, height: 900 };

/** Frame pixels for one CSS pixel: text stays sharp when a clip is scaled. */
const SCALE = 2;

/**
 * How long one action may wait for its target. A step whose control is missing
 * fails with its name, long before the page's own time is up.
 */
const ACTION_TIMEOUT_MS = 20_000;

/** How long the last picture stands before the recording stops. */
const FINAL_HOLD_MS = 600;

/** A step that could not be played. */
class StepFailure extends Error {
  readonly step: string;
  /** What the page raised or logged before the step failed. */
  readonly pageErrors: readonly string[];

  constructor(
    play: PlannedPlay,
    step: string,
    pageErrors: readonly string[],
    cause: unknown
  ) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    super(`${play.kit.id} ${play.feature}, step "${step}" failed: ${reason}`, {
      cause,
    });
    this.step = step;
    this.pageErrors = pageErrors;
  }
}

/** What one play of a page found. */
interface Pass {
  readonly viewport: { readonly width: number; readonly height: number };
  /** Every box the clip showed; the first is the crop root as it opened. */
  readonly boxes: readonly Rect[];
  /** The boxes among them that the crop never cuts. */
  readonly whole: readonly Rect[];
  /**
   * The text the crop root and every surface that opened showed, step by
   * step. Empty for the play that is recorded, which reads none.
   */
  readonly text: string;
  /** Errors the page raised or logged. */
  readonly errors: readonly string[];
  readonly marks: ReadonlyMap<string, number>;
  readonly captured?: Captured;
}

/** Play a page once, on a browser context of its own. */
async function playOnce(
  browser: Browser,
  play: PlannedPlay,
  plan: RecordPlan,
  step: ClipStep,
  aiEndpoint: string | null,
  framesDir: string | null
): Promise<Pass> {
  const viewport = step.viewport ?? VIEWPORT;
  const context = await browser.newContext({
    baseURL: plan.baseUrl,
    viewport,
    deviceScaleFactor: SCALE,
    locale: "en-US",
    timezoneId: "UTC",
    colorScheme: "light",
    // A changed cell flashes only where motion is allowed.
    reducedMotion: "no-preference",
  });
  context.setDefaultTimeout(ACTION_TIMEOUT_MS);
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`page error: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(`console error: ${message.text()}`);
    }
  });
  await installPointer(page);
  const stage = new Stage({
    page,
    kit: play.kit,
    recording: framesDir !== null,
    cropRoot: step.crop,
    ai: plan.ai,
    aiEndpoint,
  });
  try {
    await page.goto(`${play.page}?${step.query}`);
    await stage.ready();
    await stage.hideRest();
    await step.prepare?.(stage);
    // Preparing may have moved the page, and what stands above the root may
    // have taken its size only now.
    await stage.place();
    await stage.resetPointer();
    const capture =
      framesDir === null
        ? null
        : await startCapture(page, framesDir, plan.capture, SCALE);
    await step.play(stage);
    await stage.hold(FINAL_HOLD_MS);
    await stage.frameRoot();
    const captured = capture ? await capture.stop() : undefined;
    await stage.checkTable();
    return {
      viewport,
      boxes: [...stage.boxes],
      whole: [...stage.whole],
      text: [...stage.texts].join("\n"),
      errors,
      marks: stage.marks,
      ...(captured ? { captured } : {}),
    };
  } catch (error) {
    throw new StepFailure(play, stage.currentStep, errors, error);
  } finally {
    await context.close();
  }
}

/** The result of a play that could not finish. */
function failed(
  play: PlannedPlay,
  error: unknown,
  problems: readonly string[] = []
): PlayResult {
  const reason = error instanceof Error ? error.message : String(error);
  return {
    kit: play.kit.id,
    feature: play.feature,
    ok: false,
    forClip: play.clip !== null,
    ...(error instanceof StepFailure ? { failedStep: error.step } : {}),
    problems: [
      ...problems,
      reason,
      ...(error instanceof StepFailure ? error.pageErrors : []),
    ],
  };
}

/**
 * Record one page of the plan.
 *
 * @param browser The browser the plan's pages are played in.
 * @param play The page, and what to write from it.
 * @param plan The whole plan.
 * @param worker The index of the Playwright worker, which has a backend of
 *   its own for the AI page.
 * @returns What was written, or what stopped it. It throws only for a fault
 *   of the recorder itself.
 */
export async function recordPlay(
  browser: Browser,
  play: PlannedPlay,
  plan: RecordPlan,
  worker: number
): Promise<PlayResult> {
  const step = STEPS[play.feature];
  if (!step) {
    throw new Error(`No steps are written for the feature "${play.feature}"`);
  }
  const aiEndpoint = plan.ai.endpoints[worker] ?? null;
  const base = {
    kit: play.kit.id,
    feature: play.feature,
    forClip: play.clip !== null,
  };
  const answers = plan.ai.mode === "scripted" ? "scripted" : "recorded";

  let dry: Pass;
  try {
    dry = await playOnce(browser, play, plan, step, aiEndpoint, null);
  } catch (error) {
    return failed(play, error);
  }
  const { viewport } = dry;
  const problems = [
    ...dry.errors,
    ...textProblems(dry.text),
    ...cropProblems(dry.boxes, dry.whole, viewport),
  ];
  const crop = cropRect(dry.boxes, viewport, {
    maxHeight: step.maxHeight ?? CROP_MAX_HEIGHT,
    whole: dry.whole,
  });
  if (plan.mode !== "record" || problems.length > 0) {
    return { ...base, ok: problems.length === 0, problems, crop };
  }

  const framesDir = framesPath(plan.workDir, play.kit.id, play.feature);
  rmSync(framesDir, { recursive: true, force: true });
  try {
    const pass = await playOnce(
      browser,
      play,
      plan,
      step,
      aiEndpoint,
      framesDir
    );
    const captured = pass.captured;
    if (!captured) throw new Error("The recording took no frames");
    problems.push(
      ...pass.errors,
      ...recordingProblems({
        seconds: secondsOf(captured.frames, captured.endAt),
        frames: captured.frames.length,
      })
    );
    if (problems.length > 0) return { ...base, ok: false, problems, crop };
    const written = await writeClip({
      captured,
      viewport,
      crop,
      tourCrop: tourRect(dry.boxes[0], dry.whole, viewport),
      marks: Object.fromEntries(pass.marks),
      play,
      filesDir: plan.filesDir,
      workDir: plan.workDir,
    });
    return {
      ...base,
      ok: true,
      problems,
      crop,
      ...(play.clip ? { version: play.clip.version } : {}),
      ...(play.feature === AI_FEATURE ? { answers } : {}),
      ...written,
    };
  } catch (error) {
    return { ...failed(play, error, problems), crop };
  } finally {
    rmSync(framesDir, { recursive: true, force: true });
  }
}
