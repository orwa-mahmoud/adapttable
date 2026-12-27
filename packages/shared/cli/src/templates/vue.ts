import type { Kit, KitInfo } from "../detect";
import {
  columnRows,
  DOCS_ORIGIN,
  featureCalls,
  featureImports,
  type FrameworkTemplate,
  peopleRows,
  personInterface,
  type ScaffoldFile,
} from "../starter";

/** The application root a kit's components render inside, by kit. */
const ROOTS: Partial<
  Record<Kit, { import: string; open: string; close: string }>
> = {
  vuetify: {
    import: 'import { VApp } from "vuetify/components/VApp";\n',
    open: "  <VApp>\n",
    close: "  </VApp>\n",
  },
  // UApp draws no element of its own to carry a class, so a div holds the
  // stacking context Nuxt UI's overlays need.
  "nuxt-ui": {
    import: 'import UApp from "@nuxt/ui/components/App.vue";\n',
    open: '  <UApp><div class="isolate">\n',
    close: "  </div></UApp>\n",
  },
};

/** Native Vue SFC; all state stays in the host's data and feature declarations. */
function component(info: KitInfo): string {
  const root = ROOTS[info.kit];
  return `<script setup lang="ts">
import { DataTable } from "${info.adapter}";
${featureImports(info)}import { filters } from "${info.adapter}/filters";
import type { ColumnDef } from "@adapttable/vue";
${root?.import ?? ""}
${personInterface()}
const people: Person[] = [
${peopleRows("  ")}];
const columns: ColumnDef<Person>[] = [
${columnRows("  ")}];
const rowKey = (row: Person) => row.id;
const features = [
  ${featureCalls()},
  filters<Person>([{ key: "name", type: "text", label: "Name" }]),
];
</script>

<template>
${root?.open ?? ""}  <DataTable :data="people" :columns="columns" :row-key="rowKey" :features="features" />
${root?.close ?? ""}</template>
`;
}

/** The global styles, plugin import and plugin install a kit needs, by kit. */
const KIT_SETUP: Partial<
  Record<Kit, { style: string; imports: string; install: string }>
> = {
  "element-plus": {
    style: 'import "element-plus/dist/index.css";\n',
    imports: "",
    install: "  void app;",
  },
  vuetify: {
    style: 'import "vuetify/styles";\n',
    imports:
      'import { createVuetify } from "vuetify/framework";\nimport { aliases, mdi } from "vuetify/iconsets/mdi-svg";\n',
    install:
      '  app.use(createVuetify({ icons: { defaultSet: "mdi", aliases, sets: { mdi } } }));',
  },
  quasar: {
    style: 'import "quasar/dist/quasar.css";\n',
    imports: 'import { Quasar } from "quasar";\n',
    install: "  app.use(Quasar, { config: {} });",
  },
  "nuxt-ui": {
    style: 'import "./adapttable.css";\n',
    imports: 'import ui from "@nuxt/ui/vue-plugin";\n',
    install: "  app.use(ui);",
  },
  "bootstrap-vue-next": {
    style:
      'import "bootstrap/dist/css/bootstrap.min.css";\nimport "bootstrap-vue-next/dist/bootstrap-vue-next.css";\n',
    imports: 'import { createBootstrap } from "bootstrap-vue-next";\n',
    install: "  app.use(createBootstrap());",
  },
  "vuestic-ui": {
    style: 'import "vuestic-ui/dist/vuestic-ui.css";\n',
    imports: 'import { createVuestic } from "vuestic-ui";\n',
    install: "  app.use(createVuestic());",
  },
};

/** Host-owned registration and global kit styles; existing host files are untouched. */
function installer(info: KitInfo): string {
  const setup = KIT_SETUP[info.kit];
  const styles =
    info.kit === "vue-unstyled" || info.kit === "nuxt-ui"
      ? ""
      : `import "${info.adapter}/styles.css";\n`;
  const install =
    setup?.install ??
    "  // This kit needs no application plugin. Keep host theme/locale providers as needed.\n  void app;";
  return `${setup?.style ?? ""}${styles}${setup?.imports ?? ""}import type { App } from "vue";

/** Call once on your app, before mounting the generated PeopleTable. */
export function installAdaptTable(app: App): void {
${install}
}
`;
}

/** The Vite build plugins a kit needs, by kit. */
const VITE_FILES: Partial<Record<Kit, readonly ScaffoldFile[]>> = {
  "nuxt-ui": [
    {
      path: "src/adapttable.css",
      contents:
        '@import "tailwindcss";\n@import "@nuxt/ui";\n@import "@adapttable/nuxt-ui/styles.css";\n',
    },
    {
      path: "adapttable.vite.ts",
      contents:
        'import ui from "@nuxt/ui/vite";\nimport vue from "@vitejs/plugin-vue";\n\n// Router-less starter. Enable router integration if your host uses Vue Router.\nexport const adaptTableViteConfig = { plugins: [vue(), ui({ router: false, prose: true })], resolve: { dedupe: ["vue", "@nuxt/ui"] } };\n',
    },
  ],
  quasar: [
    {
      path: "adapttable.vite.ts",
      contents:
        'import { quasar, transformAssetUrls } from "@quasar/vite-plugin";\nimport vue from "@vitejs/plugin-vue";\n\nexport const adaptTableViteConfig = { plugins: [vue({ template: { transformAssetUrls } }), quasar()], resolve: { dedupe: ["vue"] } };\n',
    },
  ],
};

/** The docs page that covers a kit's setup, where its slug is not the kit id. */
const GUIDE_SLUGS: Partial<Record<Kit, string>> = {
  "vue-headless-ui": "headless-ui",
  "vue-ark-ui": "ark-ui",
};

/** The address of the guide that covers a Vue kit's provider and styles. */
export function vueKitGuideUrl(kit: Kit): string {
  return `${DOCS_ORIGIN}/vue/${GUIDE_SLUGS[kit] ?? kit}/`;
}

/** The Vue starter: one SFC plus the plain Vue/Vite setup its kit needs. */
export const VUE_TEMPLATE: FrameworkTemplate = {
  label: "Vue",
  bindings: ["@adapttable/vue", "vue@^3.5.18"],
  keepsHostPeers: true,
  component,
  componentPath: "src/PeopleTable.vue",
  setupFiles: (info) => [
    { path: "src/adapttable.ts", contents: installer(info) },
    ...(VITE_FILES[info.kit] ?? []),
  ],
  hostSetup: (info) => [
    '3. Import PeopleTable from "./PeopleTable.vue" and render <PeopleTable /> in your Vue component.',
    '   In src/main.ts: import { installAdaptTable } from "./adapttable"; call installAdaptTable(app) before app.mount().',
    ...(VITE_FILES[info.kit]
      ? [
          '   Merge adaptTableViteConfig from "./adapttable.vite.ts" into vite.config.ts with Vite mergeConfig. This includes the Vue compiler; do not register it twice.',
        ]
      : []),
    "   Provider and style setup: src/adapttable.ts.",
  ],
  guideUrl: (info) => vueKitGuideUrl(info.kit),
};
