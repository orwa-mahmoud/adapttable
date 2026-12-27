#!/usr/bin/env node
/**
 * Peer-range FLOOR verification (blocking, local).
 *
 * Every adapter's kit peer range has a floor the code must actually run
 * on (Mantine 7.2, MUI 6.1, Chakra 3.13, antd 6, Radix Themes 3, Base UI
 * 1.6). This probe packs the CURRENT workspace build of core + one adapter,
 * installs it beside the kit pinned to its EXACT floor version, and runs a
 * jsdom render smoke (rows visible, sort, filters, selection, column menu)
 * under each kit's minimal provider. Filter and bulk chrome come from
 * `standardFeatures()` — they are not on the adapter root in v3.
 *
 * Unlike the scheduled `peer-matrix` (published versions, tsc-only,
 * non-blocking), this validates the LOCAL build and fails loudly — run
 * it whenever a peer range or kit import changes:
 * `pnpm peer:floors [kit]`. Packages must be built first.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import {
  localSpecs,
  packageClosure,
  packTarballs,
} from "./packed-consumers.mjs";
import { shimCommand } from "./shim-command.mjs";

// Keep nested optional test peers on the workspace's actual test runner.
const VITEST_VERSION = createRequire(import.meta.url)(
  "vitest/package.json"
).version;

const NPM_BIN = join(dirname(process.execPath), "npm");
const VITEST_REL = join("node_modules", ".bin", "vitest");

// Floor cells run the OLDEST React our own peer range supports: a
// consumer pinned to an old kit floor (Mantine 7.2, Radix Themes 3.0)
// is realistically on React 18, and several of those kit versions
// predate React 19 entirely. This doubles as a React-18 proof for every
// kit path (the react-matrix job covers 19.x on the reference kit).
const REACT = { react: "18.3.1", "react-dom": "18.3.1" };

/**
 * One cell per adapter: the kit pinned to its declared FLOOR, plus the
 * provider wrapper its render smoke needs.
 */
const FLOORS = [
  {
    kit: "mantine",
    pkg: "adapter-mantine",
    deps: {
      "@mantine/core": "7.2.0",
      "@mantine/hooks": "7.2.0",
    },
    providerImport:
      'import { MantineProvider } from "@mantine/core";\nimport "@mantine/core/styles.css";',
    wrap: (children) => `<MantineProvider>${children}</MantineProvider>`,
  },
  {
    kit: "mui",
    pkg: "adapter-mui",
    deps: {
      "@mui/material": "6.1.2",
      "@emotion/react": "^11.0.0",
      "@emotion/styled": "^11.0.0",
    },
    providerImport: "",
    wrap: (children) => children,
  },
  {
    kit: "chakra",
    pkg: "adapter-chakra",
    deps: {
      "@chakra-ui/react": "3.13.0",
      "@emotion/react": "^11.0.0",
    },
    providerImport:
      'import { ChakraProvider, defaultSystem } from "@chakra-ui/react";',
    wrap: (children) =>
      `<ChakraProvider value={defaultSystem}>${children}</ChakraProvider>`,
  },
  {
    kit: "antd",
    pkg: "adapter-antd",
    deps: { antd: "6.0.0" },
    providerImport: "",
    wrap: (children) => children,
  },
  {
    kit: "radix",
    pkg: "adapter-radix",
    deps: { "@radix-ui/themes": "3.0.0" },
    providerImport: 'import { Theme } from "@radix-ui/themes";',
    wrap: (children) => `<Theme>${children}</Theme>`,
  },
  {
    kit: "base-ui",
    pkg: "adapter-base-ui",
    // The declared floor is 1.6 (exact), and the adapter needs no provider.
    deps: { "@base-ui/react": "1.6.0" },
    providerImport: "",
    wrap: (children) => children,
  },
];

const smokeTest = (kit, providerImport, wrapped) => `import {
  DataTable,
  type ColumnDef,
} from "@adapttable/${kit}";
import { standardFeatures } from "@adapttable/${kit}/preset";
${providerImport}
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

interface Row {
  id: string;
  name: string;
}
const ROWS: Row[] = [
  { id: "1", name: "Floor Alpha" },
  { id: "2", name: "Floor Beta" },
];
const columns: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (r) => r.name, sortable: true },
];

// Interactions run against document.body via screen — every kit portals
// its overlays differently, and the floor version's portal target is
// exactly what this probe must tolerate.
describe("@adapttable/${kit} at its kit floor", () => {
  it("renders, sorts, opens filters, selects a row, opens the column menu", async () => {
    const view = render(
      ${wrapped}
    );
    expect(within(view.container).getByText("Floor Alpha")).toBeTruthy();
    expect(view.container.textContent).toContain("Floor Beta");

    // Sort: the header control must exist and a click must not lose rows.
    const sortControl =
      view.container.querySelector("thead button") ??
      view.container.querySelector("th[aria-sort]") ??
      view.container.querySelector("th");
    expect(sortControl).toBeTruthy();
    fireEvent.click(sortControl as Element);
    expect(view.container.textContent).toContain("Floor Alpha");

    // Filters: the toolbar button opens the kit's native popover with the
    // declared text filter inside.
    fireEvent.click(screen.getByRole("button", { name: /^filters$/i }));
    // The field is labelled by the def, not always role="textbox" — Chakra
    // 3.13 and Radix Themes 3 expose a combobox/operator first. Antd labels
    // both the operator and the value with the column name.
    const fields = await screen.findAllByLabelText(/Name/);
    expect(fields.length).toBeGreaterThan(0);
    fireEvent.keyDown(fields.at(-1) as Element, { key: "Escape" });

    // Selection: bulkActions turns checkboxes on; ticking one row must
    // surface the bulk bar with the action's label.
    // An open panel may hide the table from assistive technology.
    const checkboxes = await screen.findAllByRole("checkbox");
    expect(checkboxes.length).toBeGreaterThan(1);
    fireEvent.click(checkboxes[1]);
    expect(await screen.findByRole("button", { name: /zap/i })).toBeTruthy();

    // Column menu: opens and lists the column by label.
    fireEvent.click(screen.getByRole("button", { name: /columns/i }));
    expect((await screen.findAllByText("Name")).length).toBeGreaterThan(0);
  });
});
`;

