#!/usr/bin/env node
/**
 * Packed-consumer harness (blocking): test the TARBALLS users install, not
 * the workspace source.
 *
 * Packs every publishable package with `pnpm pack` (which rewrites
 * `workspace:` ranges — npm's pack does not), then proves, from tarballs
 * only:
 *
 *   1. ESM import + the `@adapttable/core/adapter` subpath   (node, npm install)
 *   2. CommonJS require of the same three entrypoints         (node)
 *   3. Types under moduleResolution node16 / nodenext / bundler (tsc ×3)
 *   4. The beginner, v2-props, senior, customization and headless layers
 *   5. Every type a subpath hands back is nameable from that subpath
 *   6. Every compatibility alias is still a value at runtime
 *   7. The same install resolves under pnpm as well as npm
 *   8. Adapter CSS ships and is non-empty (base-ui styles.css)
 *   9. `@adapttable/server` parses a query in a backend with NO React
 *  10. A Vite production build of a real table                (vite build)
 *  11. A Next.js App Router build whose prerender renders rows (next build)
 *  12. Typed React, Angular and Vue examples compile against the packed
 *      declarations, with the compiler's types, instantiations, memory and
 *      check time recorded                                     (tsc, offline)
 *
 * Monorepo tests can never see these failures: they resolve source, not
 * `exports` maps, tarball file lists, or bundler resolution rules.
 *
 * Run via pnpm (`pnpm consumer:harness`) after a build; exits non-zero on
 * the first failing step. Packages must be built first (`pnpm build`).
 * `--case <id>` runs only the named cases — `resolution` (1–6, 8), `pnpm`
 * (7), `react-free` (9), `vite` (10), `next` (11), `typing` (12) — and
 * `--out <file>` writes the typing baseline as JSON.
 */
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { requestedCases, selectCases } from "./case-selection.mjs";
import { typingBaseline } from "./consumer-typing.mjs";
import {
  aliasRuntimeProbe,
  aliasTypeProbe,
  BEGINNER,
  CUSTOMIZATION,
  HEADLESS,
  movedAliases,
  removedFromCoreMainProbe,
  removedV2Props,
  SENIOR,
} from "./layer-fixtures.mjs";
import { listPackages, REPO_ROOT } from "./packages.mjs";
import { missingNames, NAMEABLE, NAMEABLE_PROBE } from "./packed-names.mjs";

// Absolute executable paths — never a bare name off a writable PATH. npm
// ships beside the running node; pnpm is the launcher that ran this script.
const NPM_BIN = join(
  dirname(process.execPath),
  process.platform === "win32" ? "npm.cmd" : "npm"
);
const PNPM_CLI = process.env.npm_execpath;

const bin = (dir, name) =>
  join(
    dir,
    "node_modules",
    ".bin",
    process.platform === "win32" ? `${name}.cmd` : name
  );

/** Pack the workspace package at `pkgDir` into `dest`, returning the tarball path. */
function packInto(pkgDir, dest) {
  const out = execFileSync(
    process.execPath,
    [PNPM_CLI, "pack", "--pack-destination", dest],
    { cwd: pkgDir, encoding: "utf8" }
  );
  const lines = out.trim().split("\n");
  return lines[lines.length - 1].trim();
}

const ROWS_TSX = `const ROWS = [
  { id: "1", name: "Harness Alpha" },
  { id: "2", name: "Harness Beta" },
];
const columns: ColumnDef<(typeof ROWS)[number]>[] = [{ key: "name", sortable: true }];`;

function run(cmd, args, cwd, label) {
  try {
    execFileSync(cmd, args, { cwd, stdio: "pipe" });
  } catch (error) {
    const out = [error.stdout, error.stderr, error.message]
      .map((part) => part?.toString().trim() ?? "")
      .filter(Boolean)
      .join("\n");
    console.error(`\n✗ ${label}\n${out.slice(-6000)}`);
    process.exit(1);
  }
}

/**
 * Every promised name arrives in the declaration a consumer installs.
 *
 * Read out of `node_modules`, not out of the workspace build: the tarball is
 * what `exports` maps and file lists are actually resolved against, and a name
 * can survive the build and still not ship.
 */
