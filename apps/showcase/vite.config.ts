import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";

import angular from "@analogjs/vite-plugin-angular";
import ui from "@nuxt/ui/vite";
import { quasar, transformAssetUrls } from "@quasar/vite-plugin";
import babel from "@rolldown/plugin-babel";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import vue from "@vitejs/plugin-vue";
import { defineConfig, normalizePath, type Plugin } from "vite";

import { entrySource as declaredEntrySource } from "../../scripts/feature-entry-source.mjs";
import { listPackages, packageDir } from "../../scripts/packages.mjs";
import { analyticsTag, clarityTag } from "../../scripts/site-events.mjs";
import { installedPackage, siteNotices } from "../../scripts/site-notices.mjs";
import { SHOWCASE_PAGES } from "./pages.mjs";

/**
 * Inject Google Analytics (GA4) and Microsoft Clarity into every HTML entry.
 *
 * The showcase is a multi-page app, so this lives here rather than being
 * pasted into each `index.html` — one definition covers every page and any
 * page added later. The tags themselves are the shared ones the docs and the
 * landing page install (`scripts/site-events.mjs`).
 *
 * Production builds only. `transformIndexHtml` runs in dev too, and the
 * Playwright suite drives the dev server: a tag that loads there would report
 * every e2e run as a real session. Each tag also carries its own host guard,
 * so a local build served from localhost reports nothing either.
 */
const siteAnalytics = (): Plugin => ({
  name: "adapttable-site-analytics",
  apply: "build",
  transformIndexHtml: () => [
    { tag: "script", children: analyticsTag(), injectTo: "head" },
    { tag: "script", children: clarityTag(), injectTo: "head" },
  ],
});

/**
 * Reload a page whose lazy chunk a deploy removed.
 *
 * A deploy replaces the hashed assets, so a page opened before it can ask for a
 * chunk the site no longer serves. Vite reports that as `vite:preloadError`.
 * The error always surfaces, so a page with its own recovery still shows it;
 * the page reloads only when the published HTML no longer names the build it
 * runs, and at most once a minute, so a broken deploy never reload-loops.
 */
const stalePreloadRecovery = (): Plugin => ({
  name: "adapttable-stale-preload-recovery",
  apply: "build",
  transformIndexHtml: () => [
    {
      tag: "script",
      children: [
        "(function () {",
        "  var key = 'adapttable-preload-reload';",
        "  var checking = false;",
        "  window.addEventListener('vite:preloadError', function () {",
        "    var entry = document.querySelector('script[type=\"module\"][src]');",
        "    if (checking || !entry) return;",
        "    var build = entry.getAttribute('src');",
        "    checking = true;",
        "    fetch(location.href, { cache: 'no-store' })",
        "      .then(function (response) {",
        "        return response.ok ? response.text() : null;",
        "      })",
        "      .then(",
        "        function (html) {",
        "          checking = false;",
        "          if (html === null || html.indexOf(build) !== -1) return;",
        "          try {",
        "            var last = Number(sessionStorage.getItem(key)) || 0;",
        "            if (Date.now() - last < 60000) return;",
        "            sessionStorage.setItem(key, String(Date.now()));",
        "          } catch (error) {",
        // Without storage there is no loop guard: the error stands.
        "            return;",
        "          }",
        "          location.reload();",
        "        },",
        "        function (error) {",
        "          checking = false;",
        "          console.warn('AdaptTable: could not check for a newer build', error);",
        "        }",
        "      );",
        "  });",
        "})();",
      ].join("\n"),
      injectTo: "head-prepend",
    },
  ],
});

/**
 * A real EventSource of patch ticks for the realtime page.
 *
 * The frames are just a clock — the demo's `parse` turns each tick into a
 * ranked budget patch so the row stays on page 1. The static site has no
 * server; the demo falls back to a scripted source with the same frames.
 */
const PATCH_STREAM_PATH = "/__adapttable/patches";
const PATCH_STREAM_INTERVAL_MS = 1200;