const VITEST_CONFIG = `import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["floor.test.tsx"],
    setupFiles: ["./setup.ts"],
    testTimeout: 15_000,
  },
});
`;

// The browser APIs kit providers touch that jsdom lacks — the same stubs
// the workspace's own vitest setups install.
const SETUP = `if (typeof window !== "undefined") {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  window.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  window.scrollTo ??= (() => undefined) as typeof window.scrollTo;
  // jsdom throws on getComputedStyle(el, pseudoElt); antd 6 measures
  // with a pseudo-element. Drop the second argument. A re-entrancy guard
  // stops jsdom 29 from calling back into this wrapper and hanging render.
  const realGetComputedStyle = globalThis.getComputedStyle.bind(globalThis);
  let computing = false;
  globalThis.getComputedStyle = ((element: Element) => {
    if (computing) {
      return { getPropertyValue: () => "" } as CSSStyleDeclaration;
    }
    computing = true;
    try {
      return realGetComputedStyle(element);
    } finally {
      computing = false;
    }
  }) as typeof globalThis.getComputedStyle;
}
export {};
`;

/** Pack one workspace package into `dest`, returning the tarball path. */

function runCell(cell, packDir) {
  const local = localSpecs(packTarballs(packageClosure([cell.pkg]), packDir));
  const dir = mkdtempSync(join(tmpdir(), `floor-${cell.kit}-`));
  try {
    const pkg = {
      name: `floor-${cell.kit}`,
      version: "0.0.0",
      private: true,
      type: "module",
      dependencies: {
        // Named directly, not only overridden: npm's peer resolution needs a
        // concrete node for each local package.
        ...local,
        ...cell.deps,
        ...REACT,
      },
      devDependencies: {
        "@testing-library/dom": "^10.4.1",
        "@testing-library/react": "^16.3.0",
        "@types/react": "^18.3.0",
        "@vitejs/plugin-react": "^5.0.0",
        jsdom: "^29.0.0",
        vitest: VITEST_VERSION,
      },
      // The adapter's workspace dependencies resolve to the local build, not
      // the registry.
      overrides: {
        ...local,
        // Nested optional test-tool peers must use the selected test runner.
        vitest: VITEST_VERSION,
      },
    };
    writeFileSync(join(dir, "package.json"), JSON.stringify(pkg, null, 2));
    writeFileSync(join(dir, "vitest.config.ts"), VITEST_CONFIG);
    writeFileSync(join(dir, "setup.ts"), SETUP);
    const table = `<DataTable
        data={ROWS}
        columns={columns}
        rowKey={(r) => r.id}
        features={standardFeatures({
          filters: [{ key: "name", type: "text", label: "Name" }],
          bulkActions: [{ key: "zap", label: "Zap", onClick: () => undefined }],
        })}
      />`;
    writeFileSync(
      join(dir, "floor.test.tsx"),
      smokeTest(cell.kit, cell.providerImport, cell.wrap(table))
    );
    execFileSync(
      ...shimCommand(NPM_BIN, ["install", "--no-audit", "--no-fund"], {
        cwd: dir,
        stdio: "pipe",
      })
    );
    execFileSync(
      ...shimCommand(join(dir, VITEST_REL), ["run"], {
        cwd: dir,
        stdio: "pipe",
      })
    );
    return { ok: true, output: "" };
  } catch (error) {
    const out = [error.stdout, error.stderr, error.message]
      .map((part) => part?.toString().trim() ?? "")
      .filter(Boolean)
      .join("\n");
    return { ok: false, output: out.slice(0, 8000) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function main() {
  const requested = process.argv[2];
  const cells = requested
    ? FLOORS.filter((cell) => cell.kit === requested)
    : FLOORS;
  if (cells.length === 0) {
    console.error(
      `Unknown kit "${requested}" — expected one of: ${FLOORS.map((f) => f.kit).join(", ")}`
    );
    process.exit(1);
  }

  const packDir = mkdtempSync(join(tmpdir(), "peer-floors-packs-"));
  let failed = false;
  try {
    for (const cell of cells) {
      process.stdout.write(
        `• @adapttable/${cell.kit} × ${Object.entries(cell.deps)
          .filter(([name]) => !name.startsWith("@emotion"))
          .map(([name, version]) => `${name}@${version}`)
          .join(" + ")} … `
      );
      const { ok, output } = runCell(cell, packDir);
      process.stdout.write(ok ? "ok\n" : "FAIL\n");
      if (!ok) {
        failed = true;
        console.error(output);
      }
    }
  } finally {
    rmSync(packDir, { recursive: true, force: true });
  }
  process.exit(failed ? 1 : 0);
}

main();
