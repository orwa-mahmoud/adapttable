import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { FiltersFormSlotProps } from "./filterForm";
import { filtersFormOf } from "./filtersForm";

const props = (showSimpleFields: boolean) =>
  ({
    defs: [{ key: "name", type: "text" }],
    source: { extra: {} },
    registry: {},
    labels: {},
    defaultExpanded: true,
    showSimpleFields,
  }) as unknown as FiltersFormSlotProps<unknown>;

const FiltersForm = filtersFormOf(
  ({ defs, defaultExpanded }) => (
    <p>{`tree of ${String(defs.length)}, ${defaultExpanded ? "open" : "shut"}`}</p>
  ),
  ({ defs, widgets }) => (
    <p>{`fields of ${String(defs.length)}, ${String(widgets.length)} widgets`}</p>
  ),
  [{ kinds: ["text"], render: () => null }]
);

describe("filtersFormOf", () => {
  it("draws the kit's builder, then its simple fields with the widgets", () => {
    render(<FiltersForm {...props(true)} />);
    const form = screen.getByText("tree of 1, open").parentElement;
    expect(form).toHaveAttribute("data-adapttable-part", "filters-form");
    expect(form?.lastElementChild).toHaveTextContent("fields of 1, 1 widgets");
  });

  it("leaves the simple fields out where the headers carry them", () => {
    render(<FiltersForm {...props(false)} />);
    expect(screen.getByText("tree of 1, open")).toBeVisible();
    expect(screen.queryByText(/fields of/)).toBeNull();
  });
});
