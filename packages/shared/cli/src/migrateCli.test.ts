import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { afterEach, describe, expect, it, vi } from "vitest";

import { runCli, runCliEntry } from "./cli";

const roots: string[] = [];

function project(): string {
  const root = mkdtempSync(join(tmpdir(), "adapttable-migrate-"));
  roots.push(root);
  return root;
}

function write(root: string, path: string, source: string): void {
  writeFileSync(join(root, path), source);
}

afterEach(() => {
  for (const root of roots.splice(0))
    rmSync(root, { recursive: true, force: true });
});

describe("adapttable migrate-v4", () => {
  const source =
    'import { selectionStats, useTableFeatures } from "@adapttable/mui/features";\n';
  const migrated =
    'import { selectionStats } from "@adapttable/react/features";\nimport { useTableFeatures } from "@adapttable/react/adapter";\n';

  it("rewrites one file, then a second pass changes nothing", async () => {
    const root = project();
    write(root, "table.js", source);
    const logs: string[] = [];
    vi.spyOn(console, "log").mockImplementation((message: string) => {
      logs.push(message);
    });
    expect(await runCli(["migrate-v4", "table.js"], root)).toBe(0);
    expect(readFileSync(join(root, "table.js"), "utf8")).toBe(migrated);
    expect(await runCli(["migrate-v4", "table.js"], root)).toBe(0);
    expect(readFileSync(join(root, "table.js"), "utf8")).toBe(migrated);
    expect(logs.some((line) => line.includes("moved 0 import"))).toBe(true);
    vi.restoreAllMocks();
  });

  it("checks a directory without writing and points at the original template line", async () => {
    const root = project();
    write(
      root,
      "src-note.js",
      "const example = 'import { selectionStats, useTableFeatures } from \"@adapttable/mui/features\";';\n"
    );
    write(root, "table.ts", source);
    write(
      root,
      "table.component.html",
      '<adapt-data-table [selectedIds]="ids"></adapt-data-table>\n<app-people [selectedIds]="ids"></app-people>\n'
    );
    write(
      root,
      "people.vue",
      [
        "<script>",
        'import { selectionStats, useTableFeatures } from "@adapttable/mui/features";',
        "</script>",
        "<template>",
        '<adapt-data-table [selectedIds]="ids" />',
        "</template>",
        "",
      ].join("\n")
    );
    const errors: string[] = [];
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation((message: string) => {
      errors.push(String(message));
    });
    expect(await runCli(["migrate-v4", ".", "--check"], root)).toBe(1);
    expect(readFileSync(join(root, "table.ts"), "utf8")).toBe(source);
    expect(readFileSync(join(root, "src-note.js"), "utf8")).toContain(
      "@adapttable/mui/features"
    );
    expect(
      errors.some((line) => line.startsWith("table.component.html:1:"))
    ).toBe(true);
    expect(errors.some((line) => line.startsWith("people.vue:5:"))).toBe(true);
    expect(errors.some((line) => line.includes("app-people"))).toBe(false);
    vi.restoreAllMocks();
  });

  it("migrates a file reached through a linked directory once, reported from the project", async () => {
    const root = project();
    mkdirSync(join(root, "src"));
    write(root, "src/table.ts", source);
    write(
      root,
      "src/table.component.html",
      '<adapt-data-table [selectedIds]="ids"></adapt-data-table>\n'
    );
    const linked = join(project(), "linked");
    symlinkSync(join(root, "src"), linked);
    const logs: string[] = [];
    const errors: string[] = [];
    vi.spyOn(console, "log").mockImplementation((message: string) => {
      logs.push(message);
    });
    vi.spyOn(console, "error").mockImplementation((message: string) => {
      errors.push(String(message));
    });
    expect(
      await runCli(["migrate-v4", linked, join(root, "src"), "--check"], root)
    ).toBe(1);
    expect(logs).toContain("Would update 1 file(s); moved 2 import(s).");
    expect(errors.filter((line) => line.includes(":1:"))).toEqual([
      expect.stringMatching(/^src\/table\.component\.html:1:\d+ /),
    ]);
    vi.restoreAllMocks();
  });
});

describe("adapttable migrate-v5", () => {
  it("renames a removed type inside a Vue component, then changes nothing", async () => {
    const root = project();
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    write(
      root,
      "People.vue",
      '<script setup lang="ts">\nimport type { EditingLifecycleExtras } from "@adapttable/element-plus/batch-editing";\nconst options: EditingLifecycleExtras<{ id: string }> = {};\n</script>\n<template><p>People</p></template>\n'
    );

    expect(await runCli(["migrate-v5", "People.vue"], root)).toBe(0);
    const migrated = readFileSync(join(root, "People.vue"), "utf8");
    expect(migrated).toBe(
      '<script setup lang="ts">\nimport type { EditingOptions as EditingLifecycleExtras } from "@adapttable/element-plus/batch-editing";\nconst options: EditingLifecycleExtras<{ id: string }> = {};\n</script>\n<template><p>People</p></template>\n'
    );

    expect(await runCli(["migrate-v5", "People.vue"], root)).toBe(0);
    expect(readFileSync(join(root, "People.vue"), "utf8")).toBe(migrated);
    vi.restoreAllMocks();
  });
});

