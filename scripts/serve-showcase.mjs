#!/usr/bin/env node
/**
 * Serve the built showcase or Astro docs for the end-to-end suite.
 *
 * The suite used to drive the Vite dev server, which compiles each route the
 * first time a spec asks for it. Under parallel load that first compile can
 * outlast a navigation timeout, and it did — five full runs failed on five
 * DIFFERENT specs, each of which passed immediately on its own. That is
 * contention, not a flaky test, and no timeout is the right size for it.
 *
 * A production build has no first-compile: every route is already on disk, so a
 * navigation costs a file read whatever else the machine is doing. The suite
 * keeps its worker count and its timeouts; the thing that was slow is gone.
 *
 * Two things the dev server provided have to survive the move:
 *
 * 1. **The patch stream.** `/__adapttable/patches` is Vite middleware in dev,
 *    and the realtime specs assert the feed reaches `data-stream-status="open"`
 *    — a real EventSource, not the scripted fallback. It is reimplemented here
 *    with the same frames and the same interval.
 * 2. **Current library source.** The showcase aliases `@adapttable/*` to
 *    package source, and `vite build` follows those aliases, so the built site
 *    is the current library rather than a stale package build.
 *
 *   node scripts/serve-showcase.mjs [--port 4321]
 *   node scripts/serve-showcase.mjs --docs --port 4323
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  requireVueBrowserArtifact,
  VUE_BROWSER_DIST,
  VUE_BROWSER_ROUTE,
} from "./build-vue-browser-consumer.mjs";
import {
  CONTENT_TYPES,
  fileWithin,
  isClientAbort,
  requestPath,
  sendFile,
  sendNotFound,
} from "./static-files.mjs";
import { createWebFonts, FONTS_PATH } from "./web-fonts.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = process.argv.includes("--docs");
const APP = DOCS ? "docs" : "showcase";
const DIST = join(ROOT, "apps", APP, "dist");

const portArg = process.argv.indexOf("--port");
const PORT = Number(
  portArg === -1 ? (process.env.PORT ?? 4321) : process.argv[portArg + 1]
);

/** Same path, frames and cadence as the dev-server middleware. */
const PATCH_STREAM_PATH = "/__adapttable/patches";
const PATCH_STREAM_INTERVAL_MS = 1200;

/**
 * Build the showcase unless the caller says it is already current.
 *
 * Turbo owns the caching, so an unchanged tree is a cache hit rather than a
 * rebuild — "build once" without this script keeping its own staleness notes.
 *
 * The build keeps its analytics tags. They carry a host guard that injects
 * nothing off the real site, and `e2e/analytics.spec.ts` is what proves a
 * localhost run makes no tracker request — a guard nothing exercises is a
 * guard that quietly stops working.
 */
function build() {
  if (process.env[DOCS ? "DOCS_SKIP_BUILD" : "SHOWCASE_SKIP_BUILD"] === "1")
    return;
  // Resolved from the installed package and run with this interpreter, so
  // neither the binary nor the runtime is taken from PATH.
  const require = createRequire(import.meta.url);
  const turbo = join(
    dirname(require.resolve("turbo/package.json")),
    "bin",
    "turbo"
  );
  const result = spawnSync(
    process.execPath,
    [
      turbo,
      "run",
      "build",
      `--filter=@adapttable/${APP}`,
      // Canonical docs live outside the Astro package, beyond its default
      // Turbo inputs. Force a fresh local build; CI restores one exact-head
      // artifact and sets DOCS_SKIP_BUILD, so shards never rebuild it.
      ...(DOCS ? ["--force"] : []),
    ],
    {
      cwd: ROOT,
      stdio: "inherit",
    }
  );
  if (result.status !== 0) {
    console.error(`${APP} build failed`);
    process.exit(result.status ?? 1);
  }
  if (!DOCS) {
    const consumer = spawnSync(
      process.execPath,
      [join(ROOT, "scripts/build-vue-browser-consumer.mjs")],
      { cwd: ROOT, stdio: "inherit" }
    );
    if (consumer.status !== 0) process.exit(consumer.status ?? 1);
  }
}

/** Resolve one URL path to a file inside `dist`, or null. */
function fileFor(urlPath) {
  let decoded = requestPath(urlPath);
  if (decoded === null) return null;
  // This test-only route is a separate packed artifact. It is never copied
  // into public showcase dist, and cannot fall through to source fixtures.
  let directory = DIST;
  if (!DOCS && decoded.startsWith(VUE_BROWSER_ROUTE)) {
    directory = join(ROOT, VUE_BROWSER_DIST);
    decoded = decoded.slice(VUE_BROWSER_ROUTE.length);
  }
  return fileWithin(directory, decoded);
}

function patchStream(req, res) {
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
    } catch (err) {
      if (!isClientAbort(err)) throw err;
      clearInterval(id);
    }
  };
  const id = setInterval(tick, PATCH_STREAM_INTERVAL_MS);
  const stop = () => clearInterval(id);
  req.on("close", stop);
  res.on("close", stop);
  res.on("error", (err) => {
    if (!isClientAbort(err)) throw err;
    stop();
  });
  tick();
}

build();
if (!DOCS) requireVueBrowserArtifact(ROOT);

if (!existsSync(DIST)) {
  console.error(`no build at ${DIST}`);
  process.exit(1);
}

process.on("uncaughtException", (err) => {
  if (isClientAbort(err)) return;
  console.error(err);
  process.exit(1);
});

const webFonts = createWebFonts();

/** Answer with text or bytes held in memory, never cached. */
function sendBody(res, type, body) {
  res.on("error", (err) => {
    if (!isClientAbort(err)) throw err;
  });
  res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(body);
}

/** Answer with a page or stylesheet whose fonts come from this server. */
async function sendWithFonts(res, file, type) {
  sendBody(res, type, await webFonts.localize(await readFile(file, "utf8")));
}

async function sendFont(res, path) {
  const font = await webFonts.read(path);
  if (font) sendBody(res, font.type, font.body);
  else sendNotFound(res);
}

/** A request that failed ends its own response and reports the error. */
function reportFailure(req, res) {
  return (error) => {
    console.error("%s failed", req.url, error);
    res.destroy();
  };
}

const server = createServer((req, res) => {
  const url = req.url ?? "/";
  if (!DOCS && url.split("?")[0] === PATCH_STREAM_PATH) {
    patchStream(req, res);
    return;
  }

  const path = requestPath(url);
  if (path?.startsWith(FONTS_PATH)) {
    sendFont(res, path).catch(reportFailure(req, res));
    return;
  }

  const file = fileFor(url);
  if (!file) {
    sendNotFound(res);
    return;
  }
  const extension = extname(file);
  if (extension === ".html" || extension === ".css") {
    sendWithFonts(res, file, CONTENT_TYPES.get(extension)).catch(
      reportFailure(req, res)
    );
    return;
  }
  // The suite must see the build it just made, never a cached earlier one,
  // and Playwright aborts in-flight navigations under parallel load:
  // `sendFile` answers uncached and survives the abort.
  sendFile(res, file);
});
server.listen(PORT, () => {
  const address = server.address();
  const actualPort =
    address && typeof address === "object" ? address.port : PORT;
  console.log(`${APP} served from ${DIST} on http://localhost:${actualPort}`);
});
