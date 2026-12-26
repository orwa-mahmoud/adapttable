#!/usr/bin/env node
/**
 * Write the ngx-bootstrap kit's copy of the files both Bootstrap kits share.
 *
 * Both kits draw the same Bootstrap markup and differ in the library that
 * opens their menus, dialogs and dropdowns. A file that reaches neither
 * library is written once, in the ng-bootstrap kit, and this writes the
 * ngx-bootstrap copy with that kit's name filled in. `OWN_FILES` lists what
 * each kit writes for itself; every other source file is shared, so a new one
 * is shared until it is listed. A component that is Bootstrap markup alone, with
 * nothing of either kit in it, belongs in `angular/src/bootstrap` instead: both
 * kits import it from `@adapttable/angular/adapter`.
 *
 * Run it after editing a shared file:
 *
 *     node scripts/angular-bootstrap-shared.mjs
 *
 * `scripts/angular-bootstrap-shared.test.mjs` fails when a copy is stale.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { format, resolveConfig } from "prettier";

const PACKAGES = fileURLToPath(new URL("../packages/angular", import.meta.url));

/** The kit the shared files are written in. */
export const SOURCE_KIT = path.join(PACKAGES, "adapter-ng-bootstrap");
/** The kit that receives them. */
export const COPY_KIT = path.join(PACKAGES, "adapter-ngx-bootstrap");

/** Folders that hold no source. */
const SKIPPED = new Set([
  ".angular",
  ".turbo",
  "coverage",
  "dist",
  "node_modules",
]);

/** Files a build writes into a kit's folder: absent before the first one. */
export const BUILD_OUTPUTS = ["styles.css"];

/**
 * Files each kit writes for itself: its overlays, its library's controls and
 * setup, the tests of both, and what its build writes.
 *
 * @type {ReadonlySet<string>}
 */
export const OWN_FILES = new Set([
  "assistant/assistant.test.ts",
  "assistant/assistant.ts",
  "context-menu/menu.ts",
  "header-filters/headerFilterControls.ts",
  "header-filters/headerFilterTrigger.ts",
  "row-reorder/rowMoveMenu.ts",
  "row-reorder/rowReorder.test.ts",
  "src/actions.test.ts",
  "src/bootstrap.test.ts",
  "src/columnMenu.test.ts",
  "src/commandPalette.test.ts",
  "src/components/bootstrapModal.ts",
  "src/components/bootstrapPositioning.test.ts",
  "src/components/bootstrapPositioning.ts",
  "src/components/columnMenu.ts",
  "src/components/filterPanel.ts",
  "src/components/filterPopover.ts",
  "src/components/kitTooltip.ts",
  "src/components/paginationFooter.ts",
  "src/components/rowActionButtons.html",
  "src/components/rowActionButtons.ts",
  "src/components/savedViewsMenu.ts",
  "src/components/scrollElement.test.ts",
  "src/conformance.test.ts",
  "src/contextMenu.test.ts",
  "src/dataTable.hydration.ssr.test.ts",
  "src/dataTable.ssr.test.ts",
  "src/dataTable.test.ts",
  "src/dataTable.ts",
  "src/dataTiers.test.ts",
  "src/entryPointBoundaries.test.ts",
  "src/featureRecomposition.test.ts",
  "src/filterHeaderRow.test.ts",
  "src/filters.test.ts",
  "src/index.ts",
  "src/library-environment.test.ts",
  "src/libraryEnvironment.ts",
  "src/toolbar.test.ts",
  ...BUILD_OUTPUTS,
  "testUtils.ts",
  "vitest.setup.ts",
]);

/**
 * One line a kit's library needs otherwise, inside a file they share.
 *
 * @type {Readonly<Record<string, readonly (readonly [string, string])[]>>}
 */
export const EDITS = {
  "src/serverSource.hydration.ssr.test.ts": [
    ['import "@angular/localize/init";\n', ""],
  ],
  "command-palette/palette.ts": [
    [
      "      onClose: () => this.props().onClose(),\n",
      '      onClose: () => this.props().onClose(),\n      dir: () => this.props().dir ?? "ltr",\n',
    ],
  ],
  "src/components/filterTreeBuilder.ts": [
    [
      'import { NgbCollapse } from "@ng-bootstrap/ng-bootstrap/collapse";',
      'import { CollapseDirective } from "ngx-bootstrap/collapse";',
    ],
    ["NgTemplateOutlet, NgbCollapse", "NgTemplateOutlet, CollapseDirective"],
    [
      '[ngbCollapse]="!p.expanded" [animation]="false"',
      '[collapse]="!p.expanded" [isAnimated]="false"',
    ],
  ],
};

/** @param {string} file */
function noteFor(file) {
  const note = `Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.`;
  if (file.endsWith(".html")) return `<!-- ${note} -->\n`;
  return file.endsWith(".css") ? `/* ${note} */\n` : `// ${note}\n`;
}

/**
 * The files both kits share, by their path inside a kit.
 *
 * @returns {string[]}
 */
export function sharedFiles() {
  return readdirSync(SOURCE_KIT, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(?:css|html|ts)$/u.test(entry.name))
    .map((entry) =>
      path
        .relative(SOURCE_KIT, path.join(entry.parentPath, entry.name))
        .replaceAll(path.sep, "/")
    )
    .filter(
      (file) =>
        !file.split("/").some((part) => SKIPPED.has(part)) &&
        !OWN_FILES.has(file)
    )
    .sort((a, b) => a.localeCompare(b));
}

/**
 * The ngx-bootstrap copy of one shared file.
 *
 * @param {string} file
 * @returns {Promise<string>}
 */
export async function copyOf(file) {
  let text = readFileSync(path.join(SOURCE_KIT, file), "utf8");
  for (const [from, to] of EDITS[file] ?? []) {
    if (text.split(from).length !== 2)
      throw new Error(`${file}: expected once, to edit it: ${from.trim()}`);
    text = text.replace(from, to);
  }
  text = text
    .replaceAll("ng-bootstrap", "ngx-bootstrap")
    .replaceAll("ngBootstrap", "ngxBootstrap");
  const target = path.join(COPY_KIT, file);
  return format(noteFor(file) + text, {
    ...(await resolveConfig(target)),
    filepath: target,
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = sharedFiles();
  for (const file of files) {
    const target = path.join(COPY_KIT, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, await copyOf(file));
  }
  console.log(`wrote ${files.length} shared files into the ngx-bootstrap kit`);
}
