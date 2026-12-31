import { describe, expect, it } from "vitest";

import { migrateV6File } from "./migrateV6";

const noTemplate = () => undefined;
const migrate = (source: string) => migrateV6File(source, noTemplate);

/** A second run changes nothing and names nothing new. */
function expectSettled(source: string): string {
  const { code, issues } = migrate(source);
  expect(issues).toEqual([]);
  expect(migrate(code)).toMatchObject({ code, changed: false, issues: [] });
  return code;
}

describe("the features a React table gains", () => {
  it("gives a plain table the address, the search field and the cards", () => {
    expect(
      expectSettled(`import { DataTable, type ColumnDef } from "@adapttable/mantine";

export function People() {
  return <DataTable data={PEOPLE} columns={columns} rowKey={(r) => r.id} />;
}
`)
    ).toBe(`import { DataTable, type ColumnDef } from "@adapttable/mantine";
import { cards } from "@adapttable/mantine/cards";
import { search } from "@adapttable/mantine/search";
import { urlState } from "@adapttable/mantine/url-state";

export function People() {
  return <DataTable data={PEOPLE} columns={columns} rowKey={(r) => r.id} features={[urlState(), search(), cards()]} />;
}
`);
  });

  it("moves the address props into the feature", () => {
    const code = expectSettled(`import { DataTable } from "@adapttable/mui";
const adapter = createMemoryAdapter();
const features = [selection()];
export const People = () => (
  <DataTable
    data={PEOPLE}
    urlKey="left"
    urlAdapter={adapter}
    urlSync
    features={features}
  />
);
`);
    expect(code).toContain(
      'features = [urlState({ key: "left", adapter }), search(), cards(), selection()]'
    );
    expect(code).toContain(
      "<DataTable\n    data={PEOPLE}\n    features={features}\n  />"
    );
  });

  it("reads a value of the component where the features are written in the tag", () => {
    const code = expectSettled(`import { DataTable } from "@adapttable/mui";
export const People = ({ id }) => (
  <DataTable
    data={PEOPLE}
    urlKey={\`people-\${id}\`}
  />
);
`);
    expect(code).toContain(
      "    data={PEOPLE}\n    features={[urlState({ key: `people-${id}` }), search(), cards()]}\n  />"
    );
  });

  it("keeps a comment on the line it ends", () => {
    expect(
      expectSettled(`import { DataTable } from "@adapttable/mui"; // or antd
export const People = () => (
  <DataTable
    data={PEOPLE}
    searchable={false} // the page has its own
  />
);
`)
    ).toBe(`import { DataTable } from "@adapttable/mui"; // or antd
import { cards } from "@adapttable/mui/cards";
import { urlState } from "@adapttable/mui/url-state";
export const People = () => (
  <DataTable
    data={PEOPLE}
    searchable={false} // the page has its own
    features={[urlState(), cards()]}
  />
);
`);
  });

  it("keeps a table in memory, without a field and without cards", () => {
    const code = expectSettled(`import { DataTable } from "@adapttable/mui";
const table = <DataTable data={PEOPLE} urlSync={false} searchable={false} forceMobile={false} />;
const other = <DataTable data={PEOPLE} urlSync={false} />;
`);
    expect(code).toContain(
      "table = <DataTable data={PEOPLE} searchable={false} forceMobile={false} />"
    );
    expect(code).toContain(
      "other = <DataTable data={PEOPLE} features={[search(), cards()]} />"
    );
    expect(code).not.toContain("url-state");
  });

  it("gives a source's table the address only for state of its own", () => {
    const table = (features: string) =>
      migrate(`import { DataTable } from "@adapttable/mui";
const table = <DataTable source={source} features={[${features}]} />;
`).code;
    expect(table("selection()")).toContain("[search(), cards(), selection()]");
    expect(table("densityChooser()")).toContain(
      "[urlState(), search(), cards(), densityChooser()]"
    );
  });

  it("sets the preset's option in place of a second feature", () => {
    const table = (props: string, preset: string) =>
      expectSettled(`import { DataTable } from "@adapttable/mui";
const table = <DataTable data={PEOPLE} ${props} features={${preset}} />;
`);
    expect(table('urlKey="left"', "standardFeatures()")).toContain(
      'features={standardFeatures({ urlState: { key: "left" } })}'
    );
    expect(
      table("urlSync={false}", '[...standardFeatures({ grouping: "team" })]')
    ).toContain(
      'features={[...standardFeatures({ urlState: false, grouping: "team" })]}'
    );
    expect(table("searchable", "standardFeatures()")).toContain(
      "searchable features={standardFeatures()}"
    );
  });

  it("gives a nested table its cards and leaves its defaults alone", () => {
    const code = expectSettled(`import { DataTable } from "@adapttable/mui";
const orders = nestedTable((row) => ({
  label: row.name,
  table: (defaults) => <DataTable {...defaults} data={row.orders} />,
}));
`);
    expect(code).toContain(
      "<DataTable {...defaults} data={row.orders} features={[cards()]} />"
    );
  });

  it("keeps the row checkboxes column checkboxes brought", () => {
    const code = expectSettled(`import { DataTable } from "@adapttable/mui";
const table = <DataTable data={PEOPLE} features={[columnSelectionCheckbox()]} />;
const bulk = <DataTable data={PEOPLE} features={[selectionStats(), bulkActions(ACTIONS)]} />;
`);
    expect(code).toContain(
      "[urlState(), search(), cards(), selection(), columnSelectionCheckbox()]"
    );
    expect(code).toContain(
      "[urlState(), search(), cards(), selectionStats(), bulkActions(ACTIONS)]"
    );
  });

  it("imports a feature under another name beside the host's own", () => {
    const code = expectSettled(`import { DataTable } from "@adapttable/mui";
const [search, setSearch] = useState("");
const table = <DataTable data={PEOPLE} searchable={false} />;
const cards = 3;
`);
    expect(code).toContain("import { cards as phoneCards }");
    expect(code).toContain("features={[urlState(), phoneCards()]}");
  });

  it.each([
    [
      "takes props the file does not spell out",
      "const Table = (props) => <DataTable {...props} columns={columns} />;",
      "it spreads props",
    ],
    [
      "takes features that may be absent",
      'const { features } = usePeople();\nconst table = <DataTable data={PEOPLE} features={features} urlKey="left" />;',
      "with its key from urlKey",
    ],
    [
      "decides its address while it runs",
      "const table = <DataTable data={PEOPLE} urlSync={linked} features={[search(), cards()]} />;",
      "its urlSync is decided while the table runs",
    ],
  ])("names a table that %s", (_, script, reason) => {
    const source = `import { DataTable } from "@adapttable/mui";\n${script}\n`;
    const { code, issues } = migrate(source);
    expect(code).toBe(source);
    expect(issues.map(({ message }) => message)).toEqual([
      expect.stringContaining(reason),
    ]);
  });

  it("names tables that share features and need different ones", () => {
    const { code, issues } =
      migrate(`import { DataTable } from "@adapttable/mui";
const features = [selection()];
const left = <DataTable data={A} urlKey="left" features={features} />;
const right = <DataTable data={B} urlKey="right" features={features} />;
`);
    expect(code).toContain('urlState({ key: "left" })');
    expect(code).toContain('<DataTable data={B} urlKey="right"');
    expect(issues).toHaveLength(1);
    expect(issues[0]?.line).toBe(4);
  });

  it("names a table component whose table it cannot find", () => {
    const { issues } = migrate(`import { DataTable } from "@adapttable/mui";
export const Table = styled(DataTable);
`);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.message).toContain("cards() from @adapttable/mui/cards");
  });
});

