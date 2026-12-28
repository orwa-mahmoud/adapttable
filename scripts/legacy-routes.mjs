/**
 * The site's previous address, and where each of its paths is served now.
 *
 * `https://orwa-mahmoud.github.io/adapttable/` is the previous address: docs
 * pages at the root of that base, the showcase under `/demo/`. It answers with
 * a redirect page for every page the site serves (`build-legacy-site.mjs`), and
 * the Cloudflare `_redirects` file maps the same path shapes on the new origin.
 * Both read the mapping below.
 */
import { DOCS_VERSIONS } from "../apps/docs/versions.mjs";
import { DEMO_ROOT, docsSlug, FRAMEWORK } from "./site.mjs";

/** The origin the site was published on before it moved. */
export const LEGACY_ORIGIN = "https://orwa-mahmoud.github.io";

/** The base path the site was published under on {@link LEGACY_ORIGIN}. */
export const LEGACY_BASE = "/adapttable";

/** The previous site root, without a trailing slash. */
export const LEGACY_SITE = `${LEGACY_ORIGIN}${LEGACY_BASE}`;

const ARCHIVES = new Map(
  DOCS_VERSIONS.map((version) => [version.slug, version])
);

/** Archives first published at their canonical URLs use the host's HTML routing. */
export const usesNativeArchiveRouting = (path) => {
  const archive = ARCHIVES.get(path.split("/", 2)[1]);
  return archive !== undefined && !archive.legacyPaths;
};

/** Top-level folders that hold files rather than pages. */
const FILE_DIRS = new Set(["media", "og", "_astro", "pagefind"]);

const PAGE_SEGMENT = /^[a-z0-9-]+$/;

const LEGACY_DEMO = "/demo/";

/**
 * Where a path of the previous site is served now.
 *
 * @param {string} path - A path below {@link LEGACY_BASE}, starting with `/`:
 *   `/filtering/`, `/demo/mantine/pivot/`, `/v1/columns/`, `/media/x.gif`.
 * @returns {string} The path on the current site. Files keep their path.
 */
export const currentRoute = (path) => {
  if (path === "/demo") return DEMO_ROOT;
  if (path.startsWith(LEGACY_DEMO)) {
    return `${DEMO_ROOT}${path.slice(LEGACY_DEMO.length)}`;
  }
  const [, first = "", ...rest] = path.split("/");
  const archive = ARCHIVES.get(first);
  if (archive) {
    if (!archive.legacyPaths) return rest.length === 0 ? `/${first}/` : path;
    const inner = currentRoute(`/${rest.join("/")}`);
    return inner === "/" ? `/${first}/` : `/${first}${inner}`;
  }
  if (first === "" || FILE_DIRS.has(first) || !PAGE_SEGMENT.test(first)) {
    return path;
  }
  const isPage = rest.length === 0 || (rest.length === 1 && rest[0] === "");
  return isPage ? `/${docsSlug(first)}/` : path;
};

/**
 * The previous path of a page the current site serves — the inverse of
 * {@link currentRoute} for page routes.
 *
 * @param {string} route - A current route, starting and ending with `/`.
 * @returns {string} The path it answered at below {@link LEGACY_BASE}.
 */
export const legacyRoute = (route) => {
  if (route.startsWith(DEMO_ROOT)) {
    return `${LEGACY_DEMO}${route.slice(DEMO_ROOT.length)}`;
  }
  const [, first = "", ...rest] = route.split("/");
  if (ARCHIVES.get(first)?.legacyPaths) {
    const inner = legacyRoute(`/${rest.join("/")}`);
    return inner === "/" ? `/${first}/` : `/${first}${inner}`;
  }
  if (first === FRAMEWORK) return `/${rest.join("/")}`;
  return route;
};

/**
 * Addresses search engines still ask for that serve no page: a guide under an
 * archived version that was written after it, and guides that changed name.
 * Each answers with the guide that covers the subject today.
 *
 * @type {readonly (readonly [from: string, to: string])[]}
 */
export const RETIRED_ROUTES = Object.freeze([
  ["/react/csv-export/", "/react/exporting/"],
  ["/react/summary-row/", "/react/pinned-summary-rows/"],
  ["/v1/angular/accessibility/", "/angular/accessibility/"],
  ["/v1/angular/formulas/", "/angular/formulas/"],
  ["/v1/angular/full-width-rows/", "/angular/full-width-rows/"],
  ["/v1/angular/headless/", "/angular/headless/"],
  ["/v1/angular/pagination/", "/angular/pagination/"],
  ["/v1/angular/row-reordering/", "/angular/row-reordering/"],
  ["/v1/limitations/", "/limitations/"],
  ["/v1/react/accessibility/", "/react/accessibility/"],
  ["/v1/react/agent-capabilities/", "/react/agent-capabilities/"],
  ["/v1/react/aggregation/", "/react/aggregation/"],
  ["/v1/react/ai-voice/", "/react/ai-voice/"],
  ["/v1/react/cell-navigation/", "/react/cell-navigation/"],
  ["/v1/react/custom-filter-types/", "/react/custom-filter-types/"],
  ["/v1/react/features/", "/react/features/"],
  ["/v1/react/full-width-rows/", "/react/full-width-rows/"],
  ["/v1/react/realtime/", "/react/realtime/"],
  ["/v1/react/row-pinning/", "/react/row-pinning/"],
  ["/v1/react/row-spanning/", "/react/row-spanning/"],
  ["/v1/react/sparkline/", "/react/sparkline/"],
  ["/v1/server-queries/", "/server-queries/"],
  ["/v1/vue/api/", "/vue/api/"],
  ["/v1/vue/getting-started/", "/vue/getting-started/"],
  ["/v1/vue/pagination/", "/vue/pagination/"],
  ["/v1/vue/reka-ui/", "/vue/reka-ui/"],
  ["/v1/vue/saved-views/", "/vue/saved-views/"],
  ["/v1/vue/sorting/", "/vue/sorting/"],
  ["/v1/vue/specialized/", "/vue/specialized/"],
  ["/v1/vue/vuetify/", "/vue/vuetify/"],
  ["/v2/ai-integrations/", "/ai-integrations/"],
  ["/v2/angular/command-palette/", "/angular/command-palette/"],
  ["/v2/angular/formulas/", "/angular/formulas/"],
  ["/v2/angular/headless/", "/angular/headless/"],
  ["/v2/angular/i18n-rtl/", "/angular/i18n-rtl/"],
  ["/v2/custom-table-source/", "/custom-table-source/"],
  ["/v2/react/ai-voice/", "/react/ai-voice/"],
  ["/v2/react/row-actions/", "/react/row-actions/"],
  ["/v2/react/row-and-display-options/", "/react/row-styling/"],
  ["/v2/vue/filtering/", "/vue/filtering/"],
  ["/v2/vue/getting-started/", "/vue/getting-started/"],
  ["/v2/vue/header-filters/", "/vue/header-filters/"],
  ["/v2/vue/navigation/", "/vue/navigation/"],
  ["/v2/vue/pagination/", "/vue/pagination/"],
  ["/v2/vue/saved-views/", "/vue/saved-views/"],
  ["/v2/vue/specialized/", "/vue/specialized/"],
  ["/v2/vue/summary-row/", "/vue/summary-row/"],
]);
