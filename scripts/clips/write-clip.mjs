/**
 * Write the files of one recording, and the files of a kit's tour.
 *
 * This is where the pieces of `encode.mjs` meet ffmpeg and the folders: the
 * frames of one play become a video, a GIF and a poster in the clips
 * folder, and a few seconds of them become the play's cut of the tour.
 */
import {
  existsSync,
  mkdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

import {
  concatList,
  frameAt,
  GIF_LIMIT_BYTES,
  gifArgs,
  posterArgs,
  run,
  secondsOf,
  toFramePixels,
  tourCutArgs,
  tourGifArgs,
  tourPosterArgs,
  tourVideoArgs,
  videoArgs,
  writeFittingGif,
} from "./encode.mjs";
import { MAX_FILE_BYTES } from "./media-files.mjs";
import { flatName } from "./paths.mjs";
import { clipPath, TOUR, TOUR_CUTS } from "./plan.mjs";

/** The name of the list ffmpeg reads the frames from, beside the frames. */
const FRAME_LIST = "frames.txt";

/** The part of a tour its poster is taken at. */
const TOUR_POSTER_AT = 0.4;

/**
 * Where a feature's cut of a kit's tour is kept between recordings.
 *
 * @param {string} workDir The recorder's working folder.
 * @param {string} kit The kit's id.
 * @param {string} feature
 * @returns {string}
 */
export const tourCutPath = (workDir, kit, feature) =>
  join(workDir, "tour", flatName(kit), `${feature}.mkv`);

/** The size of a written file; an error when it is over what can be served. */
function written(path, limit, what) {
  const { size } = statSync(path);
  if (size > limit) {
    throw new Error(
      `${path} is ${String(size)} bytes, over the ${String(limit)} ${what}`
    );
  }
  return size;
}

/** Make the folder a file goes into. */
function target(filesDir, path) {
  const file = join(filesDir, ...path.split("/"));
  mkdirSync(dirname(file), { recursive: true });
  return file;
}

/** Write a GIF down the ladder and check it against the README limit. */
async function writeGif(out, argsOf, options) {
  const gif = await writeFittingGif(async (step) => {
    const { args, width, height } = argsOf(step);
    await run(args, options);
    return { bytes: statSync(out).size, width, height };
  });
  written(out, GIF_LIMIT_BYTES, "a README's image proxy accepts");
  return gif;
}

/**
 * Write the files of one play from its captured frames, then remove the
 * frames.
 *
 * @param {object} options
 * @param {{ dir: string, frames: { file: string, at: number }[], endAt: number, frameSize: { width: number, height: number } }} options.captured
 * @param {{ width: number, height: number }} options.viewport The window, in
 *   CSS pixels.
 * @param {import("./encode.mjs").Rect} options.crop The clip's crop, in CSS
 *   pixels.
 * @param {import("./encode.mjs").Rect} options.tourCrop The tour's crop.
 * @param {{ poster?: number, tour?: number }} options.marks Moments the
 *   steps named, on the frames' clock.
 * @param {{ kit: { id: string }, feature: string, clip: { version: number, outputs: readonly string[] } | null, tourSeconds: number | null }} options.play
 * @param {string} options.filesDir The clips folder.
 * @param {string} options.workDir The recorder's working folder.
 * @returns {Promise<{ seconds: number, files: Record<string, { bytes: number, width: number, height: number }>, gifStep?: number, tourCut: boolean }>}
 */
export async function writeClip({
  captured,
  viewport,
  crop,
  tourCrop,
  marks,
  play,
  filesDir,
  workDir,
}) {
  const { dir, frames, endAt, frameSize } = captured;
  const scale = frameSize.width / viewport.width;
  const cropPixels = toFramePixels(crop, scale, frameSize);
  writeFileSync(join(dir, FRAME_LIST), concatList(frames, endAt));
  const ffmpeg = { cwd: dir };
  const files = {};
  let gifStep;

  for (const output of play.clip?.outputs ?? []) {
    const out = target(
      filesDir,
      clipPath(play.kit.id, play.feature, play.clip.version, output)
    );
    if (output === "mp4") {
      const { args, width, height } = videoArgs({
        list: FRAME_LIST,
        crop: cropPixels,
        out,
      });
      await run(args, ffmpeg);
      files.mp4 = {
        bytes: written(out, MAX_FILE_BYTES, "a Worker serves"),
        width,
        height,
      };
    } else if (output === "gif") {
      const gif = await writeGif(
        out,
        (step) => gifArgs({ list: FRAME_LIST, crop: cropPixels, out, step }),
        ffmpeg
      );
      gifStep = gif.step;
      files.gif = { bytes: gif.bytes, width: gif.width, height: gif.height };
    } else {
      // The poster shows the result, not the page before anything happened.
      const middle = (frames[0].at + endAt) / 2;
      const { args, width, height } = posterArgs({
        frame: frameAt(frames, marks.poster ?? middle).file,
        crop: cropPixels,
        out,
      });
      await run(args, ffmpeg);
      files.jpg = {
        bytes: written(out, MAX_FILE_BYTES, "a Worker serves"),
        width,
        height,
      };
    }
  }

  let tourCut = false;
  if (play.tourSeconds !== null) {
    const out = tourCutPath(workDir, play.kit.id, play.feature);
    mkdirSync(dirname(out), { recursive: true });
    const from = Math.max(
      ((marks.tour ?? frames[0].at) - frames[0].at) / 1000,
      0
    );
    await run(
      tourCutArgs({
        list: FRAME_LIST,
        crop: toFramePixels(tourCrop, scale, frameSize),
        from,
        seconds: play.tourSeconds,
        out,
      }),
      ffmpeg
    );
    tourCut = true;
  }

  rmSync(dir, { recursive: true, force: true });
  return {
    seconds: secondsOf(frames, endAt),
    files,
    ...(gifStep === undefined ? {} : { gifStep }),
    tourCut,
  };
}

/**
 * The features whose cut a kit's tour still lacks.
 *
 * @param {string} workDir
 * @param {string} kit The kit's id.
 * @returns {string[]}
 */
export function missingTourCuts(workDir, kit) {
  return TOUR_CUTS.map((cut) => cut.feature).filter(
    (feature) => !existsSync(tourCutPath(workDir, kit, feature))
  );
}

/**
 * Join a kit's cuts into its tour.
 *
 * @param {object} options
 * @param {string} options.kit The kit's id.
 * @param {number} options.version
 * @param {readonly string[]} options.outputs
 * @param {string} options.filesDir
 * @param {string} options.workDir
 * @returns {Promise<{ seconds: number, files: Record<string, { bytes: number, width: number, height: number }>, gifStep?: number }>}
 */
export async function writeTour({ kit, version, outputs, filesDir, workDir }) {
  const cuts = TOUR_CUTS.map((cut) => tourCutPath(workDir, kit, cut.feature));
  const seconds = TOUR_CUTS.reduce((total, cut) => total + cut.seconds, 0);
  const pathOf = (output) =>
    target(filesDir, clipPath(kit, TOUR, version, output));
  const files = {};
  let gifStep;

  if (outputs.includes("gif")) {
    const out = pathOf("gif");
    const gif = await writeGif(out, (step) => tourGifArgs({ cuts, out, step }));
    gifStep = gif.step;
    files.gif = { bytes: gif.bytes, width: gif.width, height: gif.height };
  }
  // The poster is taken from the video, so the video is written for it even
  // when only the poster was asked for; it is removed again after.
  const video = outputs.includes("mp4")
    ? pathOf("mp4")
    : join(workDir, "tour", flatName(kit), "poster-source.mp4");
  if (outputs.includes("mp4") || outputs.includes("jpg")) {
    const { args, width, height } = tourVideoArgs({ cuts, out: video });
    await run(args);
    if (outputs.includes("mp4")) {
      files.mp4 = {
        bytes: written(video, MAX_FILE_BYTES, "a Worker serves"),
        width,
        height,
      };
    }
  }
  if (outputs.includes("jpg")) {
    const out = pathOf("jpg");
    const { args, width, height } = tourPosterArgs({
      video,
      at: seconds * TOUR_POSTER_AT,
      out,
    });
    await run(args);
    files.jpg = {
      bytes: written(out, MAX_FILE_BYTES, "a Worker serves"),
      width,
      height,
    };
    if (!outputs.includes("mp4")) rmSync(video, { force: true });
  }
  return { seconds, files, ...(gifStep === undefined ? {} : { gifStep }) };
}
