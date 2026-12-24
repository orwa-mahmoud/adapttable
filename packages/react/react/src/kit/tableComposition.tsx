/**
 * The table, composed once for every kit.
 *
 * The binding owns what a table is made of and in which order: the
 * announcers, the toolbar and its menus, the bars under it, the body branch
 * (skeleton, empty, error, cards or grid), the side panel, the footers and
 * the overlays, each wired to the shell. A kit hands over its own pieces
 * ({@link KitTable}) and one frame that lays the finished regions out in its
 * library's surface and spacing.
 */

import {
  type TableDensity,
  type TableErrorState,
  type TableLabels,
} from "@adapttable/core";
import type { FiltersFormSlotProps } from "@adapttable/core/binding";
import type { CSSProperties, ReactNode, RefCallback, RefObject } from "react";

import { TableStatusAnnouncer } from "../a11y/TableStatusAnnouncer";
import { VISUALLY_HIDDEN } from "../a11y/visuallyHidden";
import { OptionalSidePanel } from "../adapterFeatures/featureRoot";
import { DataTableShellView } from "../features/chromeBodyGate";
import { FeatureHostProvider } from "../features/featureHostContext";
import { FeatureStateScope } from "../features/featureState";
import { FeatureSlot } from "../features/providers";
import { FILTERS_FORM, VIEW_BODY } from "../features/slotKeys";
import { TABLE_REGION_STATE } from "../features/stateKeys";
import { panelDrawsFields } from "../filters/panelFields";
import { useDrawsCards } from "../layout/useDrawsCards";
import {
  resolveStickyToolbar,
  useStickyToolbarLayout,
} from "../layout/useStickyToolbarLayout";
import type {
  DataTableShellProps,
  DataTableShellResult,
  DataTableShellToolbarProps,
} from "../shell/shellContract";
import { fillSlot, type Slot } from "../state/slots";
import { useDataTableShell } from "../useDataTableShell";
import {
  ANNOUNCERS_AREA,
  BARS_AREA,
  type KitRegionProps,
  MAIN_AREA,
  OVERLAYS_AREA,
  RootRegion,
  SIDE_PANEL_REGION,
  STATUS_BAR_REGION,
} from "./rootRegion";

/**
 * Content a host puts in place of a kit's own state views.
 *
 * @public
 */
export interface KitTableSlots {
  /** Shown while the first page loads. */
  readonly skeleton?: ReactNode;
  /** Shown when there is no data. */
  readonly empty?: ReactNode;
  /** Shown when filters or search match nothing. */
  readonly noResults?: ReactNode;
  /** Shown when loading failed. */
  readonly error?: Exclude<Slot<TableErrorState>, undefined>;
}

/**
 * Class names a host adds to the table's regions.
 *
 * @public
 */
export interface KitTableClassNames {
  /** The table's surface. */
  readonly root?: string;
  /** The toolbar host. */
  readonly toolbar?: string;
  /** The desktop table's wrapper. */
  readonly table?: string;
  /** Each mobile card. */
  readonly card?: string;
  /** The pager host. */
  readonly footer?: string;
  /** The host's own footer, under the rows. */
  readonly tableFooter?: string;
}

/**
 * The props every kit table takes: the shell's, plus the kit's state slots
 * and region class names.
 *
 * @public
 */
export type KitTableProps<TRow> = DataTableShellProps<TRow> & {
  /** Content in place of the kit's own state views. */
  readonly slots?: KitTableSlots;
  /** A class name on the table's surface. */
  readonly className?: string;
  /** Class names on the table's regions. */
  readonly classNames?: KitTableClassNames;
  /** Stagger the rows in when they mount. */
  readonly animate?: boolean;
};

/**
 * What a kit's toolbar receives: the shell's toolbar bundle, the filter
 * container's state and whether the table loads more as it scrolls.
 *
 * @public
 */
export interface KitToolbarProps<
  TRow,
> extends DataTableShellToolbarProps<TRow> {
  /** Which container the filters open in. */
  readonly filtersMode: "popover" | "drawer" | "header";
  /** Whether the filter container is open. */
  readonly filtersOpen: boolean;
  /** Toggle the filter container. */
  readonly onToggleFilters: () => void;
  /** Pointer-down on the filters trigger, paired with its click. */
  readonly onFiltersTriggerPointerDown: () => void;
  /** Close the filter container. */
  readonly onCloseFilters: () => void;
  /** Whether the table loads its next page as it scrolls, outside a grouped view. */
  readonly loadsMore: boolean;
}