function checkPackedNames(resDir) {
  process.stdout.write("packed declarations name their own types … ");
  for (const [pkg, entry, names] of NAMEABLE) {
    const route =
      entry === "index" ? `@adapttable/${pkg}` : `@adapttable/${pkg}/${entry}`;
    const dtsPath = join(
      resDir,
      "node_modules",
      "@adapttable",
      pkg,
      "dist",
      `${entry}.d.ts`
    );
    if (!existsSync(dtsPath)) {
      console.error(`\n✗ the packed ${pkg} ships no dist/${entry}.d.ts`);
      process.exit(1);
    }
    const missing = missingNames(readFileSync(dtsPath, "utf8"), names);
    if (missing.length > 0) {
      console.error(
        `\n✗ ${route} hands back ${missing.join(", ")} but its packed declaration exports no such name — a consumer cannot write the type`
      );
      process.exit(1);
    }
  }
  console.log("ok");
}

const scratches = [];
function scratch(name) {
  const dir = mkdtempSync(join(tmpdir(), `consumer-${name}-`));
  scratches.push(dir);
  return dir;
}

/** Pack every publishable package once; the npm-installed cases share it. */
function packAll() {
  if (!PNPM_CLI || !PNPM_CLI.includes("pnpm")) {
    console.error(
      "Run this through pnpm (`pnpm consumer:harness`) — it needs pnpm's pack to rewrite workspace: ranges."
    );
    process.exit(1);
  }
  const packDir = scratch("packs");
  const tarballs = {};
  for (const { dir } of listPackages()) {
    const name = JSON.parse(
      readFileSync(join(dir, "package.json"), "utf8")
    ).name;
    process.stdout.write(`packing ${name} … `);
    tarballs[name] = packInto(dir, packDir);
    console.log("ok");
  }

  const REACT = { react: "^19.0.0", "react-dom": "^19.0.0" };
  const CORE = { "@adapttable/core": `file:${tarballs["@adapttable/core"]}` };
  const REACT_PKG = {
    "@adapttable/react": `file:${tarballs["@adapttable/react"]}`,
  };
  const UNSTYLED = {
    "@adapttable/unstyled": `file:${tarballs["@adapttable/unstyled"]}`,
  };
  const BASE_UI = {
    "@adapttable/base-ui": `file:${tarballs["@adapttable/base-ui"]}`,
  };
  const SERVER = {
    "@adapttable/server": `file:${tarballs["@adapttable/server"]}`,
  };
  // Only react and react-dom are peers, so the styled kit installs like any
  // other package — and its own props type has to arrive from its own entry.
  const SHADCN = {
    "@adapttable/shadcn": `file:${tarballs["@adapttable/shadcn"]}`,
  };

  // On a Version Packages PR the bumped versions exist only as tarballs —
  // the registry doesn't have them yet. Every scratch app therefore pins
  // ALL @adapttable transitives to the local packs: npm via "overrides",
  // pnpm via a pnpm-workspace.yaml (its overrides home since v10).
  const OVERRIDES = Object.fromEntries(
    Object.entries(tarballs).map(([name, file]) => [name, `file:${file}`])
  );
  // pnpm 10+ reads its settings from here rather than `.npmrc`, so a scratch
  // app that needs one states it in the same file as the overrides.
  const pnpmWorkspace = (settings = "") =>
    `packages: []\n${settings}overrides:\n${Object.entries(tarballs)
      .map(([name, file]) => `  "${name}": "file:${file}"`)
      .join("\n")}\n`;
  return {
    REACT,
    CORE,
    REACT_PKG,
    UNSTYLED,
    BASE_UI,
    SERVER,
    SHADCN,
    OVERRIDES,
    pnpmWorkspace,
  };
}

/** The resolution app's manifest; the pnpm case installs the same graph. */
function resolutionManifest(packs) {
  return JSON.stringify(
    {
      name: "consumer-resolution",
      version: "0.0.0",
      private: true,
      type: "module",
      dependencies: {
        ...packs.CORE,
        ...packs.REACT_PKG,
        ...packs.UNSTYLED,
        ...packs.BASE_UI,
        ...packs.SERVER,
        ...packs.SHADCN,
        ...packs.REACT,
      },
      overrides: packs.OVERRIDES,
      devDependencies: {
        typescript: "^6.0.0",
        "@types/react": "^19.0.0",
      },
    },
    null,
    2
  );
}

