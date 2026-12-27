import { computePagination, defaultLabels } from "@adapttable/core/binding";
import { fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { testPrimitives } from "../internal/testPrimitives";
import {
  createPageButtons,
  createPager,
  createPaginationFooter,
  type KitPagerFrameProps,
  type KitPagerView,
} from "./pager";
import type { KitRowsPerPageProps } from "./toolbar";

const Pages = createPageButtons(testPrimitives, { row: {}, ellipsis: {} });

function Frame({ rowsPerPage, range, pageOf, pages }: KitPagerFrameProps) {
  return (
    <footer>
      {rowsPerPage}
      {range}
      {pageOf}
      {pages}
    </footer>
  );
}

function RowsPerPage({
  label,
  value,
  options,
  onValueChange,
}: KitRowsPerPageProps) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onValueChange(Number(event.target.value))}
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}

const Caption = ({ children }: { readonly children: ReactNode }) => (
  <span>{children}</span>
);

const footer = createPager({ Frame, RowsPerPage, Caption, Pages });

function view(page: number, total: number, grouping?: unknown) {
  const setPage = vi.fn<(page: number) => void>();
  const setLimit = vi.fn<(limit: number) => void>();
  const shown: KitPagerView = {
    table: { pagination: computePagination({ page, limit: 10, total }) },
    source: { limit: 10, defaultLimit: 25, total, setPage, setLimit },
    labels: defaultLabels,
    tableProps: { grouping },
  };
  return { shown, setPage, setLimit };
}

describe("createPager", () => {
  it("offers the page sizes, says which rows show and moves between pages", () => {
    const current = view(5, 120);
    render(footer(current.shown));
    const size = screen.getByLabelText(defaultLabels.rowsPerPage);
    expect(
      [...size.querySelectorAll("option")].map((option) => option.value)
    ).toContain("25");
    fireEvent.change(size, { target: { value: "25" } });
    expect(current.setLimit).toHaveBeenCalledWith(25);
    expect(
      screen.getByText(defaultLabels.showing({ from: 41, to: 50, total: 120 }))
    ).toBeInTheDocument();
    expect(
      screen.getByText(defaultLabels.pageOf({ page: 5, total: 12 }))
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: defaultLabels.goToPage(5) })
    ).toHaveAttribute("aria-current", "page");
    expect(
      document.querySelectorAll('[data-adapttable-part="page-ellipsis"]')
    ).toHaveLength(2);
    fireEvent.click(
      screen.getByRole("button", { name: defaultLabels.nextPage })
    );
    expect(current.setPage).toHaveBeenCalledWith(6);
  });

  it("drops the page-size choice from a grouped table and the range from an empty one", () => {
    render(footer(view(1, 0, { by: ["team"] }).shown));
    expect(screen.queryByLabelText(defaultLabels.rowsPerPage)).toBeNull();
    expect(screen.queryByText(/of 0/)).toBeNull();
    expect(
      screen.getByRole("button", { name: defaultLabels.previousPage })
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: defaultLabels.nextPage })
    ).toBeDisabled();
  });
});

describe("createPaginationFooter", () => {
  const PaginationFooter = createPaginationFooter(footer);

  it("draws the kit's pager from a host's pagination and moves through it", () => {
    const onPageChange = vi.fn<(page: number) => void>();
    const onLimitChange = vi.fn<(limit: number) => void>();
    render(
      <PaginationFooter
        page={2}
        totalPages={4}
        limit={10}
        total={35}
        fromIndex={11}
        toIndex={20}
        onPageChange={onPageChange}
        onLimitChange={onLimitChange}
      />
    );
    expect(
      screen.getByRole("button", { name: defaultLabels.goToPage(2) })
    ).toHaveAttribute("aria-current", "page");
    fireEvent.click(
      screen.getByRole("button", { name: defaultLabels.nextPage })
    );
    fireEvent.click(
      screen.getByRole("button", { name: defaultLabels.previousPage })
    );
    fireEvent.click(
      screen.getByRole("button", { name: defaultLabels.goToPage(4) })
    );
    expect(onPageChange.mock.calls).toEqual([[3], [1], [4]]);
    fireEvent.change(
      screen.getByRole("combobox", { name: defaultLabels.rowsPerPage }),
      { target: { value: "25" } }
    );
    expect(onLimitChange).toHaveBeenCalledWith(25);
  });
});

describe("the keyboard on the last page", () => {
  it("goes to the page shown when the press disables its own button", () => {
    const PaginationFooter = createPaginationFooter(footer);
    function Paged() {
      const [page, setPage] = useState(1);
      return (
        <PaginationFooter
          page={page}
          totalPages={2}
          limit={10}
          fromIndex={1}
          toIndex={10}
          onPageChange={setPage}
          onLimitChange={vi.fn()}
        />
      );
    }
    render(<Paged />);
    const next = screen.getByRole("button", { name: defaultLabels.nextPage });
    next.focus();
    fireEvent.click(next);
    expect(next).toBeDisabled();
    expect(
      screen.getByRole("button", { name: defaultLabels.goToPage(2) })
    ).toHaveFocus();
  });
});
