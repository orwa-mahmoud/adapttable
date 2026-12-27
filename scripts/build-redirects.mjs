#!/usr/bin/env node
/**
 * Write the redirects that keep the site's previous addresses working.
 *
 *   node scripts/build-redirects.mjs [--site apps/docs/dist] [--legacy out]
 *
 * Both outputs are generated from the composed site and the mapping in
 * `legacy-routes.mjs`, so a page that ships is a page both of them cover:
 *
 * - `<site>/_redirects` — the Cloudflare redirect table. Every page whose
 *   path changed answers its previous path shape on the new origin with a
 *   `301`, so `/filtering/` reaches `/react/filtering/` and every showcase path
 *   under `/demo/` reaches `/react/demo/`.
 * - `<legacy>/` — a redirect-only site for the previous address
 *   (`LEGACY_SITE`), whose host cannot send a server redirect. Each page the new site
 *   serves gets a page at its previous address carrying an instant
 *   meta-refresh and a canonical link to its new URL — the form search engines
 *   read as a permanent redirect — plus a script that keeps the query string and
 *   fragment for readers and tags the visit with where it came from, since the
 *   redirect itself replaces the referrer the new site would see. A stub on the new site is followed to its final page,
 *   so no reader takes two hops. Media, social cards, `llms*.txt`, the
 *   favicon and the search-console verification file are copied as they are:
 *   published READMEs embed the media by its previous URL, and an image cannot
 *   follow a redirect page.
 */
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

import {
  leadAdapter,
  MATRIX_FEATURES,
  pathOf,
} from "../apps/showcase/matrix.mjs";
import {
  LEGACY_SITE,
  legacyRoute,
  RETIRED_ROUTES,
  usesNativeArchiveRouting,
} from "./legacy-routes.mjs";
import { listPackages } from "./packages.mjs";
import {
  DEMO_ROOT,
  DEMO_ROOTS,
  demoRoute,
  docsRoute,
  ORIGIN,
  siteUrl,
} from "./site.mjs";
import { isRedirectPage, locsIn, SITE } from "./sitemap-routes.mjs";

const DEFAULT_SITE = fileURLToPath(
  new URL("../apps/docs/dist", import.meta.url)
);

/** Top-level entries copied to the previous address as they are. */
const COPIED = [
  "media",
  "og",
  "og.png",
  "og.svg",
  "favicon.svg",
  "llms.txt",
  "llms-full.txt",
];

/** A search-console ownership file: `google<token>.html`. */
const VERIFICATION = /^google[0-9a-f]+\.html$/;

/** An IndexNow key file: 32 hex characters, `.txt`. */
const INDEXNOW_KEY = /^[0-9a-f]{32}\.txt$/;

