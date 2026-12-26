/**
 * The MUI filter form's select field: its options, in the host's language.
 */
import {
  defaultLabels,
  type ExtraFilters,
  type FilterDef,
} from "@adapttable/react/adapter";
import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderMui } from "../test-utils";
import { AutoFilterForm } from "./AutoFilterForm";

function renderForm(defs: readonly FilterDef[], extra: ExtraFilters = {}) {
  return renderMui(
    <AutoFilterForm
      defs={defs}
      labels={{ ...defaultLabels, filterAll: "Tous" }}
      source={{
        extra,
        setExtra: () => undefined,
        setExtras: () => undefined,
      }}
    />
  );
}

describe("<AutoFilterForm> select labels (MUI)", () => {
  it("offers the no-restriction option in the host's language", () => {
    renderForm([
      {
        key: "status",
        type: "select",
        options: [{ value: "active", label: "Active" }],
      },
    ]);
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Status" }));
    const listbox = screen.getByRole("listbox");
    expect(
      within(listbox)
        .getAllByRole("option")
        .map((option) => option.textContent)
    ).toEqual(["Tous", "Active"]);
  });
});

describe("<AutoFilterForm> field parts (MUI)", () => {
  it("marks each labelled field root without replacing its control parts", () => {
    const defs: FilterDef[] = [
      { key: "name", type: "text", label: "Name" },
      { key: "enabled", type: "boolean", label: "Enabled" },
      {
        key: "status",
        type: "select",
        label: "Status",
        options: [{ value: "active", label: "Active" }],
      },
      {
        key: "tags",
        type: "multiSelect",
        label: "Tags",
        options: [{ value: "urgent", label: "Urgent" }],
      },
      { key: "budget", type: "numberRange", label: "Budget" },
      { key: "created", type: "dateRange", label: "Created" },
    ];
    const { container } = renderForm(defs);
    const fields = container.querySelectorAll(
      '[data-adapttable-part="filter-field"]'
    );
    expect(fields).toHaveLength(defs.length);
    const fieldAt = (index: number) => {
      const field = fields[index];
      if (!field) throw new Error(`Missing filter field at index ${index}`);
      return field;
    };
    ["Name", "Enabled", "Status", "Tags", "Budget", "Created"].forEach(
      (label, index) => {
        const field = fieldAt(index);
        expect(field).toHaveTextContent(label);
        expect(field.querySelector("input, button, select")).not.toBeNull();
        expect(
          field.querySelector('[data-adapttable-part="filter-field"]')
        ).toBeNull();
      }
    );
    expect(
      fieldAt(0).querySelector('[data-adapttable-part="filter-input"]')
    ).toBeInTheDocument();
    ["Enabled", "Status"].forEach((name, index) => {
      const select = screen.getByRole("combobox", { name });
      expect(select).toHaveAttribute("data-adapttable-part", "filter-select");
      expect(select.closest('[data-adapttable-part="filter-field"]')).toBe(
        fieldAt(index + 1)
      );
    });
  });
});

describe("<AutoFilterForm> values and names (MUI)", () => {
  const renderWith = (def: FilterDef, extra: ExtraFilters) => {
    const setExtra = vi.fn();
    renderMui(
      <AutoFilterForm
        defs={[def]}
        labels={defaultLabels}
        source={{ extra, setExtra, setExtras: () => undefined }}
      />
    );
    return setExtra;
  };

  it("keeps a chosen value its options do not list, and shows it", () => {
    const setExtra = renderWith(
      {
        key: "tags",
        type: "multiSelect",
        label: "Tags",
        options: [{ value: "urgent", label: "Urgent" }],
      },
      { tags: ["archived"] }
    );
    expect(screen.getByRole("button", { name: "archived" })).toBeVisible();

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Tags" }));
    fireEvent.click(screen.getByRole("option", { name: "Urgent" }));
    expect(setExtra).toHaveBeenCalledExactlyOnceWith("tags", [
      "archived",
      "urgent",
    ]);
  });

  it("names a text filter's box after the filter", () => {
    renderWith({ key: "city", type: "text", label: "City" }, {});
    expect(screen.getByRole("textbox", { name: "City" })).toBeVisible();
  });
});

describe("<AutoFilterForm> choices (MUI)", () => {
  const renderChoice = (def: FilterDef, extra: ExtraFilters) => {
    const setExtra = vi.fn();
    const setExtras = vi.fn();
    const view = renderMui(
      <AutoFilterForm
        defs={[def]}
        labels={defaultLabels}
        source={{ extra, setExtra, setExtras }}
      />
    );
    return { setExtra, setExtras, view };
  };
  const pick = (field: string, option: string) => {
    fireEvent.mouseDown(screen.getByRole("combobox", { name: field }));
    fireEvent.click(screen.getByRole("option", { name: option }));
  };

  it("text: switching the operator keeps the term under the new one", () => {
    const { setExtras } = renderChoice(
      { key: "city", type: "text", label: "City" },
      { city: "dub" }
    );
    pick(defaultLabels.operator, "Starts with");
    expect(setExtras).toHaveBeenCalledWith({
      city: "dub",
      cityOp: "startsWith",
    });
  });

  it.each([
    ["True", {}, "true"],
    ["False", {}, "false"],
    ["Any", { core: "true" }, undefined],
  ])("boolean: %s writes its own value", (option, extra, value) => {
    const { setExtra } = renderChoice(
      { key: "core", type: "boolean", label: "Core team" },
      extra
    );
    pick("Core team", option);
    expect(setExtra).toHaveBeenCalledExactlyOnceWith("core", value);
  });
});