describe("a second run", () => {
  const PROPS = [
    ["urlKey", "'left'"],
    ["urlSync", "false"],
    ["searchable", "false"],
    ["forceMobile", "false"],
    ["source", "source"],
  ] as const;
  const LISTS = [
    "[]",
    "[selection()]",
    "[densityChooser()]",
    "[selectionStats()]",
    "standardFeatures()",
    "shared",
  ];
  /** Every choice of the props, by the bits of a number, as a tag has them. */
  const chosen = (write: (name: string, value: string) => string) =>
    Array.from({ length: 2 ** PROPS.length }, (_, bits) =>
      PROPS.filter((_prop, index) => (bits >> index) % 2 === 1)
        .map(([name, value]) => write(name, value))
        .join(" ")
    );
  const jsx = chosen((name, value) => `${name}={${value}}`);
  const react = (tables: readonly string[]) =>
    [
      'import { DataTable } from "@adapttable/mui";',
      'import { shared } from "./shared";',
      ...tables.map(
        (props, index) =>
          `const t${String(index)} = <DataTable data={PEOPLE} ${props} />;`
      ),
      "",
    ].join("\n");
  const vue = chosen((name, value) => `:${name}="${value}"`).map(
    (props) => `<script setup>
import { DataTable } from "@adapttable/quasar";
</script>
<template><DataTable :data="rows" ${props} /></template>
`
  );
  const angular = chosen((name, value) => `[${name}]="${value}"`).map(
    (props) => `import { AdaptDataTable } from "@adapttable/ng-zorro";
@Component({ template: \`<adapt-data-table [data]="rows" ${props} />\` })
export class People {
  readonly rows = [];
}
`
  );

  it.each([
    ["a React table", jsx.map((props) => react([props]))],
    [
      "a React table with features",
      LISTS.flatMap((list) =>
        jsx.map((props) => react([`${props} features={${list}}`]))
      ),
    ],
    [
      "two React tables",
      jsx.flatMap((left) => jsx.map((right) => react([left, right]))),
    ],
    ["a Vue table", vue],
    ["an Angular table", angular],
  ])("changes nothing in %s, whatever the props", (_, sources) => {
    const unstable = sources.filter((source) => {
      const { code } = migrate(source);
      return migrate(code).code !== code;
    });
    expect(unstable).toEqual([]);
  });

  it("finds in the file that a table keeps its view in memory", () => {
    const { code } = migrate(
      react(["urlSync={false} searchable={false} forceMobile={false}"])
    );
    expect(code).toContain(
      `from "@adapttable/mui";
// AdaptTable v6: a table without urlState() keeps its view in memory.
`
    );
    expect(code).toContain(
      "<DataTable data={PEOPLE} searchable={false} forceMobile={false} />"
    );
  });
});

