import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";

import { leadAdapter, pathOf } from "../apps/showcase/matrix.mjs";
import {
  addressMap,
  finalRoute,
  forwardedQuery,
  kitShortcuts,
  LICENSE_URL,
  redirectFaults,
  redirectPage,
  redirectsTable,
  ruleCounts,
  sitePages,
  writeLegacySite,
} from "./build-redirects.mjs";
import { LEGACY_SITE } from "./legacy-routes.mjs";
import { DEMO_ROOT, demoRoute, docsRoute, siteUrl } from "./site.mjs";

const PAGE = '<!doctype html><meta charset="utf-8" /><title>A page</title>';
const STUB =
  '<!doctype html><meta http-equiv="refresh" content="0; url=../mantine/columns/" />';

const temps = [];
after(() => {
  for (const dir of temps) rmSync(dir, { recursive: true, force: true });
});

const write = (root, rel, body) => {
  const file = join(root, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, body);
};

/** A composed site small enough to reason about. */
const composed = () => {
  const root = mkdtempSync(join(tmpdir(), "adapttable-redirects-"));
  temps.push(root);
  const demo = DEMO_ROOT.slice(1);
  write(root, "index.html", PAGE);
  write(root, `${docsRoute("filtering").slice(1)}index.html`, PAGE);
  write(root, `${docsRoute("concepts").slice(1)}index.html`, PAGE);
  write(root, `v1${docsRoute("filtering")}index.html`, PAGE);
  write(root, `${demo}index.html`, PAGE);
  write(root, `${demo}mantine/columns/index.html`, PAGE);
  write(root, `${demo}mantine/filtering/index.html`, PAGE);
  write(root, `${demo}columns/index.html`, STUB);
  for (const framework of ["react", "angular", "vue"])
    write(
      root,
      `${docsRoute("getting-started", framework).slice(1)}index.html`,
      PAGE
    );
  for (const [framework, kit] of [
    ["angular", leadAdapter("angular")],
    ["vue", leadAdapter("vue")],
  ])
    write(
      root,
      `${demoRoute(pathOf(kit) + "/columns", framework).slice(1)}index.html`,
      PAGE
    );
  write(root, `${demoRoute("mui").slice(1)}index.html`, PAGE);
  write(root, `${demoRoute("tailwind").slice(1)}index.html`, PAGE);
  write(root, "media/ai/demo.gif", "GIF89a");
  write(root, "og/filtering.png", "png");
  write(root, "llms.txt", "# AdaptTable");
  write(root, "google0123abcd.html", "google-site-verification");
  write(root, "0123456789abcdef0123456789abcdef.txt", "key");
  write(root, "_astro/app.js", "// bundle");
  write(
    root,
    "sitemap.xml",
    `<urlset>${[
      "/",
      docsRoute("filtering"),
      docsRoute("concepts"),
      demoRoute("mantine/columns"),
    ]
      .map((route) => `<loc>${siteUrl(route)}</loc>`)
      .join("")}</urlset>`
  );
  return root;
};

describe("finalRoute", () => {
  it("keeps a page and follows a stub to where it forwards", () => {
    assert.equal(finalRoute("/react/filtering/", PAGE), "/react/filtering/");
    assert.equal(
      finalRoute(demoRoute("columns"), STUB),
      demoRoute("mantine/columns")
    );
  });
});

describe("addressMap", () => {
  it("maps every built page from its previous path to its final route", () => {
    const map = addressMap(composed());
    const byFrom = new Map(map.map(({ from, to }) => [from, to]));
    assert.equal(byFrom.get("/"), "/");
    assert.equal(byFrom.get("/filtering/"), docsRoute("filtering"));
    assert.equal(byFrom.get("/concepts/"), docsRoute("concepts"));
    assert.equal(byFrom.get("/v1/filtering/"), `/v1${docsRoute("filtering")}`);
    assert.equal(byFrom.get("/demo/"), DEMO_ROOT);
    assert.equal(byFrom.get("/demo/columns/"), demoRoute("mantine/columns"));
    assert.equal(map.length, 15);
  });
});

