import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  CLAUDE,
  FFMPEG,
  findTool,
  npxScript,
  toolCandidates,
} from "./clips/binaries.mjs";
import {
  cropProblems,
  recordingProblems,
  textProblems,
} from "./clips/checks.mjs";
import {
  alignFrames,
  concatList,
  CROP_MAX_HEIGHT,
  CROP_PAD,
  cropRect,
  ENCODING,
  fitWidth,
  frameAt,
  GIF_LADDER,
  gifArgs,
  jpegSize,
  posterArgs,
  secondsOf,
  toFramePixels,
  TOUR_SIZE,
  tourCutArgs,
  tourGifArgs,
  tourRect,
  tourVideoArgs,
  unionOf,
  videoArgs,
  writeFittingGif,
} from "./clips/encode.mjs";

const VIEWPORT = { width: 960, height: 900 };

/** The start of a JPEG: an APP0 block, then a frame header of the given size. */
function jpegHeader(width, height, marker = 0xc0) {
  return Uint8Array.from([
    0xff,
    0xd8,
    // APP0, sixteen bytes long, that the reader must step over.
    0xff,
    0xe0,
    0x00,
    0x10,
    0x4a,
    0x46,
    0x49,
    0x46,
    0x00,
    0x01,
    0x01,
    0x00,
    0x00,
    0x01,
    0x00,
    0x01,
    0x00,
    0x00,
    // Start of frame: length, precision, height, width, components.
    0xff,
    marker,
    0x00,
    0x11,
    0x08,
    height >> 8,
    height & 0xff,
    width >> 8,
    width & 0xff,
    0x03,
    0x01,
    0x22,
    0x00,
    0x02,
    0x11,
    0x01,
    0x03,
    0x11,
    0x01,
  ]);
}

/** The value that follows an option in a list of arguments. */
const after = (args, option) => args[args.indexOf(option) + 1];

describe("reading a captured frame", () => {
  it("reads the size of a baseline and of a progressive JPEG", () => {
    assert.deepEqual(jpegSize(jpegHeader(1920, 1800)), {
      width: 1920,
      height: 1800,
    });
    assert.deepEqual(jpegSize(jpegHeader(960, 900, 0xc2)), {
      width: 960,
      height: 900,
    });
  });

  it("refuses bytes that are not a JPEG or have no frame header", () => {
    assert.throws(() => jpegSize(Uint8Array.from([0x89, 0x50])), /not a JPEG/);
    assert.throws(
      () => jpegSize(jpegHeader(10, 10).slice(0, 20)),
      /no frame header/
    );
  });
});

describe("the crop of a clip", () => {
  it("holds every box the clip showed, with a little space around", () => {
    const table = { x: 40, y: 80, width: 880, height: 420 };
    const popover = { x: 600, y: 130, width: 300, height: 460 };
    assert.deepEqual(unionOf([table, popover]), {
      x: 40,
      y: 80,
      width: 880,
      height: 510,
    });
    assert.deepEqual(cropRect([table, popover], VIEWPORT), {
      x: 28,
      y: 68,
      width: 904,
      height: 534,
    });
  });

  it("stays inside the window and shows the top of a tall table", () => {
    const tall = { x: 4, y: 80, width: 952, height: 2000 };
    assert.deepEqual(cropRect([tall], VIEWPORT), {
      x: 0,
      y: 68,
      width: 960,
      height: CROP_MAX_HEIGHT,
    });
    assert.deepEqual(cropRect([tall], VIEWPORT, { maxHeight: 900 }), {
      x: 0,
      y: 68,
      width: 960,
      height: 832,
    });
  });

  it("never cuts a menu, however tall the crop may be", () => {
    const table = { x: 40, y: 80, width: 880, height: 2000 };
    const menu = { x: 600, y: 130, width: 300, height: 650 };
    const crop = cropRect([table, menu], VIEWPORT, { whole: [menu] });
    assert.equal(crop.y + crop.height, 130 + 650 + CROP_PAD);
  });

  it("refuses a crop that is not in the window at all", () => {
    assert.throws(
      () => cropRect([{ x: 2000, y: 80, width: 300, height: 200 }], VIEWPORT),
      /outside the window/
    );
    assert.throws(() => unionOf([]), /at least one box/);
  });

  it("gives every cut of a tour one corner and one width", () => {
    const corner = { x: 29, y: 80, width: 902 };
    const panel = { x: 29, y: 130, width: 340, height: 560 };
    const short = tourRect({ ...corner, height: 420 }, [], VIEWPORT);
    const opened = tourRect({ ...corner, height: 420 }, [panel], VIEWPORT);
    const tall = tourRect({ ...corner, height: 2000 }, [], VIEWPORT);
    assert.deepEqual(short, { x: 17, y: 68, width: 928, height: 444 });
    assert.deepEqual(opened, { ...short, height: 634 });
    assert.deepEqual(tall, { ...short, height: 696 });
    // The tallest cut has the tour's own shape, so all share one scale.
    assert.equal(tall.width * TOUR_SIZE.height, tall.height * TOUR_SIZE.width);
  });

  it("turns CSS pixels into even frame pixels inside the frame", () => {
    const frame = { width: 1920, height: 1800 };
    assert.deepEqual(
      toFramePixels({ x: 28, y: 68, width: 904, height: 534 }, 2, frame),
      { x: 56, y: 136, width: 1808, height: 1068 }
    );
    // A frame that came at the window's own size: one pixel for one.
    assert.deepEqual(
      toFramePixels({ x: 28, y: 68, width: 905, height: 533 }, 1, {
        width: 960,
        height: 900,
      }),
      { x: 28, y: 68, width: 904, height: 532 }
    );
    assert.deepEqual(
      toFramePixels({ x: 0, y: 0, width: 960, height: 900 }, 2, frame),
      { x: 0, y: 0, width: 1920, height: 1800 }
    );
  });

  it("fits a crop to a width without enlarging it", () => {
    assert.deepEqual(fitWidth({ width: 1808, height: 1068 }, 1280), {
      width: 1280,
      height: 756,
    });
    assert.deepEqual(fitWidth({ width: 800, height: 1400 }, 1280), {
      width: 800,
      height: 1400,
    });
    assert.deepEqual(
      fitWidth({ width: 1808, height: 1068 }, 800, { even: false }),
      { width: 800, height: 473 }
    );
  });
});

