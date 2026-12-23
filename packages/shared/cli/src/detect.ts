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
    extras: ["@mantine/hooks"],
    label: "Mantine",
  },
  {
    kit: "mui",
    adapter: "@adapttable/mui",
    signals: ["@mui/material"],
    extras: [],
    label: "Material UI",
  },
  {
    kit: "chakra",
    adapter: "@adapttable/chakra",
    signals: ["@chakra-ui/react"],
    // Chakra v3's own peers — without @emotion/react the printed install
    // command produced a broken setup.
    extras: ["@emotion/react"],
    label: "Chakra UI",
  },
  {
    kit: "antd",
    adapter: "@adapttable/antd",
    signals: ["antd"],
    extras: [],
    label: "Ant Design",
  },
  {
    kit: "radix",
    adapter: "@adapttable/radix",
    signals: ["@radix-ui/themes"],
    extras: [],
    label: "Radix Themes",
  },
  {
    kit: "base-ui",
    adapter: "@adapttable/base-ui",
    signals: ["@base-ui/react"],
    extras: [],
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
      "bootstrap@^5.3.8",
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
      "tailwindcss@^4.0.0",
      "clsx@^2.1.1",
      "tw-animate-css@^1.0.0",
    ],
    label: "Spartan",
  },
  {
    kit: "taiga-ui",
    framework: "angular",
    adapter: "@adapttable/taiga-ui",
    signals: ["@taiga-ui/core"],
    // Include required native peer closure for managers without peer auto-install.
    extras: [
      "@taiga-ui/core@5.26.0",
      "@taiga-ui/kit@5.26.0",
      "@taiga-ui/cdk@5.26.0",
      "@taiga-ui/i18n@5.26.0",
      "@taiga-ui/styles@5.26.0",
      "@taiga-ui/design-tokens@~0.320.0",
      "@taiga-ui/icons@5.26.0",
      "@taiga-ui/event-plugins@^5.0.0",
      "@taiga-ui/polymorpheus@^5.0.1",
      "@taiga-ui/font-watcher@~0.6.0",
      "@maskito/angular@^5.5.0",
      "@maskito/core@^5.5.0",
      "@maskito/kit@^5.5.0",
      "@maskito/phone@^5.5.0",
      "libphonenumber-js@^1.13.14",
      "@ng-web-apis/common@^5.3.0",
      "@ng-web-apis/intersection-observer@^5.3.0",
      "@ng-web-apis/mutation-observer@^5.3.0",
      "@ng-web-apis/platform@^5.3.0",
      "@ng-web-apis/resize-observer@^5.3.0",
      "@ng-web-apis/screen-orientation@^5.3.0",
      "@types/dom-speech-recognition@^0.0.12",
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
      "@angular/aria@22.2.1",
      "@angular/cdk@22.2.1",
      "@angular/forms@^22.0.0",
    ],
    label: "Angular Aria",
  },
  {
    kit: "ngx-bootstrap",
    framework: "angular",
    adapter: "@adapttable/ngx-bootstrap",
    signals: ["ngx-bootstrap"],
    extras: ["ngx-bootstrap@22.0.0", "@angular/forms@^22.0.0"],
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
      "unifont@0.7.4",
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
    extras: ["quasar@2.34.0", "@quasar/vite-plugin@^2.0.2"],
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
