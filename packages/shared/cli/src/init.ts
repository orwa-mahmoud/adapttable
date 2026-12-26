import {
  detectFramework,
  detectKit,
  type Framework,
  type Kit,
  type KitInfo,
  KITS,
  kitWasFound,
  mergeDependencies,
  OLDER_HOST_EXTRAS,
  oldestLibrary,
  PNPM_BUILD_DECISIONS,
  specifierName,
  VERSION_LEADERS,
} from "./detect";
import { InitError } from "./initError";
import {
  choosePackageManager,
  installCommand,
  type PackageManager,
} from "./packageManager";
import { packagesFor, scaffoldFiles, templateFor } from "./scaffold";
import { DOCS_ORIGIN } from "./starter";

/**
 * The filesystem + logging surface `runInit` depends on (injectable).
 *
 * @public
 */
export interface InitIO {
  /** Read a file relative to the project root; `undefined` when missing. */
  readFile(relativePath: string): string | undefined;
  /** Write a file relative to the project root (creating dirs as needed). */
  writeFile(relativePath: string, contents: string): void;
  /** Whether a file exists relative to the project root. */
  exists(relativePath: string): boolean;
  /** List file names at the project root (for lockfile detection). */
  listRootFiles(): string[];
  /** Emit a user-facing line. */
  log(message: string): void;
}

/**
 * Options for {@link runInit}.
 *
 * @public
 */
export interface InitOptions {
  /** Overwrite existing scaffold files. Defaults to `false`. */
  force?: boolean;
  /** Explicit kit within the detected framework; otherwise detect dependencies. */
  kit?: Kit;
  /** The project's package manager; otherwise chosen from its root lockfile. */
  packageManager?: PackageManager;
}

/**
 * The outcome of a successful {@link runInit}.
 *
 * @public
 */
export interface InitResult {
  /** The detected framework. */
  framework: Framework;
  /** The detected kit identifier. */
  kit: Kit;
  /** The adapter package that was scaffolded. */
  adapter: string;
  /** The package manager the install command uses. */
  packageManager: PackageManager;
  /** Packages the printed install command will add. */
  packages: string[];
  /** The install command; package availability is not checked. */
  installCommand: string;
  /** Scaffold paths that were written. */
  written: string[];
  /** Scaffold paths skipped because they already existed. */
  skipped: string[];
}

export { InitError };

/**
 * A heads-up when the project's UI library is older than the adapter accepts:
 * the starter would not compile against it as it is.
 */
function olderLibraryWarning(
  info: KitInfo,
  deps: Readonly<Record<string, string>>
): string | undefined {
  const oldest = oldestLibrary(info);
  const range = oldest && deps[oldest.library];
  const major = range === undefined ? undefined : /\d+/.exec(range)?.[0];
  if (!oldest || major === undefined || Number(major) >= oldest.major)
    return undefined;
  return `   Note: ${oldest.library} ${range} detected — ${info.adapter} needs ${oldest.library} ${oldest.major} or newer. Upgrade it, or choose another kit with --kit.`;
}

/**
 * The `[major, minor]` of a host package: the installed release when the
 * project has one, otherwise the lowest its `package.json` range allows.
 */
function hostRelease(
  io: InitIO,
  deps: Readonly<Record<string, string>>,
  name: string
): readonly [major: number, minor: number] | undefined {
  const manifest = io.readFile(`node_modules/${name}/package.json`);
  const installed =
    manifest === undefined
      ? undefined
      : /"version"\s*:\s*"([^"]+)"/.exec(manifest)?.[1];
  const release = /(\d+)(?:\.(\d+))?/.exec(installed ?? deps[name] ?? "");
  if (!release) return undefined;
  return [Number(release[1]), Number(release[2] ?? 0)];
}

/** The kit's extras as this host needs them. */
function hostExtras(
  io: InitIO,
  info: KitInfo,
  deps: Readonly<Record<string, string>>
): string[] {
  const older = OLDER_HOST_EXTRAS[info.kit];
  const release = older && hostRelease(io, deps, older.needs);
  const [major, minor] = older?.atLeast ?? [0, 0];
  const isOlder =
    release !== undefined &&
    (release[0] < major || (release[0] === major && release[1] < minor));
  return (isOlder && older ? older.extras : info.extras).map((specifier) => {
    const name = specifierName(specifier);
    const leader = VERSION_LEADERS[name];
    const range = leader === undefined ? undefined : deps[leader];
    return range === undefined ? specifier : `${name}@${range}`;
  });
}

/** Registry install targets, preserving peers a host already owns. */
function missingPackages(
  io: InitIO,
  info: KitInfo,
  framework: Framework,
  deps: Readonly<Record<string, string>>
): string[] {
  const { keepsHostPeers } = templateFor(framework);
  const extras = hostExtras(io, info, deps);
  return packagesFor({ ...info, extras }).filter((specifier) => {
    if (info.privatePreview && specifier === info.adapter) return false;
    if (!keepsHostPeers || !extras.includes(specifier)) return true;
    // An existing host peer is not reinstalled or upgraded by the command.
    return !Object.hasOwn(deps, specifierName(specifier));
  });
}

