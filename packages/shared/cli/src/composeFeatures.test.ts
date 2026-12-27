import { describe, expect, it } from "vitest";

import { composeFeatures } from "./composeFeatures";
import { runSteps } from "./steps";
import type { ReadBeside } from "./tables";
import { COLUMN_LAYOUT } from "./v6/columnLayout";

const noTemplate = () => undefined;
const migrateWith = (source: string, readBeside: ReadBeside) =>
  runSteps(source, readBeside, [composeFeatures([COLUMN_LAYOUT])]);
const migrate = (source: string) => migrateWith(source, noTemplate);

describe("composeFeatures", () => {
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
        ? '<adapt-data-table [features]="features()" [defaultColumnLayout]="layout" />'
        : undefined;
    expect(migrateWith(source, read).code).toContain(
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
      "const { features } = usePeople();",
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
      const source = two("[selection()]", "props.features");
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
      const result = migrate(two("[columnMenu()]", "props.features"));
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
      const result = migrateWith(source, () => template);
      expect(result.code).toContain("people = [columnMenu()]");
      expect(result.code).toContain(
        "computed(() => [columnLayout(), selection()])"
      );
      expect(result.issues.map(({ line }) => line)).toEqual([2]);
      expect(result.issues[0]?.message).toContain("./pages.html:3:");
    });
  });

  it("adds the feature of the kit that draws the table", () => {
    const { code, issues } = migrate(`<script setup>
import { DataTable } from "@adapttable/quasar";
import { DataTable as Other } from "@adapttable/vuetify";
const features = [selection()];
</script>
<template><Other :features="features" :column-layout="layout" /></template>
`);
    expect(issues).toEqual([]);
    expect(code).toContain(
      'from "@adapttable/vuetify";\nimport { columnLayout } from "@adapttable/vuetify/column-layout";'
    );
  });

  it("leaves a table whose tag two kits share, and says so", () => {
    const result =
      migrate(`import { AdaptDataTable } from "@adapttable/ng-zorro";
import { AdaptDataTable as Other } from "@adapttable/angular-material";
@Component({
  template: \`<adapt-data-table [features]="features" [columnLayout]="layout" />\`,
})
export class People {
  readonly features = [selection()];
}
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
  ])("leaves %s alone", (_, source) => {
    expect(migrate(source)).toEqual({
      code: source,
      changed: false,
      movedImports: 0,
      issues: [],
      beside: [],
    });
  });

  describe("reads code, not what looks like it", () => {
    it("adds the feature where only comments and strings name one", () => {
      const { code } = migrate(`<script setup lang="ts">
import { DataTable } from "@adapttable/quasar";
// const features = [columnMenu()];
const hint = 'It\\'s columnLayout() that applies it';
const features = [
  // columnMenu(),
  selection(),
];
</script>
<template>
  <!-- <DataTable :features="old" :column-layout="layout" /> -->
  <DataTable :features="features" :column-layout="layout" />
</template>
`);
      expect(code).toContain("// const features = [columnMenu()];");
      expect(code).toContain(
        "= [\n  columnLayout(),\n  // columnMenu(),\n  selection(),\n]"
      );
      expect(code).toContain(
        'import { columnLayout } from "@adapttable/quasar/column-layout";'
      );
    });

    it.each([
      [
        "a commented table",
        '<script setup>\nimport { DataTable } from "@adapttable/quasar";\nconst features = [];\n</script>\n<template>\n  <!-- <DataTable :features="features" :column-layout="layout" /> -->\n</template>\n',
      ],
      [
        "a sample in a string",
        'import { DataTable } from "@adapttable/quasar";\nconst features = [];\nconst sample = `<DataTable :features="features" :column-layout="layout" />`;\n',
      ],
      [
        "an import in a string",
        'const sample = `\nimport { DataTable } from "@adapttable/quasar";\n`;\nconst features = [];\nh(DataTable, { features, columnLayout: layout });\n',
      ],
      [
        "a commented template option",
        'import { AdaptDataTable } from "@adapttable/ng-zorro";\n@Component({\n  // template: `<adapt-data-table [features]="features" [columnLayout]="layout" />`,\n  template: PAGE,\n})\nexport class People {\n  features = [];\n}\n',
      ],
    ])("leaves %s alone", (_, source) => {
      expect(migrate(source)).toMatchObject({
        code: source,
        changed: false,
        issues: [],
      });
    });

    it("reads a script whose generic attribute holds a bracket", () => {
      const { code } =
        migrate(`<script setup lang="ts" generic="TRow extends Record<string, unknown>">
import { from } from "rxjs"
import "./people.css"
import { DataTable } from "@adapttable/quasar"
const features = [selection()]
</script>
<template><DataTable :features="features" :column-layout="layout" /></template>
`);
      expect(code).toContain(
        'import { DataTable } from "@adapttable/quasar"\nimport { columnLayout } from "@adapttable/quasar/column-layout"\nconst features = [columnLayout(), selection()]'
      );
    });

    it("reads a template kept in a constant", () => {
      const { code } =
        migrate(`import { AdaptDataTable } from "@adapttable/ng-zorro";
const PAGE = \`<adapt-data-table [features]="features" [columnLayout]="layout" />\`;
@Component({ template: PAGE })
export class People {
  readonly features = [selection()];
}
`);
      expect(code).toContain("features = [columnLayout(), selection()]");
    });
  });

  describe("changes only the features the table is handed", () => {
    const page = (script: string, table: string) => `<script setup lang="ts">
import { DataTable } from "@adapttable/quasar";
${script}
</script>
<template>
  ${table}
</template>
`;
    const table = (features: string) =>
      `<DataTable :features="${features}" :column-layout="layout" />`;

    it("finds them under any name", () => {
      const { code, issues } = migrate(
        page(
          'const features = ["Fast", "Small"];\nconst tableFeatures = [selection()];',
          table("tableFeatures")
        )
      );
      expect(issues).toEqual([]);
      expect(code).toContain('const features = ["Fast", "Small"];');
      expect(code).toContain("tableFeatures = [columnLayout(), selection()]");
    });

    it("finds them in an object and in an options component", () => {
      expect(
        migrate(
          page(
            "const state = reactive<State<Person, Extra>>({\n  features: [selection()],\n});",
            table("state.features")
          )
        ).code
      ).toContain("features: [columnLayout(), selection()]");
      expect(
        migrate(`<template>
  <DataTable :features="features" :column-layout="layout" />
</template>
<script>
import { DataTable } from "@adapttable/quasar";
export default {
  components: { DataTable },
  data() {
    return { features: [selection()], layout: {} };
  },
};
</script>
`).code
      ).toContain("features: [columnLayout(), selection()]");
    });

    it("reads brackets inside the strings of an inline array", () => {
      const { code } = migrate(
        page("", table("[find({ hint: 'a ] or \\\\' }), columnMenu()]"))
      );
      expect(code).not.toContain("columnLayout()");
    });

    it("keeps a list whose named entries apply a layout", () => {
      const source = page(
        "const menu = columnMenu();\nconst base = [...base, selection(), menu];\nconst features = [...base, filters()];",
        table("features")
      );
      expect(migrate(source)).toMatchObject({ changed: false, issues: [] });
    });

    it.each([
      [
        "is handed names out of an object",
        "const { features } = useFeatures();\nfunction other(features = []) {}",
        table("features"),
      ],
      [
        "is handed a name with two values",
        "let features = [];\nif (wide) features = [selection()];",
        table("features"),
      ],
      [
        "is handed a name with a value of another kind",
        "const features = props.features;\nconst product = { features: [] };",
        table("features"),
      ],
      ["is handed an unknown object's", "", table("state.features")],
    ])("reports a table that %s", (_, script, markup) => {
      const source = page(script, markup);
      const result = migrate(source);
      expect(result.code).toBe(source);
      expect(result.issues.map(({ line }) => line)).toEqual([
        source.slice(0, source.indexOf(":column-layout")).split("\n").length,
      ]);
    });

    it.each([
      ["a call", "", "featuresFor(list)", "...featuresFor(list)"],
      ["a choice", "", "wide ? a : []", "...(wide ? a : [])"],
      [
        "an imported list",
        'import { features } from "./features";',
        "features",
        "...features",
      ],
      [
        "a constant of another shape",
        "const features = wide ? narrow() : [];",
        "features",
        "...features",
      ],
    ])("writes the feature before %s", (_, script, features, spread) => {
      const { code, issues } = migrate(page(script, table(features)));
      expect(issues).toEqual([]);
      expect(code).toContain(
        `:features="[columnLayout(), ${spread}]" :column-layout`
      );
      expect(migrate(code).changed).toBe(false);
    });

    it("keeps quiet when the only table's file calls a layout feature", () => {
      expect(
        migrate(
          page(
            "function build() {\n  return [columnMenu()];\n}\nconst features = build();",
            table("features")
          )
        )
      ).toMatchObject({ changed: false, issues: [] });
    });

    it("writes no call into an Angular template", () => {
      const source = `import { AdaptDataTable } from "@adapttable/ng-zorro";
@Component({
  template: \`<adapt-data-table [features]="[picker]" [columnLayout]="layout" />\`,
})
export class People {
  readonly picker = selection();
}
`;
      const result = migrate(source);
      expect(result.code).toBe(source);
      expect(result.issues).toHaveLength(1);
    });

    it("writes no call into the template of a Vue options component", () => {
      const source = `<template>
  <DataTable :features="[picker]" :column-layout="layout" />
  <DataTable :features="[picker, columnMenu()]" :column-layout="layout" />
</template>
<script>
import { DataTable } from "@adapttable/quasar";
import { columnMenu } from "@adapttable/quasar/column-menu";
export default {
  components: { DataTable },
  methods: { columnMenu },
  data: () => ({ picker: selection(), layout: {} }),
};
</script>
`;
      const result = migrate(source);
      expect(result.code).toBe(source);
      // Its import is not in the template's reach; the second table has one.
      expect(result.issues.map(({ line }) => line)).toEqual([2]);
      expect(result.issues[0]?.message).toContain("written in a template");
    });

    it("finds setup after an attribute that holds a bracket", () => {
      const { code } =
        migrate(`<script lang="ts" generic="T extends Record<string, unknown>" setup>
import { DataTable } from "@adapttable/quasar";
</script>
<template><DataTable :features="[]" :column-layout="layout" /></template>
`);
      expect(code).toContain(':features="[columnLayout()]"');
    });

    it("reads a table's own props, not those of a table inside it", () => {
      const { code, issues } =
        migrate(`import { DataTable } from "@adapttable/naive-ui";
const outer = [selection()];
export const render = () =>
  h(DataTable, {
    rowDetail: () => h(DataTable, { columnLayout: layout, features: [filters()] }),
    features: outer,
  });
`);
      expect(issues).toEqual([]);
      expect(code).toContain("outer = [selection()]");
      expect(code).toContain("features: [columnLayout(), filters()]");
    });

    it("reads a call that is not finished", () => {
      const { code } = migrate(
        'import { DataTable } from "@adapttable/naive-ui";\nh(DataTable, { columnLayout: layout, features: [selection()]'
      );
      expect(code).toContain("features: [columnLayout(), selection()]");
    });

    it("reads a layout written after a handler with statements", () => {
      const { code } =
        migrate(`import { DataTable } from "@adapttable/naive-ui";
export const render = () =>
  h(DataTable, {
    onRowClick: () => { open(); },
    columnLayout: layout,
    features: [selection()],
  });
`);
      expect(code).toContain("features: [columnLayout(), selection()]");
    });
  });

  describe("tells the feature from the host's own names", () => {
    it("reads an Angular signal called columnLayout as the layout", () => {
      const component = (
        features: string
      ) => `import { AdaptDataTable } from "@adapttable/ng-zorro";
@Component({
  template: \`<adapt-data-table [features]="features" [columnLayout]="columnLayout()" />\`,
})
export class People {
  readonly columnLayout = signal({ hidden: ["email"] });
  readonly features = ${features};
  save() {
    store(this.columnLayout());
  }
}
`;
      expect(migrate(component("[selection()]")).code).toContain(
        "features = [columnLayout(), selection()]"
      );
      expect(migrate(component("shared()")).issues).toHaveLength(1);
    });

    it.each([
      [
        "a computed property",
        "export default {\n  computed: {\n    columnLayout(): Layout {\n      return this.saved;\n    },\n  },\n};",
      ],
      [
        "a function",
        "function columnLayout() {\n  return {};\n}\nsave(columnLayout());",
      ],
      ["a member", "save(store.columnLayout());"],
    ])("reports a table beside %s of the feature's name", (_, script) => {
      const result = migrate(`<script>
import { DataTable } from "@adapttable/quasar";
${script}
</script>
<template><DataTable :features="shared" :column-layout="layout" /></template>
`);
      expect(result.changed).toBe(false);
      expect(result.issues).toHaveLength(1);
    });

    it("knows a layout feature by the name the file imports it under", () => {
      const source = `<script setup>
import { DataTable } from "@adapttable/quasar";
import { columnLayout as keepLayout } from "@adapttable/quasar/column-layout";
const features = [keepLayout()];
</script>
<template><DataTable :features="features" :column-layout="layout" /></template>
`;
      expect(migrate(source)).toMatchObject({ changed: false, issues: [] });
    });

    it.each([
      ["a prop its template reads", "defineProps<{ columnLayout: Layout }>();"],
      ["a pair", "const [columnLayout, setLayout] = useLayout();"],
      ["a renamed name", "const { layout: columnLayout } = useLayout();"],
      [
        "a typed parameter",
        "const save = (id: string, columnLayout: Layout) => id;",
      ],
    ])("imports the feature under another name beside %s", (_, script) => {
      const { code } = migrate(`<script setup lang="ts">
import { DataTable } from "@adapttable/quasar";
${script}
const features = [selection()];
</script>
<template><DataTable :features="features" :column-layout="${
        script.startsWith("defineProps") ? "columnLayout" : "layout"
      }" /></template>
`);
      expect(code).toContain("import { columnLayout as applyColumnLayout }");
      expect(code).toContain("[applyColumnLayout(), selection()]");
      expect(migrate(code).changed).toBe(false);
    });
  });

  describe("finds a table however it is written", () => {
    it("reads Vue JSX", () => {
      const { code, issues } =
        migrate(`import { DataTable } from "@adapttable/naive-ui";
const features = [selection()];
export const People = () => (
  <section>
    <p>Don't sort</p>
    <DataTable<Person>
      rowDetail={(row) => (row.age > 3 ? <Card title={row.name} /> : null)}
      features={features}
      columnLayout={layout}
    />
    <DataTable features={[filters()]} defaultColumnLayout={{ hidden: [] }} />
    <DataTable features={[filters()]} />
  </section>
);
const columnLayout={ hidden: [] };
`);
      expect(issues).toEqual([]);
      expect(code).toContain("features = [applyColumnLayout(), selection()]");
      expect(code).toContain(
        "features={[applyColumnLayout(), filters()]} defaultColumnLayout"
      );
      expect(code).toContain("<DataTable features={[filters()]} />");
      expect(migrate(code).changed).toBe(false);
    });

    it("reads Vue's same-name shorthand", () => {
      const { code } = migrate(`<script setup>
import { DataTable } from "@adapttable/quasar";
const columnLayout = { hidden: ["email"] };
const features = [selection()];
</script>
<template><DataTable :features :column-layout /></template>
`);
      expect(code).toContain("features = [applyColumnLayout(), selection()]");
    });

    it("keeps a prop the shorthand reads", () => {
      const { code } = migrate(`<script setup lang="ts">
import { DataTable } from "@adapttable/quasar";
defineProps<{ columnLayout: Layout }>();
const features = [selection()];
</script>
<template><DataTable :features :column-layout /></template>
`);
      expect(code).toContain("features = [applyColumnLayout(), selection()]");
    });

    it.each([
      ["a render call's props", "h(DataTable, tableProps);"],
      ["a typed render call's props", "h(DataTable<Person>, tableProps);"],
      ["spread props", "h(DataTable, { data, ...tableProps });"],
      ["JSX props", "const page = <DataTable {...tableProps} />;"],
      ["a renamed table's props", "h(PeopleTable, tableProps);"],
      ["createVNode", "createVNode(DataTable, tableProps);"],
    ])("reads %s", (_, drawn) => {
      const { code, issues } =
        migrate(`import { DataTable, DataTable as PeopleTable } from "@adapttable/naive-ui";
const tableProps = {
  columnLayout: layout,
  features: [selection()],
};
${drawn}
`);
      expect(issues).toEqual([]);
      expect(code).toContain("features: [columnLayout(), selection()]");
    });

    it("reads props a template binds as one object", () => {
      const page = (props: string) => `<script setup>
import { DataTable } from "@adapttable/quasar";
const wide = [selection()];
const tableProps = { defaultColumnLayout: layout, features: wide };
</script>
<template><DataTable v-bind="${props}" /></template>
`;
      expect(migrate(page("tableProps")).code).toContain(
        "wide = [columnLayout(), selection()]"
      );
      expect(
        migrate(page("{ columnLayout: layout, features: wide }")).code
      ).toContain("wide = [columnLayout(), selection()]");
      expect(
        migrate(
          page("{ columnLayout: layout, features: size === 'a,b' ? wide : [] }")
        ).code
      ).toContain(
        "features: [columnLayout(), ...(size === 'a,b' ? wide : [])] }"
      );
    });

    it("leaves props that name no layout alone", () => {
      const source = `import { DataTable } from "@adapttable/naive-ui";
const tableProps = { features: [selection()] };
h(DataTable, tableProps);
`;
      expect(migrate(source)).toMatchObject({ changed: false, issues: [] });
    });
  });

  it("reads every component of a file", () => {
    const source = `import { AdaptDataTable } from "@adapttable/ng-zorro";
@Component({
  template: \`<adapt-data-table [features]="people" [columnLayout]="layout" />\`,
})
export class People {
  readonly people = [selection()];
}
@Component({ templateUrl: "./teams.html" })
export class Teams {
  readonly teams = [filters()];
}
@Component({ templateUrl: "./offices.html" })
export class Offices {
  readonly offices = [sorting()];
}
// templateUrl: "./old.html"
@Component({ templateUrl: "./missing.html" })
export class Missing {}
`;
    const read = (path: string) =>
      path === "./missing.html"
        ? undefined
        : `<adapt-data-table [features]="${path.slice(2, -5)}" [columnLayout]="layout" />`;
    const { code, issues } = migrateWith(source, read);
    expect(issues).toEqual([]);
    expect(code).toContain("people = [columnLayout(), selection()]");
    expect(code).toContain("teams = [columnLayout(), filters()]");
    expect(code).toContain("offices = [columnLayout(), sorting()]");
  });

  it("keeps the line endings of a CRLF file", () => {
    const source = `<script setup>
import { DataTable } from "@adapttable/quasar";
const features = [
  selection(),
];
</script>
<template><DataTable :features="features" :column-layout="layout" /></template>
`.replaceAll("\n", "\r\n");
    const { code } = migrate(source);
    expect(code).toContain(
      'column-layout";\r\nconst features = [\r\n  columnLayout(),\r\n  selection(),\r\n];'
    );
    expect(code.replaceAll("\r\n", "")).not.toContain("\n");
    expect(migrate(code).changed).toBe(false);
  });
});
