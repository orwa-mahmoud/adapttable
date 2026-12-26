/**
 * Every name the v5 codemod routes resolves after the rewrite: a file that
 * imports the v4 name, migrated, type-checks against the built packages
 * from inside the package a consumer would import it in.
 */
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { migrateV5Source } from "./migrateV5";
import { CORE_V5_MOVES, V5_RENAMES } from "./migrateV5Moves";
import { REMOVED_IN_V6 } from "./removedInV6.test-utils";
import { diagnose, workspaceFolders } from "./typeCheckInPackage";

/** `@adapttable/vue/features` as its package, `@adapttable/vue`. */
function packageOf(entry: string): string {
  return entry.split("/").slice(0, 2).join("/");
}

/** The v4 names the codemod routes, by the entry a v4 file imported them from. */
function routedNames(): Map<string, string[]> {
  const names = new Map<string, string[]>(
    Object.entries(V5_RENAMES).map(([entry, renames]) => [
      entry,
      Object.keys(renames),
    ])
  );
  const core = names.get("@adapttable/core") ?? [];
  names.set("@adapttable/core", [
    ...new Set(
      [...core, ...Object.values(CORE_V5_MOVES).flat()].filter(
        (name) => !REMOVED_IN_V6.has(name)
      )
    ),
  ]);
  return names;
}

/** A v4 file that imports every routed name of one entry and uses each. */
function v4Source(entry: string, names: readonly string[]): string {
  return `import { ${names.join(", ")} } from "${entry}";\nexport { ${names.join(", ")} };\n`;
}

describe("the v5 routes", () => {
  it("leave every routed import resolving in the built packages", () => {
    const folders = workspaceFolders();
    const files = new Map<string, string>();
    const issues: string[] = [];
    let index = 0;
    for (const [entry, names] of routedNames()) {
      const folder = folders.get(packageOf(entry));
      expect(folder, entry).toBeDefined();
      const migrated = migrateV5Source(v4Source(entry, names));
      issues.push(...migrated.issues.map((issue) => issue.message));
      files.set(
        join(folder ?? "", `migrate-v5-route-${index}.ts`),
        migrated.code
      );
      index += 1;
    }
    expect(issues).toEqual([]);
    expect(diagnose(files)).toEqual([]);
  }, 120_000);
});