describe("redirectsTable", () => {
  it("gives every framework section root its own getting-started front door", () => {
    const lines = redirectsTable(composed()).split("\n");
    for (const framework of ["react", "angular", "vue"]) {
      const front = docsRoute("getting-started", framework);
      assert.ok(lines.includes(`/${framework} ${front} 302`), framework);
      assert.ok(lines.includes(`/${framework}/ ${front} 302`), framework);
    }
  });

  it("gives no front door to a framework without a getting-started page", () => {
    const root = composed();
    rmSync(join(root, docsRoute("getting-started", "vue").slice(1)), {
      recursive: true,
    });
    const lines = redirectsTable(root).split("\n");
    assert.equal(
      lines.some((line) => line.startsWith("/vue ")),
      false
    );
  });

  it("sends a demo feature asked for without a kit to the lead kit's page", () => {
    const lines = redirectsTable(composed()).split("\n");
    const mantine = demoRoute("mantine/filtering");
    assert.ok(lines.includes(`/react/demo/filtering/ ${mantine} 301`));
    assert.ok(lines.includes(`/react/demo/filtering ${mantine} 301`));
    for (const framework of ["angular", "vue"]) {
      const lead = demoRoute(
        `${pathOf(leadAdapter(framework))}/columns`,
        framework
      );
      assert.ok(
        lines.includes(`/${framework}/demo/columns/ ${lead} 301`),
        framework
      );
      assert.ok(
        lines.includes(`/${framework}/demo/columns ${lead} 301`),
        framework
      );
    }
  });

  it("leaves a served demo address alone and skips features the lead kit lacks", () => {
    const lines = redirectsTable(composed()).split("\n");
    assert.equal(
      lines.some((line) => line.startsWith(`${demoRoute("columns")} `)),
      false
    );
    assert.equal(
      lines.some((line) => line.startsWith("/angular/demo/filtering")),
      false
    );
  });

  it("sends the licence links registries build under each package homepage", () => {
    const lines = redirectsTable(composed()).split("\n");
    for (const home of [demoRoute(), demoRoute("mui"), demoRoute("tailwind")]) {
      assert.ok(lines.includes(`${home}LICENSE ${LICENSE_URL} 301`), home);
      assert.ok(
        lines.includes(`${home}blob/master/LICENSE ${LICENSE_URL} 301`),
        home
      );
    }
  });

  it("sends a kit package's own name to its demo when the demo folder differs", () => {
    const lines = redirectsTable(composed()).split("\n");
    const tailwind = demoRoute("tailwind");
    assert.ok(lines.includes(`${demoRoute("unstyled")} ${tailwind} 301`));
    assert.ok(
      lines.includes(`${demoRoute("unstyled").slice(0, -1)} ${tailwind} 301`)
    );
  });

  it("forwards only to served pages and never over one", () => {
    const root = composed();
    const table = redirectsTable(root);
    const routes = sitePages(root).map(({ route }) => route);
    assert.deepEqual(redirectFaults(table, routes), []);
  });
  it("answers each changed path, with and without its slash", () => {
    const lines = redirectsTable(composed()).split("\n");
    const target = docsRoute("filtering");
    assert.ok(lines.includes(`/filtering/ ${target} 301`));
    assert.ok(lines.includes(`/filtering ${target} 301`));
    assert.ok(lines.includes(`/v1/filtering/ /v1${target} 301`));
    assert.equal(
      lines.some((line) => line.startsWith("/ ")),
      false
    );
  });

  it("reserves explicit redirects for archives with previously published paths", () => {
    const root = composed();
    const archivePage = `/v3${docsRoute("filtering")}`;
    write(root, `${archivePage.slice(1)}index.html`, PAGE);

    assert.deepEqual(
      addressMap(root).find(({ route }) => route === archivePage),
      { from: archivePage, route: archivePage, to: archivePage }
    );
    const lines = redirectsTable(root).split("\n");
    const olderPage = `/v1${docsRoute("filtering")}`;
    assert.ok(lines.includes(`/v1/filtering ${olderPage} 301`));
    assert.ok(lines.includes(`${olderPage.slice(0, -1)} ${olderPage} 301`));
    assert.equal(
      lines.some((line) => line.startsWith("/v3/")),
      false
    );
  });

  it("sends each page's slashless address to the page, once", () => {
    const lines = redirectsTable(composed()).split("\n");
    const filtering = docsRoute("filtering");
    assert.ok(lines.includes(`${filtering.slice(0, -1)} ${filtering} 301`));
    assert.deepEqual(
      lines.filter((line) => line.startsWith("/concepts")),
      ["/concepts /concepts/ 301"]
    );
    const sources = lines
      .filter((line) => line !== "" && !line.startsWith("#"))
      .map((line) => line.split(" ")[0]);
    assert.equal(new Set(sources).size, sources.length);
  });

  it("puts every splat rule after the static ones, ending on the showcase", () => {
    const rules = redirectsTable(composed())
      .split("\n")
      .filter((line) => line !== "" && !line.startsWith("#"));
    assert.equal(rules.at(-1), `/demo/* ${DEMO_ROOT}:splat 301`);
    const firstSplat = rules.findIndex((line) => line.includes("*"));
    assert.ok(rules.slice(firstSplat).every((line) => line.includes("*")));
  });

  it("sends the registry license links to the repository's license", () => {
    const lines = redirectsTable(composed()).split("\n");
    assert.ok(lines.includes(`/LICENSE ${LICENSE_URL} 301`));
    assert.ok(lines.includes(`/blob/master/LICENSE ${LICENSE_URL} 301`));
  });

  it("answers a kit's demo at its address without /demo/", () => {
    const root = composed();
    write(root, `${demoRoute("mantine").slice(1)}index.html`, PAGE);
    const lines = redirectsTable(root).split("\n");
    const kit = demoRoute("mantine");
    assert.ok(lines.includes(`/react/mantine ${kit} 301`));
    assert.ok(lines.includes(`/react/mantine/ ${kit} 301`));
    assert.ok(lines.includes(`/react/mantine/* ${kit}:splat 301`));
  });
});