describe("the features a Vue table gains", () => {
  it("declares the list in the script of a table that had none", () => {
    expect(
      expectSettled(`<script setup lang="ts">
import { DataTable } from "@adapttable/quasar";
const rows = [];
</script>

<template>
  <DataTable :data="rows" url-key="left" multi-sort :fit-columns="false" />
</template>
`)
    ).toBe(`<script setup lang="ts">
import { DataTable } from "@adapttable/quasar";
import { cards } from "@adapttable/quasar/cards";
import { multiSort } from "@adapttable/quasar/multi-sort";
import { search } from "@adapttable/quasar/search";
import { urlState } from "@adapttable/quasar/url-state";
const rows = [];
const features = [urlState({ key: "left" }), search(), cards(), multiSort()];
</script>

<template>
  <DataTable :data="rows" :features="features" />
</template>
`);
  });

  it("writes the list in the template where a value is read there", () => {
    const code = expectSettled(`<script setup>
import { DataTable } from "@adapttable/quasar";
const side = ref("left");
</script>
<template><DataTable :data="rows" :url-key="side" /></template>
`);
    expect(code).toContain(
      ':features="[urlState({ key: side }), search(), cards()]"'
    );
  });

  it("takes the kit's own selection in place of the binding's", () => {
    const code = expectSettled(`<script setup>
import { bulkActions, collapsibleColumnGroups, selection } from "@adapttable/vue/features";
import { DataTable } from "@adapttable/quasar";
const features = [selection(), bulkActions([]), collapsibleColumnGroups()];
</script>
<template><DataTable :data="rows" :features="features" /></template>
`);
    expect(code)
      .toContain(`import { bulkActions } from "@adapttable/quasar/bulk-actions";
import { collapsibleColumnGroups } from "@adapttable/quasar/column-groups";
import { selection } from "@adapttable/quasar/selection";
`);
    expect(code).not.toContain("@adapttable/vue/");
  });

  it("names a feature that uses the strip or the filters without the kit's", () => {
    const { issues, changed } =
      migrate(`import { extendFeature, slotRender, STATUS_BAR } from "@adapttable/vue/adapter";
export const strip = mine([slotRender(STATUS_BAR, draw)]);
export const beside = extendFeature(statusBar(), [slotRender(STATUS_BAR, draw)]);
export const engine = { id: "mine", apply: () => ({ filterEngine: own }) };
`);
    expect(changed).toBe(false);
    expect(issues.map(({ line, message }) => [line, message])).toEqual([
      [2, expect.stringContaining("statusBar()")],
      [4, expect.stringContaining("filters()")],
    ]);
  });

  it("keeps the row checkboxes beside column checkboxes", () => {
    const code = expectSettled(`<script setup>
import { DataTable } from "@adapttable/quasar";
const features = [columnSelectionCheckbox()];
</script>
<template><DataTable :data="rows" :features="features" /></template>
`);
    expect(code).toContain("cards(), selection(), columnSelectionCheckbox()]");
  });

  it("hands urlState() a ref the template binds", () => {
    const code = expectSettled(`<script setup>
import { DataTable } from "@adapttable/quasar";
const side = ref("left");
const { adapter } = useRouterAddress();
const features = [selection()];
</script>
<template><DataTable :data="rows" :url-key="side" :url-adapter="adapter" :features="features" /></template>
`);
    expect(code).toContain("urlState({ key: side, adapter })");
  });

  it("names a preset in the script, whose options read no ref", () => {
    const { issues, changed } = migrate(`<script setup>
import { DataTable } from "@adapttable/quasar";
const side = ref("left");
const features = standardFeatures();
</script>
<template><DataTable :data="rows" :url-key="side" :features="features" /></template>
`);
    expect(changed).toBe(false);
    expect(issues[0]?.message).toContain("cannot write it there");
  });

  it("writes the features of a render call among its props", () => {
    const code = expectSettled(`import { DataTable } from "@adapttable/quasar";
export default () => h(DataTable, { data, urlSync: false });
`);
    expect(code).toContain(
      "h(DataTable, { features: [search(), cards()], data })"
    );
  });
});

