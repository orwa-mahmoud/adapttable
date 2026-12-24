/**
 * The size ceiling of every packed consumer the bundle budget measures.
 *
 * `bundle-ceilings.json` is the one place a ceiling is written, by case ID, in
 * KiB of gzip: `initial` holds the first load, `total` adds everything behind
 * a dynamic import, `app` holds the first load of a complete application, its
 * framework and UI library included, and `esbuild` holds the first two of the
 * second bundler. Each ceiling is the measured size plus a small headroom, so
 * a cut stays cut. `node scripts/bundle-budget.mjs
 * --update` rewrites the ceilings of the cases it measured.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const CEILINGS_FILE = fileURLToPath(
  new URL("bundle-ceilings.json", import.meta.url)
);

const KIB = 1024;

/** What a case may grow before the budget fails: 3%, and never under 0.1 KiB. */
const HEADROOM = 0.03;
const SMALLEST_HEADROOM_KB = 0.1;

export function readCeilings(file = CEILINGS_FILE) {
  return JSON.parse(readFileSync(file, "utf8"));
}

/** The ceiling a measured size is held to: its headroom added, one decimal. */
export function ceilingOf(gzipBytes, capKB = Infinity) {
  const measured = gzipBytes / KIB;
  const headroom = Math.max(measured * HEADROOM, SMALLEST_HEADROOM_KB);
  const ceiling = Math.ceil((measured + headroom) * 10) / 10;
  return Math.max(Math.min(ceiling, capKB), Math.ceil(measured * 10) / 10);
}

/** The ceilings one measured row is held to from now on. */
export function rowCeilings(row, capKB) {
  return {
    initial: ceilingOf(row.initial.gzipBytes, capKB),
    total: ceilingOf(row.total.gzipBytes),
    ...(row.application && { app: ceilingOf(row.application.gzipBytes) }),
    ...(row.esbuild && {
      esbuild: {
        initial: ceilingOf(row.esbuild.initialGzip),
        total: ceilingOf(row.esbuild.totalGzip),
      },
    }),
  };
}

/** `fixtures` with the ceilings written for each case ID. */
export function withCeilings(fixtures, ceilings = readCeilings()) {
  return fixtures.map((fixture) => {
    const ceiling = ceilings[fixture.id];
    // A case nobody has measured yet has no ceiling. `fixtureCeilings` names
    // it when a run checks it; `--update` writes its first one.
    if (!ceiling) return fixture;
    return {
      ...fixture,
      initialKB: ceiling.initial,
      totalKB: ceiling.total,
      ...(ceiling.app && { appKB: ceiling.app }),
      ...(ceiling.esbuild && {
        esbuildKB: {
          initialKB: ceiling.esbuild.initial,
          totalKB: ceiling.esbuild.total,
        },
      }),
    };
  });
}

/**
 * Write the measured cases' ceilings, keep the others, and drop a case the
 * budget no longer has. The order follows the fixtures.
 */
export function writeCeilings(measured, caseIds, file = CEILINGS_FILE) {
  const previous = readCeilings(file);
  const next = Object.fromEntries(
    caseIds
      .map((id) => [id, measured.get(id) ?? previous[id]])
      .filter(([, ceiling]) => ceiling)
  );
  writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`);
}
