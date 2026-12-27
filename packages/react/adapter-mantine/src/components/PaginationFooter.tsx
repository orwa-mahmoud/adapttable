/** Row count and the pager, drawn by the binding with Mantine's controls. */
import {
  createPager,
  createPaginationFooter,
  type KitPagerFrameProps,
  type KitPagesProps,
  type KitRowsPerPageProps,
} from "@adapttable/react/adapter";
import { Group, Pagination, Select, Text } from "@mantine/core";
import type { ReactNode } from "react";

/** Page size and range at the start, "page n of m" and the pager at the end. */
function Frame({ rowsPerPage, range, pageOf, pages }: KitPagerFrameProps) {
  return (
    <Group justify="space-between" align="center" wrap="wrap" gap="md" pt="xs">
      <Group gap="xs" align="center" wrap="nowrap">
        {rowsPerPage}
        {range}
      </Group>
      <Group gap="sm" align="center" wrap="nowrap" data-adapttable-part="pager">
        {pageOf}
        {pages}
      </Group>
    </Group>
  );
}

function Caption({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Text fz="xs" c="dimmed">
      {children}
    </Text>
  );
}

/** The page size, named by its visible caption. */
function RowsPerPage({
  label,
  value,
  options,
  onValueChange,
}: Readonly<KitRowsPerPageProps>) {
  return (
    <>
      <Caption>{label}</Caption>
      <Select
        aria-label={label}
        data-adapttable-part="rows-per-page"
        data={options.map((size) => ({
          value: String(size),
          label: String(size),
        }))}
        value={String(value)}
        // `allowDeselect={false}` keeps the value non-null.
        onChange={(next) => onValueChange(Number(next!))}
        size="xs"
        w={76}
        allowDeselect={false}
        comboboxProps={{ withinPortal: false }}
      />
    </>
  );
}

/** Mantine's own pagination, its controls named in the table's labels. */
function Pages({ page, totalPages, onPageChange, labels }: KitPagesProps) {
  return (
    <Pagination
      total={totalPages}
      value={page}
      onChange={onPageChange}
      size="sm"
      siblings={1}
      boundaries={1}
      // Only previous/next control buttons render (boundaries keep
      // first/last away), so a total ternary labels them both.
      getItemProps={(item) => ({
        "aria-label": labels.goToPage(item),
        "data-adapttable-part": "page-number",
      })}
      getControlProps={(control) =>
        control === "previous"
          ? {
              "aria-label": labels.previousPage,
              "data-adapttable-part": "page-prev",
            }
          : {
              "aria-label": labels.nextPage,
              "data-adapttable-part": "page-next",
            }
      }
    />
  );
}

/** The table's footer: page size, range, "page n of m" and the pager. */
export const footer = /* @__PURE__ */ createPager({
  Frame,
  RowsPerPage,
  Caption,
  Pages,
});

/**
 * Mantine's pager as a component the app places itself: page size and range
 * at the start, the pages at the end. Takes what `usePagination` hands back.
 *
 * @public
 */
export const PaginationFooter = /* @__PURE__ */ createPaginationFooter(footer);