const ESM_PROBE = `import { DataTable } from "@adapttable/unstyled";
import { tableQueryKey } from "@adapttable/core";
import { createTableEngine } from "@adapttable/core/engine";
import { useQuerySource } from "@adapttable/react";
import { useDataTableShell } from "@adapttable/react/adapter";
import { pivot } from "@adapttable/core/pivot";
import { parseTableQuery } from "@adapttable/server";
if (typeof DataTable !== "function" && typeof DataTable !== "object")
  throw new Error("unstyled DataTable missing from ESM entry");
if (typeof createTableEngine !== "function")
  throw new Error("core createTableEngine missing from ESM entry");
if (typeof useQuerySource !== "function")
  throw new Error("react useQuerySource missing from ESM entry");
if (typeof useDataTableShell !== "function")
  throw new Error("react/adapter useDataTableShell missing from ESM entry");
if (typeof pivot !== "function")
  throw new Error("core/pivot missing from ESM entry");
if (typeof parseTableQuery !== "function")
  throw new Error("server parseTableQuery missing from ESM entry");
// Neither TanStack Query nor SWR is installed in this consumer. The cache
// helpers still work, which is the whole types-only-peer promise: importing
// them must not drag either library in.
if (tableQueryKey({ page: 1, limit: 25 })[0] !== "adapttable")
  throw new Error("tableQueryKey did not build a key without a query library");
console.log("esm ok");
`;

