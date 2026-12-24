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

  describe("in a file with two tables", () => {
    const two = (people: string, teams: string) => `<script setup lang="ts">
import { DataTable } from "@adapttable/quasar";
import { columnMenu } from "@adapttable/quasar/column-menu";

const peopleFeatures = ${people};
const teamFeatures = ${teams};
</script>

<template>
  <DataTable :features="peopleFeatures" :default-column-layout="people" />
  <DataTable :data="rows > 1 ? rows : []" :features="teamFeatures" :column-layout="teams" />
</template>
`;

    it("changes the table whose own features apply no layout", () => {
      const source = two(
        "[columnMenu()]",
        "[\n  // The team's own.\n  selection(),\n]"
      );
      const result = migrate(source);
      expect(result.issues).toEqual([]);
      expect(result.code).toContain("peopleFeatures = [columnMenu()]");
      expect(result.code).toContain("teamFeatures = [\n  columnLayout(),\n");
      expect(result.code.match(/import \{ columnLayout \}/g)).toHaveLength(1);
      expect(migrate(result.code)).toMatchObject({
        changed: false,
        issues: [],
      });
    });

    it("uses the import the file has", () => {
      const source = two("[columnLayout()]", "[selection()]").replace(
        'import { columnMenu } from "@adapttable/quasar/column-menu";',
        'import { columnLayout } from "@adapttable/quasar/column-layout";'
      );
      const { code } = migrate(source);
      expect(code).toContain("teamFeatures = [columnLayout(), selection()]");
      expect(code.match(/column-layout"/g)).toHaveLength(1);
    });

    it("changes one table and says why it left the other", () => {
      const source = two("[selection()]", "featuresFor(teams)");
      const result = migrate(source);
      expect(result.code).toContain(
        "peopleFeatures = [columnLayout(), selection()]"
      );
      expect(result.issues).toHaveLength(1);
      expect(result.issues[0]?.line).toBe(
        source.slice(0, source.indexOf(":column-layout")).split("\n").length
      );
      expect(result.issues[0]?.message).toContain(
        "left as it is: its features are not written as one array"
      );
    });

    it("reports a table the other's layout feature does not cover", () => {
      const result = migrate(two("[columnMenu()]", "featuresFor(teams)"));
      expect(result.changed).toBe(false);
      expect(result.issues).toHaveLength(1);
    });

    it("tells render functions apart", () => {
      const { code, issues } =
        migrate(`import { DataTable } from "@adapttable/naive-ui";
export const People = () =>
  h(DataTable, { data, columnLayout: layout, features: [resizableColumns()] });
export const Teams = () =>
  h(DataTable, { data, columnLayout: layout, features: [selection()] });
`);
      expect(issues).toEqual([]);
      expect(code).toContain("features: [resizableColumns()]");
      expect(code).toContain("features: [columnLayout(), selection()]");
    });

    it("names the template and the line of a table it leaves", () => {
      const template = `<adapt-data-table [features]="people" [columnLayout]="layout" />
<adapt-data-table [features]="teams()" [columnLayout]="layout" />
<adapt-data-table [features]="shared.features" [columnLayout]="layout" />
`;
      const source = `import { AdaptDataTable } from "@adapttable/angular-material";
@Component({ templateUrl: "./pages.html" })
export class Pages {
  readonly people = [columnMenu()];
  readonly teams = computed(() => [selection()]);
}
`;
      const result = migrateColumnLayoutFile(source, () => template);
      expect(result.code).toContain("people = [columnMenu()]");
      expect(result.code).toContain(
        "computed(() => [columnLayout(), selection()])"
      );
      expect(result.issues.map(({ line }) => line)).toEqual([2]);
      expect(result.issues[0]?.message).toContain("./pages.html:3:");
    });
  });

  it("leaves a table alone in a file that mixes two kits, and says so", () => {
    const result = migrate(`<script setup>
import { DataTable } from "@adapttable/quasar";
import { DataTable as Other } from "@adapttable/vuetify";
const features = [selection()];
</script>
<template><DataTable :features="features" :column-layout="layout" /></template>
`);
    expect(result.changed).toBe(false);
    expect(result.issues[0]?.message).toContain("more than one kit");
  });

  it("writes the import after an array that stands before it", () => {
    const { code } =
      migrate(`<template><DataTable :features="[selection()]" :column-layout="layout" /></template>
<script setup>
import { DataTable } from "@adapttable/quasar";
</script>
`);
    expect(code).toContain(':features="[columnLayout(), selection()]"');
    expect(code).toContain(
      'from "@adapttable/quasar";\nimport { columnLayout } from "@adapttable/quasar/column-layout";\n</script>'
    );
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
