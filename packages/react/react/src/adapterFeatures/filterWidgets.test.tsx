import {
  defaultFilterRegistry,
  type FilterOptionsSource,
  type FilterTypeSpec,
} from "@adapttable/core";
import { defaultLabels, withFilterType } from "@adapttable/core/binding";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useFilterOptions } from "../filters/useFilterOptions";
import {
  type FilterWidget,
  FilterWidgetField,
  type FilterWidgetProps,
} from "./filterWidgets";

const source = {
  extra: {},
  setExtra: vi.fn(),
  setExtras: vi.fn(),
  allFilteredRows: [],
};
const labels = defaultLabels;

function TextField({ def }: FilterWidgetProps) {
  return <span>text {def.key}</span>;
}
const text: FilterWidget = { kinds: ["text"], render: TextField };

describe("FilterWidgetField", () => {
  it("draws the widget composed for the definition's kind", () => {
    render(
      <FilterWidgetField
        field={{ def: { key: "name", type: "text" }, source, labels }}
        registry={defaultFilterRegistry}
        widgets={[text]}
      />
    );
    expect(screen.getByText("text name")).toBeInTheDocument();
  });

  it("draws a registered render before any widget", () => {
    const custom: FilterTypeSpec = {
      ...defaultFilterRegistry.get("text")!,
      type: "custom",
      render: ({ def }) => <b>custom {def.key}</b>,
    };
    render(
      <FilterWidgetField
        field={{ def: { key: "name", type: "custom" }, source, labels }}
        registry={withFilterType(defaultFilterRegistry, custom)}
        widgets={[]}
      />
    );
    expect(screen.getByText("custom name")).toBeInTheDocument();
  });

  it("draws nothing for a type that names no widget", () => {
    const { container } = render(
      <FilterWidgetField
        field={{ def: { key: "name", type: "unknown" }, source, labels }}
        registry={defaultFilterRegistry}
        widgets={[text]}
      />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("names the widget a composed form lacks", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() =>
      render(
        <FilterWidgetField
          field={{ def: { key: "status", type: "select" }, source, labels }}
          registry={defaultFilterRegistry}
          widgets={[text]}
        />
      )
    ).toThrow('draws the "select" widget');
    vi.mocked(console.error).mockRestore();
  });

  it("says under the field that its choices did not load, until they do", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    function Choices({ def }: FilterWidgetProps) {
      const { options } = useFilterOptions(def);
      return <input aria-label="choices" data-count={options.length} />;
    }
    const choices: FilterWidget = { kinds: ["select"], render: Choices };
    const field = (key: string, options: FilterOptionsSource) => (
      <FilterWidgetField
        field={{ def: { key, type: "select", options }, source, labels }}
        registry={defaultFilterRegistry}
        widgets={[choices]}
      />
    );
    const { rerender } = render(
      field("city", () => Promise.reject(new Error("offline")))
    );
    const control = screen.getByLabelText("choices");
    expect(screen.queryByRole("status")).toBeNull();
    const line = await screen.findByRole("status");
    expect(line).toHaveTextContent(labels.errorMessage);
    expect(line.dataset.adapttablePart).toBe("filter-options-error");
    expect(screen.getByLabelText("choices")).toBe(control);

    rerender(
      field("town", () => Promise.resolve([{ value: "a", label: "A" }]))
    );
    await waitFor(() => expect(control).toHaveAttribute("data-count", "1"));
    expect(screen.queryByRole("status")).toBeNull();
    warn.mockRestore();
  });
});