describe("kitShortcuts", () => {
  it("gives a kit with no page of its own one splat rule", () => {
    const { statics, splats } = kitShortcuts([
      "/react/demo/mui/",
      "/react/demo/mui/columns/",
    ]);
    assert.deepEqual(statics, [
      "/react/mui /react/demo/mui/ 301",
      "/react/mui/ /react/demo/mui/ 301",
    ]);
    assert.deepEqual(splats, ["/react/mui/* /react/demo/mui/:splat 301"]);
  });

  it("keeps the guide at a kit's short address and answers the demos beneath it", () => {
    const routes = [
      "/vue/headless-ui/",
      "/vue/demo/headless-ui/",
      "/vue/demo/headless-ui/columns/",
    ];
    const { statics, splats } = kitShortcuts(routes);
    assert.deepEqual(statics, []);
    assert.deepEqual(splats, [
      "/vue/headless-ui/:page /vue/demo/headless-ui/:page/ 301",
      "/vue/headless-ui/:page/ /vue/demo/headless-ui/:page/ 301",
    ]);
    assert.deepEqual(redirectFaults(splats.join("\n"), routes), []);
  });

  it("gives no rule to a guide whose demo has nothing beneath it", () => {
    assert.deepEqual(
      kitShortcuts(["/react/columns/", "/react/demo/columns/"]),
      {
        statics: [],
        splats: [],
      }
    );
  });

  it("keeps a kit's guide page and answers each demo page beneath it", () => {
    const { statics, splats } = kitShortcuts([
      "/vue/vuetify/",
      "/vue/vuetify/theming/",
      "/vue/demo/vuetify/",
      "/vue/demo/vuetify/columns/",
      "/vue/demo/vuetify/theming/",
    ]);
    assert.deepEqual(splats, []);
    assert.deepEqual(statics, [
      "/vue/vuetify/columns/ /vue/demo/vuetify/columns/ 301",
      "/vue/vuetify/columns /vue/demo/vuetify/columns/ 301",
    ]);
  });
});

describe("ruleCounts", () => {
  it("counts placeholder and splat sources as dynamic", () => {
    assert.deepEqual(
      ruleCounts(
        [
          "# note",
          "/a /b/ 301",
          "/c/* /d/:splat 301",
          "/e/:id /f/ 301",
          "",
        ].join("\n")
      ),
      { static: 1, dynamic: 2 }
    );
  });
});

describe("redirectPage", () => {
  it("declares the move three ways and escapes the URL", () => {
    const html = redirectPage("https://example.com/a?b=1&c=2");
    assert.match(
      html,
      /<link rel="canonical" href="https:\/\/example\.com\/a\?b=1&amp;c=2" \/>/
    );
    assert.match(
      html,
      /http-equiv="refresh" content="0; url=https:\/\/example\.com\/a\?b=1&amp;c=2"/
    );
    assert.match(
      html,
      /location\.replace\("https:\/\/example\.com\/a\?b=1&c=2" \+ /
    );
    assert.equal(html.includes("noindex"), false);
  });

  it("forwards the query through the tagging function", () => {
    assert.match(
      redirectPage("https://example.com/a/"),
      /\(function forwardedQuery\(search, referrer, host\) \{[\s\S]*\}\)\(location\.search, document\.referrer, location\.hostname\) \+ location\.hash\)/
    );
  });
});