// ── 1–6, 8. Resolution scratch: ESM, CJS, tsc ×3, layers, names, aliases,
//            CSS ──────────────────────────────────────────────────────────
function resolutionCase(packs) {
  const resDir = scratch("resolution");
  writeFileSync(join(resDir, "package.json"), resolutionManifest(packs));
  writeFileSync(join(resDir, "esm.mjs"), ESM_PROBE);
  writeFileSync(
    join(resDir, "cjs.cjs"),
    `const { DataTable } = require("@adapttable/unstyled");
const { tableQueryKey } = require("@adapttable/core");
const { createTableEngine } = require("@adapttable/core/engine");
const { useQuerySource } = require("@adapttable/react");
const { useDataTableShell } = require("@adapttable/react/adapter");
const { pivot } = require("@adapttable/core/pivot");
const { parseTableQuery } = require("@adapttable/server");
if (!DataTable) throw new Error("unstyled DataTable missing from CJS entry");
if (typeof createTableEngine !== "function")
  throw new Error("core createTableEngine missing from CJS entry");
if (typeof useQuerySource !== "function")
  throw new Error("react useQuerySource missing from CJS entry");
if (typeof useDataTableShell !== "function")
  throw new Error("react/adapter useDataTableShell missing from CJS entry");
if (typeof pivot !== "function")
  throw new Error("core/pivot missing from CJS entry");
if (typeof parseTableQuery !== "function")
  throw new Error("server parseTableQuery missing from CJS entry");
if (typeof tableQueryKey !== "function")
  throw new Error("core tableQueryKey missing from CJS entry");
console.log("cjs ok");
`
  );
  writeFileSync(
    join(resDir, "probe.ts"),
    `import type { TableSource } from "@adapttable/core";
import type { ColumnDef } from "@adapttable/react";
import { createTableEngine } from "@adapttable/core/engine";
import { useQuerySource } from "@adapttable/react";
import { useDataTableShell } from "@adapttable/react/adapter";
import { DataTable } from "@adapttable/unstyled";

export const surface = { createTableEngine, useQuerySource, useDataTableShell, DataTable };
export type Probe<T> = { columns: ColumnDef<T>[]; source?: TableSource<T> };
`
  );
  writeFileSync(join(resDir, "nameable.ts"), NAMEABLE_PROBE);
  // The three product layers, compiled against the tarballs beside the probes.
  const manifest = JSON.parse(
    readFileSync(
      join(REPO_ROOT, "scripts", "feature-classification.json"),
      "utf8"
    )
  );
  const aliases = movedAliases(manifest);
  for (const [name, source] of [
    ["beginner.tsx", BEGINNER],
    ["removed-v2-props.tsx", removedV2Props(manifest)],
    ["senior.tsx", SENIOR],
    ["customization.tsx", CUSTOMIZATION],
    ["headless.tsx", HEADLESS],
    ["aliases.ts", aliasTypeProbe(aliases)],
    ["removed-core-main.ts", removedFromCoreMainProbe()],
  ]) {
    writeFileSync(join(resDir, name), source);
  }
  writeFileSync(join(resDir, "aliases.mjs"), aliasRuntimeProbe(aliases.values));
  for (const resolution of ["node16", "nodenext", "bundler"]) {
    writeFileSync(
      join(resDir, `tsconfig.${resolution}.json`),
      JSON.stringify(
        {
          compilerOptions: {
            moduleResolution: resolution,
            module: resolution === "bundler" ? "ESNext" : resolution,
            target: "ES2022",
            lib: ["ES2022", "DOM"],
            jsx: "react-jsx",
            strict: true,
            skipLibCheck: true,
            noEmit: true,
          },
          include: [
            "probe.ts",
            "nameable.ts",
            "aliases.ts",
            "removed-core-main.ts",
            "beginner.tsx",
            "removed-v2-props.tsx",
            "senior.tsx",
            "customization.tsx",
            "headless.tsx",
          ],
        },
        null,
        2
      )
    );
  }

  process.stdout.write("npm install (resolution scratch) … ");
  run(NPM_BIN, ["install", "--no-audit", "--no-fund"], resDir, "npm install");
  console.log("ok");

  process.stdout.write("ESM import + react/adapter subpath … ");
  run(process.execPath, ["esm.mjs"], resDir, "ESM import");
  console.log("ok");

  process.stdout.write("CommonJS require … ");
  run(process.execPath, ["cjs.cjs"], resDir, "CJS require");
  console.log("ok");

  for (const resolution of ["node16", "nodenext", "bundler"]) {
    process.stdout.write(`tsc moduleResolution=${resolution} … `);
    run(
      bin(resDir, "tsc"),
      ["-p", `tsconfig.${resolution}.json`],
      resDir,
      `tsc ${resolution}`
    );
    console.log("ok");
  }

  checkPackedNames(resDir);

  process.stdout.write("moved aliases are values on react/adapter … ");
  run(process.execPath, ["aliases.mjs"], resDir, "compatibility aliases");
  console.log("ok");

  process.stdout.write("adapter CSS ships (base-ui styles.css) … ");
  const cssPath = join(
    resDir,
    "node_modules",
    "@adapttable",
    "base-ui",
    "src",
    "styles.css"
  );
  if (statSync(cssPath).size === 0) {
    console.error("\n✗ base-ui styles.css is empty in the packed tarball");
    process.exit(1);
  }
  console.log("ok");
}

// ── 7. Same dependency graph must also resolve under pnpm — its stricter
//       linker surfaces peer/exports mistakes npm's flat tree hides.
function pnpmCase(packs) {
  const pnpmDir = scratch("pnpm");
  writeFileSync(join(pnpmDir, "package.json"), resolutionManifest(packs));
  writeFileSync(join(pnpmDir, "pnpm-workspace.yaml"), packs.pnpmWorkspace());
  writeFileSync(join(pnpmDir, "esm.mjs"), ESM_PROBE);
  process.stdout.write("pnpm install + ESM import … ");
  run(
    process.execPath,
    [PNPM_CLI, "install", "--no-frozen-lockfile"],
    pnpmDir,
    "pnpm install"
  );
  run(process.execPath, ["esm.mjs"], pnpmDir, "ESM import under pnpm");
  console.log("ok");
}

