/**
 * A framework the CLI can scaffold a table for.
 *
 * @public
 */
export type Framework = "react" | "angular" | "vue";

/**
 * A UI kit AdaptTable can scaffold for.
 *
 * @public
 */
export type Kit =
  | "mantine"
  | "mui"
  | "chakra"
  | "antd"
  | "radix"
  | "base-ui"
  | "shadcn"
  | "unstyled"
  | "angular-unstyled"
  | "ng-zorro"
  | "angular-material"
  | "ng-bootstrap"
  | "spartan"
  | "taiga-ui"
  | "angular-aria"
  | "angular-cdk"
  | "ngx-bootstrap"
  | "vue-unstyled"
  | "element-plus"
  | "ant-design-vue"
  | "vuetify"
  | "naive-ui"
  | "reka-ui"
  | "vue-headless-ui"
  | "shadcn-vue"
  | "nuxt-ui"
  | "quasar"
  | "vue-ark-ui"
  | "bootstrap-vue-next"
  | "vuestic-ui";

/**
 * Metadata about a kit's adapter and the packages it needs.
 *
 * @public
 */
export interface KitInfo {
  /** The kit identifier. */
  kit: Kit;
  /** The kit's framework. Omitted for React, preserving existing callers. */
  framework?: Framework;
  /** The AdaptTable adapter package. */
  adapter: string;
  /** Dependency package names that signal this kit is present. */
  signals: string[];
  /** Extra peer package specifiers to install alongside the adapter. */
  extras: string[];
  /** An unpublished workspace preview: link a local build instead of npm. */
  privatePreview?: boolean;
  /** Human label for messages. */
  label: string;
}

/**
 * The kit registry, in detection-priority order.
 *
 * @public
 */
