/**
 * What the clip recorder records: every kit of the showcase matrix, every
 * feature that kit has a page for, and one tour per kit.
 *
 * The kits and features come from `apps/showcase/matrix.mjs` and nowhere
 * else, so a kit or a feature added there is recorded without a change to the
 * recorder. A kit is named by its framework and its path,
 * `vue/element-plus`: an adapter key alone does not say which framework it
 * belongs to (`unstyled` is Angular's key and the path of Vue's native kit).
 */
import { parseArgs } from "node:util";

import {
  adapterByKey,
  builtAdapters,
  CANONICAL_AI_ADAPTER,
  featuresOf,
  MATRIX_FEATURES,
  pageDirOf,
  pagePathOf,
  pathOf,
  SHOWCASE_FRAMEWORKS,
} from "../../apps/showcase/matrix.mjs";
import { demoRoute, siteUrl } from "../site.mjs";

/** The clip that opens a kit's README: a cut of several features. */
export const TOUR = "tour";

/** The feature whose clip needs the AI answers. */
export const AI_FEATURE = "ai";

/** The files one clip can have. */
export const OUTPUTS = Object.freeze(["mp4", "gif", "jpg"]);

/** The folder of the clips folder that holds every video. */
export const VIDEO_FOLDER = "video";

/**
 * The features the tour is cut from, in order, and how long each is shown.
 * Each feature's steps mark where its cut starts.
 */
export const TOUR_CUTS = Object.freeze([
  { feature: "filtering", seconds: 3 },
  { feature: "columns", seconds: 2 },
  { feature: "grouping", seconds: 3 },
  { feature: "editing", seconds: 3 },
  { feature: "selection", seconds: 2 },
]);

/** The features the tour is cut from, by slug. */
const TOUR_FEATURES = Object.freeze(TOUR_CUTS.map((cut) => cut.feature));

/**
 * The clips a kit's README shows. A README is read on npm and on GitHub,
 * where only a GIF plays by itself, so these clips also get a GIF. Every
 * other clip is a video with a poster.
 */
export const README_GIF_FEATURES = Object.freeze([
  TOUR,
  "filtering",
  "grouping",
  "editing",
  "columns",
  "pivot",
  "mobile-cards",
]);

/** The clip that shows the screen reader announcements. */
const ACCESSIBILITY_FEATURE = "accessibility";

/**
 * The kits whose README shows the accessibility clip, by kit id: the ones
 * built on a library chosen for its accessibility primitives.
 */
const ACCESSIBILITY_README_KITS = Object.freeze(
  new Set([
    "angular/aria",
    "angular/angular-cdk",
    "vue/reka-ui",
    "vue/ark-ui",
    "vue/headless-ui",
    "react/base-ui",
  ])
);

/**
 * The kit whose AI clip each framework's AI package shows in its README, by
 * adapter key.
 */
const AI_README_ADAPTERS = Object.freeze({
  react: CANONICAL_AI_ADAPTER,
  vue: "element-plus",
  angular: "material",
});

/**
 * One kit the recorder can record.
 *
 * @typedef {object} ClipKit
 * @property {string} id Framework and path, `vue/element-plus`.
 * @property {string} framework The framework key, `vue`.
 * @property {string} key The adapter's key in the matrix, `element-plus`.
 * @property {string} path The kit's URL segment in its framework's demos.
 * @property {string} label The kit's own name, `Element Plus`.
 * @property {string} pkg The package a consumer installs.
 */

/**
 * The id of a kit: its framework and its path.
 *
 * @param {{ framework: string, key: string, path?: string }} adapter
 * @returns {string}
 */
export const kitIdOf = (adapter) => `${adapter.framework}/${pathOf(adapter)}`;

/**
 * Every kit that has its own demo pages, in matrix order.
 *
 * @returns {ClipKit[]}
 */
export function clipKits() {
  return SHOWCASE_FRAMEWORKS.flatMap((framework) =>
    builtAdapters(framework.key)
  ).map((adapter) => ({
    id: kitIdOf(adapter),
    framework: adapter.framework,
    key: adapter.key,
    path: pathOf(adapter),
    label: adapter.label,
    pkg: adapter.pkg,
  }));
}

/**
 * The kit with this id.
 *
 * @param {string} id Framework and path, `vue/element-plus`.
 * @returns {ClipKit}
 */
export function kitById(id) {
  const kits = clipKits();
  const kit = kits.find((candidate) => candidate.id === id);
  if (kit) return kit;
  const near = kits
    .filter((candidate) => candidate.key === id || candidate.path === id)
    .map((candidate) => candidate.id);
  const hint =
    near.length > 0
      ? `Did you mean ${near.join(" or ")}?`
      : `The kits are: ${kits.map((candidate) => candidate.id).join(", ")}.`;
  throw new Error(
    `Unknown kit "${id}". A kit is named framework/path. ${hint}`
  );
}

/**
 * The matrix adapter behind a kit.
 *
 * @param {ClipKit} kit
 * @returns {import("../../apps/showcase/matrix.mjs").ShowcaseAdapter}
 */