// ── 9. A backend with no React at all ─────────────────────────────────
//
// Every scratch app above has React, because every one of them renders a
// table. `@adapttable/server` renders nothing: it reads a query string inside
// a route handler, and the Express or Fastify service that installs it may
// have no React in the project and no intention of adding any. So this app
// installs the server tarball on its own and runs a real parse.
//
// `autoInstallPeers: false` is the point. npm and pnpm both install a missing
// peer for you, which is exactly what hid this: `@adapttable/core` declares
// React as a non-optional peer, so the package manager quietly puts React on
// disk and the import resolves — in the harness. Turning that off is what
// makes the scratch app the backend it claims to be, and what lets this step
// see an `ERR_MODULE_NOT_FOUND` the day something in the server's graph
// reaches a hook again.
function reactFreeCase({ CORE, SERVER, pnpmWorkspace }) {
  const nodeDir = scratch("node");
  writeFileSync(
    join(nodeDir, "package.json"),
    JSON.stringify(
      {
        name: "consumer-node",
        version: "0.0.0",
        private: true,
        type: "module",
        dependencies: { ...CORE, ...SERVER },
      },
      null,
      2
    )
  );
  writeFileSync(
    join(nodeDir, "pnpm-workspace.yaml"),
    pnpmWorkspace("autoInstallPeers: false\nstrictPeerDependencies: false\n")
  );

  // One query carrying every part of the contract that needs decoding — the
  // sort chain, a column filter, the versioned filter tree, the pivot — plus
  // two things the schema does not allow, so the allowlist is exercised and
  // not merely imported.
  const PARSE_ASSERTIONS = `const params = new URLSearchParams({
  page: "3",
  limit: "10",
  q: "ada",
  sort: "team:desc,secret:asc",
  f_team: "ops",
  f_password: "x",
  ft: \`1.\${JSON.stringify({
    combinator: "and",
    conditions: [
      { key: "team", op: "eq", value: "ops" },
      { combinator: "or", conditions: [{ key: "amount", op: "gt", value: 5 }] },
    ],
  })}\`,
  pivot: "rows:team;cols:quarter;sum:amount",
});

const query = parseTableQuery(\`https://example.test/api?\${params}\`, {
  columns: ["team", "amount", "quarter"],
});

const wrong = [];
const check = (what, ok) => {
  if (!ok) wrong.push(what);
};
check("paging", query.page === 3 && query.limit === 10 && query.offset === 20);
check("search", query.search === "ada");
check(
  "sort chain",
  query.sort.length === 1 &&
    query.sort[0].key === "team" &&
    query.sort[0].dir === "desc"
);
check("column filter", query.filters.team === "ops");
check("filter tree", query.filterTree?.conditions.length === 2);
check(
  "pivot",
  query.pivot?.rows[0] === "team" &&
    query.pivot?.columns[0] === "quarter" &&
    query.pivot?.measures[0].agg === "sum"
);
// The allowlist is the reason the package exists: a column the schema never
// named must be reported, not passed through to a query.
check(
  "rejects an unknown filter column",
  query.rejected.some((r) => r.param === "f_password")
);
check(
  "rejects an unknown sort column",
  query.rejected.some((r) => r.param === "sort" && r.value === "secret")
);
if (wrong.length > 0)
  throw new Error(\`server parse wrong in a React-free app: \${wrong.join(", ")}\`);
`;
  writeFileSync(
    join(nodeDir, "parse.mjs"),
    `import { parseTableQuery } from "@adapttable/server";\n\n${PARSE_ASSERTIONS}console.log("react-free esm ok");\n`
  );
  writeFileSync(
    join(nodeDir, "parse.cjs"),
    `const { parseTableQuery } = require("@adapttable/server");\n\n${PARSE_ASSERTIONS}console.log("react-free cjs ok");\n`
  );

  process.stdout.write("pnpm install (server alone, no peers) … ");
  run(
    process.execPath,
    [PNPM_CLI, "install", "--no-frozen-lockfile"],
    nodeDir,
    "pnpm install (react-free)"
  );
  console.log("ok");

  process.stdout.write("no React on disk … ");
  const nodeModules = join(nodeDir, "node_modules");
  const reactCopies = [
    ...(existsSync(join(nodeModules, "react")) ? ["node_modules/react"] : []),
    // pnpm's real installs live in the store, and the link above is only made
    // for a direct dependency — a transitive React would show up here only.
    ...readdirSync(join(nodeModules, ".pnpm"))
      .filter((entry) => /^react@/.test(entry))
      .map((entry) => `node_modules/.pnpm/${entry}`),
  ];
  if (reactCopies.length > 0) {
    console.error(
      `\n✗ the React-free scratch app installed React anyway:\n  ` +
        reactCopies.join("\n  ") +
        `\n  A backend that installs @adapttable/server must not need it.`
    );
    process.exit(1);
  }
  console.log("ok");

  writeFileSync(
    join(nodeDir, "core-neutral.mjs"),
    `import { createTableEngine } from "@adapttable/core/engine";
import { parseFilterTree } from "@adapttable/core/query";
const engine = createTableEngine({
  data: [{ id: "1", name: "Ada" }],
  columns: [{ key: "name", header: "Name" }],
  rowKey: (row) => row.id,
});
engine.dispatch({ type: "setSearch", search: "Ada" });
if (engine.snapshot().search !== "Ada")
  throw new Error("neutral engine search failed");
if (typeof parseFilterTree !== "function")
  throw new Error("core/query missing in React-free app");
console.log("core-neutral ok");
`
  );

  process.stdout.write("core engine works without React (ESM) … ");
  run(
    process.execPath,
    ["core-neutral.mjs"],
    nodeDir,
    "react-free core engine"
  );
  console.log("ok");

  process.stdout.write("server parses a query without React (ESM) … ");
  run(process.execPath, ["parse.mjs"], nodeDir, "react-free ESM parse");
  console.log("ok");

  process.stdout.write("server parses a query without React (CJS) … ");
  run(process.execPath, ["parse.cjs"], nodeDir, "react-free CJS parse");
  console.log("ok");
}

