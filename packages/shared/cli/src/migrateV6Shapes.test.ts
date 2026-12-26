/** `migrate-v6` over the shapes an app's own code takes. */
import { describe, expect, it } from "vitest";

import { migrateV6File } from "./migrateV6";

const migrate = (source: string) => migrateV6File(source, () => undefined);
const messages = (source: string) =>
  migrate(source).issues.map(({ message }) => message);

/** A script that takes its table state from the binding and draws no table. */
const script = (body: string) =>
  `import { useFrontendData } from "@adapttable/react";\n${body}\n`;
/** A file that draws MUI tables. */
const page = (body: string) =>
  `import { DataTable } from "@adapttable/mui";\n${body}\n`;
/** The features a plain table gains. */
const GAINED = "urlState(), search(), cards()";

describe("a sort taken out of a source", () => {
  it.each([
    [
      "in JSX and in a template string",
      `const { sortBy } = source;
const title = \`By \${sortBy}\`;
const head = (
  <Head
    by={sortBy}
    view={{ sortBy }}
    onClick={() => go(sortBy)}
  >
    Sorted by: {sortBy}, <b>{on ? sortBy : null}</b> {sortBy}
  </Head>
);`,
      `const { sortLevels } = source;
const title = \`By \${sortLevels[0]?.key}\`;
const head = (
  <Head
    by={sortLevels[0]?.key}
    view={{ sortBy: sortLevels[0]?.key }}
    onClick={() => go(sortLevels[0]?.key)}
  >
    Sorted by: {sortLevels[0]?.key}, <b>{on ? sortLevels[0]?.key : null}</b> {sortLevels[0]?.key}
  </Head>
);`,
    ],
    [
      "in objects written short",
      `const { sortBy, sortDir } = source;
const nested = { a: { sortBy }, b: {}, c: { sortDir } };
const either = count > 1 ? { sortBy } : { sortBy: 1 };`,
      `const { sortLevels } = source;
const nested = { a: { sortBy: sortLevels[0]?.key }, b: {}, c: { sortDir: sortLevels[0]?.dir } };
const either = count > 1 ? { sortBy: sortLevels[0]?.key } : { sortBy: 1 };`,
    ],
    [
      "beside the list it already reads",
      "const { sortLevels, sortBy } = source;\nlog(sortBy);",
      "const { sortLevels } = source;\nlog(sortLevels[0]?.key);",
    ],
    [
      "in the parameters of a function",
      `function load({ sortBy, sortDir }: TableQuery) {
  return get(sortBy, sortDir);
}`,
      `function load({ sortLevels }: TableQuery) {
  return get(sortLevels[0]?.key, sortLevels[0]?.dir);
}`,
    ],
    [
      "by its direction alone",
      "useServerData({ onQueryChange: ({ sortDir }) => load(sortDir) });",
      "useServerData({ onQueryChange: ({ sortLevels }) => load(sortLevels[0]?.dir) });",
    ],
  ])("is read %s", (_, before, after) => {
    const { code, issues } = migrate(script(before));
    expect(code).toBe(script(after));
    expect(issues).toEqual([]);
    expect(migrate(code).changed).toBe(false);
  });

  it.each([
    ["a body on the same line", "get(sortBy)", "get(sortLevels[0]?.key)"],
    ["a block", "{ get(sortBy); }", "{ get(sortLevels[0]?.key); }"],
    [
      "a chain over several lines",
      "\n  get(sortBy)\n    .then((all) => all[sortBy])",
      "\n  get(sortLevels[0]?.key)\n    .then((all) => all[sortLevels[0]?.key])",
    ],
    [
      "an operator that ends the line",
      "sortBy ??\n  first",
      "sortLevels[0]?.key ??\n  first",
    ],
  ])("ends with %s", (_, body, rewritten) => {
    const rest = "\nconst sortBy = first();\nlog(sortBy)";
    expect(
      migrate(script(`const load = ({ sortBy }: TableQuery) => ${body}${rest}`))
        .code
    ).toBe(
      script(`const load = ({ sortLevels }: TableQuery) => ${rewritten}${rest}`)
    );
  });

  it("is optional on the parameters of a paginated query", () => {
    expect(
      migrate(
        script("usePaginatedQuery(ask);\nget(params.sortBy, params.sortDir);")
      ).code
    ).toContain(
      "get(params.sortLevels?.[0]?.key, params.sortLevels?.[0]?.dir);"
    );
  });

  it("is read from what the binding made, and from nothing else", () => {
    const { code, issues } = migrate(
      script(`const people = useFrontendData({ data });
log(people.sortBy);
const state = makeState();
log(state.sortBy);`)
    );
    expect(code).toContain("log(people.sortLevels[0]?.key);");
    expect(code).toContain("log(state.sortBy);");
    expect(issues.map(({ line }) => line)).toEqual([5]);
  });

  it("is left where it is written", () => {
    const source = script('source.sortBy = "name";');
    expect(migrate(source).code).toBe(source);
    expect(messages(source)).toEqual([
      expect.stringContaining("sortBy is written here"),
    ]);
  });
});