describe("the files a migration reads", () => {
  it.each([".mts", ".cts"])(
    "includes a TypeScript module written as %s",
    async (extension) => {
      const root = project();
      vi.spyOn(console, "log").mockImplementation(() => undefined);
      mkdirSync(join(root, "src"));
      write(
        root,
        `src/table${extension}`,
        'import { rowsToCsv } from "@adapttable/core";\n'
      );
      expect(await runCli(["migrate-v5", "src"], root)).toBe(0);
      expect(readFileSync(join(root, `src/table${extension}`), "utf8")).toBe(
        'import { rowsToCsv } from "@adapttable/core/export";\n'
      );
      vi.restoreAllMocks();
    }
  );
});

describe("adapttable migrate-v6", () => {
  it("writes a component and its template file together", async () => {
    const root = project();
    const component =
      'import { AdaptDataTable } from "@adapttable/ng-zorro";\n@Component({ templateUrl: "./people.html" })\nexport class People {\n  readonly rows = [];\n}\n';
    const template = '<adapt-data-table [data]="rows" urlKey="left" />\n';
    write(root, "people.ts", component);
    write(root, "people.html", template);
    const logs: string[] = [];
    vi.spyOn(console, "log").mockImplementation((message: string) => {
      logs.push(message);
    });
    expect(await runCli(["migrate-v6", ".", "--check"], root)).toBe(1);
    expect(readFileSync(join(root, "people.ts"), "utf8")).toBe(component);
    expect(readFileSync(join(root, "people.html"), "utf8")).toBe(template);
    expect(await runCli(["migrate-v6", "."], root)).toBe(0);
    expect(readFileSync(join(root, "people.ts"), "utf8")).toContain(
      'features = [urlState({ key: "left" }), search(), cards()];'
    );
    expect(readFileSync(join(root, "people.html"), "utf8")).toBe(
      '<adapt-data-table [data]="rows" [features]="features" />\n'
    );
    expect(await runCli(["migrate-v6", ".", "--check"], root)).toBe(0);
    expect(logs[1]).toBe("Updated 2 file(s); moved 0 import(s).");
    vi.restoreAllMocks();
  });
});