/**
 * The finished regions of one table, for a kit's frame to lay out.
 *
 * @public
 */
export interface KitTableFrameProps {
  /** Attributes for the surface element, context-menu wiring included. */
  readonly rootProps: Readonly<Record<string, unknown>>;
  /** The surface element, measured by the shell. */
  readonly rootRef: RefObject<HTMLDivElement | null>;
  /** Where overlays mount while the table is fullscreen. */
  readonly fullscreenContainer: HTMLElement | undefined;
  /** Live regions and the find bar; first inside the surface. */
  readonly announcers: ReactNode;
  /** The toolbar host element, measured when it sticks. */
  readonly toolbarRef: RefCallback<HTMLElement | null>;
  /** Class name for the toolbar host. */
  readonly toolbarClassName: string | undefined;
  /** The toolbar host's sticky offsets, or nothing when it scrolls away. */
  readonly toolbarStyle: CSSProperties | undefined;
  /** The kit's toolbar. */
  readonly toolbar: ReactNode;
  /** Filter chips, the batch-edit bar, agent approval and bulk actions. */
  readonly bars: ReactNode;
  /** Whether a refresh is in flight over rows already shown. */
  readonly refreshing: boolean;
  /** The command palette, grouping strip, and the body beside its panel. */
  readonly main: ReactNode;
  /** Fetch the next page, or nothing when there is none to fetch. */
  readonly loadMore:
    | {
        /** The sentinel the shell watches. */
        readonly ref: RefObject<HTMLDivElement | null>;
        /** Whether the next page is loading. */
        readonly busy: boolean;
        /** Fetch it. */
        readonly onClick: () => void;
      }
    | undefined;
  /** The host's table footer and the pager, each in its part. */
  readonly footers: ReactNode;
  /** The filter drawer and the status bar; last inside the surface. */
  readonly overlays: ReactNode;
  /** Resolved labels. */
  readonly labels: Required<TableLabels>;
  /** How many rows the table holds; the stagger replays when it changes. */
  readonly rowCount: number;
  /** Whether the body is the mobile cards. */
  readonly mobile: boolean;
  /** The row density the table is drawn at. */
  readonly density: TableDensity;
  /** Whether the rows stagger in when they mount. */
  readonly animate: boolean;
}

/**
 * What the first-load placeholder stands in for.
 *
 * @public
 */
export interface KitSkeletonShape {
  /** The body will be the mobile cards. */
  readonly mobile: boolean;
  /** Rows will have an actions column. */
  readonly actions: boolean;
  /**
   * The table's own header is on screen and the placeholder is drawn inside
   * that table, so it is rows alone, in the table's columns. Only a kit with
   * `emptyInTable` is asked for this.
   */
  readonly inTable?: boolean;
}

/**
 * What a kit's first-load placeholder draws.
 *
 * @public
 */
export interface KitLoadingProps {
  /** Rows or cards to draw. */
  readonly rows: number;
  /** Columns in the table, or lines on a card. */
  readonly columns: number;
  /** Screen-reader text announcing the loading state. */
  readonly loadingLabel?: string;
  /** The body will be the mobile cards, so the placeholder is cards too. */
  readonly mobile?: boolean;
}

/**
 * What a kit's load-failure view draws.
 *
 * @public
 */
export interface KitErrorProps {
  /** The failure to show. */
  readonly error: Error;
  /** Fully resolved labels. */
  readonly labels: Required<TableLabels>;
  /** Ask the source to try again; absent when it cannot. */
  readonly onRetry?: () => void;
  /** A retry is under way, so another cannot start. */
  readonly retrying?: boolean;
}

/**
 * The pieces a kit draws with its own components.
 *
 * @public
 */