export const KITS: readonly KitInfo[] = [
  {
    kit: "mantine",
    adapter: "@adapttable/mantine",
    signals: ["@mantine/core"],
    extras: ["@mantine/core@^9.0.0", "@mantine/hooks@^9.0.0"],
    label: "Mantine",
  },
  {
    kit: "mui",
    adapter: "@adapttable/mui",
    signals: ["@mui/material"],
    // Material UI's default styling engine; it lists both as optional peers.
    extras: [
      "@mui/material@^9.0.0",
      "@emotion/react@^11.5.0",
      "@emotion/styled@^11.3.0",
    ],
    label: "Material UI",
  },
  {
    kit: "chakra",
    adapter: "@adapttable/chakra",
    signals: ["@chakra-ui/react"],
    extras: ["@chakra-ui/react@^3.13.0", "@emotion/react@^11.0.0"],
    label: "Chakra UI",
  },
  {
    kit: "antd",
    adapter: "@adapttable/antd",
    signals: ["antd"],
    extras: ["antd@^6.0.0"],
    label: "Ant Design",
  },
  {
    kit: "radix",
    adapter: "@adapttable/radix",
    signals: ["@radix-ui/themes"],
    extras: ["@radix-ui/themes@^3.0.0"],
    label: "Radix Themes",
  },
  {
    kit: "base-ui",
    adapter: "@adapttable/base-ui",
    signals: ["@base-ui/react"],
    extras: ["@base-ui/react@^1.6.0"],
    label: "Base UI",
  },
  {
    // shadcn/ui ships no package of its own (its components are copied into the
    // project), so it has no dependency signal. A Tailwind project is upgraded
    // to shadcn when a `components.json` (the shadcn config) is present — see
    // `runInit`. Listed here so the adapter is scaffoldable.
    kit: "shadcn",
    adapter: "@adapttable/shadcn",
    signals: [],
    extras: [],
    label: "shadcn/ui",
  },
  {
    kit: "unstyled",
    adapter: "@adapttable/unstyled",
    signals: ["tailwindcss"],
    extras: [],
    label: "Tailwind / unstyled",
  },
  {
    kit: "angular-material",
    framework: "angular",
    adapter: "@adapttable/angular-material",
    signals: ["@angular/material"],
    extras: [
      "@angular/material@^22.2.1",
      "@angular/cdk@^22.2.1",
      "@angular/forms@^22.0.0",
    ],
    label: "Angular Material",
  },
  {
    kit: "ng-bootstrap",
    framework: "angular",
    adapter: "@adapttable/ng-bootstrap",
    signals: ["@ng-bootstrap/ng-bootstrap"],
    extras: [
      "@ng-bootstrap/ng-bootstrap@^21.0.0",
      "@popperjs/core@^2.11.8",
      "@angular/forms@^22.0.0",
      "@angular/localize@^22.0.0",
    ],
    label: "ng-bootstrap",
  },
  {
    kit: "spartan",
    framework: "angular",
    adapter: "@adapttable/spartan",
    signals: ["@spartan-ng/brain"],
    extras: [
      "@spartan-ng/brain@^1.5.0",
      "@angular/cdk@^22.0.0",
      "@angular/forms@^22.0.0",
    ],
    label: "Spartan",
  },
  {
    kit: "taiga-ui",
    framework: "angular",
    adapter: "@adapttable/taiga-ui",
    signals: ["@taiga-ui/core"],
    // Taiga's packages name each other's exact release as peers, so the
    // package manager resolves the rest of the set from these ranges.
    extras: [
      "@taiga-ui/core@^5.26.0",
      "@taiga-ui/kit@^5.26.0",
      "@taiga-ui/cdk@^5.26.0",
      "@taiga-ui/i18n@^5.26.0",
      "@taiga-ui/styles@^5.26.0",
      "@taiga-ui/icons@^5.26.0",
      "@taiga-ui/event-plugins@^5.0.0",
      "@angular/cdk@^22.0.0",
      "@angular/forms@^22.0.0",
      "@angular/router@^22.0.0",
    ],
    label: "Taiga UI",
  },
  {
    kit: "ng-zorro",
    framework: "angular",
    adapter: "@adapttable/ng-zorro",
    signals: ["ng-zorro-antd"],
    // The kit targets Angular 22. Do not upgrade host peers to a newer major.
    extras: [
      "ng-zorro-antd@^22.1.1",
      "@angular/cdk@^22.0.0",
      "@angular/forms@^22.0.0",
      "@angular/router@^22.0.0",
    ],
    label: "NG-ZORRO",
  },
  {
    kit: "angular-aria",
    framework: "angular",
    adapter: "@adapttable/angular-aria",
    signals: ["@angular/aria"],
    extras: [
      "@angular/aria@^22.2.1",
      "@angular/cdk@^22.2.1",
      "@angular/forms@^22.0.0",
    ],
    label: "Angular Aria",
  },
  {
    kit: "ngx-bootstrap",
    framework: "angular",
    adapter: "@adapttable/ngx-bootstrap",
    signals: ["ngx-bootstrap"],
    extras: ["ngx-bootstrap@^22.0.0", "@angular/forms@^22.0.0"],
    label: "ngx-bootstrap",
  },
  {
    kit: "angular-cdk",
    framework: "angular",
    adapter: "@adapttable/angular-cdk",
    signals: ["@angular/cdk"],
    extras: ["@angular/cdk@^22.2.1", "@angular/forms@^22.0.0"],
    label: "Angular CDK",
  },
  {
    kit: "angular-unstyled",
    framework: "angular",
    adapter: "@adapttable/angular-unstyled",
    signals: [],
    extras: [],
    label: "Angular unstyled",
  },
  {
    kit: "nuxt-ui",
    framework: "vue",
    adapter: "@adapttable/nuxt-ui",
    signals: ["@nuxt/ui"],
    extras: [
      "@nuxt/ui@^4.11.3",
      "tailwindcss@^4.1.0",
      "@iconify-json/lucide@^1.2.0",
    ],
    label: "Nuxt UI",
  },
  {
    kit: "element-plus",
    framework: "vue",
    adapter: "@adapttable/element-plus",
    signals: ["element-plus"],
    extras: ["element-plus@^2.14.7"],
    label: "Element Plus",
  },
  {
    kit: "ant-design-vue",
    framework: "vue",
    adapter: "@adapttable/ant-design-vue",
    signals: ["ant-design-vue"],
    extras: ["ant-design-vue@^4.2.6"],
    label: "Ant Design Vue",
  },
  {
    kit: "vuetify",
    framework: "vue",
    adapter: "@adapttable/vuetify",
    signals: ["vuetify"],
    extras: ["vuetify@^4.2.4"],
    label: "Vuetify",
  },
  {
    kit: "naive-ui",
    framework: "vue",
    adapter: "@adapttable/naive-ui",
    signals: ["naive-ui"],
    extras: ["naive-ui@^2.45.3"],
    label: "Naive UI",
  },
  {
    kit: "quasar",
    framework: "vue",
    adapter: "@adapttable/quasar",
    signals: ["quasar"],
    extras: ["quasar@^2.34.0", "@quasar/vite-plugin@^2.0.2"],
    label: "Quasar",
  },
  {
    kit: "bootstrap-vue-next",
    framework: "vue",
    adapter: "@adapttable/bootstrap-vue-next",
    signals: ["bootstrap-vue-next"],
    extras: ["bootstrap-vue-next@^1.5.0", "bootstrap@^5.3.9"],
    label: "BootstrapVue Next",
  },
  {
    kit: "vuestic-ui",
    framework: "vue",
    adapter: "@adapttable/vuestic-ui",
    signals: ["vuestic-ui"],
    extras: ["vuestic-ui@^1.10.3"],
    label: "Vuestic UI",
  },
  {
    kit: "shadcn-vue",
    framework: "vue",
    adapter: "@adapttable/shadcn-vue",
    signals: [],
    extras: ["reka-ui@^2.11.0"],
    label: "shadcn-vue",
  },
  {
    kit: "reka-ui",
    framework: "vue",
    adapter: "@adapttable/reka-ui",
    signals: ["reka-ui"],
    extras: ["reka-ui@^2.11.0"],
    label: "Reka UI",
  },
  {
    kit: "vue-headless-ui",
    framework: "vue",
    adapter: "@adapttable/vue-headless-ui",
    signals: ["@headlessui/vue"],
    extras: ["@headlessui/vue@^1.7.23"],
    label: "Headless UI",
  },
  {
    kit: "vue-ark-ui",
    framework: "vue",
    adapter: "@adapttable/vue-ark-ui",
    signals: ["@ark-ui/vue"],
    extras: ["@ark-ui/vue@^5.40.3"],
    label: "Ark UI",
  },
  {
    kit: "vue-unstyled",
    framework: "vue",
    adapter: "@adapttable/vue-unstyled",
    signals: [],
    extras: [],
    label: "Vue unstyled",
  },
];

