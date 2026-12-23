import { describe, expect, it } from "vitest";

import { migrateColumnLayoutFile } from "./migrateColumnLayout";

const noTemplate = () => undefined;
const migrate = (source: string) => migrateColumnLayoutFile(source, noTemplate);

describe("migrateColumnLayoutFile", () => {
  it("composes the feature in a Vue table that passes a layout", () => {
    const source = `<script setup lang="ts">
import { DataTable } from "@adapttable/quasar";
import { selection } from "@adapttable/quasar/selection";

const layout = { hidden: ["email"] };
const features = [selection()];
</script>

<template>
  <DataTable :data="rows" :features="features" :default-column-layout="layout" />
</template>
`;
    const result = migrate(source);
    expect(result.issues).toEqual([]);
    expect(result.code).toBe(
      source
        .replace(
          'from "@adapttable/quasar";\n',
          'from "@adapttable/quasar";\nimport { columnLayout } from "@adapttable/quasar/column-layout";\n'
        )
        .replace("[selection()]", "[columnLayout(), selection()]")
    );
    expect(migrate(result.code).changed).toBe(false);
  });

  it("imports the feature under another name where the host's layout has its name", () => {
    const { code } = migrate(`<script setup>
import { DataTable } from '@adapttable/vuetify'
const columnLayout = shallowRef({ order: ['name'] })
</script>
<template>
  <DataTable v-model:column-layout="columnLayout" :features="[]" />
</template>
`);
    expect(code).toContain(
      "import { columnLayout as applyColumnLayout } from '@adapttable/vuetify/column-layout'\n"
    );
    expect(code).toContain(':features="[applyColumnLayout()]"');
    expect(migrate(code).changed).toBe(false);
  });

  it("keeps a multi-line array of a typed class member one entry to a line", () => {
    const { code } =
      migrate(`import { AdaptDataTable } from "@adapttable/ng-zorro";
@Component({
  template: \`<adapt-data-table [features]="features" [columnLayout]="layout()" />\`,
})
export class People {
  readonly features: readonly AdaptTableFeature<Person>[] = [
    selection(),
    filters(),
  ];
}
`);
    expect(code).toContain(`= [
    columnLayout(),
    selection(),
    filters(),
  ];`);
  });

  it("reads the template file an Angular component names", () => {
    const source = `import { AdaptDataTable } from "@adapttable/angular-material";
@Component({ templateUrl: "./people.html" })
export class People {
  readonly features = computed(() => [selection()]);
}
`;
    const read = (path: string) =>
      path === "./people.html"
        ? '<adapt-data-table [defaultColumnLayout]="layout" />'
        : undefined;
    expect(migrateColumnLayoutFile(source, read).code).toContain(
      "computed(() => [columnLayout(), selection()])"
    );
    expect(migrate(source).changed).toBe(false);
  });

  it("composes the feature in a render function's props", () => {
    const { code } = migrate(`import { DataTable } from "@adapttable/naive-ui";
export default () =>
  h(DataTable, { data, defaultColumnLayout: layout, features: [selection()] });
`);
    expect(code).toContain("features: [columnLayout(), selection()]");
  });

  it("names the table when it cannot tell which features are its own", () => {
    const table = (features: string) => `<script setup>
import { DataTable } from "@adapttable/reka-ui";
${features}
</script>
<template><DataTable :features="features" :column-layout="layout" /></template>
`;
    for (const features of [
      'import { features } from "./features";',
      "const people = { features: [selection()] };\nconst teams = { features: [] };",
    ]) {
      const source = table(features);
      const result = migrate(source);
      expect(result.code).toBe(source);
      expect(result.issues).toHaveLength(1);
      expect(result.issues[0]?.message).toContain(
        "columnLayout() from @adapttable/reka-ui/column-layout"
      );
      expect(result.issues[0]?.line).toBe(
        source.slice(0, source.indexOf(":column-layout")).split("\n").length
      );
    }
  });

  it.each([
    [
      "a table with a feature that applies the layout",
      'import { DataTable } from "@adapttable/quasar";\nconst features = [resizableColumns()];\nh(DataTable, { features, columnLayout: layout });',
    ],
    [
      "a table that passes no layout",
      'import { DataTable } from "@adapttable/quasar";\nconst features = [selection()];\nh(DataTable, { features });',
    ],
    [
      "a table that only listens for a layout",
      '<script setup>\nimport { DataTable } from "@adapttable/quasar";\nconst features = [];\n</script>\n<template><DataTable :features="features" @update:column-layout="save" /></template>',
    ],
    [
      "a React table",
      'import { DataTable } from "@adapttable/mui";\nconst features = [];\nconst table = <DataTable features={features} columnLayout={layout} />;',
    ],
  ])("leaves %s alone", (_, source) => {
    expect(migrate(source)).toEqual({
      code: source,
      changed: false,
      movedImports: 0,
      issues: [],
    });
  });
});
