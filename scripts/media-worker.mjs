/**
 * The Worker of the media origin (`MEDIA_ORIGIN` in `scripts/site.mjs`): it
 * serves the recorded clips and nothing else. Every file name carries a
 * version, so a file never changes and a browser may keep it for a year.
 *
 * `scripts/publish-clips.mjs` writes the wrangler config that names this file
 * as the Worker's script.
 */
import { IMMUTABLE_CACHE_CONTROL, mediaHandler } from "./media-range.mjs";

export default {
  fetch: mediaHandler({ cacheControl: IMMUTABLE_CACHE_CONTROL }),
};