describe("forwardedQuery", () => {
  const HOST = new URL(LEGACY_SITE).hostname;

  it("names a search engine that sent the reader as organic", () => {
    assert.equal(
      forwardedQuery("", "https://www.google.com/", HOST),
      "?utm_source=google&utm_medium=organic"
    );
    assert.equal(
      forwardedQuery("?x=1", "https://www.bing.com/", HOST),
      "?x=1&utm_source=bing&utm_medium=organic"
    );
  });

  it("names any other outside site as a referral", () => {
    assert.equal(
      forwardedQuery("", "https://www.reddit.com/r/reactjs/", HOST),
      "?utm_source=www.reddit.com&utm_medium=referral"
    );
  });

  it("keeps the query as it is when the link is tagged, internal or unreferred", () => {
    assert.equal(
      forwardedQuery(
        "?utm_source=chatgpt.com",
        "https://www.google.com/",
        HOST
      ),
      "?utm_source=chatgpt.com"
    );
    assert.equal(forwardedQuery("?x=1", LEGACY_SITE, HOST), "?x=1");
    assert.equal(forwardedQuery("", "", HOST), "");
  });
});

describe("writeLegacySite", () => {
  it("writes a page per previous address, keeps the files READMEs embed, and lists what was indexed", () => {
    const root = composed();
    const out = mkdtempSync(join(tmpdir(), "adapttable-legacy-"));
    temps.push(out);
    const { pages, listed } = writeLegacySite(root, out);
    assert.equal(pages, 15);
    assert.equal(listed, 4);

    const filtering = readFileSync(
      join(out, "filtering", "index.html"),
      "utf8"
    );
    assert.ok(filtering.includes(`href="${siteUrl(docsRoute("filtering"))}"`));
    const stub = readFileSync(
      join(out, "demo", "columns", "index.html"),
      "utf8"
    );
    assert.ok(stub.includes(`href="${siteUrl(demoRoute("mantine/columns"))}"`));

    for (const file of [
      "media/ai/demo.gif",
      "og/filtering.png",
      "llms.txt",
      "google0123abcd.html",
      "0123456789abcdef0123456789abcdef.txt",
      "404.html",
      "robots.txt",
      "sitemap.xml",
    ]) {
      assert.ok(existsSync(join(out, file)), file);
    }
    assert.equal(existsSync(join(out, "_astro")), false);

    const sitemap = readFileSync(join(out, "sitemap.xml"), "utf8");
    assert.ok(sitemap.includes(`<loc>${LEGACY_SITE}/filtering/</loc>`));
    assert.equal(sitemap.includes("/demo/columns/"), false);
    assert.ok(
      readFileSync(join(out, "robots.txt"), "utf8").includes(
        `Sitemap: ${LEGACY_SITE}/sitemap.xml`
      )
    );
  });
});

describe("redirectFaults", () => {
  it("names a rule that forwards to a missing page or over a served one", () => {
    const routes = ["/", "/react/getting-started/", "/react/demo/mui/"];
    const table = [
      "# comment",
      "/react /react/getting-started/ 302",
      "/react/demo/gone/ /react/demo/missing/ 301",
      "/react/demo/mui/ /react/getting-started/ 301",
      `/LICENSE ${LICENSE_URL} 301`,
      "/react/mui/* /react/demo/mui/:splat 301",
      "/react/demo/mui /react/demo/mui/ 301",
    ].join("\n");
    assert.deepEqual(redirectFaults(table, routes), [
      "/react/demo/gone/ → /react/demo/missing/: no page is served there",
      "/react/demo/mui/ → /react/getting-started/: a served page answers this address",
    ]);
  });

  it("names a wildcard that hides a served page", () => {
    const routes = ["/react/mui/", "/react/demo/mui/", "/react/demo/mui/rtl/"];
    assert.deepEqual(
      redirectFaults("/react/mui/* /react/demo/mui/:splat 301", routes),
      [
        "/react/mui/* → /react/demo/mui/:splat: takes the served page /react/mui/",
      ]
    );
    assert.deepEqual(
      redirectFaults("/react/mui/:page /react/demo/mui/:page/ 301", routes),
      []
    );
  });
});