describe("a setter taken out of a source", () => {
  it("is called under the name the file gives it", () => {
    const { code, issues } = migrate(
      script(
        'const { setSort: change } = source;\nchange("name", "desc");\npass(change);'
      )
    );
    expect(code).toBe(
      script(
        'const { setSortLevels: change } = source;\nchange([{ key: "name", dir: "desc" }]);\npass(change);'
      )
    );
    expect(issues.map(({ line, message }) => [line, message])).toEqual([
      [4, expect.stringContaining("change is handed on here")],
    ]);
  });

  it("is named wherever it is handed on", () => {
    const { issues } = migrate(
      script(`const { setSort } = source;
const control = <Sort onSort={setSort} />;
useEffect(run, [setSort]);
pass(first, setSort, last);
const api = { setSort };`)
    );
    expect(issues.map(({ line }) => line)).toEqual([3, 4, 5, 6]);
  });

  it("is named where its key cannot be read twice", () => {
    expect(
      messages(script("const { setSort } = source;\nsetSort(next());"))
    ).toEqual([expect.stringContaining("The key of this setSort call")]);
  });
});

describe("a sort among options", () => {
  it.each([
    [
      'engine.dispatch({ type: "setSort" });',
      'engine.dispatch({ type: "setSortLevels", levels: [] });',
    ],
    [
      "useTableContextMenu({ sortLevels, sortBy: by, sortDir: dir, labels });",
      "useTableContextMenu({ sortLevels, labels });",
    ],
  ])("rewrites %s", (before, after) => {
    expect(migrate(script(before)).code).toBe(script(after));
  });

  it.each([
    ['engine.dispatch({ type: "setSort", key: next() });', "setSortLevels"],
    ["useTableContextMenu({ sortBy: next(), labels });", "sortLevels: ["],
  ])("names %s", (body, advice) => {
    expect(migrate(script(body)).code).toBe(script(body));
    expect(messages(script(body))).toEqual([expect.stringContaining(advice)]);
  });

  it("leaves the host's own reducer alone", () => {
    const source = script('dispatch({ type: "setSort", key: "name" });');
    expect(migrate(source)).toMatchObject({ code: source, issues: [] });
  });

  it("leaves a comment and a first view without a sort alone", () => {
    const { code, issues } = migrate(
      page(`// { type: "setSort" }
const one = <DataTable data={rows} defaults={{ limit: 5 }} />;
const two = <DataTable data={rows} defaults={elsewhere} />;
source.setSort("name");`)
    );
    expect(code).toContain('// { type: "setSort" }');
    expect(code).toContain("defaults={{ limit: 5 }}");
    expect(code).toContain("defaults={elsewhere}");
    expect(code).toContain(
      'source.setSortLevels([{ key: "name", dir: "asc" }]);'
    );
    expect(issues).toEqual([]);
  });

  it("tells an assistant's view from the capability's name", () => {
    expect(
      migrate(
        'import { session } from "@adapttable/ai";\nview.setSort("name");\nallow("view.setSort");\n'
      ).code
    ).toContain(
      'view.setSortLevels([{ key: "name", dir: "asc" }]);\nallow("view.setSortLevels");'
    );
  });

  it("rewrites a first view several tables share once", () => {
    const { code } = migrate(
      page(`const first = { sortBy: "a" };
const one = <DataTable data={rows} defaults={first} />;
const two = <DataTable data={rows} defaults={first} />;`)
    );
    expect(code).toContain(
      'const first = { sortLevels: [{ key: "a", dir: "asc" }] };'
    );
  });
});