function adapterOf(kit) {
  const adapter = adapterByKey(kit.key);
  if (!adapter) throw new Error(`No matrix adapter has the key "${kit.key}"`);
  return adapter;
}

/**
 * The clips one kit has: the tour, when the kit has every feature the tour
 * is cut from, then each of its features in site order.
 *
 * @param {ClipKit} kit
 * @returns {string[]}
 */
export function clipFeaturesOf(kit) {
  const slugs = featuresOf(adapterOf(kit)).map((feature) => feature.slug);
  const tour = TOUR_CUTS.every((cut) => slugs.includes(cut.feature));
  return tour ? [TOUR, ...slugs] : slugs;
}

/**
 * Every clip a kit can have, in site order: the columns of the approval
 * page.
 *
 * @returns {string[]}
 */
export const allClipFeatures = () => [
  TOUR,
  ...MATRIX_FEATURES.map((feature) => feature.slug),
];

/**
 * Whether a clip also gets a GIF: a README shows it.
 *
 * @param {ClipKit} kit
 * @param {string} feature
 * @returns {boolean}
 */
export function wantsGif(kit, feature) {
  if (feature === AI_FEATURE)
    return AI_README_ADAPTERS[kit.framework] === kit.key;
  if (feature === ACCESSIBILITY_FEATURE)
    return ACCESSIBILITY_README_KITS.has(kit.id);
  return README_GIF_FEATURES.includes(feature);
}

/**
 * The files a clip gets, in the order of {@link OUTPUTS}.
 *
 * @param {ClipKit} kit
 * @param {string} feature
 * @returns {string[]}
 */
export function outputsOf(kit, feature) {
  return OUTPUTS.filter((output) => output !== "gif" || wantsGif(kit, feature));
}

/**
 * One clip of the selection.
 *
 * @typedef {object} ClipRef
 * @property {string} kit The kit's id.
 * @property {string} feature A feature slug, or {@link TOUR}.
 */

/**
 * The clips a selection names. No kit means every kit, no feature every
 * clip of each kit.
 *
 * @param {{ kits?: readonly string[], features?: readonly string[] }} [selection]
 * @returns {ClipRef[]}
 */
export function selectClips({ kits = [], features = [] } = {}) {
  const known = allClipFeatures();
  const unknown = features.find((feature) => !known.includes(feature));
  if (unknown !== undefined) {
    throw new Error(
      `Unknown feature "${unknown}". The clips are: ${known.join(", ")}.`
    );
  }
  const chosen = kits.length > 0 ? kits.map(kitById) : clipKits();
  const clips = [];
  for (const kit of chosen) {
    const has = clipFeaturesOf(kit);
    const wanted = features.length > 0 ? features : has;
    for (const feature of wanted) {
      if (has.includes(feature)) clips.push({ kit: kit.id, feature });
      else if (kits.length > 0) {
        throw new Error(`${kit.id} has no ${feature} clip`);
      }
    }
  }
  if (clips.length === 0) throw new Error("The selection names no clip");
  return clips;
}

/**
 * One page the recorder plays.
 *
 * @typedef {object} ClipPlay
 * @property {string} kit The kit's id.
 * @property {string} feature The feature whose page is played.
 * @property {boolean} clip Whether the play writes the feature's own clip.
 * @property {boolean} tourCut Whether the play writes the feature's cut of
 *   the kit's tour.
 */

/**
 * The pages to play for a selection. A feature the tour is cut from also
 * refreshes its cut, so the tour never shows an older take than the clip.
 * A selected tour plays every feature it is cut from, for the cut alone
 * unless that feature is selected too.
 *
 * @param {readonly ClipRef[]} clips
 * @param {(kit: string) => readonly string[]} [cutsToPlay] The features to
 *   play for a selected tour, where some of its cuts are there already.
 * @returns {ClipPlay[]}
 */
export function playsFor(clips, cutsToPlay = () => TOUR_FEATURES) {
  const sources = new Set(TOUR_FEATURES);
  /** @type {Map<string, ClipPlay>} */
  const plays = new Map();
  const playOf = (kit, feature) => {
    const key = `${kit} ${feature}`;
    let play = plays.get(key);
    if (!play) {
      play = { kit, feature, clip: false, tourCut: sources.has(feature) };
      plays.set(key, play);
    }
    return play;
  };
  for (const { kit, feature } of clips) {
    if (feature === TOUR) {
      for (const cut of cutsToPlay(kit)) playOf(kit, cut);
    } else playOf(kit, feature).clip = true;
  }
  return [...plays.values()];
}

/**
 * The kits whose tour a set of plays refreshes.
 *
 * @param {readonly ClipPlay[]} plays
 * @returns {string[]} Kit ids, in the order they are first played.
 */
export function toursOf(plays) {
  return [...new Set(plays.filter((p) => p.tourCut).map((p) => p.kit))];
}

/**
 * Where a feature's page is served by the built showcase, which serves its
 * pages from its root: `/vue/element-plus/pivot/`.
 *
 * @param {ClipKit} kit
 * @param {string} feature
 * @returns {string}
 */
