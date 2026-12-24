import {
  type DataTableShellResult,
  FeatureProviders,
  type KitTable,
  type KitTableFrameProps,
  type KitTableProps,
  OVERLAY_LAYER,
  TableComposition,
  useMountStagger,
  useTableFeatures,
} from "@adapttable/react/adapter";
import { Box, Button, Flex, Progress, Text } from "@radix-ui/themes";
import { createContext, type CSSProperties, useContext, useState } from "react";

import { AccentColor, useAccentColor } from "./components/accent";
import { DesktopTable } from "./components/DesktopTable";
import { ErrorState } from "./components/ErrorState";
import { MobileCards } from "./components/MobileCards";
import { footer } from "./components/PaginationFooter";
import { PortalContainerProvider } from "./components/portalContainer";
import { loadingLine, LoadingState } from "./components/TableSkeleton";
import { Toolbar, ToolbarClassName } from "./components/Toolbar";
import { subtleText } from "./styles";
import type { DataTableProps } from "./types";

/** The table `size` the host chose; absent, the density picks it. */
const TableSize = /* @__PURE__ */ createContext<"1" | "2" | "3" | undefined>(
  undefined
);

/**
 * Where the overlays open while the table is fullscreen. Radix gives them no
 * layer of their own and counts on its root theme to keep the page below; in
 * the fullscreen element the sticky header and the assistant would cover them.
 */
const OVERLAYS: CSSProperties = {
  position: "absolute",
  insetBlockStart: 0,
  insetInlineStart: 0,
  zIndex: OVERLAY_LAYER.panel,
};

/** The table's regions in Radix's padded box, a stack apart. */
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
  const loadMoreRef = loadMore?.ref;
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  return (
    <PortalContainerProvider
      value={fullscreenContainer && (layer ?? fullscreenContainer)}
    >
      <Box ref={rootRef} {...rootProps} p="3">
        {announcers}
        <Flex direction="column" gap="3">
          <Box ref={toolbarRef} style={toolbarStyle}>
            <ToolbarClassName.Provider value={toolbarClassName}>
              {toolbar}
            </ToolbarClassName.Provider>
          </Box>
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
        {fullscreenContainer && <div ref={setLayer} style={OVERLAYS} />}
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

const NO_DATA: CSSProperties = {
  display: "block",
  padding: "var(--space-6) 0",
};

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
      <Flex
        data-adapttable-part="empty"
        role="status"
        direction="column"
        align="center"
        py="6"
        gap="3"
      >
        <Text {...subtleText}>{labels.noResults}</Text>
        <ClearFilters label={labels.clearAll} onClear={onClear} />
      </Flex>
    ) : (
      <Text
        data-adapttable-part="empty"
        role="status"
        {...subtleText}
        align="center"
        style={NO_DATA}
      >
        {labels.noData}
      </Text>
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
 * Batteries-included Radix Themes data table. Drop in `columns`, a `rowKey`,
 * and either raw `data` (frontend tier — add `onQueryChange` for the server
 * tier) or a prebuilt `source`, for a styled, sortable, filterable, paginated
 * Radix table with selection, bulk actions, RTL, and dark mode — on the
 * headless `@adapttable/core` engine.
 *
 * The features it composes mount their providers above the table that reads
 * them.
 *
 * @typeParam TRow - The row type.
 *
 * @public
 */
export function DataTable<TRow>(incoming: Readonly<DataTableProps<TRow>>) {
  const props = useTableFeatures(incoming);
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
