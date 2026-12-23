import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { LOCKFILES, type PackageManager } from "./packageManager";

interface Manifest {
  readonly packageManager?: unknown;
  readonly workspaces?: unknown;
}

function readManifest(directory: string): Manifest {
  try {
    const text = readFileSync(join(directory, "package.json"), "utf8");
    return (JSON.parse(text) as Manifest | null) ?? {};
  } catch {
    // Absent or unreadable: init reports the project's own; an ancestor's is not its concern.
    return {};
  }
}

/** The manager a directory names: its `packageManager` field, then its lockfile. */
function managerOf(
  directory: string,
  { packageManager }: Manifest
): PackageManager | undefined {
  const name = String(packageManager).split("@")[0];
  const found =
    LOCKFILES.find(([, manager]) => manager === name) ??
    LOCKFILES.find(([lockfile]) => existsSync(join(directory, lockfile)));
  return found?.[1];
}

/**
 * The package manager a project uses: its own, else its workspace root's.
 * Only a workspace root counts above the project, so a stray lockfile in a
 * home directory decides nothing.
 */
export function findPackageManager(
  project: string
): PackageManager | undefined {
  let directory = project;
  let manager = managerOf(directory, readManifest(directory));
  while (!manager && dirname(directory) !== directory) {
    directory = dirname(directory);
    const manifest = readManifest(directory);
    if (
      manifest.workspaces ||
      existsSync(join(directory, "pnpm-workspace.yaml"))
    )
      manager = managerOf(directory, manifest);
  }
  return manager;
}