describe("the frames on one clock", () => {
  const received = [1000, 1040, 1500, 3000];

  it("keeps the browser's times when they are in milliseconds", () => {
    const frames = [500_000, 500_033, 500_500, 502_000].map((painted, i) => ({
      file: `f${String(i)}.jpg`,
      painted,
      received: received[i],
    }));
    assert.deepEqual(
      alignFrames(frames).map((frame) => frame.at),
      [1000, 1033, 1500, 3000]
    );
  });

  it("reads the browser's times as seconds when their span says so", () => {
    const frames = [70.0, 70.033, 70.5, 72.0].map((painted, i) => ({
      file: `f${String(i)}.jpg`,
      painted,
      received: received[i],
    }));
    const times = alignFrames(frames).map((frame) => Math.round(frame.at));
    assert.deepEqual(times, [1000, 1033, 1500, 3000]);
  });

  it("falls back to arrival times, and never goes back in time", () => {
    const frames = [5, 5, 5, 5].map((painted, i) => ({
      file: `f${String(i)}.jpg`,
      painted,
      received: [1000, 1040, 1030, 3000][i],
    }));
    assert.deepEqual(
      alignFrames(frames).map((frame) => frame.at),
      [1000, 1040, 1040, 3000]
    );
    assert.deepEqual(alignFrames([]), []);
  });
});

describe("the list ffmpeg plays the frames from", () => {
  const frames = [
    { file: "frame-000000.jpg", at: 1000 },
    { file: "frame-000001.jpg", at: 1500 },
    { file: "it's.jpg", at: 1501 },
  ];

  it("shows each frame for as long as it stayed on the page", () => {
    assert.equal(
      concatList(frames, 3501),
      [
        "ffconcat version 1.0",
        "file 'frame-000000.jpg'",
        "duration 0.5000",
        "file 'frame-000001.jpg'",
        // Shorter than a screen can show: held for one sixtieth of a second.
        "duration 0.0167",
        "file 'it'\\''s.jpg'",
        "duration 2.0000",
        "file 'it'\\''s.jpg'",
        "",
      ].join("\n")
    );
    assert.throws(() => concatList([], 10), /no frame/);
  });

  it("measures the recording and finds the frame at a moment", () => {
    assert.equal(secondsOf(frames, 3501), 2.5);
    assert.equal(secondsOf([], 3501), 0);
    assert.equal(frameAt(frames, 1499).file, "frame-000000.jpg");
    assert.equal(frameAt(frames, 1500).file, "frame-000001.jpg");
    assert.equal(frameAt(frames, 9000).file, "it's.jpg");
    assert.equal(frameAt(frames, 0).file, "frame-000000.jpg");
  });
});

