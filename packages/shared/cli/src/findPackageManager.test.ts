import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { findPackageManager } from "./findPackageManager";

const roots: string[] = [];

/** A directory tree on disk; returns its root. */
function tree(files: Readonly<Record<string, string>>): string {
  const root = mkdtempSync(join(tmpdir(), "adapttable-pm-"));
  roots.push(root);
  for (const [path, contents] of Object.entries(files)) {
    const full = join(root, path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, contents);
  }
  return root;
}

afterEach(() => {
  for (const root of roots.splice(0))
    rmSync(root, { recursive: true, force: true });
});

describe("findPackageManager", () => {
  it("reads the packageManager field, ahead of a lockfile beside it", () => {
    const root = tree({
      "package.json": '{"packageManager":"yarn@4.5.0+sha224.abc"}',
      "package-lock.json": "",
    });
    expect(findPackageManager(root)).toBe("yarn");
  });

  it("falls back to the lockfile for a field it cannot use", () => {
    for (const field of ['"cnpm@9.0.0"', "42"]) {
      const root = tree({
        "package.json": `{"packageManager":${field}}`,
        "bun.lock": "",
      });
      expect(findPackageManager(root)).toBe("bun");
    }
  });

  it("finds a pnpm, yarn or npm workspace root above the package", () => {
    const web = { "apps/web/package.json": "{}" };
    const pnpm = tree({
      ...web,
      "pnpm-workspace.yaml": "",
      "pnpm-lock.yaml": "",
    });
    const yarn = tree({
      ...web,
      "package.json": '{"workspaces":{"packages":["apps/*"]}}',
      "yarn.lock": "",
    });
    const declared = tree({
      ...web,
      "package.json": '{"workspaces":["apps/*"],"packageManager":"bun@1.2.0"}',
    });
    expect(findPackageManager(join(pnpm, "apps/web"))).toBe("pnpm");
    expect(findPackageManager(join(yarn, "apps/web"))).toBe("yarn");
    expect(findPackageManager(join(declared, "apps/web"))).toBe("bun");
  });

  it("prefers the project's own lockfile to the workspace's", () => {
    const root = tree({
      "pnpm-workspace.yaml": "",
      "pnpm-lock.yaml": "",
      "apps/web/package.json": "{}",
      "apps/web/yarn.lock": "",
    });
    expect(findPackageManager(join(root, "apps/web"))).toBe("yarn");
  });

  it("ignores a lockfile above the project that no workspace owns", () => {
    const root = tree({
      "package.json": "{ not json",
      "yarn.lock": "",
      "app/package.json": "null",
    });
    expect(findPackageManager(join(root, "app"))).toBeUndefined();
  });
});