export function localPagePath(kit, feature) {
  return `/${pageDirOf(adapterOf(kit), feature)}/`;
}

/**
 * The public address of the page a clip was recorded on; a tour links to the
 * kit's landing page.
 *
 * @param {ClipKit} kit
 * @param {string} feature
 * @returns {string}
 */
export function demoPageUrl(kit, feature) {
  const slug = feature === TOUR ? null : feature;
  return siteUrl(demoRoute(pagePathOf(adapterOf(kit), slug), kit.framework));
}

/**
 * The path of one file of a clip, below the clips folder and below the media
 * origin. The name carries the clip's version, so a published file never
 * changes. Videos sit in a folder of their own, the one the media Worker
 * answers in byte ranges.
 *
 * @param {string} kit The kit's id.
 * @param {string} feature
 * @param {number} version
 * @param {string} output One of {@link OUTPUTS}.
 * @returns {string} `video/vue/element-plus/pivot-v1.mp4`, or
 *   `vue/element-plus/pivot-v1.gif`.
 */
export function clipPath(kit, feature, version, output) {
  const file = `${kit}/${feature}-v${String(version)}.${output}`;
  return output === "mp4" ? `${VIDEO_FOLDER}/${file}` : file;
}

/** How the AI clips get their answers. */
export const AI_MODES = Object.freeze(["auto", "replay", "record", "scripted"]);

/** How frames are taken from the page. */
export const CAPTURE_MODES = Object.freeze(["screencast", "screenshots"]);

export const USAGE = `Record the clips of the showcase.

  node scripts/record-clips.mjs                         every clip of every kit
  node scripts/record-clips.mjs --kit vue/element-plus  one kit
  node scripts/record-clips.mjs --feature pivot         one feature, every kit
  node scripts/record-clips.mjs --kit react/mantine --feature pivot --only gif
  node scripts/record-clips.mjs --only-missing          what is left or failed
  node scripts/record-clips.mjs --dry-run               play, record nothing

  --kit <framework/path>   a kit; repeat it, or separate several with commas
  --feature <slug>         a feature, or "tour"; repeat it, or use commas
  --only <mp4|gif|jpg>     write only these files of a clip already recorded
  --only-missing           skip the clips that are recorded; record those that
                           are not, or whose last recording failed
  --dry-run                play every step and report failing steps and crops
  --workers <n>            pages played at once (default 2)
  --ai <mode>              ${AI_MODES.join(" | ")} (default auto)
  --capture <mode>         ${CAPTURE_MODES.join(" | ")} (default screencast)
  --headed                 show the browser
  --help                   this text

The clips are written to CLIPS_DIR, or to .clips in the repository.`;

/** Split repeated and comma-separated values into one list. */
const listOf = (values) =>
  (values ?? [])
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter(Boolean);

/** One of `allowed`, or an error that names the option and the choices. */
function oneOf(option, value, allowed) {
  if (allowed.includes(value)) return value;
  throw new Error(
    `--${option} is one of ${allowed.join(", ")}, got "${value}"`
  );
}

/**
 * The options of `record-clips.mjs`.
 *
 * @param {readonly string[]} argv The arguments after the script's name.
 * @returns {{
 *   help: boolean,
 *   kits: string[],
 *   features: string[],
 *   only: string[],
 *   onlyMissing: boolean,
 *   dryRun: boolean,
 *   workers: number,
 *   ai: string,
 *   capture: string,
 *   headed: boolean,
 * }}
 */
export function parseRecordArgs(argv) {
  const { values } = parseArgs({
    args: [...argv],
    options: {
      kit: { type: "string", multiple: true },
      feature: { type: "string", multiple: true },
      only: { type: "string", multiple: true },
      "only-missing": { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      workers: { type: "string", default: "2" },
      ai: { type: "string", default: "auto" },
      capture: { type: "string", default: "screencast" },
      headed: { type: "boolean", default: false },
      help: { type: "boolean", default: false },
    },
    strict: true,
    allowPositionals: false,
  });
  const workers = Number(values.workers);
  if (!Number.isInteger(workers) || workers < 1) {
    throw new Error(
      `--workers is a whole number from 1, got "${values.workers}"`
    );
  }
  const only = listOf(values.only).map((output) =>
    oneOf("only", output, OUTPUTS)
  );
  if (only.length > 0 && values["dry-run"]) {
    throw new Error("--only writes files and --dry-run writes none: use one");
  }
  if (only.length > 0 && values["only-missing"]) {
    throw new Error(
      "--only adds files to a recorded clip and --only-missing skips it: use one"
    );
  }
  return {
    help: values.help,
    kits: listOf(values.kit),
    features: listOf(values.feature),
    only: [...new Set(only)],
    onlyMissing: values["only-missing"],
    dryRun: values["dry-run"],
    workers,
    ai: oneOf("ai", values.ai, AI_MODES),
    capture: oneOf("capture", values.capture, CAPTURE_MODES),
    headed: values.headed,
  };
}