const patchStream = (): Plugin => ({
  name: "adapttable-patch-stream",
  configureServer(server) {
    server.middlewares.use(PATCH_STREAM_PATH, (req, res) => {
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      });
      const tick = () => {
        try {
          if (res.writableEnded || res.destroyed) {
            clearInterval(id);
            return;
          }
          res.write("data: tick\n\n");
        } catch {
          clearInterval(id);
        }
      };
      const id = setInterval(tick, PATCH_STREAM_INTERVAL_MS);
      const stop = () => clearInterval(id);
      req.on("close", stop);
      res.on("close", stop);
      res.on("error", stop);
      tick();
    });
  },
});

// Resolve each @adapttable/* package to its TypeScript source so the showcase
// always reflects the current library (and hot-reloads). The adapters are still
// the REAL ones — each section mounts a genuine kit component, never a mock.
const pkg = (rel: string, entry = "index", ext = "ts") =>
  `${packageDir(rel)}/src/${entry}.${ext}`;

const page = (rel: string) => fileURLToPath(new URL(rel, import.meta.url));

/** Serve the exact installed Taiga icon SVGs in both development and builds. */
function taigaAssets(): Plugin {
  const directory = join(
    dirname(installedPackage("@taiga-ui/icons", page("."))),
    "src"
  );
  const files = new Map(
    readdirSync(directory, { recursive: true })
      .filter(
        (name): name is string =>
          typeof name === "string" && name.endsWith(".svg")
      )
      .map((name) => [
        `assets/taiga-ui/icons/${name.split(sep).join("/")}`,
        join(directory, name),
      ])
  );
  return {
    name: "adapttable-taiga-assets",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const key = request.url?.split("?")[0]?.replace(/^\//, "");
        const file = key ? files.get(key) : undefined;
        if (!file) return next();
        response.setHeader("Content-Type", "image/svg+xml");
        response.end(readFileSync(file));
      });
    },
    generateBundle() {
      for (const [fileName, file] of files) {
        this.emitFile({ type: "asset", fileName, source: readFileSync(file) });
      }
    },
  };
}

/** Every workspace package's folder, by the name it is published under. */
const PACKAGE_DIRS = new Map(
  listPackages().map(({ dir }) => [
    (
      JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as {
        name: string;
      }
    ).name,
    dir,
  ])
);

/**
 * The source file of one entry point: a React package's `src/<entry>.tsx` or
 * `src/<entry>.ts`, or an Angular package's secondary entry `<entry>/index.ts`.
 */
const entrySource = (dir: string, entry: string): string | null =>
  [
    `${dir}/src/${entry}.tsx`,
    `${dir}/src/${entry}.ts`,
    `${dir}/${entry}/index.ts`,
  ].find((file) => existsSync(file)) ?? null;

/**
 * Resolve every `@adapttable/<pkg>/<feature>` subpath to its TypeScript source.
 *
 * The showcase runs against source so it always reflects the library, and each
 * kit now publishes one entry point per feature — which is exactly what the
 * demo imports to arm them. Listing those by hand meant a new import silently
 * resolved to `.../src/index.ts/<feature>` and broke the page, so the mapping
 * is derived from the packages' own names: `enforce: "pre"` puts it ahead of
 * the bare-package aliases that would otherwise swallow the subpath.
 */
function adapttableSubpaths(): Plugin {
  return {
    name: "adapttable-source-subpaths",
    enforce: "pre",
    resolveId(id) {
      const match =
        /^(@adapttable\/[a-z0-9-]+)\/([a-z0-9-]+(?:\/[a-z0-9-]+)*)$/.exec(id);
      const dir = match ? PACKAGE_DIRS.get(match[1] ?? "") : undefined;
      if (!match || dir === undefined) return null;
      return (
        entrySource(dir, match[2] ?? "") ?? declaredEntrySource(id) ?? null
      );
    },
  };
}

/** A stylesheet the dev server can serve empty: its rules come with the source. */
const EMPTY_STYLESHEET = "\0adapttable-empty-stylesheet.css";