/**
 * The first line init prints. A framework with a name in the headline was
 * found, whatever its kit; a kit alone is "detected" only when the project
 * names it.
 */
function headline(
  info: KitInfo,
  label: string | undefined,
  chosen: boolean,
  dependencies: Readonly<Record<string, string>>
): string {
  if (label !== undefined)
    return `AdaptTable — detected ${label} (${info.label}).`;
  if (chosen) return `AdaptTable — using ${info.label} (--kit ${info.kit}).`;
  if (kitWasFound(info, dependencies))
    return `AdaptTable — detected ${info.label}.`;
  return `AdaptTable — no UI kit found in package.json; using native HTML controls (${info.adapter}).`;
}

/** Validate the native host before creating any file. */
function selectedKit(
  io: InitIO,
  deps: Record<string, string>,
  framework: Framework,
  kit?: Kit
): KitInfo {
  if (framework === "vue" && Object.hasOwn(deps, "nuxt")) {
    throw new InitError(
      `Vue init currently scaffolds plain Vue/Vite apps. For a Nuxt app, use the kit's Nuxt module/provider setup at ${DOCS_ORIGIN}/vue/getting-started/; no files were written.`
    );
  }
  if (kit !== undefined) {
    const selected = KITS.find((entry) => entry.kit === kit);
    if (!selected || (selected.framework ?? "react") !== framework)
      throw new InitError(
        `Kit "${kit}" is not supported for the detected ${framework} project.`
      );
    return selected;
  }
  return detectKit(deps, {
    framework,
    hasComponentsJson: io.exists("components.json"),
  });
}

/**
 * Detect the project's UI kit, choose a package manager, write a starter
 * table component, and report the install command — all through injected
 * IO so it is fully testable. Side-effect-free except for the writes and
 * logs performed via {@link InitIO}.
 *
 * @param io - The injected filesystem + logger.
 * @param options - See {@link InitOptions}.
 * @returns The {@link InitResult}.
 * @throws {InitError} When no readable `package.json` is found.
 * @public
 */
export function runInit(io: InitIO, options: InitOptions = {}): InitResult {
  const raw = io.readFile("package.json");
  if (raw === undefined) {
    throw new InitError(
      "No package.json found in the current directory. Run this inside your project."
    );
  }

  let pkg: {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  try {
    pkg = JSON.parse(raw) as typeof pkg;
  } catch {
    throw new InitError("Could not parse package.json — is it valid JSON?");
  }

  const deps = mergeDependencies(pkg);
  const framework = detectFramework(deps, {
    hasAngularJson: io.exists("angular.json"),
  });
  const info = selectedKit(io, deps, framework, options.kit);
  const pm = options.packageManager ?? choosePackageManager(io.listRootFiles());
  const packages = missingPackages(io, info, framework, deps);
  const command = installCommand(pm, packages);

  const written: string[] = [];
  const skipped: string[] = [];
  for (const file of scaffoldFiles(info)) {
    if (!options.force && io.exists(file.path)) {
      skipped.push(file.path);
      continue;
    }
    io.writeFile(file.path, file.contents);
    written.push(file.path);
  }

  const template = templateFor(framework);
  io.log(headline(info, template.label, options.kit !== undefined, deps));
  const olderNote = olderLibraryWarning(info, deps);
  if (olderNote) io.log(olderNote);
  io.log("");
  io.log(
    info.privatePreview
      ? "1. Install the published peers:"
      : "1. Install the packages:"
  );
  io.log(`   ${command}`);
  const buildDecision =
    pm === "pnpm" ? PNPM_BUILD_DECISIONS[info.kit] : undefined;
  if (buildDecision) {
    io.log(
      `   If pnpm stops with ERR_PNPM_IGNORED_BUILDS, run the command again with ${buildDecision} added.`
    );
  }
  if (info.privatePreview) {
    io.log(
      `   ${info.adapter} is a private 0.0.0 workspace preview, not available on npm. Build and link its local package separately.`
    );
  }
  io.log("");
  if (written.length > 0) {
    io.log(`2. Scaffolded: ${written.join(", ")}`);
  }
  if (skipped.length > 0) {
    io.log(
      `   Skipped (already exist, use --force to overwrite): ${skipped.join(", ")}`
    );
  }
  io.log("");
  for (const line of template.hostSetup(info)) io.log(line);
  io.log(`   Docs: ${template.guideUrl(info)}`);

  return {
    framework,
    kit: info.kit,
    adapter: info.adapter,
    packageManager: pm,
    packages,
    installCommand: command,
    written,
    skipped,
  };
}
