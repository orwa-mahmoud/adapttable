/**
 * From captured frames to the files of a clip.
 *
 * The recorder saves each painted frame of the page as a JPEG with the time
 * it was painted. ffmpeg reads them back with their real durations, crops
 * them to the table, and writes the video, the GIF and the poster. The video
 * and the GIF are both made from the frames, never one from the other.
 *
 * Everything that decides a result (the crop, the sizes, the arguments) is a
 * plain function; only {@link run} starts a process.
 */
import { spawn } from "node:child_process";

import { FFMPEG, findTool } from "./binaries.mjs";

/** The sizes and settings of the files, in one place. */
export const ENCODING = Object.freeze({
  /** The widest a video is, in pixels. A narrower crop is not enlarged. */
  videoWidth: 1280,
  videoFps: 30,
  /** x264's quality: lower is larger and cleaner. */
  videoCrf: 24,
  posterWidth: 1280,
  /** ffmpeg's JPEG quality, 2 (best) to 31. */
  posterQuality: 4,
  /** The quality of a tour cut, which is encoded once more when joined. */
  cutCrf: 10,
});

/** A GIF a README shows should be about this large at most. */
export const GIF_GUIDE_BYTES = 1024 * 1024;

/** The image proxy in front of a README refuses a larger file. */
export const GIF_LIMIT_BYTES = 5 * 1024 * 1024;

/**
 * The settings a GIF is tried with, in order, until it fits the guide. Frame
 * rate goes first and text size last.
 */
export const GIF_LADDER = Object.freeze([
  { fps: 12, colors: 128, width: 800 },
  { fps: 10, colors: 128, width: 800 },
  { fps: 10, colors: 96, width: 800 },
  { fps: 10, colors: 96, width: 720 },
]);

/** The space left around the crop's content, in CSS pixels. */
export const CROP_PAD = 12;

/** The tallest crop, in CSS pixels. A taller table shows its top. */
export const CROP_MAX_HEIGHT = 640;

/**
 * The part of the page a cut of a tour shows at most, from the table's corner.
 * With its padding it has the shape of {@link TOUR_SIZE}, so every cut is
 * brought to the tour's width by the same scale.
 */
export const TOUR_FRAME = Object.freeze({ width: 904, height: 672 });

/** The size every cut of a tour is brought to before the cuts are joined. */
export const TOUR_SIZE = Object.freeze({ width: 1280, height: 960 });

/**
 * @typedef {{ x: number, y: number, width: number, height: number }} Rect
 */

/** A marker that stands alone, with no length and no data after it. */
const standsAlone = (marker) =>
  marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8);

/** A start-of-frame marker: its range, but for the tables that share it. */
const startsFrame = (marker) =>
  marker >= 0xc0 &&
  marker <= 0xcf &&
  marker !== 0xc4 &&
  marker !== 0xc8 &&
  marker !== 0xcc;

/**
 * The width and height of a JPEG, read from its frame header.
 *
 * @param {Uint8Array} data The file's bytes.
 * @returns {{ width: number, height: number }}
 */
export function jpegSize(data) {
  if (data[0] !== 0xff || data[1] !== 0xd8) {
    throw new Error("The frame is not a JPEG");
  }
  let at = 2;
  while (at + 9 < data.length) {
    if (data[at] !== 0xff) {
      throw new Error(`The JPEG has no marker at byte ${String(at)}`);
    }
    const marker = data[at + 1];
    if (marker === 0xff) {
      // A fill byte before the marker itself.
      at += 1;
    } else if (standsAlone(marker)) {
      at += 2;
    } else if (startsFrame(marker)) {
      return {
        height: (data[at + 5] << 8) | data[at + 6],
        width: (data[at + 7] << 8) | data[at + 8],
      };
    } else {
      at += 2 + ((data[at + 2] << 8) | data[at + 3]);
    }
  }
  throw new Error("The JPEG has no frame header");
}

/**
 * The smallest rectangle that holds every box.
 *
 * @param {readonly Rect[]} boxes
 * @returns {Rect}
 */