describe("the features an Angular table gains", () => {
  const component = (template: string, body = "\n  readonly rows = [];\n") =>
    `import { AdaptDataTable } from "@adapttable/ng-zorro";
@Component({ imports: [AdaptDataTable], ${template} })
export class People {${body}}
`;

  it("declares the list as a member of the component", () => {
    const code = expectSettled(
      component('template: `<adapt-data-table [data]="rows" urlKey="left" />`')
    );
    expect(code).toContain(
      '<adapt-data-table [data]="rows" [features]="features" />'
    );
    expect(code).toContain(
      `export class People {
  readonly features = [urlState({ key: "left" }), search(), cards()];
  readonly rows = [];`
    );
  });

  it("rewrites the template file beside the component", () => {
    const source = component('templateUrl: "./people.html"');
    const { code, beside, issues } = migrateV6File(
      source,
      () => '<adapt-data-table\n  [data]="rows"\n  [urlSync]="false"\n/>\n'
    );
    expect(issues).toEqual([]);
    expect(beside).toEqual([
      {
        path: "./people.html",
        code: '<adapt-data-table\n  [data]="rows"\n  [features]="features"\n/>\n',
      },
    ]);
    expect(code).toContain("features = [search(), cards()];");
    expect(migrateV6File(code, () => beside[0]?.code)).toMatchObject({
      changed: false,
      issues: [],
    });
  });

  it("reads a nested table's defaults, bound one by one", () => {
    const code = expectSettled(
      component(
        'template: `<adapt-data-table [data]="rows" [urlSync]="defaults().urlSync" [searchable]="defaults().searchable" />`'
      )
    );
    expect(code).toContain(
      '<adapt-data-table [data]="rows" [searchable]="defaults().searchable" [features]="features" />'
    );
    expect(code).toContain("features = [cards()];");
  });

  it("takes the kit's own selection in place of the binding's", () => {
    const code = expectSettled(`import {
  type AdaptTableFeature,
  bulkActions,
  selection,
} from "@adapttable/angular/features";
import { AdaptDataTable } from "@adapttable/ng-zorro";
@Component({ template: \`<adapt-data-table [data]="rows" [features]="features" />\` })
export class People {
  readonly features = [selection(), bulkActions([])];
}
`);
    expect(code)
      .toContain(`import { type AdaptTableFeature } from "@adapttable/angular/features";
import { bulkActions } from "@adapttable/ng-zorro/bulk-actions";
import { selection } from "@adapttable/ng-zorro/selection";
`);
    expect(code).toContain(
      "[urlState(), search(), cards(), selection(), bulkActions([])]"
    );
  });

  it("takes row actions, pins and selection from the React kit the file draws with", () => {
    const { code, issues, movedImports } =
      migrate(`import { rowActions, rowPinning, selection, virtualize } from "@adapttable/react/features";
import { DataTable } from "@adapttable/mui";
const table = <DataTable data={PEOPLE} features={[rowActions(ACTIONS), rowPinning(), selection(), virtualize()]} />;
`);
    expect(issues).toEqual([]);
    expect(movedImports).toBe(3);
    expect(code)
      .toContain(`import { virtualize } from "@adapttable/react/features";
import { rowActions } from "@adapttable/mui/row-actions";
import { rowPinning } from "@adapttable/mui/row-pinning";
import { selection } from "@adapttable/mui/selection";
`);
  });

  it("names the binding's row actions in a file that names no kit", () => {
    const source = `import { rowActions } from "@adapttable/react/features";
export const features = [rowActions(ACTIONS)];
`;
    const { code, issues } = migrate(source);
    expect(code).toBe(source);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.message).toContain("@adapttable/<kit>/row-actions");
  });

  it("takes grouping from antd, and leaves another kit's import alone", () => {
    const file = (
      kit: string
    ) => `import { grouping } from "@adapttable/react/features";
import { DataTable } from "${kit}";
const table = <DataTable data={PEOPLE} features={[grouping("team")]} />;
`;
    const antd = migrate(file("@adapttable/antd"));
    expect(antd.issues).toEqual([]);
    expect(antd.code).toContain(
      'import { grouping } from "@adapttable/antd/grouping";'
    );
    expect(antd.code).not.toContain("@adapttable/react/features");
    expect(migrate(antd.code).changed).toBe(false);
    const mui = migrate(file("@adapttable/mui"));
    expect(mui.code).toContain(
      'import { grouping } from "@adapttable/react/features";'
    );
    expect(mui.issues).toEqual([]);
  });

  it("takes a Vue table's row actions and pins from its kit", () => {
    const { code, issues } =
      migrate(`import { rowActions, rowPinning, virtualize } from "@adapttable/vue/features";
import { DataTable } from "@adapttable/vuetify";
const table = h(DataTable, { data, features: [rowActions([]), rowPinning(), virtualize()] });
`);
    expect(issues).toEqual([]);
    expect(code)
      .toContain(`import { virtualize } from "@adapttable/vue/features";
import { rowActions } from "@adapttable/vuetify/row-actions";
import { rowPinning } from "@adapttable/vuetify/row-pinning";
`);
  });

  it("names row actions written as props of a Vue table", () => {
    const messages = (template: string) =>
      migrate(`<script setup lang="ts">
import { DataTable } from "@adapttable/quasar";
</script>

<template>
  ${template}
</template>
`).issues.map(({ line, message }) => [line, message]);
    expect(
      messages('<DataTable :data="rows" :on-delete-row="remove" />')
    ).toEqual([[6, expect.stringContaining("onDeleteRow")]]);
    expect(messages('<DataTable :data="rows" />')).toEqual([]);
  });

  it("names the binding's grouping where the kit may be antd", () => {
    const alone =
      migrate(`import { groupingPanel } from "@adapttable/react/features";
export const features = [groupingPanel(["team"])];
`);
    expect(alone.issues.map(({ line }) => line)).toEqual([1]);
    expect(alone.issues[0]?.message).toContain("/grouping-panel");
  });

  it("names a feature that fills the status strip without the kit's", () => {
    const source = (
      feature: string
    ) => `import { slotRender, STATUS_BAR } from "@adapttable/angular/adapter";
import { extendFeature } from "@adapttable/angular/features";
export const strip = ${feature};
`;
    const own = migrate(source("mine([slotRender(STATUS_BAR, () => Mine)])"));
    expect(own.changed).toBe(false);
    expect(own.issues.map(({ line }) => line)).toEqual([3]);
    expect(own.issues[0]?.message).toContain("extendFeature(statusBar()");
    const extended = source(
      "extendFeature(statusBar(), [slotRender(STATUS_BAR, () => Mine)])"
    );
    expect(migrate(extended).issues).toEqual([]);
  });

  it("names filters set by a patch in a file without the kit's filters", () => {
    const file = (imports: string) =>
      migrate(`import { feature } from "@adapttable/angular/features";
import { AdaptDataTable } from "@adapttable/ng-zorro";
${imports}
@Component({ template: \`<adapt-data-table [data]="rows" [features]="features" />\` })
export class People {
  readonly features = [feature("mine", { filters: DEFS })];
}
`).issues.map(({ message }) => message);
    expect(file("")).toEqual([
      expect.stringContaining("filters() from @adapttable/ng-zorro/filters"),
    ]);
    expect(
      file('import { filters } from "@adapttable/ng-zorro/filters";')
    ).toEqual([]);
  });

  it("takes the kit's row pins, and names actions written by hand", () => {
    const { code, issues } =
      migrate(`import { rowPinning } from "@adapttable/angular/features";
import { AdaptDataTable } from "@adapttable/ng-zorro";
const mine = { id: "mine", apply: () => ({ rowActions: ACTIONS }) };
const plain = { id: "plain", apply: () => ({ density: "compact" }) };
const open = { id: "row-detail", apply: () => ({ renderRowDetail: draw }) };
@Component({ template: \`<adapt-data-table [data]="rows" [features]="features" />\` })
export class People {
  readonly features = [rowPinning(), mine, plain];
}
`);
    expect(code).toContain(
      'import { rowPinning } from "@adapttable/ng-zorro/row-pinning";'
    );
    expect(issues.map(({ line }) => line)).toEqual([3, 5]);
    expect(issues[0]?.message).toContain(
      "rowActions() from @adapttable/ng-zorro/row-actions"
    );
    expect(issues[1]?.message).toContain(
      "rowDetail() from @adapttable/ng-zorro/row-detail"
    );
  });

  it("names a hand-made feature that selects rows", () => {
    const { issues } =
      migrate(`import { feature } from "@adapttable/angular/features";
import { AdaptDataTable } from "@adapttable/ng-zorro";
@Component({ template: \`<adapt-data-table [data]="rows" [features]="features" />\` })
export class People {
  readonly features = [feature("pick", { selectable: true })];
}
`);
    expect(issues.map(({ message }) => message)).toEqual([
      expect.stringContaining(
        "selection() from @adapttable/ng-zorro/selection"
      ),
    ]);
  });

  it("reads a member the options name after it is declared", () => {
    const code = expectSettled(
      component(
        'template: `<adapt-data-table [data]="rows" [urlKey]="side" />`',
        '\n  readonly side = "left";\n'
      )
    );
    expect(code).toContain(
      `  readonly side = "left";
  readonly features = [urlState({ key: this.side }), search(), cards()];
}`
    );
  });
});

