/**
 * The script of the site's Worker: it answers the site's own videos in byte
 * ranges, so Safari plays them, and leaves every other request to the static
 * assets. The videos keep the cache header the assets give them, because
 * their names carry no version.
 */
import { mediaHandler } from "./media-range.mjs";

export default { fetch: mediaHandler() };