/**
 * A kit stylesheet that only its build produces, served empty by the dev server.
 *
 * Vue single-file components inject their own styles in development, so a
 * kit's built `styles.css` adds nothing there. Before that kit is built the
 * file does not exist; resolving it to an empty sheet keeps the dev server's
 * dependency scan, and the pre-bundling that follows it, working.
 */
function unbuiltKitStylesheets(): Plugin {
  return {
    name: "adapttable-unbuilt-kit-stylesheets",
    apply: "serve",
    enforce: "pre",
    resolveId(id) {
      const match = /^(@adapttable\/[a-z0-9-]+)\/([a-z0-9-]+\.css)$/.exec(id);
      const dir = match ? PACKAGE_DIRS.get(match[1] ?? "") : undefined;
      if (!match || dir === undefined) return null;
      const exportsMap = (
        JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as {
          exports?: Record<string, unknown>;
        }
      ).exports;
      const target = exportsMap?.[`./${match[2]}`];
      if (typeof target !== "string" || existsSync(join(dir, target))) {
        return null;
      }
      return EMPTY_STYLESHEET;
    },
    load(id) {
      return id === EMPTY_STYLESHEET ? "" : null;
    },
  };
}

/**
 * A source folder as the prefix of the module ids Vite hands to plugins.
 *
 * Vite normalizes every id to forward slashes, Windows included, so a prefix
 * built with the platform separator never matches there: Angular source then
 * skips Analog's compiler and reaches the browser as raw TypeScript.
 */
const sourceDir = (dir: string): string =>
  `${normalizePath(dir).replace(/\/$/, "")}/`;

/** Where the Angular pages and the Angular packages they compile live. */
const ANGULAR_SOURCES = [
  fileURLToPath(new URL("./src/angular/", import.meta.url)),
  packageDir("angular"),
  packageDir("ai-angular"),
  packageDir("adapter-angular-unstyled"),
  packageDir("adapter-ng-zorro"),
  packageDir("adapter-material"),
  packageDir("adapter-ng-bootstrap"),
  packageDir("adapter-spartan"),
  packageDir("adapter-taiga-ui"),
  packageDir("adapter-angular-cdk"),
  packageDir("adapter-ngx-bootstrap"),
  packageDir("adapter-angular-aria"),
].map(sourceDir);

/** Vue owns its SFCs and source modules, never React's transform. */
const VUE_SOURCES = [
  fileURLToPath(new URL("./src/vue/", import.meta.url)),
  packageDir("vue"),
  packageDir("adapter-vue-unstyled"),
  packageDir("ai-vue"),
  packageDir("adapter-ant-design-vue"),
  packageDir("adapter-element-plus"),
  packageDir("adapter-vuetify"),
  packageDir("adapter-naive-ui"),
  packageDir("adapter-reka-ui"),
  packageDir("adapter-vue-headless-ui"),
  packageDir("adapter-shadcn-vue"),
  packageDir("adapter-nuxt-ui"),
  packageDir("adapter-quasar"),
  packageDir("adapter-vue-ark-ui"),
  packageDir("adapter-bootstrap-vue-next"),
  packageDir("adapter-vuestic-ui"),
].map(sourceDir);

/**
 * The React packages, which publish through the React Compiler: the demo runs
 * their source through it too, so it renders as the packages do.
 */
const REACT_PACKAGE_SOURCES = listPackages()
  .filter(({ group }) => group === "react")
  .map(({ dir }) => sourceDir(dir));

/** Whether a module is source of a package that ships compiled for React. */
const isReactPackageSource = (id: string | undefined): boolean =>
  id !== undefined && REACT_PACKAGE_SOURCES.some((dir) => id.startsWith(dir));

/** Whether a module is Angular source the Angular compiler owns. */
const isAngularSource = (id: string): boolean =>
  ANGULAR_SOURCES.some((dir) => id.startsWith(dir));

const vuePlugin = vue({ template: { transformAssetUrls } });

