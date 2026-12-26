import { describe, expect, it } from "vitest";

import { migrateV5Source } from "./migrateV5";

describe("migrateV5Source", () => {
  it("moves each value to the entry that serves it and keeps table names", () => {
    const result = migrateV5Source(
      'import { createBasicTableEngine, createTableEngine, rowsToCsv, aggregate, resolveLabels, approvalReview } from "@adapttable/core";\n'
    );
    expect(result.code).toBe(
      'import { createBasicTableEngine } from "@adapttable/core";\n' +
        'import { approvalReview } from "@adapttable/core/binding";\n' +
        'import { createTableEngine } from "@adapttable/core/engine";\n' +
        'import { rowsToCsv } from "@adapttable/core/export";\n' +
        'import { aggregate } from "@adapttable/core/grouping";\n' +
        'import { resolveLabels } from "@adapttable/core/locale";\n'
    );
    expect(result.changed).toBe(true);
    expect(result.movedImports).toBe(5);
    expect(result.issues).toEqual([]);
  });

  it("renames the column helper and keeps the local name", () => {
    for (const pkg of [
      "@adapttable/core",
      "@adapttable/react",
      "@adapttable/vue",
    ]) {
      const result = migrateV5Source(`import { computed } from "${pkg}";\n`);
      expect(result.code).toBe(
        `import { computedColumn as computed } from "${pkg}";\n`
      );
      expect(result.changed).toBe(true);
    }
  });

  it("renames the v5 aliases, type imports included", () => {
    expect(
      migrateV5Source(
        'import type { AggregateFn } from "@adapttable/core/query";\n'
      ).code
    ).toBe(
      'import type { AggregateName as AggregateFn } from "@adapttable/core/query";\n'
    );
    expect(
      migrateV5Source('import { type Density } from "@adapttable/react";\n')
        .code
    ).toBe(
      'import { type TableDensity as Density } from "@adapttable/react";\n'
    );
  });

  it("leaves type imports on the main entry", () => {
    const source =
      'import type { TableEngine, RowsToCsvOptions } from "@adapttable/core";\n';
    const result = migrateV5Source(source);
    expect(result.code).toBe(source);
    expect(result.changed).toBe(false);
    expect(result.movedImports).toBe(0);
  });

  it.each([
    "angular-aria",
    "angular-cdk",
    "angular-material",
    "angular-unstyled",
    "ng-bootstrap",
    "ng-zorro",
    "ngx-bootstrap",
    "spartan",
    "taiga-ui",
  ])(
    "takes the editing options type from the entry that has it for %s",
    (kit) => {
      expect(
        migrateV5Source(
          `import { editing, type EditingLifecycleExtras } from "@adapttable/${kit}/editing";\n`
        ).code
      ).toBe(
        `import { editing } from "@adapttable/${kit}/editing";\n` +
          'import { type EditingOptions as EditingLifecycleExtras } from "@adapttable/angular/features";\n'
      );
    }
  );

  it.each([
    "ant-design-vue",
    "element-plus",
    "naive-ui",
    "nuxt-ui",
    "quasar",
    "reka-ui",
    "shadcn-vue",
    "vue-headless-ui",
    "vue-unstyled",
    "vuetify",
  ])("renames the editing options type on %s's batch-editing entry", (kit) => {
    const from = `@adapttable/${kit}/batch-editing`;
    expect(
      migrateV5Source(
        `import { batchEditing, type EditingLifecycleExtras } from "${from}";\n`
      ).code
    ).toBe(
      `import { batchEditing, type EditingOptions as EditingLifecycleExtras } from "${from}";\n`
    );
  });

  it("renames Vue's selection and editing option types", () => {
    expect(
      migrateV5Source(
        'import type { EditingLifecycleExtras, VueSelectionOptions } from "@adapttable/vue/features";\n'
      ).code
    ).toBe(
      'import type { EditingOptions as EditingLifecycleExtras, SelectionFeatureOptions as VueSelectionOptions } from "@adapttable/vue/features";\n'
    );
  });

  it("leaves a file with nothing to move untouched", () => {
    const source =
      'import { createBasicTableEngine } from "@adapttable/core";\nconst x = 1;\n';
    const result = migrateV5Source(source);
    expect(result.code).toBe(source);
    expect(result.changed).toBe(false);
  });
});