const REFRESH_TARGET =
  /<meta\b[^>]*http-equiv\s*=\s*["']?refresh["']?[^>]*content\s*=\s*["'][^"']*url=([^"'\s>]+)/i;

const escapeHtml = (text) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

/**
 * Every page the composed site serves, as `{ route, file }` — a directory
 * `index.html` only, which is the form every page route takes.
 *
 * @param {string} root
 */
export const sitePages = (root) =>
  readdirSync(root, { recursive: true })
    .map((entry) => entry.split(sep).join("/"))
    .filter((rel) => rel === "index.html" || rel.endsWith("/index.html"))
    .map((rel) => ({
      route: `/${rel.slice(0, -"index.html".length)}`,
      file: join(root, rel),
    }))
    .sort((a, b) => a.route.localeCompare(b.route));

/**
 * Where a page finally leads: itself, or — for a page that only forwards —
 * the route its meta-refresh names, resolved against the page's own route.
 *
 * @param {string} route
 * @param {string} html
 * @returns {string}
 */
export const finalRoute = (route, html) => {
  if (!isRedirectPage(html)) return route;
  const target = REFRESH_TARGET.exec(html)?.[1];
  if (!target) return route;
  return new URL(target, `${SITE}${route}`).pathname;
};

/**
 * The previous path and the current route of every page the site serves:
 * `route` is where the page is built, `to` where it finally leads once the
 * site's own stubs are followed.
 *
 * @param {string} root
 * @returns {{ from: string, route: string, to: string }[]}
 */
export const addressMap = (root) =>
  sitePages(root)
    .map(({ route, file }) => ({
      from: legacyRoute(route),
      route,
      to: finalRoute(route, readFileSync(file, "utf8")),
    }))
    .sort((a, b) => a.from.localeCompare(b.from));

/**
 * The license, for the links registries build from a package's homepage —
 * `/LICENSE` on the site, or `/blob/master/LICENSE` as on a repository.
 */
export const LICENSE_URL =
  "https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE";

/** The status a framework section's root answers with: a front door, not a move. */
const FRONT_DOOR_STATUS = 302;

/**
 * Each framework section's root, with and without its slash, to that
 * framework's Getting started — for every framework the site has one for.
 *
 * @param {ReadonlySet<string>} served - Every route the site serves.
 * @returns {string[]}
 */
export const frontDoors = (served) =>
  Object.keys(DEMO_ROOTS).flatMap((framework) => {
    const front = docsRoute("getting-started", framework);
    if (!served.has(front)) return [];
    return [
      `/${framework} ${front} ${FRONT_DOOR_STATUS}`,
      `/${framework}/ ${front} ${FRONT_DOOR_STATUS}`,
    ];
  });

/**
 * A demo feature asked for without a kit — `/vue/demo/columns/` — answers with
 * that feature on the framework's lead kit, the kit its main demo opens on.
 * An address that serves a page keeps it, and a feature the lead kit has no
 * page for gets no rule.
 *
 * @param {ReadonlySet<string>} served - Every route the site serves.
 * @returns {string[]}
 */
export const kitlessFeatures = (served) =>
  Object.keys(DEMO_ROOTS).flatMap((framework) => {
    const lead = pathOf(leadAdapter(framework));
    return MATRIX_FEATURES.flatMap(({ slug }) => {
      const from = demoRoute(slug, framework);
      const to = demoRoute(`${lead}/${slug}`, framework);
      if (served.has(from) || !served.has(to)) return [];
      return [`${from} ${to} 301`, `${from.slice(0, -1)} ${to} 301`];
    });
  });

/**
 * Every published package whose `homepage` is on this site, with that
 * homepage's path.
 *
 * @returns {{ name: string, home: string }[]}
 */
const packageHomepages = () =>
  listPackages().flatMap(({ dir }) => {
    const manifest = JSON.parse(
      readFileSync(join(dir, "package.json"), "utf8")
    );
    if (manifest.private || typeof manifest.homepage !== "string") return [];
    const home = new URL(manifest.homepage);
    return home.origin === ORIGIN
      ? [{ name: manifest.name, home: home.pathname }]
      : [];
  });

/**
 * The licence links registries build from a package's homepage —
 * `<homepage>LICENSE` and `<homepage>blob/master/LICENSE` — for every
 * distinct on-site homepage.
 *
 * @returns {string[]}
 */
export const homepageLicences = () =>
  [...new Set(packageHomepages().map(({ home }) => home))]
    .sort()
    .flatMap((home) => [
      `${home}LICENSE ${LICENSE_URL} 301`,
      `${home}blob/master/LICENSE ${LICENSE_URL} 301`,
    ]);

/**
 * A kit package asked for by its own name where its demo folder is named
 * differently — `/react/demo/unstyled/` for `@adapttable/unstyled`, shown at
 * `/react/demo/tailwind/` — answers with its homepage. Only homepages that are
 * one kit's demo, and only names that serve no page.
 *
 * @param {ReadonlySet<string>} served - Every route the site serves.
 * @returns {string[]}
 */
export const packageNameShortcuts = (served) =>
  packageHomepages().flatMap(({ name, home }) => {
    const kit = /^\/([^/]+)\/demo\/([^/]+)\/$/.exec(home);
    const short = name.slice(name.indexOf("/") + 1);
    if (!kit || kit[2] === short || !served.has(home)) return [];
    const from = demoRoute(short, kit[1]);
    if (served.has(from)) return [];
    return [`${from} ${home} 301`, `${from.slice(0, -1)} ${home} 301`];
  });

/**
 * The addresses a dynamic rule answers, as the host matches them: `*` takes
 * anything, an empty rest included, and `:name` one segment that is not empty.
 *
 * @param {string} from - A rule's source.
 * @returns {RegExp}
 */
const dynamicSource = (from) =>
  new RegExp(
    `^${from
      .split(/(\*|:[A-Za-z]\w*)/)
      .map((part) => {
        if (part === "*") return ".*";
        if (/^:[A-Za-z]/.test(part)) return "[^/]+";
        return RegExp.escape(part);
      })
      .join("")}$`
  );

/**
 * The rules of {@link RETIRED_ROUTES}: each address that serves no page, to a
 * page the site serves.
 *
 * @param {ReadonlySet<string>} served - Every route the site serves.
 * @returns {string[]}
 */
export const retiredRoutes = (served) =>
  RETIRED_ROUTES.filter(
    ([from, to]) => !served.has(from) && served.has(to)
  ).map(([from, to]) => `${from} ${to} 301`);

/** What is wrong with one rule; {@link redirectFaults} names the rule. */
const ruleFaults = (from, to, served) => {
  if (/[*:]/.test(from)) {
    const pattern = dynamicSource(from);
    return [...served]
      .filter((route) => pattern.test(route))
      .map((route) => `takes the served page ${route}`);
  }
  if (served.has(from)) return ["a served page answers this address"];
  const lost = to.startsWith("/") && !served.has(new URL(to, ORIGIN).pathname);
  return lost ? ["no page is served there"] : [];
};

/**
 * What is wrong with a `_redirects` table against the pages the site serves:
 * a static rule that forwards to an on-site route with no page, or a rule of
 * either kind that answers a served page's address. The host reads the table
 * before the pages, so such a rule hides the page.
 *
 * @param {string} table
 * @param {readonly string[]} routes - Every route the site serves.
 * @returns {string[]} One line per fault; empty when the table is sound.
 */
export const redirectFaults = (table, routes) => {
  const served = new Set(routes);
  return table
    .split("\n")
    .filter((line) => /^\/\S* \S+ \d{3}$/.test(line))
    .flatMap((line) => {
      const [from, to] = line.split(" ");
      return ruleFaults(from, to, served).map(
        (fault) => `${from} → ${to}: ${fault}`
      );
    });
};

/** Cloudflare's per-file limits for `_redirects`. */
export const REDIRECT_LIMITS = Object.freeze({ static: 2000, dynamic: 100 });

/** The rules of one demo at its `short` address; see {@link kitShortcuts}. */
const shortcutsOf = (short, demo, routes) => {
  const owned = routes.filter((route) => route.startsWith(short));
  if (owned.length === 0) {
    return {
      statics: [`${short.slice(0, -1)} ${demo} 301`, `${short} ${demo} 301`],
      splats: [`${short}* ${demo}:splat 301`],
    };
  }
  const beneath = routes.filter(
    (route) => route !== demo && route.startsWith(demo)
  );
  if (beneath.length === 0) return { statics: [], splats: [] };
  // A splat would take the guide itself, since it also answers an empty rest.
  // A placeholder needs a segment, so the guide at the short root stays a page
  // and one pair of rules covers every demo beneath it, which keeps the table
  // inside the host's static-rule limit as more kits ship.
  if (owned.every((route) => route === short)) {
    return {
      statics: [],
      splats: [
        `${short}:page ${demo}:page/ 301`,
        `${short}:page/ ${demo}:page/ 301`,
      ],
    };
  }
  // A kit with guides beneath its address keeps them: a rule per demo page.
  const statics = beneath.flatMap((page) => {
    const from = `${short}${page.slice(demo.length)}`;
    return owned.includes(from)
      ? []
      : [`${from} ${page} 301`, `${from.slice(0, -1)} ${page} 301`];
  });
  return { statics, splats: [] };
};

/**
 * The address a kit's demo answers without `/demo/`: `/react/mui/columns`
 * reaches `/react/demo/mui/columns/`. A kit with no page of its own under that
 * address takes it whole, as one splat rule. A kit whose only guide is the
 * short root keeps that page and answers the paths beneath it by placeholder. A
 * kit with further guides under the same address keeps those pages, and each
 * demo page beneath it that is not already served answers by a rule of its
 * own.
 *
 * @param {readonly string[]} routes - Every route the site serves.
 * @returns {{ statics: string[], splats: string[] }}
 */
export const kitShortcuts = (routes) => {
  const statics = [];
  const splats = [];
  for (const demo of routes) {
    const kit = /^\/([^/]+)\/demo\/([^/]+)\/$/.exec(demo);
    if (!kit) continue;
    const rules = shortcutsOf(`/${kit[1]}/${kit[2]}/`, demo, routes);
    statics.push(...rules.statics);
    splats.push(...rules.splats);
  }
  return { statics, splats };
};

/**
 * The `_redirects` table: each changed page's previous path, with and without
 * its trailing slash; one rule for the showcase and one for the framework
 * section's root; slashless addresses outside the archives that use native
 * HTML routing; and each kit's demo at its address without `/demo/`.
 *
 * @param {string} root
 * @returns {string}
 */
export const redirectsTable = (root) => {
  const served = new Set(sitePages(root).map(({ route }) => route));
  const lines = [
    "# Generated by scripts/build-redirects.mjs — previous path shapes on this",
    "# origin, answered with a permanent redirect to the page's current route.",
    ...frontDoors(served),
    `/LICENSE ${LICENSE_URL} 301`,
    `/blob/master/LICENSE ${LICENSE_URL} 301`,
    ...homepageLicences(),
  ];
  for (const { from, to } of addressMap(root)) {
    if (from === to || from.startsWith("/demo/")) continue;
    lines.push(`${from} ${to} 301`);
    if (from.length > 1) lines.push(`${from.slice(0, -1)} ${to} 301`);
  }
  lines.push(`/demo ${DEMO_ROOT} 301`);
  // A page asked for without its trailing slash answers a permanent redirect
  // to its canonical address. Archives published at their canonical paths
  // use the host's automatic trailing slash and consume no static rules.
  const listed = new Set(lines.map((line) => line.split(" ")[0]));
  for (const { route } of sitePages(root)) {
    if (usesNativeArchiveRouting(route)) continue;
    const bare = route.slice(0, -1);
    if (bare !== "" && !listed.has(bare)) {
      lines.push(`${bare} ${route} 301`);
      listed.add(bare);
    }
  }
  const { statics, splats } = kitShortcuts(
    sitePages(root).map(({ route }) => route)
  );
  for (const rule of [
    ...statics,
    ...kitlessFeatures(served),
    ...packageNameShortcuts(served),
    ...retiredRoutes(served),
  ]) {
    const from = rule.split(" ")[0];
    if (listed.has(from)) continue;
    lines.push(rule);
    listed.add(from);
  }
  // Splat rules go last: every rule after a dynamic one counts against the
  // host's much smaller dynamic-rule limit.
  lines.push(...splats, `/demo/* ${DEMO_ROOT}:splat 301`);
  return `${lines.join("\n")}\n`;
};

/**
 * How many static and dynamic rules a `_redirects` table holds.
 *
 * @param {string} table
 * @returns {{ static: number, dynamic: number }}
 */
export const ruleCounts = (table) => {
  const rules = table
    .split("\n")
    .filter((line) => /^\/\S* \S+ \d{3}$/.test(line))
    .map((line) => line.split(" ")[0]);
  const dynamic = rules.filter((from) => /[*:]/.test(from)).length;
  return { static: rules.length - dynamic, dynamic };
};

/**
 * The query string a redirect page forwards: the page's own, plus
 * `utm_source` / `utm_medium` naming the referring site when the link carries
 * no `utm_source` of its own. A search engine reads as `organic`, any other
 * outside site as `referral`. Its source is written into each page, so it
 * uses nothing the page does not have.
 *
 * @param {string} search - The page's `location.search`.
 * @param {string} referrer - The page's `document.referrer`.
 * @param {string} host - The page's `location.hostname`.
 * @returns {string}
 */
export function forwardedQuery(search, referrer, host) {
  const from = referrer ? new URL(referrer).hostname : "";
  if (!from || from === host || /[?&]utm_source=/.test(search)) return search;
  const engine =
    /(?:^|\.)(google|bing|duckduckgo|yahoo|yandex|baidu|ecosia|naver)\./.exec(
      from
    );
  const source = encodeURIComponent(engine ? engine[1] : from);
  const medium = engine ? "organic" : "referral";
  return `${search}${search ? "&" : "?"}utm_source=${source}&utm_medium=${medium}`;
}

/** The script expression each redirect page forwards its query with. */
const FORWARDED_QUERY = `(${forwardedQuery})(location.search, document.referrer, location.hostname)`;

/**
 * One redirect page for the previous address.
 *
 * @param {string} target - The absolute URL the page has moved to.
 * @returns {string}
 */
export const redirectPage = (target) => {
  const url = escapeHtml(target);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>AdaptTable — this page has moved</title>
    <link rel="canonical" href="${url}" />
    <meta http-equiv="refresh" content="0; url=${url}" />
    <script>location.replace(${JSON.stringify(target)} + ${FORWARDED_QUERY} + location.hash);</script>
  </head>
  <body>
    <p>This page has moved to <a href="${url}">${url}</a>.</p>
  </body>
</html>
`;
};

/**
 * The previous address's not-found page: any path it has no page for is sent
 * to the same path on the new origin, where `_redirects` maps the previous
 * path shapes. It still answers 404, so no crawler takes it for a page.
 *
 * @returns {string}
 */
export const notFoundPage = () => {
  const base = new URL(LEGACY_SITE).pathname;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>AdaptTable — this page has moved</title>
    <script>location.replace(${JSON.stringify(siteUrl(""))} + location.pathname.replace(${JSON.stringify(base)}, "") + ${FORWARDED_QUERY} + location.hash);</script>
  </head>
  <body>
    <p>AdaptTable now lives at <a href="${siteUrl("/")}">${siteUrl("/")}</a>.</p>
  </body>
</html>
`;
};

/**
 * The redirect-only site for the previous address.
 *
 * @param {string} root - The composed site.
 * @param {string} out - Where to write it; replaced if it exists.
 * @returns {{ pages: number, listed: number }}
 */
export const writeLegacySite = (root, out) => {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const moved = addressMap(root);
  for (const { from, to } of moved) {
    const file = join(out, from.slice(1), "index.html");
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, redirectPage(siteUrl(to)));
  }
  for (const entry of readdirSync(root)) {
    if (
      COPIED.includes(entry) ||
      VERIFICATION.test(entry) ||
      INDEXNOW_KEY.test(entry)
    ) {
      cpSync(join(root, entry), join(out, entry), { recursive: true });
    }
  }
  // The previous address lists the pages it forwards, so a crawler re-reads
  // each redirect rather than waiting to come across it.
  const indexed = new Set(
    locsIn(readFileSync(join(root, "sitemap.xml"), "utf8"))
  );
  const listed = moved.filter(({ route }) => indexed.has(siteUrl(route)));
  writeFileSync(
    join(out, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
      listed
        .map(({ from }) => `<url><loc>${LEGACY_SITE}${from}</loc></url>`)
        .join("") +
      `</urlset>\n`
  );
  writeFileSync(join(out, "404.html"), notFoundPage());
  writeFileSync(
    join(out, "robots.txt"),
    `User-agent: *\nAllow: /\n\nSitemap: ${LEGACY_SITE}/sitemap.xml\n`
  );
  return { pages: moved.length, listed: listed.length };
};

const option = (name) => {
  const at = process.argv.indexOf(`--${name}`);
  return at === -1 ? undefined : process.argv[at + 1];
};

const main = () => {
  const root = resolve(option("site") ?? DEFAULT_SITE);
  if (!existsSync(join(root, "sitemap.xml"))) {
    console.error(
      `build-redirects: no composed site at ${root} — build the docs site and ` +
        `the showcase and compose them first.`
    );
    process.exit(1);
  }
  const table = redirectsTable(root);
  const counts = ruleCounts(table);
  if (
    counts.static > REDIRECT_LIMITS.static ||
    counts.dynamic > REDIRECT_LIMITS.dynamic
  ) {
    console.error(
      `build-redirects: ${counts.static} static and ${counts.dynamic} dynamic ` +
        `rules exceed the host's ${REDIRECT_LIMITS.static} / ` +
        `${REDIRECT_LIMITS.dynamic} limit; rules past it are ignored.`
    );
    process.exit(1);
  }
  const faults = redirectFaults(
    table,
    sitePages(root).map(({ route }) => route)
  );
  if (faults.length > 0) {
    console.error(
      `build-redirects: ${faults.length} rules would not land on a page:\n` +
        faults.map((fault) => `  ${fault}`).join("\n")
    );
    process.exit(1);
  }
  writeFileSync(join(root, "_redirects"), table);
  console.log(
    `build-redirects: ${counts.static} static and ${counts.dynamic} dynamic ` +
      `rules in ${join(root, "_redirects")}`
  );
  const legacy = option("legacy");
  if (legacy) {
    const { pages, listed } = writeLegacySite(root, resolve(legacy));
    console.log(
      `build-redirects: ${pages} redirect pages for ${LEGACY_SITE}/ ` +
        `(${listed} in its sitemap) in ${resolve(legacy)}`
    );
  }
};

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