/**
 * Kits whose newest UI library needs a newer release of a host package than
 * the adapter does. A host below that release installs the library release
 * that still supports it.
 */
export const OLDER_HOST_EXTRAS: Readonly<
  Partial<
    Record<
      Kit,
      {
        /** The host package the newest library release is strict about. */
        readonly needs: string;
        /** The oldest `[major, minor]` of it that the default extras accept. */
        readonly atLeast: readonly [major: number, minor: number];
        /** What a host below that installs instead of the kit's extras. */
        readonly extras: readonly string[];
      }
    >
  >
> = {
  // Mantine 9 requires React 19.2; Mantine 8 runs on React 18 and 19.
  mantine: {
    needs: "react",
    atLeast: [19, 2],
    extras: ["@mantine/core@^8.0.0", "@mantine/hooks@^8.0.0"],
  },
};

/**
 * Packages released in step with another, which names their exact release as
 * its peer: a host that has the leader installs a missing one at the
 * leader's range.
 */
export const VERSION_LEADERS: Readonly<Record<string, string>> = {
  "@mantine/hooks": "@mantine/core",
  "@taiga-ui/kit": "@taiga-ui/core",
  "@taiga-ui/cdk": "@taiga-ui/core",
  "@taiga-ui/i18n": "@taiga-ui/core",
  "@taiga-ui/styles": "@taiga-ui/core",
  "@taiga-ui/icons": "@taiga-ui/core",
};

/**
 * The answer pnpm needs for a dependency's install script, by the kit that
 * brings it. Current pnpm ends an install on a script the project has not
 * decided on.
 */
export const PNPM_BUILD_DECISIONS: Readonly<Partial<Record<Kit, string>>> = {
  // core-js's script only prints a message, so it is declined.
  "ant-design-vue": "--allow-build='!core-js'",
  // vue-demi's script selects its Vue 3 build.
  "vuestic-ui": "--allow-build=vue-demi",
  "nuxt-ui": "--allow-build=vue-demi",
};

/**
 * The package a specifier installs: `"@scope/name@^1.2.0"` is `"@scope/name"`.
 *
 * @param specifier - A package name, with or without a version range.
 * @returns The bare package name.
 */
export function specifierName(specifier: string): string {
  const versionStart = specifier.indexOf("@", 1);
  return versionStart < 0 ? specifier : specifier.slice(0, versionStart);
}

/**
 * The oldest major of its UI library an adapter accepts, for the kits whose
 * install line names a newer one.
 */
const OLDEST_LIBRARY_MAJOR: Readonly<Partial<Record<Kit, number>>> = {
  mantine: 7,
  mui: 6,
};

/**
 * The UI library a kit is built on and the oldest major of it the adapter
 * accepts; `undefined` for a kit with no library of its own.
 *
 * @param info - The kit.
 * @returns The library's package name and that major.
 */