describe("one sort shape", () => {
  const script = (body: string) =>
    `import { useFrontendData } from "@adapttable/react";\n${body}\n`;

  it.each([
    [
      'source.setSort("name", "desc");',
      'source.setSortLevels([{ key: "name", dir: "desc" }]);',
    ],
    [
      'source.setSort("name");',
      'source.setSortLevels([{ key: "name", dir: "asc" }]);',
    ],
    ["source.setSort(undefined);", "source.setSortLevels([]);"],
    ["source.setSort();", "source.setSortLevels([]);"],
    [
      "source.setSort(key, dir);",
      'source.setSortLevels(key ? [{ key, dir: dir ?? "asc" }] : []);',
    ],
    [
      'source.setSort(event.target.value || undefined, "asc");',
      'source.setSortLevels(event.target.value ? [{ key: event.target.value, dir: "asc" }] : []);',
    ],
    [
      'source.setSort(column.key, source.sortDir === "asc" ? "desc" : "asc");',
      'source.setSortLevels([{ key: column.key, dir: source.sortLevels[0]?.dir === "asc" ? "desc" : "asc" }]);',
    ],
    [
      "const by = table.sortBy === column.key && table.sortDir;",
      "const by = table.sortLevels[0]?.key === column.key && table.sortLevels[0]?.dir;",
    ],
    [
      'const people = useFrontendData({ defaults: { limit: 10, sortBy: "name", sortDir: "desc" } });',
      'const people = useFrontendData({ defaults: { limit: 10, sortLevels: [{ key: "name", dir: "desc" }] } });',
    ],
    [
      'useFrontendData({ defaults: { sortBy: "name" as const, sortDir: "desc" as const } });',
      'useFrontendData({ defaults: { sortLevels: [{ key: "name" as const, dir: "desc" as const }] } });',
    ],
    [
      "useServerData({ onQueryChange: async ({ page, sortBy, sortDir }, { signal }) => load(page, sortBy, sortDir) });",
      "useServerData({ onQueryChange: async ({ page, sortLevels }, { signal }) => load(page, sortLevels[0]?.key, sortLevels[0]?.dir) });",
    ],
    [
      "const load = ({ sortBy, page, sortDir }: Partial<TableQueryParams>) => {\n  return send({ page, sortBy, order: sortDir });\n};",
      "const load = ({ sortLevels, page }: Partial<TableQueryParams>) => {\n  return send({ page, sortBy: sortLevels?.[0]?.key, order: sortLevels?.[0]?.dir });\n};",
    ],
    [
      "const { sortBy: by, sortDir } = source;\nconst arrow = by === column.key ? sortDir : undefined;",
      "const { sortLevels } = source;\nconst arrow = sortLevels[0]?.key === column.key ? sortLevels[0]?.dir : undefined;",
    ],
    [
      'const { setSort } = useFrontendData({ data });\nsetSort("name");',
      'const { setSortLevels } = useFrontendData({ data });\nsetSortLevels([{ key: "name", dir: "asc" }]);',
    ],
    [
      "useTableContextMenu({ sortBy: table.sortBy, sortDir: table.sortDir, labels });",
      "useTableContextMenu({ sortLevels: table.sortLevels, labels });",
    ],
    [
      "engine.configure({ sortBy: source.value.sortBy, sortDir: source.value.sortDir });",
      "engine.configure({ sortLevels: source.value.sortLevels });",
    ],
    [
      'engine.dispatch({ type: "setSort", key: "name", dir: "desc" });',
      'engine.dispatch({ type: "setSortLevels", levels: [{ key: "name", dir: "desc" }] });',
    ],
  ])("rewrites %s", (before, after) => {
    const { code, issues } = migrate(script(before));
    expect(code).toBe(script(after));
    expect(issues).toEqual([]);
    expect(migrate(code).changed).toBe(false);
  });

  it("reads the first view a table is given in a tag and in a template", () => {
    expect(
      migrate(`import { DataTable } from "@adapttable/mui";
const table = <DataTable data={PEOPLE} defaults={{ sortBy: "name" }} />;
`).code
    ).toContain('defaults={{ sortLevels: [{ key: "name", dir: "asc" }] }}');
    expect(
      migrate(`<script setup>
import { DataTable } from "@adapttable/quasar";
</script>
<template><DataTable :data="rows" :defaults="{ sortBy: 'name', sortDir: 'desc' }" /></template>
`).code
    ).toContain(`:defaults="{ sortLevels: [{ key: 'name', dir: 'desc' }] }"`);
    expect(
      migrate(`import { DataTable } from "@adapttable/mui";
const defaults: Partial<TableQueryParams> = { sortBy: "name" };
const table = <DataTable data={PEOPLE} defaults={defaults} />;
`).code
    ).toContain('= { sortLevels: [{ key: "name", dir: "asc" }] };');
  });

  it("unwraps a signal and a ref before it reads the list", () => {
    expect(
      migrate(`import { injectDataTable } from "@adapttable/angular";
@Component({ template: \`{{ table.sortBy() }} {{ source().sortDir }}\` })
export class People {}
`).code
    ).toContain(
      "{{ table.sortLevels()[0]?.key }} {{ source().sortLevels[0]?.dir }}"
    );
    expect(
      migrate(`import { useDataTable } from "@adapttable/vue";
const key = table.sortBy.value ?? source.value.sortBy;
`).code
    ).toContain(
      "table.sortLevels.value[0]?.key ?? source.value.sortLevels[0]?.key"
    );
  });

  it("renames the assistant's capability", () => {
    expect(
      migrate(`import { webMcpTools } from "@adapttable/ai/webmcp";
webMcpTools(session, { exposedTo: ["view.setSort", "rows.read"] });
`).code
    ).toContain('["view.setSortLevels", "rows.read"]');
    expect(
      migrate(`import { toMcpTools } from "@adapttable/ai/mcp";
const sort = tools.find(({ name }) => name === "orders__view_setSort");
`).code
    ).toContain('"orders__view_setSortLevels"');
  });

  it("renames the capability in a file that imports nothing", () => {
    const { code } = migrate(`export const READ_ONLY = ["view.setSort"];\n`);
    expect(code).toBe(`export const READ_ONLY = ["view.setSortLevels"];\n`);
    expect(migrate(code).changed).toBe(false);
  });

  it("leaves the captions and the host's own state alone", () => {
    const source = script(`const [sort, setSort] = useState();
setSort("name");
const caption = table.labels.sortBy;
const order = lodash.sortBy(rows, "name");
const header = ({ sortDir }) => sortDir;
const sql = request.query.sortBy;`);
    expect(migrate(source).code).toBe(source);
  });

  it.each([
    ["a setter handed on", "const pass = { onSort: source.setSort };", 2],
    ["a key it cannot read twice", "source.setSort(next());", 2],
    ["a setter of an unknown object", 'grid.setSort("name");', 2],
    ["the sort of an unknown object", "\nconst by = state.sortBy;", 3],
    [
      "a source written by hand",
      "const source = { setSort: (key, dir) => {} };",
      2,
    ],
  ])("names %s", (_, body, line) => {
    const { code, issues } = migrate(script(body));
    expect(code).toBe(script(body));
    expect(issues.map((issue) => issue.line)).toEqual([line]);
  });

  it("reads a key of many non-null members at once", { timeout: 1000 }, () => {
    const key = `$${"!.$".repeat(26)}`;
    expect(migrate(script(`source.setSort(${key}, "asc");`)).code).toContain(
      `source.setSortLevels(${key} ? [{ key: ${key}, dir: "asc" }] : []);`
    );
    const unread = script(`source.setSort(${key} - 1, "asc");`);
    expect(migrate(unread).code).toBe(unread);
  });

  it("counts an issue's line in the file it writes", () => {
    const source = `import { DataTable } from "@adapttable/mui";
const table = <DataTable data={PEOPLE} />;
grid.setSort("name");
`;
    const read = migrateV6File(source, noTemplate, "read");
    const written = migrateV6File(source, noTemplate, "written");
    expect(read.issues[0]?.line).toBe(3);
    expect(written.issues[0]?.line).toBe(6);
  });
});