describe("the features of a table", () => {
  it.each([
    [
      "a choice between two lists",
      "const t = <DataTable data={rows} features={on ? [a()] : []} />;",
      `const t = <DataTable data={rows} features={[${GAINED}, ...(on ? [a()] : [])]} />;`,
    ],
    [
      "a list of another file",
      'import { mine } from "./mine";\nconst t = <DataTable data={rows} features={mine} />;',
      `features={[${GAINED}, ...mine]}`,
    ],
    [
      "a list handed on by its name",
      "const features = pick();\nconst t = createElement(DataTable, { data: rows, features });",
      `{ data: rows, features: [${GAINED}, ...features] }`,
    ],
    [
      "keys in quotes",
      'const t = createElement(DataTable, { "data": rows, "urlKey": "x" });',
      '{ features: [urlState({ key: "x" }), search(), cards()], "data": rows }',
    ],
    [
      "a table that is never narrow",
      "const t = <DataTable data={rows} mobileBreakpoint={0} />;",
      "features={[urlState(), search()]}",
    ],
  ])("are added to %s", (_, before, after) => {
    const { code, issues } = migrate(page(before));
    expect(code).toContain(after);
    expect(issues).toEqual([]);
    expect(migrate(code).changed).toBe(false);
  });

  it("keep a sort select on a table that is never narrow", () => {
    expect(
      migrate(
        page(
          "const t = <DataTable data={rows} mobileBreakpoint={0} sortByOptions={choices} />;"
        )
      ).code
    ).toContain(`features={[${GAINED}]}`);
  });

  it("take a value from another file, and drop the props around it", () => {
    expect(
      migrate(
        page(
          'import { side } from "./side";\nconst features = [a()];\nconst t = <DataTable data={rows} urlKey={side} features={features} />;'
        )
      ).code
    ).toContain("features = [urlState({ key: side }), search(), cards(), a()]");
    const { code } = migrate(
      page(
        'const t = createElement(DataTable, { data: rows, [name]: 1, "aria-label": "x", urlKey: "x", urlSync: true });'
      )
    );
    expect(code).toContain('urlState({ key: "x" })');
    expect(code).toContain('data: rows, [name]: 1, "aria-label": "x"');
    expect(code).not.toContain("urlSync");
  });

  it("are read apart from those of a table drawn among them", () => {
    const { code } = migrate(
      page(
        "const t = <DataTable data={rows} features={[rowDetail((row) => <DataTable data={row.items} features={[search(), cards(), urlState()]} />)]} />;"
      )
    );
    expect(code).toContain(`<DataTable data={rows} features={[${GAINED}, row`);
    expect(code).toContain("features={[search(), cards(), urlState()]}");
  });

  it("are given to the tables of a file that also names the component alone", () => {
    expect(
      migrate(
        page(
          "const Table = lazy(DataTable);\nconst empty = createElement(DataTable);\nconst t = <DataTable data={rows} />;"
        )
      ).code
    ).toContain(`<DataTable data={rows} features={[${GAINED}]} />`);
  });

  it.each([
    [
      "props spread from elsewhere",
      '<DataTable {...rest} data={rows} urlKey="x" />',
      "it spreads rest",
    ],
    [
      "a list that may be missing",
      "<DataTable data={rows} features={on ? [a()] : undefined} />",
      "not written as one array",
    ],
    [
      "a preset with options kept apart",
      '<DataTable data={rows} urlKey="x" features={standardFeatures(options)} />',
      "takes urlState as an option",
    ],
  ])("are left to a person with %s", (_, tag, reason) => {
    const source = page(
      `import { standardFeatures } from "@adapttable/mui/preset";\nconst options = {};\nconst t = ${tag};`
    );
    expect(migrate(source).code).toBe(source);
    expect(messages(source)).toEqual([expect.stringContaining(reason)]);
  });

  it.each([
    ["a parameter", "const T = ({ id }) => ", "id"],
    ["a sum", "const t = ", '"left" + side'],
    ["a name of another function", "const t = ", "inner"],
  ])("are left to a person where %s is out of their reach", (_, lead, key) => {
    const source = page(
      `function other() { const inner = pick(); }\nconst features = [a()];\n${lead}<DataTable data={rows} urlKey={${key}} features={features} />;`
    );
    expect(migrate(source).code).toBe(source);
    expect(messages(source)).toEqual([
      expect.stringContaining("the value of urlKey cannot be read"),
    ]);
  });

  it("are asked of no file that only borrows a kit's types", () => {
    const source =
      'import type { ColumnDef } from "@adapttable/mui";\nexport const columns: ColumnDef[] = [];\n';
    expect(migrate(source)).toMatchObject({ code: source, issues: [] });
  });
});