export interface KitTable {
  /**
   * The kit's table and cards can draw some of the rows: the ones in
   * `tableProps.rowEntries`, with `paddingTop` and `paddingBottom` around them
   * and the scroll and measuring refs attached. The tables that
   * `createDesktopTable` and `createMobileCards` build do. A long plain list
   * is then windowed without `virtualize()`. Left out, every row is drawn
   * until the table composes `virtualize()`.
   */
  readonly windowsLongLists?: boolean;
  /**
   * Whether the kit's own scroller loads the next rows of this table, so the
   * page draws no load-more control below it.
   */
  readonly loadsItself?: <TRow>(
    view: DataTableShellResult<TRow>,
    props: KitTableProps<TRow>
  ) => boolean;
  /** Lays the finished regions out in the kit's surface and spacing. */
  readonly Frame: (props: KitTableFrameProps) => ReactNode;
  /** The kit's toolbar. */
  readonly toolbar: <TRow>(props: KitToolbarProps<TRow>) => ReactNode;
  /**
   * The desktop table or the mobile cards, per `view.chrome.body`. Under a
   * header that stays while there are no rows it is `"desktop"`; a kit with
   * `emptyInTable` is told `"empty"` or `"skeleton"` there.
   *
   * @param view - The finished shell.
   * @param headerOffset - How far a sticky header sits below the toolbar.
   * @param props - The table's props.
   */
  readonly body: <TRow>(
    view: DataTableShellResult<TRow>,
    headerOffset: number,
    props: KitTableProps<TRow>
  ) => ReactNode;
  /** The first-load placeholder. */
  readonly skeleton: (
    rows: number,
    columns: number,
    labels: Required<TableLabels>,
    shape: KitSkeletonShape
  ) => ReactNode;
  /**
   * The kit's own table draws the empty view in the place of its rows, so
   * under a header that stays (`chrome.emptyUnderHeader`) none is added below.
   * While rows load there, it is handed the skeleton as that view.
   */
  readonly emptyInTable?: boolean;
  /**
   * One line of the placeholder, as the skeleton draws it in a cell. With it,
   * a header that stays while rows load has placeholder rows in its own table
   * and columns; without it, the skeleton stands below the header.
   */
  readonly loadingLine?: (width: string) => ReactNode;
  /** The no-data view; `onClear` is set when filters hid every row. */
  readonly empty: (
    labels: Required<TableLabels>,
    onClear: (() => void) | undefined
  ) => ReactNode;
  /** The load-failure view. */
  readonly error: (
    state: TableErrorState,
    labels: Required<TableLabels>
  ) => ReactNode;
  /** The pager. */
  readonly footer: <TRow>(view: DataTableShellResult<TRow>) => ReactNode;
}

function bodyOf<TRow>(
  kit: KitTable,
  view: DataTableShellResult<TRow>,
  headerOffset: number,
  props: KitTableProps<TRow>
): ReactNode {
  const { chrome, labels } = view;
  const { slots } = props;
  const failed = chrome.errorState;
  let node: ReactNode;
  if (failed === undefined) {
    const body = builtInBodyOf(kit, view, headerOffset, props);
    // A host view mode replaces the body; a table without `views` draws its own.
    node = (
      <FeatureSlot
        slot={VIEW_BODY}
        props={{ view, props, body }}
        fallback={body}
      />
    );
  } else {
    node = fillSlot(slots?.error, failed) ?? kit.error(failed, labels);
  }
  return node;
}

/** The host's skeleton, or the kit's in the shape of this table. */
function skeletonOf<TRow>(
  kit: KitTable,
  view: DataTableShellResult<TRow>,
  props: KitTableProps<TRow>,
  inTable = false
): ReactNode {
  return (
    props.slots?.skeleton ??
    kit.skeleton(
      props.skeletonRows ?? view.source.limit,
      view.table.columns.length,
      view.labels,
      {
        mobile: view.chrome.isMobile,
        actions: (view.tableProps.rowActions?.length ?? 0) > 0,
        ...(inTable ? { inTable } : undefined),
      }
    )
  );
}

/**
 * The table under a header that stays while its rows load: the kit's
 * placeholder in the table's own columns, or the host's skeleton.
 */
function loadingUnderHeader<TRow>(
  kit: KitTable,
  view: DataTableShellResult<TRow>,
  props: KitTableProps<TRow>
): {
  readonly view: DataTableShellResult<TRow>;
  readonly props: KitTableProps<TRow>;
  readonly below: ReactNode;
} {
  if (kit.emptyInTable === true) {
    const skeleton = skeletonOf(kit, view, props, true);
    const slots = { ...props.slots, empty: skeleton, noResults: skeleton };
    return { view, props: { ...props, slots }, below: undefined };
  }
  const line = kit.loadingLine;
  if (line === undefined || props.slots?.skeleton != null) {
    return { view, props, below: skeletonOf(kit, view, props) };
  }
  const loadingRows = { count: props.skeletonRows ?? view.source.limit, line };
  return {
    view: { ...view, tableProps: { ...view.tableProps, loadingRows } },
    props,
    below: (
      <div
        role="status"
        aria-busy="true"
        aria-live="polite"
        data-adapttable-part="loading"
        style={VISUALLY_HIDDEN}
      >
        {view.labels.loading}
      </div>
    ),
  };
}

