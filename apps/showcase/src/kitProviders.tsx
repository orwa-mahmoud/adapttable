import type { DataTableProps } from "@adapttable/mantine";
import type {
  PivotPanelChromeProps,
  SavedViewsPanelChromeProps,
} from "@adapttable/react/adapter";
import type { StaticTableFeature } from "@adapttable/react/features";
import type { DataTableClassNames } from "@adapttable/unstyled";
import {
  type ComponentType,
  lazy,
  type ReactNode,
  Suspense,
  useMemo,
} from "react";

import { tailwindClassNames } from "./adapters/tailwindClassNames";
import { isPreloadable, preloadable } from "./preloadable";

/**
 * Each kit's theme provider and `DataTable`, for pages that mount a table
 * directly instead of going through an adapter demo.
 *
 * The adapter demos in `./adapters` each wrap `DemoBody` in their own kit's
 * provider, which is right for a feature demo — but a page like `/scale/`
 * builds its own data and columns and needs the table without that
 * scaffolding. Before this, such a page could only be single-kit, because the
 * provider was the one thing it could not supply generically.
 *
 * Every kit is fetched on demand, the default one included: a page that
 * imported one of them directly would carry it under the seven others too. A
 * page whose first render must hold the table awaits `preloadKit` first —
 * `/scale/` does, because `pnpm bench` times a burst of row patches there and
 * must not time a table that is still loading.
 */

/** What a kit's provider needs to theme its subtree. */
export interface KitProviderProps {
  dark: boolean;
  dir: "ltr" | "rtl";
  children: ReactNode;
}

type Provider = ComponentType<KitProviderProps>;

/** Kits whose components theme themselves — the provider is a pass-through. */
function PlainProvider({ children }: Readonly<KitProviderProps>) {
  return <>{children}</>;
}

const PROVIDERS: Record<string, Provider> = {
  mantine: preloadable(async () => {
    const { DirectionProvider, MantineProvider } =
      await import("@mantine/core");
    return {
      default: ({ dark, dir, children }: KitProviderProps) => (
        // Mantine reads direction from its own provider, and its overlays
        // portal to the document root — outside whatever `dir` an ancestor
        // set. Without this the assistant's mobile sheet renders Arabic text
        // in a left-to-right layout, because the portal never sees the RTL
        // subtree it came from.
        <DirectionProvider initialDirection={dir} detectDirection={false}>
          <MantineProvider forceColorScheme={dark ? "dark" : "light"}>
            {children}
          </MantineProvider>
        </DirectionProvider>
      ),
    };
  }),
  mui: preloadable(async () => {
    const { createTheme, ThemeProvider } = await import("@mui/material/styles");
    return {
      default: ({ dark, children }: KitProviderProps) => (
        <ThemeProvider
          theme={createTheme({ palette: { mode: dark ? "dark" : "light" } })}
        >
          {children}
        </ThemeProvider>
      ),
    };
  }),
  chakra: preloadable(async () => {
    const { ChakraProvider, defaultSystem, Theme } =
      await import("@chakra-ui/react");
    return {
      default: ({ dark, children }: KitProviderProps) => (
        <ChakraProvider value={defaultSystem}>
          <Theme appearance={dark ? "dark" : "light"}>{children}</Theme>
        </ChakraProvider>
      ),
    };
  }),
  antd: preloadable(async () => {
    const { ConfigProvider, theme: antdTheme } = await import("antd");
    return {
      default: ({ dark, dir, children }: KitProviderProps) => (
        <ConfigProvider
          direction={dir}
          theme={{
            algorithm: dark
              ? antdTheme.darkAlgorithm
              : antdTheme.defaultAlgorithm,
          }}
        >
          {children}
        </ConfigProvider>
      ),
    };
  }),
  radix: preloadable(async () => {
    await import("@radix-ui/themes/styles.css");
    const { Theme } = await import("@radix-ui/themes");
    return {
      default: ({ dark, children }: KitProviderProps) => (
        <Theme
          appearance={dark ? "dark" : "light"}
          accentColor="iris"
          grayColor="slate"
          radius="medium"
          hasBackground={false}
          // Radix's <Theme> fills a page by default; embedded in a demo card
          // it should size to its content.
          style={{ minHeight: 0 }}
        >
          {children}
        </Theme>
      ),
    };
  }),
};

