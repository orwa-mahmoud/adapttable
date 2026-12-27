/**
 * From a selection of clips to the work of one run: which pages are played,
 * which version and files each one writes, and which tours are joined after.
 */
import { entryOf, recordingOf } from "./manifest.mjs";
import {
  kitById,
  localPagePath,
  outputsOf,
  playsFor,
  TOUR,
  TOUR_CUTS,
} from "./plan.mjs";

/**
 * One page to play, as the Playwright side reads it.
 *
 * @typedef {object} PlannedPlay
 * @property {import("./plan.mjs").ClipKit} kit
 * @property {string} feature
 * @property {string} page The page's address in the built showcase.
 * @property {{ version: number, outputs: string[] } | null} clip The clip
 *   to write, or `null` when the play only feeds the tour.
 * @property {number | null} tourSeconds Seconds of this feature in the kit's
 *   tour, or `null` when the play writes no cut.
 */

/**
 * The pages a run plays.
 *
 * Recording a feature the tour is cut from also refreshes its cut. A run
 * that writes only some files of clips already recorded (`only`) leaves the
 * tours as they are, unless a tour itself is selected.
 *
 * @param {readonly import("./plan.mjs").ClipRef[]} clips The selection.
 * @param {import("./manifest.mjs").ClipManifest} manifest
 * @param {readonly string[]} only The files asked for; none means all.
 * @param {(kit: string) => readonly string[]} [cutsToPlay] The features to
 *   play for a selected tour, where some of its cuts are there already.
 * @returns {PlannedPlay[]}
 */
export function plannedPlays(clips, manifest, only, cutsToPlay) {
  const tours = new Set(
    clips.filter((clip) => clip.feature === TOUR).map((clip) => clip.kit)
  );
  return playsFor(clips, cutsToPlay).flatMap((play) => {
    const kit = kitById(play.kit);
    const cut =
      play.tourCut && (only.length === 0 || tours.has(play.kit))
        ? TOUR_CUTS.find((entry) => entry.feature === play.feature)
        : undefined;
    const clip = play.clip
      ? recordingOf(
          entryOf(manifest, kit.id, play.feature),
          outputsOf(kit, play.feature),
          only,
          `${kit.id} ${play.feature}`
        )
      : null;
    if (!clip && !cut) return [];
    return [
      {
        kit,
        feature: play.feature,
        page: localPagePath(kit, play.feature),
        clip,
        tourSeconds: cut?.seconds ?? null,
      },
    ];
  });
}

/**
 * The tours a run joins once its pages are played: one for each kit that
 * refreshed a cut, and one for each selected tour, whose cuts may all be
 * there from an earlier run.
 *
 * @param {readonly PlannedPlay[]} plays
 * @param {import("./manifest.mjs").ClipManifest} manifest
 * @param {readonly string[]} only
 * @param {readonly import("./plan.mjs").ClipRef[]} [clips] The selection.
 * @returns {{ kit: string, version: number, outputs: string[] }[]}
 */
export function plannedTours(plays, manifest, only, clips = []) {
  const kits = [
    ...new Set([
      ...plays
        .filter((play) => play.tourSeconds !== null)
        .map((play) => play.kit.id),
      ...clips.filter((clip) => clip.feature === TOUR).map((clip) => clip.kit),
    ]),
  ];
  return kits.map((kit) => ({
    kit,
    ...recordingOf(
      entryOf(manifest, kit, TOUR),
      outputsOf(kitById(kit), TOUR),
      only,
      `${kit} ${TOUR}`
    ),
  }));
}