describe("a table of another framework", () => {
  const vue = (tag: string, body = "") =>
    `<script setup>\nimport { DataTable } from "@adapttable/quasar";\n${body}</script>\n<template>${tag}</template>\n`;

  it("declares one list for the Vue tables that need the same", () => {
    const { code } = migrate(
      vue('<DataTable :data="rows" /><DataTable :data=others />')
    );
    expect(code)
      .toContain(`import { urlState } from "@adapttable/quasar/url-state";
const features = [${GAINED}];
</script>`);
    expect(code).toContain(
      '<DataTable :data="rows" :features="features" /><DataTable :data=others :features="features" />'
    );
  });

  it("gives a Vue list a name the file has free", () => {
    expect(
      migrate(
        vue(
          '<DataTable :data="rows" />',
          "const features = 1;\nconst tableFeatures = 2;\n"
        )
      ).code
    ).toContain(`const tableFeatures2 = [${GAINED}];`);
  });

  it.each([
    [
      "a Vue component without a setup script",
      `<script>
import { DataTable } from "@adapttable/quasar";
export default { components: { DataTable } };
</script>
<template><DataTable :data="rows" /></template>
`,
      "it has no features",
    ],
    [
      "a Vue preset given what a composable returns",
      vue(
        '<DataTable :data="rows" :url-key="side" :features="features" />',
        'import { standardFeatures } from "@adapttable/quasar/preset";\nconst { side } = useSide();\nconst features = standardFeatures();\n'
      ),
      "takes urlState as an option",
    ],
    [
      "an Angular class without a name",
      `import { AdaptDataTable } from "@adapttable/ng-zorro";
@Component({ template: \`<adapt-data-table [data]="rows" />\` })
export default class {}
`,
      "it has no features",
    ],
  ])("leaves %s to a person", (_, source, reason) => {
    expect(migrate(source).code).toBe(source);
    expect(messages(source)).toEqual([expect.stringContaining(reason)]);
  });

  it("leaves a function called feature that is the host's own", () => {
    const source = `import { AdaptDataTable } from "@adapttable/ng-zorro";
const flag = feature("pick", { selectable: true });
`;
    expect(migrate(source).code).toBe(source);
    expect(messages(source)).toEqual([
      expect.stringContaining("finds no table this file draws"),
    ]);
  });

  it("names a Vue prop that is decided while the table runs", () => {
    const { code, issues } = migrate(
      vue('<DataTable :data="rows" :multi-sort="on" :fit-columns="false" />')
    );
    expect(code).toContain(
      '<DataTable :data="rows" :multi-sort="on" :features="features" />'
    );
    expect(issues.map(({ message }) => message)).toEqual([
      expect.stringContaining("its multiSort is decided while the table runs"),
    ]);
  });

  it("adds to the features a Vue template takes by their name", () => {
    expect(
      migrate(
        vue(
          '<DataTable :data="rows" :features />',
          "const features = make();\n"
        )
      ).code
    ).toContain(`:features="[${GAINED}, ...features]"`);
  });

  const angular = (attributes: string, body: string) =>
    `import { AdaptDataTable } from "@adapttable/ng-zorro";
@Component({ template: \`<adapt-data-table [data]="rows"${attributes} />\` })
export class People {${body}}
`;

  it("reads a member of an Angular class written on one line", () => {
    expect(
      migrate(angular(' [urlKey]="key()"', ' key = input("x"); ')).code
    ).toContain(
      "readonly features = [urlState({ key: this.key }), search(), cards()];"
    );
  });

  it("leaves an expression of an Angular template to a person", () => {
    const source = angular(' [urlKey]="side + number"', "");
    expect(migrate(source).code).toBe(source);
    expect(messages(source)).toEqual([
      expect.stringContaining("the value of urlKey cannot be read"),
    ]);
  });
});