export function oldestLibrary(
  info: KitInfo
): { readonly library: string; readonly major: number } | undefined {
  const library = info.signals[0];
  const specifier = info.extras.find(
    (extra) => library !== undefined && specifierName(extra) === library
  );
  if (library === undefined || specifier === undefined) return undefined;
  const named = /\d+/.exec(specifier.slice(library.length))?.[0];
  const major =
    OLDEST_LIBRARY_MAJOR[info.kit] ??
    (named === undefined ? undefined : Number(named));
  return major === undefined ? undefined : { library, major };
}

/** A kit by its identifier; every identifier names one entry in {@link KITS}. */
export function kitInfo(kit: Kit): KitInfo {
  const info = KITS.find((entry) => entry.kit === kit);
  if (!info) throw new Error(`No entry in KITS for kit "${kit}"`);
  return info;
}

/**
 * The kits detection falls back on, per framework: the one a project with no
 * kit signal gets, and the kit of copied components a `components.json`
 * selects — which wins over the kit those components are built on.
 */
const FRAMEWORK_KITS: Readonly<
  Record<
    Framework,
    { readonly fallback: Kit; readonly copied?: { kit: Kit; builtOn: Kit } }
  >
> = {
  react: {
    fallback: "unstyled",
    copied: { kit: "shadcn", builtOn: "unstyled" },
  },
  angular: { fallback: "angular-unstyled" },
  vue: {
    fallback: "vue-unstyled",
    copied: { kit: "shadcn-vue", builtOn: "reka-ui" },
  },
};

/**
 * Whether a project names the kit: one of its signal packages is a dependency,
 * or it is anything but the kit a project with no signal gets.
 *
 * @param info - The kit detection settled on.
 * @param dependencies - Merged `dependencies` + `devDependencies` map.
 * @returns `false` when the kit is only the framework's fallback.
 */
export function kitWasFound(
  info: KitInfo,
  dependencies: Readonly<Record<string, string>>
): boolean {
  const { fallback } = FRAMEWORK_KITS[info.framework ?? "react"];
  return (
    info.kit !== fallback ||
    info.signals.some((pkg) => Object.hasOwn(dependencies, pkg))
  );
}

/**
 * The shadcn/ui kit — selected by `runInit` when a `components.json` is found.
 *
 * @public
 */
export const SHADCN = kitInfo("shadcn");

/**
 * Detect Angular only when both its dependency and workspace file are present.
 * Otherwise detect Vue from its declared dependency, including Nuxt apps.
 * Other projects retain the React scaffold.
 *
 * @param dependencies - Merged `dependencies` + `devDependencies` map.
 * @param options - Whether the project contains `angular.json`.
 * @returns The framework to scaffold.
 * @public
 */
export function detectFramework(
  dependencies: Readonly<Record<string, string>>,
  options?: { hasAngularJson?: boolean }
): Framework {
  if (options?.hasAngularJson && Object.hasOwn(dependencies, "@angular/core"))
    return "angular";
  if (Object.hasOwn(dependencies, "vue") || Object.hasOwn(dependencies, "nuxt"))
    return "vue";
  return "react";
}

/**
 * Detect which UI kit a project uses from its merged dependency map. The
 * first kit (in priority order) whose signal package is present wins;
 * falls back to that framework's unstyled adapter when none match. The
 * framework defaults to React for existing callers.
 *
 * shadcn/ui ships no package of its own, so it has no dependency signal —
 * pass `hasComponentsJson` (the presence of shadcn's `components.json`)
 * and a Tailwind project resolves to the shadcn adapter, exactly as
 * `runInit` does.
 *
 * @param dependencies - Merged `dependencies` + `devDependencies` map.
 * @param options - Extra detection context beyond the dependency map.
 * @returns The chosen {@link KitInfo}.
 * @public
 */
export function detectKit(
  dependencies: Readonly<Record<string, string>>,
  options?: { hasComponentsJson?: boolean; framework?: Framework }
): KitInfo {
  const framework = options?.framework ?? "react";
  const { fallback, copied } = FRAMEWORK_KITS[framework];
  const copiedKit = options?.hasComponentsJson && copied ? copied : undefined;
  for (const info of KITS) {
    if ((info.framework ?? "react") !== framework) continue;
    if (info.signals.some((pkg) => Object.hasOwn(dependencies, pkg))) {
      return info.kit === copiedKit?.builtOn ? kitInfo(copiedKit.kit) : info;
    }
  }
  return kitInfo(copiedKit?.kit ?? fallback);
}

/**
 * Merge a package.json's `dependencies` and `devDependencies` into one map.
 *
 * @param pkg - A parsed package.json (or a partial of it).
 * @returns The merged dependency map.
 * @public
 */
export function mergeDependencies(pkg: {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}): Record<string, string> {
  return { ...pkg.dependencies, ...pkg.devDependencies };
}