/** Theme a subtree the way `kit` themes one. Unknown kits render plainly. */
export function KitProvider({
  kit,
  dark,
  dir = "ltr",
  children,
}: Readonly<{
  kit: string;
  dark: boolean;
  dir?: "ltr" | "rtl";
  children: ReactNode;
}>) {
  const Provider = PROVIDERS[kit] ?? PlainProvider;
  return (
    <Suspense fallback={null}>
      <Provider dark={dark} dir={dir}>
        {children}
      </Provider>
    </Suspense>
  );
}

/** What a kit gives every table a page mounts directly. */
interface TableKit {
  readonly DataTable: <TRow>(props: DataTableProps<TRow>) => ReactNode;
  readonly cards: () => StaticTableFeature;
  readonly search: () => StaticTableFeature;
}

const NO_FEATURES: readonly never[] = [];

/** A kit's `DataTable` with its search box and phone cards composed. */
function kitTableOf({
  DataTable: Table,
  cards: kitCards,
  search: kitSearch,
}: TableKit): ComponentType<never> {
  const own = [kitSearch(), kitCards()];
  function KitTable<TRow>({
    features = NO_FEATURES,
    ...props
  }: Readonly<DataTableProps<TRow>>) {
    const composed = useMemo(() => [...own, ...features], [features]);
    return <Table<TRow> {...props} features={composed} />;
  }
  return KitTable;
}

/**
 * A kit's table from its three modules, asked for together: one after the
 * other, each would wait a round trip for the one before it.
 */
function loadedTable<TMain extends Pick<TableKit, "DataTable">>(
  load: () => readonly [
    Promise<TMain>,
    Promise<Pick<TableKit, "cards">>,
    Promise<Pick<TableKit, "search">>,
  ]
): ComponentType<never> {
  return preloadable<never>(async () => {
    const [main, own, box] = await Promise.all(load());
    return {
      default: kitTableOf({
        DataTable: main.DataTable,
        cards: own.cards,
        search: box.search,
      }),
    };
  });
}

/**
 * Each kit's `DataTable`. Every prop AdaptTable's tables take is a core prop,
 * so one call site can drive any of them — only the provider ever differed.
 */
const TABLES: Record<string, ComponentType<never>> = {
  mantine: loadedTable(() => [
    import("@adapttable/mantine"),
    import("@adapttable/mantine/cards"),
    import("@adapttable/mantine/search"),
  ]),
  mui: loadedTable(() => [
    import("@adapttable/mui"),
    import("@adapttable/mui/cards"),
    import("@adapttable/mui/search"),
  ]),
  chakra: loadedTable(() => [
    import("@adapttable/chakra"),
    import("@adapttable/chakra/cards"),
    import("@adapttable/chakra/search"),
  ]),
  antd: loadedTable(() => [
    import("@adapttable/antd"),
    import("@adapttable/antd/cards"),
    import("@adapttable/antd/search"),
  ]),
  radix: loadedTable(() => [
    import("@adapttable/radix"),
    import("@adapttable/radix/cards"),
    import("@adapttable/radix/search"),
  ]),
  "base-ui": loadedTable(() => [
    import("@adapttable/base-ui"),
    import("@adapttable/base-ui/cards"),
    import("@adapttable/base-ui/search"),
  ]),
  shadcn: loadedTable(() => [
    import("@adapttable/shadcn"),
    import("@adapttable/shadcn/cards"),
    import("@adapttable/shadcn/search"),
  ]),
  tailwind: loadedTable(() => [
    import("@adapttable/unstyled"),
    import("@adapttable/unstyled/cards"),
    import("@adapttable/unstyled/search"),
  ]),
};

/**
 * Fetch `kit`'s provider and table before a page that mounts them renders,
 * so neither suspends. A kit that needs no fetch resolves at once.
 */
export async function preloadKit(kit: string): Promise<void> {
  const components: readonly unknown[] = [PROVIDERS[kit], TABLES[kit]];
  const fetches: Promise<void>[] = [];
  for (const component of components) {
    if (isPreloadable(component)) fetches.push(component.preload());
  }
  await Promise.all(fetches);
}

/**
 * `kit`'s DataTable, falling back to Mantine's for an unknown key.
 *
 * Typed by the caller's row type rather than carried through the registry:
 * every kit's `DataTable` is generic in `TRow`, and `React.lazy` erases a
 * generic signature — there is no way to store one and get it back. The
 * registry holds them opaquely and this restores the shape at the boundary,
 * which is where the props are actually checked.
 */
export function kitTable<TRow>(
  kit: string
): ComponentType<DataTableProps<TRow>> {
  const table = TABLES[kit] ?? TABLES.mantine;
  return table as unknown as ComponentType<DataTableProps<TRow>>;
}