describe("adapttable commands", () => {
  const source = 'import { useDataTable } from "@adapttable/core";\n';

  function silence(): void {
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  }

  it("prints usage and rejects a command it does not know", async () => {
    const logs: string[] = [];
    const errors: string[] = [];
    vi.spyOn(console, "log").mockImplementation((message: string) => {
      logs.push(String(message));
    });
    vi.spyOn(console, "error").mockImplementation((message: string) => {
      errors.push(String(message));
    });
    expect(await runCli([])).toBe(0);
    expect(await runCli(["--help"])).toBe(0);
    expect(await runCli(["-h"])).toBe(0);
    expect(await runCli(["help"])).toBe(0);
    expect(logs.every((line) => line.includes("Usage:"))).toBe(true);
    expect(await runCli(["migrate"])).toBe(1);
    expect(errors.some((line) => line.includes("Unknown command"))).toBe(true);
    vi.restoreAllMocks();
  });

  it("walks a project, skips dependencies and links, and migrates v3", async () => {
    const root = project();
    mkdirSync(join(root, "src"));
    mkdirSync(join(root, "node_modules"));
    write(root, "src/table.ts", source);
    write(root, "notes.md", source);
    write(root, "node_modules/hidden.js", source);
    symlinkSync(join(root, "src", "table.ts"), join(root, "link.ts"));
    write(
      root,
      "page.vue",
      [
        "<template>",
        "  <p>stay</p>",
        "</template>",
        "<script>",
        'import { useDataTable } from "@adapttable/core";',
        'import * as core from "@adapttable/core";',
        "</script>",
        "",
      ].join("\n")
    );
    write(root, "table.component.html", "<p>stay</p>\n");
    silence();
    expect(await runCli(["migrate-v3"], root)).toBe(1);
    expect(readFileSync(join(root, "src/table.ts"), "utf8")).toContain(
      "@adapttable/react"
    );
    expect(readFileSync(join(root, "notes.md"), "utf8")).toBe(source);
    expect(readFileSync(join(root, "node_modules/hidden.js"), "utf8")).toBe(
      source
    );
    expect(readFileSync(join(root, "page.vue"), "utf8")).toContain(
      "@adapttable/react"
    );
    expect(readFileSync(join(root, "page.vue"), "utf8")).toContain(
      'import * as core from "@adapttable/core";'
    );
    expect(readFileSync(join(root, "table.component.html"), "utf8")).toBe(
      "<p>stay</p>\n"
    );
    expect(await runCli(["migrate-v4", "/dev/null"], root)).toBe(0);
    expect(await runCli(["migrate-v4", "notes.md"], root)).toBe(0);
    expect(readFileSync(join(root, "notes.md"), "utf8")).toBe(source);
    expect(await runCli(["migrate-v4", "."], join(root, "src/table.ts"))).toBe(
      0
    );
    expect(await runCli(["migrate-v4", "missing.ts"], root)).toBe(1);
    expect(await runCli(["migrate-v4", "--dry-run"], root)).toBe(1);
    expect(await runCli(["init"], project())).toBe(1);
    vi.restoreAllMocks();
  });

  it("scaffolds from the init command and reports a bad option", async () => {
    const root = project();
    write(root, "package.json", '{"dependencies":{"react":"18"}}\n');
    silence();
    expect(await runCli(["init"], root)).toBe(0);
    expect(readFileSync(join(root, "src/PeopleTable.tsx"), "utf8")).toContain(
      "PeopleTable"
    );
    expect(await runCli(["init", "--force", "--kit", "mantine"], root)).toBe(0);
    expect(await runCli(["init", "--kit"], root)).toBe(1);
    expect(await runCli(["init", "--kit", "not-a-kit"], root)).toBe(1);
    expect(await runCli(["init", "--sideways"], root)).toBe(1);
    expect(await runCli(["init", "--kit", "angular-material"], root)).toBe(1);
    vi.restoreAllMocks();
  });

  it.each([
    [["--kti", "mui"], "Unknown init option: --kti"],
    [["--kit", "not-a-kit"], "Unknown kit: not-a-kit"],
    [["--kit"], "missing --kit value"],
    [
      ["--kit", "angular-material"],
      'Kit "angular-material" is not supported for the detected react project.',
    ],
  ])(
    "names what is wrong with init %j and writes nothing",
    async (options, message) => {
      const root = project();
      write(root, "package.json", '{"dependencies":{"react":"18"}}\n');
      const errors: string[] = [];
      vi.spyOn(console, "error").mockImplementation((line: string) => {
        errors.push(String(line));
      });
      expect(await runCli(["init", ...options], root)).toBe(1);
      expect(errors.join("\n")).toContain(message);
      expect(existsSync(join(root, "src"))).toBe(false);
      vi.restoreAllMocks();
    }
  );

  it("migrates what it can and counts what it leaves for the reader", async () => {
    const root = project();
    write(
      root,
      "good.ts",
      'import { selectionStats } from "@adapttable/mui/features";\n'
    );
    write(
      root,
      "review.ts",
      'import { /* kept */ selectionStats } from "@adapttable/mui/features";\n'
    );
    const errors: string[] = [];
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation((line: string) => {
      errors.push(String(line));
    });
    expect(await runCli(["migrate-v4", "."], root)).toBe(1);
    expect(readFileSync(join(root, "good.ts"), "utf8")).toContain(
      "@adapttable/react/features"
    );
    expect(readFileSync(join(root, "review.ts"), "utf8")).toContain(
      "@adapttable/mui/features"
    );
    expect(errors.join("\n")).toContain("1 ambiguous migration(s)");
    vi.restoreAllMocks();
  });

  it("prints usage for --help after a command, and runs nothing", async () => {
    const root = project();
    write(root, "package.json", '{"dependencies":{"react":"18"}}\n');
    write(root, "table.ts", source);
    const logs: string[] = [];
    vi.spyOn(console, "log").mockImplementation((message: string) => {
      logs.push(String(message));
    });
    expect(await runCli(["init", "--help"], root)).toBe(0);
    expect(await runCli(["init", "--force", "-h"], root)).toBe(0);
    expect(await runCli(["migrate-v3", "table.ts", "--help"], root)).toBe(0);
    expect(logs).toHaveLength(3);
    expect(logs.every((line) => line.includes("Usage:"))).toBe(true);
    expect(existsSync(join(root, "src"))).toBe(false);
    expect(readFileSync(join(root, "table.ts"), "utf8")).toBe(source);
    vi.restoreAllMocks();
  });

  it("prints its own version", async () => {
    const manifest = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf8")
    ) as { version: string };
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    expect(await runCli(["--version"])).toBe(0);
    expect(log.mock.calls).toEqual([[manifest.version]]);
    vi.restoreAllMocks();
  });

  it("reads --kit=<kit> as it reads --kit <kit>", async () => {
    const root = project();
    write(root, "package.json", '{"dependencies":{"react":"18"}}\n');
    const errors: string[] = [];
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation((message: string) => {
      errors.push(String(message));
    });
    expect(await runCli(["init", "--kit=mui"], root)).toBe(0);
    expect(readFileSync(join(root, "src/PeopleTable.tsx"), "utf8")).toContain(
      "@adapttable/mui"
    );
    expect(await runCli(["init", "--kit=not-a-kit"], root)).toBe(1);
    expect(errors).toEqual(["adapttable: Unknown kit: not-a-kit"]);
    expect(await runCli(["init", "--kit="], root)).toBe(1);
    vi.restoreAllMocks();
  });

  it("prints the workspace's install command inside a workspace package", async () => {
    const root = project();
    const web = join(root, "packages", "web");
    mkdirSync(web, { recursive: true });
    write(root, "pnpm-workspace.yaml", "packages: [packages/*]\n");
    write(root, "pnpm-lock.yaml", "");
    write(web, "package.json", '{"dependencies":{"@mui/material":"7"}}\n');
    const logs: string[] = [];
    vi.spyOn(console, "log").mockImplementation((message: string) => {
      logs.push(String(message));
    });
    expect(await runCli(["init"], web)).toBe(0);
    expect(logs).toContain(
      "   pnpm add @adapttable/core @adapttable/mui @emotion/react@^11.5.0 @emotion/styled@^11.3.0"
    );
    vi.restoreAllMocks();
  });

  it("reports a filesystem failure that is not an init error", async () => {
    const root = project();
    write(root, "package.json", '{"dependencies":{"react":"18"}}\n');
    chmodSync(root, 0o111);
    const errors: string[] = [];
    vi.spyOn(console, "error").mockImplementation((message: string) => {
      errors.push(String(message));
    });
    try {
      expect(await runCli(["init"], root)).toBe(1);
      expect(errors.some((line) => line.includes("EACCES"))).toBe(true);
    } finally {
      chmodSync(root, 0o755);
      vi.restoreAllMocks();
    }
  });

  it("runs when the program is a symlink to this file, as a package bin is", async () => {
    const root = project();
    const target = join(root, "cli.mjs");
    write(root, "cli.mjs", "");
    const bin = join(root, "adapttable");
    symlinkSync(target, bin);
    const exit = vi.spyOn(process, "exit").mockImplementation(() => {
      throw new Error("exit");
    });
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    await expect(
      runCliEntry(pathToFileURL(realpathSync(target)).href, bin, ["--help"])
    ).rejects.toThrow("exit");
    expect(exit).toHaveBeenCalledWith(0);
    vi.restoreAllMocks();
  });

  it("does not run when the program path does not exist", async () => {
    const entry = join(project(), "missing.mjs");
    const exit = vi.spyOn(process, "exit");
    await runCliEntry(pathToFileURL(entry).href, entry, ["--help"]);
    expect(exit).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it("exits when this file is the program", async () => {
    const root = project();
    write(root, "cli.mjs", "");
    const entry = realpathSync(join(root, "cli.mjs"));
    const exit = vi.spyOn(process, "exit").mockImplementation(() => {
      throw new Error("exit");
    });
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    await expect(
      runCliEntry("file:///other.mjs", entry, ["--help"])
    ).resolves.toBeUndefined();
    await expect(
      runCliEntry(pathToFileURL(entry).href, entry, ["--help"])
    ).rejects.toThrow("exit");
    expect(exit).toHaveBeenCalledWith(0);
    vi.restoreAllMocks();
  });

  it("loads a command's code only when that command runs", async () => {
    const root = project();
    write(
      root,
      "table.ts",
      'import { useDataTable } from "@adapttable/core";\n'
    );
    const errors: string[] = [];
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation((message: string) => {
      errors.push(String(message));
    });
    vi.resetModules();
    vi.doMock("./migrateV5", () => {
      throw new Error("migrateV5 did not load");
    });
    vi.doMock("./init", () => {
      throw new Error("init did not load");
    });
    try {
      const cli = await import("./cli");
      // Neither the v5 migrator nor the scaffolder is read for these.
      expect(await cli.runCli(["--help"], root)).toBe(0);
      expect(await cli.runCli(["migrate-v3", "--check"], root)).toBe(1);
      expect(errors).toEqual([]);
      // A command whose code cannot load reports it and writes nothing.
      const before = readFileSync(join(root, "table.ts"), "utf8");
      expect(await cli.runCli(["migrate-v5"], root)).toBe(1);
      expect(await cli.runCli(["init"], root)).toBe(1);
      expect(errors).toHaveLength(2);
      for (const line of errors) expect(line).toMatch(/^adapttable: /);
      expect(readFileSync(join(root, "table.ts"), "utf8")).toBe(before);
    } finally {
      vi.doUnmock("./migrateV5");
      vi.doUnmock("./init");
      vi.resetModules();
      vi.restoreAllMocks();
    }
  });
});