// ── 10. Vite production build ─────────────────────────────────────────
function viteCase({ CORE, REACT_PKG, UNSTYLED, REACT, OVERRIDES }) {
  const viteDir = scratch("vite");
  mkdirSync(join(viteDir, "src"), { recursive: true });
  writeFileSync(
    join(viteDir, "package.json"),
    JSON.stringify(
      {
        name: "consumer-vite",
        version: "0.0.0",
        private: true,
        type: "module",
        dependencies: { ...CORE, ...REACT_PKG, ...UNSTYLED, ...REACT },
        overrides: OVERRIDES,
        devDependencies: {
          typescript: "^6.0.0",
          "@types/react": "^19.0.0",
          "@types/react-dom": "^19.0.0",
          "@vitejs/plugin-react": "^5.0.0",
          vite: "^7.0.0",
        },
      },
      null,
      2
    )
  );
  writeFileSync(
    join(viteDir, "vite.config.ts"),
    `import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
export default defineConfig({ plugins: [react()] });
`
  );
  writeFileSync(
    join(viteDir, "index.html"),
    `<!doctype html><html><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>`
  );
  writeFileSync(
    join(viteDir, "src", "main.tsx"),
    `import { createRoot } from "react-dom/client";
import { DataTable, type ColumnDef } from "@adapttable/unstyled";

${ROWS_TSX}

createRoot(document.getElementById("root")!).render(
  <DataTable data={ROWS} columns={columns} rowKey={(r) => r.id} />
);
`
  );
  process.stdout.write("vite: npm install … ");
  run(NPM_BIN, ["install", "--no-audit", "--no-fund"], viteDir, "vite install");
  console.log("ok");
  process.stdout.write("vite build … ");
  run(bin(viteDir, "vite"), ["build"], viteDir, "vite build");
  if (statSync(join(viteDir, "dist", "index.html")).size === 0) {
    console.error("\n✗ vite build produced an empty index.html");
    process.exit(1);
  }
  console.log("ok");
}