export function unionOf(boxes) {
  if (boxes.length === 0) throw new Error("A crop needs at least one box");
  const left = Math.min(...boxes.map((box) => box.x));
  const top = Math.min(...boxes.map((box) => box.y));
  const right = Math.max(...boxes.map((box) => box.x + box.width));
  const bottom = Math.max(...boxes.map((box) => box.y + box.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/**
 * The one rectangle a whole clip is cropped to, in CSS pixels: every box the
 * clip showed, with a little space around it, inside the window. A tall table
 * is cut at {@link CROP_MAX_HEIGHT}; what must be shown whole never is.
 *
 * @param {readonly Rect[]} boxes What the clip showed: the crop root and
 *   every surface that opened.
 * @param {{ width: number, height: number }} viewport
 * @param {{ pad?: number, maxHeight?: number, whole?: readonly Rect[] }} [options]
 *   `whole`: the boxes the crop holds from edge to edge, whatever `maxHeight`
 *   says.
 * @returns {Rect}
 */
export function cropRect(
  boxes,
  viewport,
  { pad = CROP_PAD, maxHeight = CROP_MAX_HEIGHT, whole = [] } = {}
) {
  const union = unionOf(boxes);
  const x = Math.max(0, Math.floor(union.x - pad));
  const y = Math.max(0, Math.floor(union.y - pad));
  const right = Math.min(
    viewport.width,
    Math.ceil(union.x + union.width + pad)
  );
  const bottom = Math.min(
    viewport.height,
    Math.ceil(union.y + union.height + pad)
  );
  const width = right - x;
  const needed = Math.max(
    maxHeight,
    ...whole.map((box) => Math.ceil(box.y + box.height + pad) - y)
  );
  const height = Math.min(bottom - y, needed);
  if (width <= 0 || height <= 0) {
    throw new Error(
      `The crop is outside the window: ${JSON.stringify(union)} in ${JSON.stringify(viewport)}`
    );
  }
  return { x, y, width, height };
}

/**
 * The part of the page a tour cut shows: the table from its corner, with the
 * surfaces that opened over it and nothing of the page under them. Every cut
 * has the same corner and the same width, so the cuts join without a jump.
 *
 * @param {Rect} root The table's box, in CSS pixels.
 * @param {readonly Rect[]} whole The boxes of the surfaces that opened.
 * @param {{ width: number, height: number }} viewport
 * @returns {Rect}
 */
export function tourRect(root, whole, viewport) {
  const height = Math.max(
    root.height,
    ...whole.map((box) => box.y + box.height - root.y)
  );
  const frame = {
    x: root.x,
    y: root.y,
    width: TOUR_FRAME.width,
    height: Math.min(height, TOUR_FRAME.height),
  };
  return cropRect([frame], viewport, {
    maxHeight: TOUR_FRAME.height + 2 * CROP_PAD,
  });
}

/** The nearest even number at or below `value`, and at least 2. */
const even = (value) => Math.max(2, Math.floor(value / 2) * 2);

/**
 * A CSS-pixel rectangle in the pixels of a captured frame, with an even
 * size, as a video needs.
 *
 * @param {Rect} rect In CSS pixels.
 * @param {number} scale Frame pixels for one CSS pixel.
 * @param {{ width: number, height: number }} frame The frame's size.
 * @returns {Rect}
 */
export function toFramePixels(rect, scale, frame) {
  const x = Math.min(Math.round(rect.x * scale), frame.width - 2);
  const y = Math.min(Math.round(rect.y * scale), frame.height - 2);
  return {
    x,
    y,
    width: even(Math.min(Math.round(rect.width * scale), frame.width - x)),
    height: even(Math.min(Math.round(rect.height * scale), frame.height - y)),
  };
}

/**
 * The size a crop is written at: no wider than `maxWidth`, never enlarged,
 * the same shape, and even when a video needs it.
 *
 * @param {{ width: number, height: number }} crop In frame pixels.
 * @param {number} maxWidth
 * @param {{ even?: boolean }} [options]
 * @returns {{ width: number, height: number }}
 */
export function fitWidth(crop, maxWidth, { even: evenSize = true } = {}) {
  const round = evenSize ? even : (value) => Math.max(1, Math.round(value));
  const width = round(Math.min(crop.width, maxWidth));
  return { width, height: round((crop.height * width) / crop.width) };
}

/**
 * One captured frame.
 *
 * @typedef {object} Frame
 * @property {string} file The JPEG, by name or by path.
 * @property {number} at When it was painted, in milliseconds.
 */

/**
 * The captured frames on the recorder's own clock.
 *
 * The browser stamps each frame with the moment it painted it, which is
 * steadier than the moment the frame reached the recorder; but the stamp's
 * unit is the browser's own. The spans of the two clocks tell seconds from
 * milliseconds. Where they tell neither, the arrival times stand.
 *
 * @param {readonly { file: string, painted: number, received: number }[]} frames
 *   `received` in milliseconds of the recorder's clock.
 * @returns {Frame[]}
 */
export function alignFrames(frames) {
  if (frames.length === 0) return [];
  const first = frames[0];
  const last = frames.at(-1);
  const painted = last.painted - first.painted;
  const received = last.received - first.received;
  const ratio = painted > 0 ? received / painted : 0;
  let unit = 0;
  if (ratio > 0.5 && ratio < 2) unit = 1;
  else if (ratio > 500 && ratio < 2000) unit = 1000;
  let before = first.received;
  return frames.map((frame) => {
    const at =
      unit === 0
        ? frame.received
        : first.received + (frame.painted - first.painted) * unit;
    before = Math.max(before, at);
    return { file: frame.file, at: before };
  });
}

/** The shortest a frame is shown, in seconds. */
const MIN_FRAME_SECONDS = 1 / 60;

/**
 * The list ffmpeg's concat reader plays the frames from, each for as long as
 * it stayed on the page.
 *
 * @param {readonly Frame[]} frames In the order they were painted.
 * @param {number} endAt When the recording stopped, in milliseconds.
 * @returns {string}
 */
export function concatList(frames, endAt) {
  if (frames.length === 0) throw new Error("The recording has no frame");
  const lines = ["ffconcat version 1.0"];
  frames.forEach((frame, index) => {
    const until = index + 1 < frames.length ? frames[index + 1].at : endAt;
    const seconds = Math.max((until - frame.at) / 1000, MIN_FRAME_SECONDS);
    lines.push(
      `file '${frame.file.replaceAll("'", "'\\''")}'`,
      `duration ${seconds.toFixed(4)}`
    );
  });
  // The reader ignores the last duration unless the frame is named again.
  lines.push(`file '${frames.at(-1).file.replaceAll("'", "'\\''")}'`);
  return `${lines.join("\n")}\n`;
}

/**
 * How long a recording lasts.
 *
 * @param {readonly Frame[]} frames
 * @param {number} endAt
 * @returns {number} Seconds, to a tenth.
 */
export function secondsOf(frames, endAt) {
  if (frames.length === 0) return 0;
  return Math.round((endAt - frames[0].at) / 100) / 10;
}

/**
 * The frame on the page at a moment.
 *
 * @param {readonly Frame[]} frames
 * @param {number} at Milliseconds.
 * @returns {Frame} The last frame painted at or before `at`.
 */
export function frameAt(frames, at) {
  let found = frames[0];
  for (const frame of frames) {
    if (frame.at > at) break;
    found = frame;
  }
  if (!found) throw new Error("The recording has no frame");
  return found;
}

const cropFilter = (crop) =>
  `crop=${String(crop.width)}:${String(crop.height)}:${String(crop.x)}:${String(crop.y)}`;

/** The arguments that read the frames. */
const framesInput = (list) => ["-f", "concat", "-safe", "0", "-i", list];

/** JPEG frames are full range; a video is limited range. */
const VIDEO_RANGE = "in_range=full:out_range=tv";

/** The pixel layout every browser plays. */
const VIDEO_PIXELS = "format=yuv420p";

/** The arguments of an H.264 video that plays in every browser. */
const h264 = (crf, preset) => [
  "-c:v",
  "libx264",
  "-preset",
  preset,
  "-tune",
  "animation",
  "-crf",
  String(crf),
  "-colorspace",
  "bt709",
  "-color_primaries",
  "bt709",
  "-color_trc",
  "bt709",
];

/**
 * The ffmpeg arguments that write a clip's video.
 *
 * @param {{ list: string, crop: Rect, out: string }} options `crop` in frame
 *   pixels.
 * @returns {{ args: string[], width: number, height: number }}
 */
export function videoArgs({ list, crop, out }) {
  const size = fitWidth(crop, ENCODING.videoWidth);
  const filter = [
    cropFilter(crop),
    `fps=${String(ENCODING.videoFps)}`,
    `scale=${String(size.width)}:${String(size.height)}:flags=lanczos:${VIDEO_RANGE}`,
    VIDEO_PIXELS,
  ].join(",");
  return {
    ...size,
    args: [
      "-y",
      ...framesInput(list),
      "-an",
      "-map_metadata",
      "-1",
      "-vf",
      filter,
      ...h264(ENCODING.videoCrf, "veryslow"),
      // The index first, so the video starts before it has loaded whole.
      "-movflags",
      "+faststart",
      out,
    ],
  };
}

/** The filters that turn a stream into a GIF with a palette of its own. */
const gifFilters = (input, { fps, colors }, size) =>
  `${input}fps=${String(fps)},scale=${String(size.width)}:${String(size.height)}:flags=lanczos,split[a][b];` +
  `[a]palettegen=max_colors=${String(colors)}:stats_mode=diff[p];` +
  // No dither keeps text clean; only the changed rectangle is stored.
  `[b][p]paletteuse=dither=none:diff_mode=rectangle`;

/**
 * The ffmpeg arguments that write a clip's GIF with one step of
 * {@link GIF_LADDER}.
 *
 * @param {{ list: string, crop: Rect, out: string, step: { fps: number, colors: number, width: number } }} options
 * @returns {{ args: string[], width: number, height: number }}
 */
export function gifArgs({ list, crop, out, step }) {
  const size = fitWidth(crop, step.width, { even: false });
  return {
    ...size,
    args: [
      "-y",
      ...framesInput(list),
      "-an",
      "-filter_complex",
      gifFilters(`[0:v]${cropFilter(crop)},`, step, size),
      "-loop",
      "0",
      out,
    ],
  };
}

/**
 * The ffmpeg arguments that write a poster from one captured frame.
 *
 * @param {{ frame: string, crop: Rect, out: string }} options
 * @returns {{ args: string[], width: number, height: number }}
 */
export function posterArgs({ frame, crop, out }) {
  const size = fitWidth(crop, ENCODING.posterWidth);
  return {
    ...size,
    args: [
      "-y",
      "-i",
      frame,
      "-vf",
      `${cropFilter(crop)},scale=${String(size.width)}:${String(size.height)}:flags=lanczos`,
      "-frames:v",
      "1",
      "-q:v",
      String(ENCODING.posterQuality),
      out,
    ],
  };
}

/**
 * Bring captured frames to the tour's size and to a video's range: the table
 * at the top, and white under a crop that is lower than the tour.
 */
const TOUR_FIT =
  `scale=${String(TOUR_SIZE.width)}:${String(TOUR_SIZE.height)}:force_original_aspect_ratio=decrease:flags=lanczos:${VIDEO_RANGE},` +
  `pad=${String(TOUR_SIZE.width)}:${String(TOUR_SIZE.height)}:(ow-iw)/2:0:color=white`;

/**
 * The ffmpeg arguments that write one feature's cut of a tour: a few seconds
 * of its recording at the tour's size, kept nearly lossless because joining
 * the cuts encodes them once more.
 *
 * @param {{ list: string, crop: Rect, from: number, seconds: number, out: string }} options
 *   `from` and `seconds` in seconds of the recording.
 * @returns {string[]}
 */
export function tourCutArgs({ list, crop, from, seconds, out }) {
  return [
    "-y",
    ...framesInput(list),
    "-ss",
    from.toFixed(3),
    "-t",
    seconds.toFixed(3),
    "-an",
    "-map_metadata",
    "-1",
    "-vf",
    `${cropFilter(crop)},fps=${String(ENCODING.videoFps)},${TOUR_FIT},format=yuv444p`,
    "-c:v",
    "libx264",
    "-preset",
    "fast",
    "-crf",
    String(ENCODING.cutCrf),
    "-color_range",
    "tv",
    out,
  ];
}

/**
 * The inputs and the filter that join the cuts of a tour into `[tour]`. Each
 * cut is read with square pixels: scaling crops of different shapes leaves
 * their pixel shapes a hair apart, and ffmpeg joins only equal ones.
 */
function joinedCuts(cuts) {
  if (cuts.length === 0) throw new Error("A tour needs at least one cut");
  const inputs = cuts.flatMap((cut) => ["-i", cut]);
  const squared = cuts
    .map((_, index) => `[${String(index)}:v]setsar=1[cut${String(index)}];`)
    .join("");
  const streams = cuts.map((_, index) => `[cut${String(index)}]`).join("");
  return {
    inputs,
    join: `${squared}${streams}concat=n=${String(cuts.length)}:v=1:a=0[tour]`,
  };
}

/**
 * The ffmpeg arguments that join the cuts of a tour into its video.
 *
 * @param {{ cuts: readonly string[], out: string }} options
 * @returns {{ args: string[], width: number, height: number }}
 */
export function tourVideoArgs({ cuts, out }) {
  const { inputs, join } = joinedCuts(cuts);
  return {
    ...TOUR_SIZE,
    args: [
      "-y",
      ...inputs,
      "-an",
      "-map_metadata",
      "-1",
      "-filter_complex",
      // The cuts are already at the tour's size and in a video's range.
      `${join};[tour]${VIDEO_PIXELS}[out]`,
      "-map",
      "[out]",
      ...h264(ENCODING.videoCrf, "veryslow"),
      "-movflags",
      "+faststart",
      out,
    ],
  };
}

/**
 * The ffmpeg arguments that join the cuts of a tour into its GIF.
 *
 * @param {{ cuts: readonly string[], out: string, step: { fps: number, colors: number, width: number } }} options
 * @returns {{ args: string[], width: number, height: number }}
 */
export function tourGifArgs({ cuts, out, step }) {
  const { inputs, join } = joinedCuts(cuts);
  const size = fitWidth(TOUR_SIZE, step.width, { even: false });
  return {
    ...size,
    args: [
      "-y",
      ...inputs,
      "-an",
      "-filter_complex",
      `${join};${gifFilters("[tour]", step, size)}`,
      "-loop",
      "0",
      out,
    ],
  };
}

/**
 * The ffmpeg arguments that take a tour's poster from its video.
 *
 * @param {{ video: string, at: number, out: string }} options `at` in
 *   seconds.
 * @returns {{ args: string[], width: number, height: number }}
 */
export function tourPosterArgs({ video, at, out }) {
  const size = fitWidth(TOUR_SIZE, ENCODING.posterWidth);
  return {
    ...size,
    args: [
      "-y",
      "-ss",
      at.toFixed(3),
      "-i",
      video,
      "-vf",
      `scale=${String(size.width)}:${String(size.height)}:flags=lanczos`,
      "-frames:v",
      "1",
      "-q:v",
      String(ENCODING.posterQuality),
      out,
    ],
  };
}

/**
 * Run ffmpeg to its end.
 *
 * @param {readonly string[]} args
 * @param {{ binary?: string, cwd?: string }} [options]
 * @returns {Promise<void>} Rejects with the end of ffmpeg's own report when
 *   it fails.
 */
export function run(args, { binary = findTool(FFMPEG), cwd } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      binary,
      ["-hide_banner", "-loglevel", "error", ...args],
      {
        cwd,
        stdio: ["ignore", "ignore", "pipe"],
      }
    );
    let report = "";
    child.stderr.on("data", (chunk) => {
      report = (report + String(chunk)).slice(-4000);
    });
    child.on("error", (error) => {
      reject(
        new Error(`Could not start ${binary}: ${error.message}`, {
          cause: error,
        })
      );
    });
    child.on("close", (code) => {
      if (code === 0) resolve();
      else {
        reject(
          new Error(
            `${binary} ${args.join(" ")} ended with ${String(code)}:\n${report.trim()}`
          )
        );
      }
    });
  });
}

/**
 * Write a GIF, stepping down {@link GIF_LADDER} until it fits the guide. The
 * last step stands even when the file is still larger: the guide is a guide.
 *
 * @param {(step: { fps: number, colors: number, width: number }) => Promise<{ bytes: number, width: number, height: number }>} write
 *   Writes the GIF with one step and reports the file.
 * @param {number} [guide]
 * @returns {Promise<{ bytes: number, width: number, height: number, step: number }>}
 *   The file, and the index of the step that wrote it.
 */
export async function writeFittingGif(write, guide = GIF_GUIDE_BYTES) {
  for (const [index, step] of GIF_LADDER.entries()) {
    const file = await write(step);
    if (file.bytes <= guide || index === GIF_LADDER.length - 1) {
      return { ...file, step: index };
    }
  }
  throw new Error("The GIF ladder has no step");
}