/** The host's view for a table without rows, or the kit's. */
function emptyOf<TRow>(
  kit: KitTable,
  view: DataTableShellResult<TRow>,
  { slots }: KitTableProps<TRow>
): ReactNode {
  const { chrome, labels } = view;
  const noResults = chrome.emptyVariant === "noResults";
  return (
    (noResults ? slots?.noResults : undefined) ??
    slots?.empty ??
    kit.empty(labels, noResults ? chrome.clearSearchAndFilters : undefined)
  );
}

function builtInBodyOf<TRow>(
  kit: KitTable,
  view: DataTableShellResult<TRow>,
  headerOffset: number,
  props: KitTableProps<TRow>
): ReactNode {
  const { body, emptyUnderHeader = false } = view.chrome;
  if (!emptyUnderHeader) {
    if (body === "skeleton") return skeletonOf(kit, view, props);
    if (body === "empty") return emptyOf(kit, view, props);
  }
  return bodyUnderHeader(kit, view, headerOffset, props);
}

/**
 * The view of a header that stays over no rows, for a kit that draws what
 * `chrome.body` names: its desktop table.
 */
function asDesktop<TRow>(
  view: DataTableShellResult<TRow>
): DataTableShellResult<TRow> {
  return { ...view, chrome: { ...view.chrome, body: "desktop" } };
}

/** The header with the rows, or with what stands in for them. */
function bodyUnderHeader<TRow>(
  kit: KitTable,
  view: DataTableShellResult<TRow>,
  headerOffset: number,
  props: KitTableProps<TRow>
): ReactNode {
  const { body, emptyUnderHeader = false } = view.chrome;
  let drawn: ReturnType<typeof loadingUnderHeader<TRow>> = {
    view,
    props,
    below: undefined,
  };
  if (body === "skeleton") {
    drawn = loadingUnderHeader(kit, view, props);
  } else if (body === "empty" && kit.emptyInTable !== true) {
    drawn = { view, props, below: emptyOf(kit, view, props) };
  }
  // A kit with `emptyInTable` reads why its table has no rows.
  const shown =
    emptyUnderHeader && kit.emptyInTable !== true
      ? asDesktop(drawn.view)
      : drawn.view;
  // One shape with and without rows: the header, its open filter and the
  // focus in it stay the same elements while the rows come and go.
  return (
    <>
      {kit.body(shown, headerOffset, drawn.props)}
      {drawn.below}
    </>
  );
}

/** Whether rows are left to load by a control or a marker below the table. */
function loadsMoreBelow<TRow>(
  kit: KitTable,
  view: DataTableShellResult<TRow>,
  props: KitTableProps<TRow>
): boolean {
  return view.canLoadMore && kit.loadsItself?.(view, props) !== true;
}

function toolbarOf<TRow>(
  kit: KitTable,
  view: DataTableShellResult<TRow>,
  props: KitTableProps<TRow>
): ReactNode {
  const toolbar = kit.toolbar<TRow>({
    ...view.toolbarProps,
    // Header mode names no container of its own for the panel: the popover.
    filtersMode: props.filtersMode === "drawer" ? "drawer" : "popover",
    loadsMore: loadsMoreBelow(kit, view, props) && !view.tableProps.grouping,
    filtersOpen: view.filtersOpen,
    onToggleFilters: view.filtersTrigger.onClick,
    onFiltersTriggerPointerDown: view.filtersTrigger.onPointerDown,
    onCloseFilters: () => {
      view.setFiltersOpen(false);
    },
  });
  return (
    <FeatureStateScope
      stateKey={TABLE_REGION_STATE}
      value={{ view, props } as KitRegionProps<unknown>}
    >
      {toolbar}
    </FeatureStateScope>
  );
}

/**
 * One table, drawn with a kit's pieces.
 *
 * @typeParam TRow - The row type.
 *
 * @public
 */