/**
 * The class map `kit` needs to look like itself, or `undefined` when the kit
 * styles its own components.
 *
 * Only the utility-class kits answer with a map. `@adapttable/unstyled` renders
 * native controls by contract, so the Tailwind tab's appearance IS this map;
 * every other kit brings components that are already styled, and shadcn's own
 * `DataTable` merges `shadcnClassNames` for itself.
 *
 * The counterpart to `kitTable`: a page that mounts a kit's table directly has
 * to pass both, or the Tailwind tab shows raw HTML on that page while the
 * adapter demos — which pass the map themselves — look right.
 */
export function kitClassNames(kit: string): DataTableClassNames | undefined {
  return kit === "tailwind" ? tailwindClassNames : undefined;
}

/**
 * A panel every kit pre-wires: chrome from core, controls from the kit.
 *
 * The unstyled family's panels take the class map for the same reason its
 * table does — native markup carries no look of its own — and a kit that
 * ignores the prop simply never reads it.
 */
type PivotPanelComponent = ComponentType<
  Omit<PivotPanelChromeProps, "slots"> & { classNames?: DataTableClassNames }
>;
type SavedViewsPanelComponent = ComponentType<
  Omit<SavedViewsPanelChromeProps, "slots"> & {
    classNames?: DataTableClassNames;
  }
>;

/** The panel an unknown kit gets as well. */
const MANTINE_PIVOT_PANEL: PivotPanelComponent = lazy(async () => ({
  default: (await import("@adapttable/mantine")).PivotPanel,
}));

/**
 * Each kit's pivot configuration panel.
 *
 * A page that switches kits has to switch these with the table: a Mantine
 * table beside an antd panel is exactly the mismatch the slots law exists to
 * prevent, and it is the kind of mismatch a demo gets away with because
 * nothing type-checks the pairing.
 */
const PIVOT_PANELS: Record<string, PivotPanelComponent> = {
  mantine: MANTINE_PIVOT_PANEL,
  mui: lazy(async () => ({
    default: (await import("@adapttable/mui")).PivotPanel,
  })),
  chakra: lazy(async () => ({
    default: (await import("@adapttable/chakra")).PivotPanel,
  })),
  antd: lazy(async () => ({
    default: (await import("@adapttable/antd")).PivotPanel,
  })),
  radix: lazy(async () => ({
    default: (await import("@adapttable/radix")).PivotPanel,
  })),
  "base-ui": lazy(async () => ({
    default: (await import("@adapttable/base-ui")).PivotPanel,
  })),
  shadcn: lazy(async () => ({
    default: (await import("@adapttable/shadcn")).PivotPanel,
  })),
  tailwind: lazy(async () => ({
    default: (await import("@adapttable/unstyled")).PivotPanel,
  })),
};

/** The panel an unknown kit gets as well. */
const MANTINE_SAVED_VIEWS_PANEL: SavedViewsPanelComponent = lazy(async () => ({
  default: (await import("@adapttable/mantine")).SavedViewsPanel,
}));

/** Each kit's saved-views management panel. */
const SAVED_VIEWS_PANELS: Record<string, SavedViewsPanelComponent> = {
  mantine: MANTINE_SAVED_VIEWS_PANEL,
  mui: lazy(async () => ({
    default: (await import("@adapttable/mui")).SavedViewsPanel,
  })),
  chakra: lazy(async () => ({
    default: (await import("@adapttable/chakra")).SavedViewsPanel,
  })),
  antd: lazy(async () => ({
    default: (await import("@adapttable/antd")).SavedViewsPanel,
  })),
  radix: lazy(async () => ({
    default: (await import("@adapttable/radix")).SavedViewsPanel,
  })),
  "base-ui": lazy(async () => ({
    default: (await import("@adapttable/base-ui")).SavedViewsPanel,
  })),
  shadcn: lazy(async () => ({
    default: (await import("@adapttable/shadcn")).SavedViewsPanel,
  })),
  tailwind: lazy(async () => ({
    default: (await import("@adapttable/unstyled")).SavedViewsPanel,
  })),
};

/** `kit`'s pivot panel, falling back to Mantine's for an unknown key. */
export function kitPivotPanel(kit: string): PivotPanelComponent {
  return PIVOT_PANELS[kit] ?? MANTINE_PIVOT_PANEL;
}

/** `kit`'s saved-views panel, falling back to Mantine's for an unknown key. */
export function kitSavedViewsPanel(kit: string): SavedViewsPanelComponent {
  return SAVED_VIEWS_PANELS[kit] ?? MANTINE_SAVED_VIEWS_PANEL;
}
