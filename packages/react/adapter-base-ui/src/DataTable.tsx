import {
  type DataTableShellResult,
  FeatureProviders,
  type KitTable,
  type KitTableFrameProps,
  type KitTableProps,
  TableComposition,
  useMountStagger,
  useTableFeatures,
  withKitEnvironment,
} from "@adapttable/react/adapter";
import { createContext, type CSSProperties, useContext } from "react";

import { AccentColor, useAccentColor } from "./components/accent";
import { DesktopTable } from "./components/DesktopTable";
import { ErrorState } from "./components/ErrorState";
import { MobileCards } from "./components/MobileCards";
import { footer } from "./components/PaginationFooter";
import { PortalContainerProvider } from "./components/portalContainer";
import { loadingLine, LoadingState } from "./components/TableSkeleton";
import { Toolbar, ToolbarClassName } from "./components/Toolbar";
import { ensureBaseUiStyles } from "./injectStyles";
import { useBaseUiLibrary } from "./libraryEnvironment";
import { subtleText } from "./styles";
import type { DataTableProps } from "./types";
import { Box, Button, Flex, Progress, Text } from "./ui";

/** The table `size` the host chose; absent, the density picks it. */
const TableSize = /* @__PURE__ */ createContext<"1" | "2" | "3" | undefined>(
  undefined
);

/** The table's regions in the kit's surface, a stack apart. */
function Frame({
  rootProps,
  rootRef,
  fullscreenContainer,
  announcers,
  toolbarRef,
  toolbarClassName,
  toolbarStyle,
  toolbar,
  bars,
  refreshing,
  main,
  loadMore,
  footers,
  overlays,
  labels,
  rowCount,
  mobile,
  animate,
}: Readonly<KitTableFrameProps>) {
  useMountStagger(rootRef, [rowCount, mobile], { enabled: animate });
  const { className, ...root } = rootProps;
  const loadMoreRef = loadMore?.ref;
  return (
    <PortalContainerProvider value={fullscreenContainer}>
      <Box
        ref={rootRef}
        {...root}
        className={["adapttable-base-ui", className].filter(Boolean).join(" ")}
      >
        {announcers}
        <Flex direction="column" gap="3">
          <div ref={toolbarRef} style={toolbarStyle}>
            <ToolbarClassName.Provider value={toolbarClassName}>
              {toolbar}
            </ToolbarClassName.Provider>
          </div>
          {refreshing && (
            <Progress
              size="1"
              duration="1.5s"
              aria-label={labels.loading}
              data-adapttable-part="refresh-indicator"
            />
          )}
          {bars}
          {main}
          {loadMore && (
            <Flex
              ref={loadMoreRef}
              data-adapttable-part="load-more"
              justify="center"
              py="2"
            >
              <Button
                size="2"
                variant="outline"
                loading={loadMore.busy}
                data-adapttable-part="load-more-button"
                onClick={loadMore.onClick}
              >
                {labels.loadMore}
              </Button>
            </Flex>
          )}
          {footers}
        </Flex>
        {overlays}
      </Box>
    </PortalContainerProvider>
  );
}

/** The desktop table or the cards, at the host's size or the density's. */
function Body<TRow>({
  view,
  headerOffset,
  props,
}: Readonly<{
  view: DataTableShellResult<TRow>;
  headerOffset: number;
  props: KitTableProps<TRow>;
}>) {
  const size =
    useContext(TableSize) ?? (view.density === "compact" ? "1" : "2");
  const tableProps = { ...view.tableProps, size };
  if (view.chrome.body === "mobile") {
    return <MobileCards {...tableProps} className={props.classNames?.card} />;
  }
  return (
    <DesktopTable
      {...tableProps}
      stickyTop={headerOffset}
      prefetch={props.prefetch}
      className={props.classNames?.table}
    />
  );
}

/** The no-results view's way back: clear every filter. */
function ClearFilters({
  label,
  onClear,
}: Readonly<{ label: string; onClear: () => void }>) {
  return (
    <Button
      size="2"
      variant="outline"
      color={useAccentColor()}
      data-adapttable-part="empty-clear"
      onClick={onClear}
    >
      {label}
    </Button>
  );
}

const NO_RESULTS: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "0.75rem",
  paddingBlock: "1.5rem",
};

const NO_DATA: CSSProperties = { display: "block", padding: "1.5rem 0" };

const kit: KitTable = {
  windowsLongLists: true,
  Frame,
  toolbar: (props) => <Toolbar {...props} />,
  body: (view, headerOffset, props) => (
    <Body view={view} headerOffset={headerOffset} props={props} />
  ),
  skeleton: (rows, columns, labels, shape) => (
    <LoadingState
      rows={rows}
      columns={columns}
      loadingLabel={labels.loading}
      mobile={shape.mobile}
    />
  ),
  loadingLine,
  empty: (labels, onClear) =>
    onClear ? (
      <output
        data-adapttable-part="empty"
        className="adapttable-flex"
        style={NO_RESULTS}
      >
        <Text {...subtleText}>{labels.noResults}</Text>
        <ClearFilters label={labels.clearAll} onClear={onClear} />
      </output>
    ) : (
      <output
        data-adapttable-part="empty"
        className="adapttable-text"
        data-muted="true"
        data-align="center"
        style={NO_DATA}
      >
        {labels.noData}
      </output>
    ),
  error: (state, labels) => (
    <ErrorState
      error={state.error}
      labels={labels}
      onRetry={state.retry}
      retrying={state.retrying}
    />
  ),
  footer,
};

/**
 * Batteries-included Base UI data table. Drop in `columns`, a `rowKey`, and
 * either raw `data` (frontend tier — add `onQueryChange` for the server tier)
 * or a prebuilt `source`, for a styled, sortable, filterable, paginated table
 * with selection, bulk actions, RTL, and dark mode — on the headless
 * `@adapttable/core` engine.
 *
 * The features it composes mount their providers above the table that reads
 * them.
 *
 * @typeParam TRow - The row type.
 *
 * @public
 */
export function DataTable<TRow>(incoming: Readonly<DataTableProps<TRow>>) {
  ensureBaseUiStyles();
  const library = useBaseUiLibrary();
  const props = useTableFeatures(
    withKitEnvironment(incoming, { dir: library.dir })
  );
  return (
    <FeatureProviders props={props}>
      <AccentColor.Provider value={props.accentColor}>
        <TableSize.Provider value={props.size}>
          <TableComposition<TRow> props={props} kit={kit} />
        </TableSize.Provider>
      </AccentColor.Provider>
    </FeatureProviders>
  );
}