export function TableComposition<TRow>({
  props,
  kit,
}: {
  /** The table's props, features resolved. */
  readonly props: KitTableProps<TRow>;
  /** The kit's pieces. */
  readonly kit: KitTable;
}): ReactNode {
  const { classNames, sidePanel } = props;
  const simpleFields = panelDrawsFields(props, useDrawsCards(props));
  const shell = useDataTableShell<TRow>(
    props,
    (defs, source, registry, labels) => {
      // The slot key erases the row; a table source is invariant in it.
      const form: FiltersFormSlotProps<TRow> = {
        defs,
        source,
        registry,
        labels,
        defaultExpanded: !simpleFields,
        showSimpleFields: simpleFields,
      };
      return <FeatureSlot slot={FILTERS_FORM} props={form} />;
    }
  );
  const sticky = useStickyToolbarLayout(
    resolveStickyToolbar(
      props.stickyHeader,
      props.stickyToolbar,
      props.maxHeight != null
    ),
    props.stickyTop ?? 0
  );
  const { Frame } = kit;
  return (
    <DataTableShellView shell={shell} windowsLongLists={kit.windowsLongLists}>
      {(view) => {
        const { chrome, labels, source } = view;
        return (
          <FeatureHostProvider host={view.featureHost}>
            <RootRegion view={view} props={props}>
              {(regionProps) => (
                <Frame
                  rootProps={{
                    ...regionProps,
                    dir: props.dir,
                    className:
                      [props.className, classNames?.root]
                        .filter(Boolean)
                        .join(" ") || undefined,
                    "aria-busy": chrome.isRefreshing || undefined,
                  }}
                  rootRef={view.rootRef}
                  fullscreenContainer={view.fullscreen.container}
                  announcers={
                    <>
                      <TableStatusAnnouncer
                        announcement={view.statusAnnouncement}
                      />
                      <FeatureSlot
                        slot={ANNOUNCERS_AREA}
                        props={{ view, props }}
                      />
                    </>
                  }
                  toolbarRef={sticky.toolbarRef}
                  toolbarClassName={classNames?.toolbar}
                  toolbarStyle={sticky.toolbarStyle}
                  toolbar={toolbarOf(kit, view, props)}
                  bars={
                    <FeatureSlot slot={BARS_AREA} props={{ view, props }} />
                  }
                  refreshing={chrome.isRefreshing}
                  main={
                    <>
                      <FeatureSlot slot={MAIN_AREA} props={{ view, props }} />
                      <OptionalSidePanel
                        side={sidePanel?.side}
                        reserved={sidePanel != null}
                        body={bodyOf(kit, view, sticky.headerOffset, props)}
                        panel={
                          sidePanel?.open != null && (
                            <FeatureSlot
                              slot={SIDE_PANEL_REGION}
                              props={{ view, props }}
                            />
                          )
                        }
                      />
                    </>
                  }
                  loadMore={
                    loadsMoreBelow(kit, view, props) && source.hasNextPage
                      ? {
                          ref: view.loadMoreRef,
                          busy: source.isFetchingNextPage,
                          onClick: () => {
                            source.fetchNextPage();
                          },
                        }
                      : undefined
                  }
                  footers={
                    <>
                      {props.tableFooter == null ? null : (
                        <div
                          data-adapttable-part="table-footer"
                          className={classNames?.tableFooter}
                        >
                          {props.tableFooter}
                        </div>
                      )}
                      {chrome.showFooter ? (
                        <div
                          data-adapttable-part="footer"
                          className={classNames?.footer}
                        >
                          {kit.footer(view)}
                        </div>
                      ) : null}
                    </>
                  }
                  overlays={
                    <>
                      <FeatureSlot
                        slot={OVERLAYS_AREA}
                        props={{ view, props }}
                      />
                      <FeatureSlot
                        slot={STATUS_BAR_REGION}
                        props={{ view, props }}
                      />
                    </>
                  }
                  labels={labels}
                  // The rows the table holds, not the body's view of them: a
                  // regroup or a move redraws the body without new rows, and
                  // must not stagger them in again.
                  rowCount={shell.source.rows.length}
                  mobile={chrome.isMobile}
                  density={view.density}
                  animate={props.animate === true}
                />
              )}
            </RootRegion>
          </FeatureHostProvider>
        );
      }}
    </DataTableShellView>
  );
}
