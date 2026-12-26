/**
 * The markup that shows a clip: a GIF in a README, a player in a docs page.
 *
 * Every address, size and version comes from the record of the clips
 * (`scripts/clips.json`), so nobody types one.
 *
 * - A README is read on npm and on GitHub, so its markup is written into the
 *   file, between `<!-- clips: vue/element-plus filtering pivot -->` and
 *   `<!-- /clips -->`. The opening line names the kit and the clips.
 * - A docs page holds one line, `<!-- kit-clips: vue/element-plus -->`, and
 *   the docs sync puts the players in its place.
 */
import { featureBySlug } from "../../apps/showcase/matrix.mjs";
import { mediaUrl } from "../site.mjs";
import { captionOf } from "./captions.mjs";
import { entryOf } from "./manifest.mjs";
import {
  clipFeaturesOf,
  clipPath,
  demoPageUrl,
  kitById,
  TOUR,
} from "./plan.mjs";
import { escapeHtml } from "./report.mjs";

/** A README's block of clips: the opening line, what is written, the end. */
const README_BLOCK =
  /<!-- clips: (?<kit>[\w-]+\/[\w-]+)(?<clips>(?: [\w-]+)+) -->[\s\S]*?<!-- \/clips -->/g;

/** The line of a docs page that stands for every clip of a kit. */
const GUIDE_LINE = /^<!-- kit-clips: (?<kit>[\w-]+\/[\w-]+) -->$/gm;

/** The name a clip is shown under. */
const nameOf = (feature) =>
  feature === TOUR ? "A short tour" : featureBySlug(feature).label;

/** What an AI clip adds to its caption when no model answered in it. */
const answersNote = (entry) =>
  entry.answers === "scripted" ? " (scripted answers)" : "";

/**
 * One file of a recorded clip, with its public address.
 *
 * @param {import("./manifest.mjs").ClipManifest} manifest
 * @param {import("./plan.mjs").ClipKit} kit
 * @param {string} feature
 * @param {string} output
 * @returns {{ entry: import("./manifest.mjs").ClipEntry, file: import("./manifest.mjs").ClipFile, url: string }}
 */
function recordedFile(manifest, kit, feature, output) {
  const entry = entryOf(manifest, kit.id, feature);
  const file = entry?.[output];
  if (!file) {
    throw new Error(
      `${kit.id} has no recorded ${output} of ${feature}: record it with node scripts/record-clips.mjs --kit ${kit.id} --feature ${feature}`
    );
  }
  return {
    entry,
    file,
    url: mediaUrl(clipPath(kit.id, feature, entry.version, output)),
  };
}

/** What a clip shows, for a reader who does not see it. */
const altOf = (kit, feature) =>
  `${kit.label} data table: ${captionOf(feature).action}`;

/**
 * A clip in a README: a GIF that opens the page it was recorded on. The tour
 * opens the README, so it stands without a caption.
 *
 * @param {import("./manifest.mjs").ClipManifest} manifest
 * @param {import("./plan.mjs").ClipKit} kit
 * @param {string} feature
 * @returns {string}
 */
function readmeClip(manifest, kit, feature) {
  const { entry, url } = recordedFile(manifest, kit, feature, "gif");
  const image = `[![${altOf(kit, feature)}](${url})](${demoPageUrl(kit, feature)})`;
  if (feature === TOUR) return image;
  return `**${nameOf(feature)}**: ${captionOf(feature).caption}${answersNote(entry)}\n\n${image}`;
}

/**
 * A README with every block of clips written from the record.
 *
 * @param {string} markdown
 * @param {import("./manifest.mjs").ClipManifest} manifest
 * @returns {string}
 */
export function withReadmeClips(markdown, manifest) {
  return markdown.replace(README_BLOCK, (...match) => {
    const { kit: id, clips } = match.at(-1);
    const kit = kitById(id);
    const features = clips.trim().split(" ");
    const body = features.map((feature) => readmeClip(manifest, kit, feature));
    return [
      `<!-- clips: ${id} ${features.join(" ")} -->`,
      ...body,
      "<!-- /clips -->",
    ].join("\n\n");
  });
}

/**
 * The clips a README's blocks name.
 *
 * @param {string} markdown
 * @returns {import("./plan.mjs").ClipRef[]}
 */
export function readmeClipRefs(markdown) {
  return [...markdown.matchAll(README_BLOCK)].flatMap(({ groups }) =>
    groups.clips
      .trim()
      .split(" ")
      .map((feature) => ({ kit: groups.kit, feature }))
  );
}

/**
 * A clip in a docs page: a player that loads its video when it is played.
 *
 * @param {import("./manifest.mjs").ClipManifest} manifest
 * @param {import("./plan.mjs").ClipKit} kit
 * @param {string} feature
 * @returns {string}
 */
function guidePlayer(manifest, kit, feature) {
  const { entry, file, url } = recordedFile(manifest, kit, feature, "mp4");
  const poster = recordedFile(manifest, kit, feature, "jpg").url;
  const { width, height } = file;
  const { caption } = captionOf(feature);
  const words = `${nameOf(feature)}: ${caption}${answersNote(entry)}.`;
  return [
    "<figure>",
    `  <video src="${url}" poster="${poster}" width="${width}" height="${height}" controls muted playsinline preload="none" loading="lazy" aria-label="${escapeHtml(altOf(kit, feature))}" style="width:100%;height:auto;max-width:${width}px;aspect-ratio:${width}/${height};border-radius:8px"></video>`,
    `  <figcaption>${escapeHtml(words)} <a href="${demoPageUrl(kit, feature)}">Try it</a></figcaption>`,
    "</figure>",
  ].join("\n");
}

/**
 * A docs page with a player for every clip of the kit its line names.
 *
 * @param {string} markdown
 * @param {import("./manifest.mjs").ClipManifest} manifest
 * @returns {string}
 */
export function withGuideClips(markdown, manifest) {
  return markdown.replace(GUIDE_LINE, (...match) => {
    const kit = kitById(match.at(-1).kit);
    return clipFeaturesOf(kit)
      .map((feature) => guidePlayer(manifest, kit, feature))
      .join("\n\n");
  });
}

/**
 * The kits whose clips a docs page shows.
 *
 * @param {string} markdown
 * @returns {string[]} Kit ids.
 */
export const guideClipKits = (markdown) =>
  [...markdown.matchAll(GUIDE_LINE)].map(({ groups }) => groups.kit);