/** Vue's internal TS transform inherits OXC options outside Vite's refresh filter. */
const vueTransformOptions = (): Plugin => ({
  name: "adapttable-vue-transform-options",
  configureServer(server) {
    const api = vuePlugin.api;
    if (!api) throw new Error("Vue compiler options are unavailable");
    const oxc = server.config.oxc;
    if (!oxc) return;
    const jsx = oxc.jsx;
    api.options = {
      ...api.options,
      devServer: {
        ...server,
        config: {
          ...server.config,
          oxc: {
            ...oxc,
            jsx: typeof jsx === "object" ? { ...jsx, refresh: false } : jsx,
          },
        },
      },
    };
  },
});

export default defineConfig({
  base: "./",
  plugins: [
    adapttableSubpaths(),
    unbuiltKitStylesheets(),
    // The Angular pages and the Angular packages compile with Angular's own
    // compiler, from source like every other package here; React's plugin
    // and Vue compile their own source separately.
    angular({
      tsconfig: page("./src/angular/tsconfig.json"),
      transformFilter: (_code, id) => isAngularSource(id),
    }),
    vuePlugin,
    vueTransformOptions(),
    ui({
      router: false,
      colorMode: false,
      prose: true,
      autoImport: false,
      components: false,
      dts: false,
    }),
    quasar(),
    react({
      exclude: [...ANGULAR_SOURCES, ...VUE_SOURCES].map((dir) => `${dir}**`),
    }),
    babel({
      include: [isReactPackageSource],
      presets: [reactCompilerPreset({ target: "18" })],
    }),
    // Nuxt UI installs the shared Tailwind Vite integration once.
    taigaAssets(),
    siteNotices({
      extraPackages: [
        { name: "@taiga-ui/icons" },
        { name: "@taiga-ui/styles" },
        { name: "@taiga-ui/design-tokens" },
        { name: "bootstrap" },
      ],
    }),
    stalePreloadRecovery(),
    siteAnalytics(),
    patchStream(),
  ],
  // Multi-page app: each demo page is its own static HTML entry, linked
  // with plain anchors — no client router, no 404 fallback tricks.
  build: {
    rollupOptions: {
      // Generated from `pages.mjs`, the manifest the docs sitemap and the
      // composed-site check read too. A page is registered once, there.
      input: Object.fromEntries(
        SHOWCASE_PAGES.map(({ key, html }) => [key, page(html)])
      ),
      // Vite 8/Rolldown: keep @mui and @emotion in their own chunk so
      // createBreakpoints cannot run before sortBreakpointsValues is
      // assigned. The previous cycle (`material-*.js` importing from
      // PageShell) threw `_t is not a function` on every production MUI
      // mount (`/?kit=mui`, Feature Lab → MUI).
      output: {
        codeSplitting: {
          groups: [
            {
              name: "mui",
              test: /[\\/]node_modules[\\/](@mui|@emotion)[\\/]/,
              priority: 20,
            },
          ],
        },
      },
    },
  },
  resolve: {
    // Bare package names only, matched EXACTLY: a prefix alias would swallow
    // `@adapttable/mui/cell-navigation` and resolve `.../src/index.ts/…`.
    // Every subpath is resolved by `adapttableSubpaths` above, which derives
    // the file rather than listing 100-odd entries that go stale one import
    // at a time.
    alias: [
      ...[
        "ant-design-vue",
        "element-plus",
        "vuetify",
        "naive-ui",
        "reka-ui",
        "shadcn-vue",
        "nuxt-ui",
        "quasar",
        "bootstrap-vue-next",
        "vuestic-ui",
      ].map((kit) => ({
        find: new RegExp(`^@adapttable/${kit}$`),
        replacement: pkg(`adapter-${kit}`),
      })),
      {
        find: "@adapttable/shadcn-vue/styles.css",
        replacement: `${packageDir("adapter-shadcn-vue")}/src/styles.css`,
      },
      {
        find: "@adapttable/quasar/styles.css",
        replacement: `${packageDir("adapter-quasar")}/src/styles.css`,
      },
      { find: /^@adapttable\/core$/, replacement: pkg("core") },
      { find: /^@adapttable\/react$/, replacement: pkg("react") },
      { find: /^@adapttable\/vue$/, replacement: pkg("vue") },
      {
        find: /^@adapttable\/vue-headless-ui$/,
        replacement: pkg("adapter-vue-headless-ui"),
      },
      {
        find: /^@adapttable\/vue-ark-ui$/,
        replacement: pkg("adapter-vue-ark-ui"),
      },
      {
        find: /^@adapttable\/vue-unstyled$/,
        replacement: pkg("adapter-vue-unstyled"),
      },
      { find: /^@adapttable\/ai$/, replacement: pkg("ai") },
      { find: /^@adapttable\/ai-react$/, replacement: pkg("ai-react") },
      { find: /^@adapttable\/ai-vue$/, replacement: pkg("ai-vue") },
      { find: /^@adapttable\/ai-angular$/, replacement: pkg("ai-angular") },
      { find: /^@adapttable\/i18n$/, replacement: pkg("i18n") },
      { find: /^@adapttable\/mantine$/, replacement: pkg("adapter-mantine") },
      { find: /^@adapttable\/mui$/, replacement: pkg("adapter-mui") },
      { find: /^@adapttable\/chakra$/, replacement: pkg("adapter-chakra") },
      { find: /^@adapttable\/unstyled$/, replacement: pkg("adapter-unstyled") },
      { find: /^@adapttable\/shadcn$/, replacement: pkg("adapter-shadcn") },
      { find: /^@adapttable\/antd$/, replacement: pkg("adapter-antd") },
      { find: /^@adapttable\/radix$/, replacement: pkg("adapter-radix") },
      { find: /^@adapttable\/base-ui$/, replacement: pkg("adapter-base-ui") },
      {
        find: /^@adapttable\/angular-material$/,
        replacement: pkg("adapter-material"),
      },
      {
        find: "@adapttable/angular-material/styles.css",
        replacement: `${packageDir("adapter-material")}/styles.css`,
      },
      {
        find: /^@adapttable\/ng-bootstrap$/,
        replacement: pkg("adapter-ng-bootstrap"),
      },
      {
        find: "@adapttable/ng-bootstrap/styles.css",
        replacement: `${packageDir("adapter-ng-bootstrap")}/styles.css`,
      },
      { find: /^@adapttable\/spartan$/, replacement: pkg("adapter-spartan") },
      {
        find: "@adapttable/spartan/styles.css",
        replacement: `${packageDir("adapter-spartan")}/styles.css`,
      },
      { find: /^@adapttable\/taiga-ui$/, replacement: pkg("adapter-taiga-ui") },
      {
        find: /^@adapttable\/angular-aria$/,
        replacement: pkg("adapter-angular-aria"),
      },
      {
        find: "@adapttable/angular-aria/styles.css",
        replacement: `${packageDir("adapter-angular-aria")}/styles.css`,
      },
      {
        find: /^@adapttable\/ngx-bootstrap$/,
        replacement: pkg("adapter-ngx-bootstrap"),
      },
      {
        find: "@adapttable/ngx-bootstrap/styles.css",
        replacement: `${packageDir("adapter-ngx-bootstrap")}/styles.css`,
      },
      {
        find: /^@adapttable\/angular-cdk$/,
        replacement: pkg("adapter-angular-cdk"),
      },
      {
        find: "@adapttable/angular-cdk/styles.css",
        replacement: `${packageDir("adapter-angular-cdk")}/styles.css`,
      },
      { find: /^@adapttable\/angular$/, replacement: pkg("angular") },
      {
        find: /^@adapttable\/ng-zorro$/,
        replacement: pkg("adapter-ng-zorro"),
      },
      {
        find: /^@adapttable\/angular-unstyled$/,
        replacement: pkg("adapter-angular-unstyled"),
      },
    ],
    // Nuxt UI’s Vue plugin rewrites components from its own physical runtime.
    // Share that application instance across pnpm peer contexts.
    dedupe: [
      "vue",
      "@nuxt/ui",
      // Nuxt UI imports both reka-ui and reka-ui/namespaced. They must share
      // one overlay/focus stack even when other kits resolve a newer version.
      "reka-ui",
      "react",
      "react-dom",
      "@mui/material",
      "@mui/system",
      "@emotion/react",
      "@emotion/styled",
    ],
  },
});
