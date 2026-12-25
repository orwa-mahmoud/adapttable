#!/usr/bin/env node
/**
 * Regenerate `llms-full.txt` by concatenating the markdown docs, so the
 * LLM-facing "all docs in one file" can never drift from `docs/`.
 *
 * Runs automatically inside the docs build (apps/docs/sync-docs.mjs) and
 * standalone via `node scripts/build-llms-full.mjs`.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { ANGULAR_DOCS } from "./angular-docs.mjs";
import { docsFiles } from "./docs-files.mjs";
import { siteUrl } from "./site.mjs";
import { VUE_DOCS } from "./vue-docs.mjs";

const HEADER = `# AdaptTable — full documentation

> AdaptTable v3 documentation: a framework-neutral data engine in @adapttable/core, headless React, Angular and Vue bindings, and native table adapters. React kits include Mantine, MUI, Chakra UI, Ant Design, Radix Themes, Base UI, shadcn/ui and unstyled Tailwind. Angular kits include native unstyled, NG-ZORRO, Material, ng-bootstrap, ngx-bootstrap, Spartan, Taiga UI, Aria and CDK. Individually imported features include filtering, grouping, pivot tables, formulas, editing, virtualization and export. Responsive mobile cards, URL state, i18n/RTL and optional provider-neutral AI sessions. MIT licensed; applications own data and persistence.

Start with your framework's getting-started and the shared concepts for package ownership, then features for opt-in composition. The Angular binding, all nine native kits and @adapttable/ai-angular are available on npm. The Angular 0.5 binding changes canonical import paths; use its migration guide and compatible kit releases when upgrading. Vue has a published public binding and thirteen kits — native Unstyled, Ant Design Vue, Ark UI, BootstrapVue Next, Element Plus, Headless UI, Naive UI, Nuxt UI, Quasar, Reka UI, shadcn-vue, Vuestic UI and Vuetify — each covering the full feature set with its own controls, plus optional agents, assistant UI and speech through @adapttable/ai-vue. The Vue packages are published on npm. Use the v2-to-v3 migration guide when upgrading React; historical migration examples describe their named versions, not current import paths. This file is generated from the canonical guides; the linked index is at ${siteUrl("/llms.txt")}.

`;

/** Docs in reading order. Each file's own H1 is kept as the section break. */
export const DOCS = [
  "getting-started.md",
  "mantine.md",
  "mui.md",
  "chakra.md",
  "antd.md",
  "radix.md",
  "base-ui.md",
  "shadcn.md",
  "unstyled.md",
  "concepts.md",
  "features.md",
  "data-tiers.md",
  "headless.md",
  "custom-table-source.md",
  "building-an-adapter.md",
  "columns.md",
  "column-groups.md",
  "sparkline.md",
  "sorting.md",
  "search.md",
  "filtering.md",
  "filter-tree.md",
  "header-filters.md",
  "host-controls.md",
  "custom-layouts.md",
  "custom-filter-types.md",
  "pagination.md",
  "selection.md",
  "row-actions.md",
  "row-expansion.md",
  "nested-tables.md",
  "cell-editing.md",
  "row-reordering.md",
  "row-pinning.md",
  "pinned-summary-rows.md",
  "row-spanning.md",
  "full-width-rows.md",
  "row-styling.md",
  "cell-navigation.md",
  "row-grouping.md",
  "aggregation.md",
  "pivot.md",
  "formulas.md",
  "tree-data.md",
  "column-management.md",
  "saved-views.md",
  "virtualization.md",
  "mobile.md",
  "url-state.md",
  "exporting.md",
  "export-xlsx.md",
  "export-pdf.md",
  "ssr-rsc.md",
  "server-queries.md",
  "agent-capabilities.md",
  "ai.md",
  "ai-integrations.md",
  "ai-http.md",
  "ai-voice.md",
  "customization.md",
  "toolbar-and-view-controls.md",
  "command-palette.md",
  "i18n-rtl.md",
  "accessibility.md",
  "realtime.md",
  "api.md",
  "faq.md",
  "limitations.md",
  "comparison.md",
  "migrate-from-mantine-datatable.md",
  "migrate-from-mui-x-datagrid.md",
  "migrate-from-tanstack-table.md",
  "migrate-from-mui-datatables.md",
  "migrate-from-material-table.md",
  "migrate-from-ag-grid.md",
  "migrate-from-v5.md",
  "migrate-from-v3.md",
  "migrate-from-v4.md",
  "migrate-from-v2.md",
  "migrate-from-v1.md",
  "versioning.md",
  ...ANGULAR_DOCS,
  ...VUE_DOCS,
];

/**
 * Docs pages that exist on disk but are missing from {@link DOCS}.
 *
 * The reading order is the third registration a guide needs, after its
 * title and description. A warning here is how a page shipped in the
 * sidebar and `llms.txt` while staying out of `llms-full.txt`.
 */
export function unlistedDocs(docsDir) {
  const listed = new Set(DOCS);
  return docsFiles(docsDir).filter((file) => !listed.has(file));
}

/** Rebuild `<repoRoot>/llms-full.txt` from `<repoRoot>/docs`. */
export function buildLlmsFull(repoRoot) {
  const docsDir = join(repoRoot, "docs");
  const unlisted = unlistedDocs(docsDir);
  if (unlisted.length > 0) {
    throw new Error(
      `docs missing from the DOCS reading order — add them: ${unlisted.join(", ")}`
    );
  }
  const sections = DOCS.map((name) =>
    readFileSync(join(docsDir, name), "utf8").trim()
  );
  writeFileSync(
    join(repoRoot, "llms-full.txt"),
    `${HEADER}\n---\n\n${sections.join("\n\n---\n\n")}\n`
  );
  return DOCS.length;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const count = buildLlmsFull(process.cwd());
  console.log(`llms-full.txt rebuilt from ${count} docs.`);
}
