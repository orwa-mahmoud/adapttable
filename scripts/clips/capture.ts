/**
 * Take the frames of a page while a clip is played.
 *
 * `screencast` asks the browser for each frame it paints, as a JPEG, at the
 * window's own pixel density; nothing is asked for while the page stands
 * still. `screenshots` takes one picture after another instead, for a
 * browser whose painted frames come at a lower density.
 *
 * Either way the frames go to a folder with the time each was painted, and
 * ffmpeg reads them from there.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { performance } from "node:perf_hooks";

import type { Page } from "@playwright/test";

import { alignFrames, jpegSize } from "./encode.mjs";
import type { RecordPlan } from "./types";

/** The JPEG quality of a captured frame. */
const FRAME_QUALITY = 95;

/** The pause between two screenshots, in milliseconds. */
const SCREENSHOT_EVERY_MS = 50;

/** One captured frame, by file name, and when it was on the page. */
export interface CapturedFrame {
  readonly file: string;
  /** Milliseconds on the recorder's clock, as {@link now} reads it. */
  readonly at: number;
}

/** What a finished capture holds. */
export interface Captured {
  readonly dir: string;
  readonly frames: readonly CapturedFrame[];
  /** When the capture stopped. */
  readonly endAt: number;
  /** The size of a frame, in its own pixels. */
  readonly frameSize: { readonly width: number; readonly height: number };
}

/** A capture that is running. */
export interface Capture {
  stop(): Promise<Captured>;
}

/** The recorder's clock, in milliseconds. */
export const now = (): number => performance.now();

const frameName = (index: number): string =>
  `frame-${String(index).padStart(6, "0")}.jpg`;

/**
 * Start taking frames.
 *
 * @param page The page being played.
 * @param dir The folder the frames are written to.
 * @param mode How frames are taken.
 * @param scale The window's pixel density.
 */
export async function startCapture(
  page: Page,
  dir: string,
  mode: RecordPlan["capture"],
  scale: number
): Promise<Capture> {
  mkdirSync(dir, { recursive: true });
  const taken: { file: string; painted: number; received: number }[] = [];
  const finish = (): Captured => {
    const endAt = now();
    if (taken.length === 0) {
      throw new Error("The capture took no frame of the page");
    }
    const frameSize = jpegSize(readFileSync(join(dir, taken[0].file)));
    return { dir, frames: alignFrames(taken), endAt, frameSize };
  };

  if (mode === "screenshots") {
    let running = true;
    let failure: unknown;
    const loop = (async () => {
      while (running) {
        const received = now();
        const data = await page.screenshot({
          type: "jpeg",
          quality: FRAME_QUALITY,
          scale: "device",
          caret: "initial",
          animations: "allow",
        });
        const file = frameName(taken.length);
        writeFileSync(join(dir, file), data);
        taken.push({ file, painted: received, received });
        await page.waitForTimeout(SCREENSHOT_EVERY_MS);
      }
    })().catch((error: unknown) => {
      // Kept for `stop`, which is where the recording is told it failed.
      failure = error;
    });
    return {
      async stop() {
        running = false;
        await loop;
        if (failure !== undefined) throw failure;
        return finish();
      },
    };
  }

  const viewport = page.viewportSize();
  if (!viewport) throw new Error("The page has no fixed window size");
  await page.screencast.start({
    size: {
      width: Math.round(viewport.width * scale),
      height: Math.round(viewport.height * scale),
    },
    quality: FRAME_QUALITY,
    onFrame: ({ data, timestamp }) => {
      const file = frameName(taken.length);
      taken.push({ file, painted: timestamp, received: now() });
      writeFileSync(join(dir, file), data);
    },
  });
  return {
    async stop() {
      await page.screencast.stop();
      return finish();
    },
  };
}