// ── 11. Next.js App Router build + prerender ──────────────────────────
function nextCase({ CORE, UNSTYLED, REACT, OVERRIDES }) {
  const nextDir = scratch("next");
  mkdirSync(join(nextDir, "app"), { recursive: true });
  writeFileSync(
    join(nextDir, "package.json"),
    JSON.stringify(
      {
        name: "consumer-next",
        version: "0.0.0",
        private: true,
        dependencies: { ...CORE, ...UNSTYLED, ...REACT, next: "latest" },
        overrides: OVERRIDES,
        devDependencies: {
          typescript: "^6.0.0",
          // Next's build-time TS check hard-requires @types/node alongside
          // the react types whenever a tsconfig is present.
          "@types/node": "^24.0.0",
          "@types/react": "^19.0.0",
          "@types/react-dom": "^19.0.0",
        },
      },
      null,
      2
    )
  );
  writeFileSync(
    join(nextDir, "app", "layout.tsx"),
    `export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
`
  );
  writeFileSync(
    join(nextDir, "app", "table.tsx"),
    `"use client";
import { DataTable, type ColumnDef } from "@adapttable/unstyled";

${ROWS_TSX}

export function Table() {
  return <DataTable data={ROWS} columns={columns} rowKey={(r) => r.id} />;
}
`
  );
  writeFileSync(
    join(nextDir, "app", "page.tsx"),
    `import { Table } from "./table";

export default function Page() {
  return <Table />;
}
`
  );
  process.stdout.write("next: npm install … ");
  run(NPM_BIN, ["install", "--no-audit", "--no-fund"], nextDir, "next install");
  console.log("ok");
  process.stdout.write("next build (App Router, prerender) … ");
  run(bin(nextDir, "next"), ["build"], nextDir, "next build");
  // The App Router prerenders the page at build time — a client component
  // still server-renders, so the rows must be IN the emitted HTML. This is
  // the SSR proof: a window/document touch during render breaks it.
  const prerendered = readFileSync(
    join(nextDir, ".next", "server", "app", "index.html"),
    "utf8"
  );
  if (!prerendered.includes("Harness Alpha")) {
    console.error(
      "\n✗ next prerender does not contain the table rows — SSR render failed"
    );
    process.exit(1);
  }
  console.log("ok");
}

// ── 12. What a typed table costs the developer's compiler ─────────────
function typingCase(_packs, { out }) {
  process.stdout.write(
    "typed React, Angular and Vue examples against the packed declarations … "
  );
  const baseline = typingBaseline();
  const failed = baseline.examples.filter((example) => example.errors.length);
  if (failed.length) {
    for (const example of failed) {
      console.error(`\n✗ ${example.id}\n  ${example.errors.join("\n  ")}`);
    }
    process.exit(1);
  }
  console.log("ok");
  for (const { id, diagnostics: d } of baseline.examples) {
    console.log(
      `  ${id.padEnd(8)} types ${String(d.types).padStart(6)}` +
        `   instantiations ${String(d.instantiations).padStart(7)}` +
        `   memory ${(d.memoryKB / 1024).toFixed(0).padStart(4)} MiB` +
        `   check ${d.checkSeconds.toFixed(2)}s   (TypeScript ${baseline.typescript})`
    );
  }
  if (out) {
    writeFileSync(
      out,
      `${JSON.stringify({ measuredAt: new Date().toISOString(), ...baseline }, null, 2)}\n`
    );
  }
}

const CASES = {
  resolution: resolutionCase,
  pnpm: pnpmCase,
  "react-free": reactFreeCase,
  vite: viteCase,
  next: nextCase,
  typing: typingCase,
};

/** Every harness case, in run order; `--case` selects among them. */
export const HARNESS_CASES = Object.keys(CASES);

/** The cases `argv` asks for, in run order; none named means all of them. */
export function selectedHarnessCases(argv) {
  return selectCases(
    HARNESS_CASES.map((id) => ({ id })),
    requestedCases(argv)
  ).map(({ id }) => id);
}

function outPath(argv) {
  const index = argv.indexOf("--out");
  if (index === -1) return undefined;
  const value = argv[index + 1];
  if (!value || value.startsWith("--")) throw new Error("--out needs a file");
  return resolve(value);
}

function main(argv) {
  let cases;
  let out;
  try {
    cases = selectedHarnessCases(argv);
    out = outPath(argv);
  } catch (error) {
    console.error(`✗ ${error.message}`);
    process.exit(2);
  }
  process.on("exit", () => {
    for (const dir of scratches) rmSync(dir, { recursive: true, force: true });
  });
  // Typing installs its own tarballs offline; every other case npm-installs.
  const packs = cases.some((id) => id !== "typing") ? packAll() : undefined;
  for (const id of cases) CASES[id](packs, { out });
  console.log(
    `\nconsumer-harness: ${cases.length === HARNESS_CASES.length ? "every" : cases.join(", ")} packed-tarball check passed.`
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main(process.argv.slice(2));
}