describe("the ffmpeg arguments", () => {
  const crop = { x: 56, y: 136, width: 1808, height: 1068 };

  it("writes a cropped H.264 video that starts before it has loaded", () => {
    const video = videoArgs({ list: "frames.txt", crop, out: "clip.mp4" });
    assert.deepEqual([video.width, video.height], [1280, 756]);
    assert.equal(after(video.args, "-i"), "frames.txt");
    assert.equal(
      after(video.args, "-vf"),
      `crop=1808:1068:56:136,fps=${String(ENCODING.videoFps)},scale=1280:756:flags=lanczos:in_range=full:out_range=tv,format=yuv420p`
    );
    assert.equal(after(video.args, "-c:v"), "libx264");
    assert.equal(after(video.args, "-crf"), String(ENCODING.videoCrf));
    assert.equal(after(video.args, "-movflags"), "+faststart");
    assert.equal(video.args.includes("-an"), true);
    assert.equal(video.args.at(-1), "clip.mp4");
  });

  it("writes a GIF with its own palette at the step's size and rate", () => {
    const [first] = GIF_LADDER;
    const gif = gifArgs({
      list: "frames.txt",
      crop,
      out: "clip.gif",
      step: first,
    });
    assert.deepEqual([gif.width, gif.height], [800, 473]);
    assert.equal(
      after(gif.args, "-filter_complex"),
      `[0:v]crop=1808:1068:56:136,fps=${String(first.fps)},scale=800:473:flags=lanczos,split[a][b];` +
        `[a]palettegen=max_colors=${String(first.colors)}:stats_mode=diff[p];` +
        "[b][p]paletteuse=dither=none:diff_mode=rectangle"
    );
    assert.equal(after(gif.args, "-loop"), "0");
    assert.equal(gif.args.at(-1), "clip.gif");
  });

  it("takes a poster from one frame", () => {
    const poster = posterArgs({
      frame: "frame-000042.jpg",
      crop,
      out: "p.jpg",
    });
    assert.deepEqual([poster.width, poster.height], [1280, 756]);
    assert.equal(after(poster.args, "-i"), "frame-000042.jpg");
    assert.equal(
      after(poster.args, "-vf"),
      "crop=1808:1068:56:136,scale=1280:756:flags=lanczos"
    );
    assert.equal(after(poster.args, "-frames:v"), "1");
  });

  it("cuts a tour's seconds at the tour's size and joins the cuts", () => {
    const cut = tourCutArgs({
      list: "frames.txt",
      crop,
      from: 1.25,
      seconds: 3,
      out: "filtering.mkv",
    });
    assert.equal(after(cut, "-ss"), "1.250");
    assert.equal(after(cut, "-t"), "3.000");
    assert.match(
      after(cut, "-vf"),
      /^crop=1808:1068:56:136,fps=30,scale=1280:960:/
    );
    assert.match(after(cut, "-vf"), /pad=1280:960:/);

    const cuts = ["a.mkv", "b.mkv", "c.mkv"];
    const video = tourVideoArgs({ cuts, out: "tour.mp4" });
    assert.deepEqual(
      [video.width, video.height],
      [TOUR_SIZE.width, TOUR_SIZE.height]
    );
    assert.deepEqual(
      video.args.filter((_, index) => video.args[index - 1] === "-i"),
      cuts
    );
    assert.equal(
      after(video.args, "-filter_complex"),
      "[0:v]setsar=1[cut0];[1:v]setsar=1[cut1];[2:v]setsar=1[cut2];" +
        "[cut0][cut1][cut2]concat=n=3:v=1:a=0[tour];[tour]format=yuv420p[out]"
    );
    assert.equal(after(video.args, "-map"), "[out]");

    const gif = tourGifArgs({ cuts, out: "tour.gif", step: GIF_LADDER[0] });
    assert.deepEqual([gif.width, gif.height], [800, 600]);
    assert.match(
      after(gif.args, "-filter_complex"),
      /\[cut0\]\[cut1\]\[cut2\]concat=n=3:v=1:a=0\[tour\];\[tour\]fps=12,scale=800:600:/
    );
    assert.throws(
      () => tourVideoArgs({ cuts: [], out: "tour.mp4" }),
      /one cut/
    );
  });
});

describe("a GIF that fits the guide", () => {
  it("keeps the first step that fits", async () => {
    const tried = [];
    const gif = await writeFittingGif((step) => {
      tried.push(step);
      return Promise.resolve({
        bytes: tried.length === 1 ? 1_500_000 : 900_000,
        width: step.width,
        height: 450,
      });
    }, 1_000_000);
    assert.deepEqual(tried, GIF_LADDER.slice(0, 2));
    assert.deepEqual(gif, { bytes: 900_000, width: 800, height: 450, step: 1 });
  });

  it("stands on the last step when none fits", async () => {
    let tries = 0;
    const gif = await writeFittingGif((step) => {
      tries += 1;
      return Promise.resolve({
        bytes: 3_000_000,
        width: step.width,
        height: 405,
      });
    }, 1_000_000);
    assert.equal(tries, GIF_LADDER.length);
    assert.equal(gif.step, GIF_LADDER.length - 1);
    assert.equal(gif.width, GIF_LADDER.at(-1).width);
  });
});

