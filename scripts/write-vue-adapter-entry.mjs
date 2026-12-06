/**
 * Thin public `@adapttable/vue/adapter` entry: re-exports the lean impl and
 * keeps moved chrome/mount values on the front door without pulling their
 * chunks into the impl graph consumers load for a plain table.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] ?? process.cwd();

const ESM = `export * from "./adapterImpl.js";
export { mountGrouping } from "./adapter/grouping-mount.js";
export { GroupingPanelChrome } from "./adapter/grouping-panel.js";
export { RowReorderChrome } from "./adapter/row-reorder.js";
`;

const CJS = `"use strict";
const impl = require("./adapterImpl.cjs");
const groupingMount = require("./adapter/grouping-mount.cjs");
const groupingPanel = require("./adapter/grouping-panel.cjs");
const rowReorder = require("./adapter/row-reorder.cjs");
const { default: _default, ...named } = impl;
module.exports = {
  ...named,
  mountGrouping: groupingMount.mountGrouping,
  GroupingPanelChrome: groupingPanel.GroupingPanelChrome,
  RowReorderChrome: rowReorder.RowReorderChrome,
};
`;

for (const dir of ["dist", "dist/dev"]) {
  const base = join(root, dir);
  writeFileSync(join(base, "adapter.js"), ESM);
  writeFileSync(join(base, "adapter.cjs"), CJS);
  // Keep tsdown's rolled adapter.d.ts so Vue SFCs resolve `defineProps` types.
}
