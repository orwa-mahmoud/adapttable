import type { Kit, KitInfo } from "../detect";
import {
  columnRows,
  DOCS_ORIGIN,
  featureCalls,
  featureImports,
  type FrameworkTemplate,
  peopleRows,
  personInterface,
} from "../starter";

/**
 * Default path the React starter component is written to.
 *
 * @public
 */
export const STARTER_PATH = "src/PeopleTable.tsx";

/** A client component rendering the kit's `DataTable`. */
function component(info: KitInfo): string {
  return `"use client";
import { DataTable, type ColumnDef } from "${info.adapter}";
${featureImports(info)}
${personInterface()}
const PEOPLE: Person[] = [
${peopleRows("  ")}];

const columns: ColumnDef<Person>[] = [
${columnRows("  ")}];

/**
 * Starter table scaffolded by \`npx @adapttable/cli init\` (${info.label}).
 * \`data\` holds every row in the browser. For server pagination pass a
 * \`source\` from \`useServerData\` in its place, or one from
 * \`useQuerySource\` for a query library; both come from
 * \`@adapttable/react\`, and the rest of the component stays the same.
 */
export function PeopleTable() {
  return (
    <DataTable
      data={PEOPLE}
      columns={columns}
      rowKey={(r) => r.id}
      features={[${featureCalls()}]}
    />
  );
}
`;
}

/** The provider and styles a kit needs in its host, by kit. */
const KIT_SETUP: Readonly<Partial<Record<Kit, string>>> = {
  mantine:
    'Import "@mantine/core/styles.css" once and wrap your app in <MantineProvider>.',
  mui: "Material UI works with its default theme; wrap your app in <ThemeProvider> to customise it.",
  chakra: "Wrap your app in <ChakraProvider value={defaultSystem}>.",
  antd: "Ant Design works without a provider; wrap your app in <ConfigProvider> for a theme or locale.",
  radix:
    'Import "@radix-ui/themes/styles.css" once and wrap your app in <Theme>.',
  "base-ui": "Base UI needs no provider; the adapter loads its own styles.",
  shadcn:
    'shadcn/ui needs no provider. Let Tailwind scan the adapter: add @source "../node_modules/@adapttable/shadcn/dist/**/*.js"; to your CSS entry.',
  unstyled:
    "Native HTML controls need no provider; style the data-adapttable-part names with your own CSS or Tailwind.",
};

/** The React starter: one client component, rendered inside the kit's provider. */
export const REACT_TEMPLATE: FrameworkTemplate = {
  bindings: [],
  keepsHostPeers: true,
  component,
  componentPath: STARTER_PATH,
  setupFiles: () => [],
  hostSetup: (info) => {
    const setup = KIT_SETUP[info.kit];
    return [
      '3. Import { PeopleTable } from "./PeopleTable" and render <PeopleTable /> in your app.',
      ...(setup ? [`   ${setup}`] : []),
    ];
  },
  guideUrl: (info) => `${DOCS_ORIGIN}/react/${info.kit}/`,
};