describe("what a clip must not show", () => {
  it("passes the demo's own text", () => {
    assert.deepEqual(
      textProblems(
        "Priya Nair priya.nair@example.com Core $170k lead7@northwind.io"
      ),
      []
    );
  });

  it("reads an address out of the punctuation around it", () => {
    assert.deepEqual(textProblems("Write to <priya.nair@example.com>."), []);
    assert.deepEqual(textProblems("(someone@corp.example.org),"), [
      "the clip shows the address someone@corp.example.org, which is not one of the demo's own",
    ]);
    // Not addresses: a handle, a bare sign, and a price list.
    assert.deepEqual(textProblems("@priya 3 @ $5 a@b"), []);
  });

  it("names a home path, a local address, a key and a foreign address", () => {
    assert.deepEqual(textProblems("Saved to /Users/someone/Downloads"), [
      "the clip shows a path into a home folder",
    ]);
    assert.deepEqual(textProblems("POST http://localhost:8787 failed"), [
      "the clip shows a local address",
    ]);
    assert.deepEqual(textProblems("key sk-abcdefghijklmnop1234"), [
      "the clip shows what looks like an API key",
    ]);
    assert.deepEqual(
      textProblems(
        "mail someone@corp.example.org twice someone@corp.example.org"
      ),
      [
        "the clip shows the address someone@corp.example.org, which is not one of the demo's own",
      ]
    );
  });

  it("refuses a recording in which nothing happened", () => {
    assert.deepEqual(recordingProblems({ seconds: 7.5, frames: 180 }), []);
    assert.equal(recordingProblems({ seconds: 0.4, frames: 3 }).length, 2);
  });

  it("refuses content that is cut off at the window's edge", () => {
    const table = { x: 40, y: 80, width: 880, height: 2000 };
    assert.deepEqual(cropProblems([table], [], VIEWPORT), []);
    const wide = { x: 800, y: 120, width: 300, height: 200 };
    assert.equal(cropProblems([table, wide], [wide], VIEWPORT).length, 1);
    assert.equal(cropProblems([{ ...table, y: -30 }], [], VIEWPORT).length, 1);
    const low = { x: 40, y: 700, width: 300, height: 400 };
    assert.match(
      cropProblems([table, low], [low], VIEWPORT).join(),
      /cut off at the bottom/
    );
  });
});

describe("the tools the recorder runs", () => {
  it("looks in fixed folders, never by name on the path", () => {
    assert.deepEqual(toolCandidates(FFMPEG, {}), [
      "/opt/homebrew/bin/ffmpeg",
      "/usr/local/bin/ffmpeg",
      "/usr/bin/ffmpeg",
    ]);
    for (const candidate of toolCandidates(CLAUDE, {})) {
      assert.equal(candidate.startsWith("/"), true, candidate);
    }
  });

  it("takes a tool installed elsewhere from its variable, as an absolute path", () => {
    assert.deepEqual(
      toolCandidates(FFMPEG, { FFMPEG: " /opt/tools/ffmpeg " }),
      ["/opt/tools/ffmpeg"]
    );
    assert.throws(
      () => toolCandidates(FFMPEG, { FFMPEG: "ffmpeg" }),
      /FFMPEG must be an absolute path/
    );
  });

  it("takes the first candidate that runs, and says where it looked when none does", () => {
    const probed = [];
    const path = findTool(FFMPEG, {
      env: {},
      runs: (candidate, args) => {
        probed.push([candidate, args]);
        return candidate === "/usr/local/bin/ffmpeg";
      },
    });
    assert.equal(path, "/usr/local/bin/ffmpeg");
    assert.deepEqual(probed, [
      ["/opt/homebrew/bin/ffmpeg", ["-version"]],
      ["/usr/local/bin/ffmpeg", ["-version"]],
    ]);
    assert.throws(
      () =>
        findTool(FFMPEG, {
          env: { FFMPEG: "/nowhere/ffmpeg" },
          runs: () => false,
        }),
      /ffmpeg was not found\. Looked in: \/nowhere\/ffmpeg\. .* FFMPEG\./
    );
  });

  it("finds npx beside the Node that runs the script, or says where it looked", () => {
    assert.match(npxScript(), /npx-cli\.js$/);
    assert.throws(
      () => npxScript("/nowhere/bin/node"),
      /npx was not found beside \/nowhere\/bin\/node/
    );
  });
});
