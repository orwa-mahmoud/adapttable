import {
  DELETE_ROW_ACTION_KEY,
  DUPLICATE_ROW_ACTION_KEY,
  PIN_BOTTOM_ACTION_KEY,
  PIN_TOP_ACTION_KEY,
  UNPIN_ROW_ACTION_KEY,
} from "@adapttable/react/adapter";
import { render } from "@testing-library/react";
import type { CSSProperties, ReactNode } from "react";
import { describe, expect, it } from "vitest";

import {
  AlertIcon,
  CancelRowIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CloseIcon,
  DeleteRowIcon,
  DuplicateRowIcon,
  EditRowIcon,
  FiltersIcon,
  iconForRowAction,
  iconForRowEditPart,
  InboxIcon,
  MoreVerticalIcon,
  PinBottomIcon,
  PinTopIcon,
  RefreshIcon,
  SaveRowIcon,
  SearchIcon,
  SelectorIcon,
  UnpinRowIcon,
} from "./icons";

/** Every glyph this adapter exports, so none is added without a check. */
const ROW_EDIT_PARTS = ["row-edit-begin", "row-edit-save", "row-edit-cancel"];

const GLYPHS: readonly [
  string,
  (p: {
    size?: number;
    className?: string;
    style?: CSSProperties;
  }) => ReactNode,
][] = [
  ["SearchIcon", SearchIcon],
  ["ChevronUpIcon", ChevronUpIcon],
  ["ChevronDownIcon", ChevronDownIcon],
  ["SelectorIcon", SelectorIcon],
  ["CloseIcon", CloseIcon],
  ["FiltersIcon", FiltersIcon],
  ["AlertIcon", AlertIcon],
  ["RefreshIcon", RefreshIcon],
  ["InboxIcon", InboxIcon],
  ["DuplicateRowIcon", DuplicateRowIcon],
  ["DeleteRowIcon", DeleteRowIcon],
  ["PinTopIcon", PinTopIcon],
  ["PinBottomIcon", PinBottomIcon],
  ["UnpinRowIcon", UnpinRowIcon],
  ["MoreVerticalIcon", MoreVerticalIcon],
  ["EditRowIcon", EditRowIcon],
  ["SaveRowIcon", SaveRowIcon],
  ["CancelRowIcon", CancelRowIcon],
];

describe("icons", () => {
  it("honors an explicit size on every glyph", () => {
    for (const [name, Icon] of GLYPHS) {
      const { container } = render(<Icon size={40} />);
      const svg = container.querySelector("svg");

      expect(svg, name).toHaveAttribute("width", "40");
      expect(svg, name).toHaveAttribute("height", "40");
    }
  });

  it("falls back to the 16px default on every glyph", () => {
    for (const [name, Icon] of GLYPHS) {
      const { container } = render(<Icon />);
      const svg = container.querySelector("svg");

      expect(svg, name).toHaveAttribute("width", "16");
      expect(svg, name).toHaveAttribute("height", "16");
    }
  });

  it("keeps every glyph out of the accessibility tree", () => {
    for (const [name, Icon] of GLYPHS) {
      const { container } = render(<Icon />);
      const svg = container.querySelector("svg");

      expect(svg, name).toHaveAttribute("aria-hidden", "true");
      expect(svg, name).toHaveAttribute("focusable", "false");
    }
  });

  it("passes a caller's class and style through to every glyph", () => {
    for (const [name, Icon] of GLYPHS) {
      const { container } = render(
        <Icon className="icon-cls" style={{ color: "red" }} />
      );
      const svg = container.querySelector("svg");

      expect(svg, name).toHaveClass("icon-cls");
      expect(svg, name).toHaveStyle({ color: "rgb(255, 0, 0)" });
    }
  });

  it("points the pin to the bottom down, and the one to the top up", () => {
    const transformOf = (key: string) => {
      const { container } = render(<>{iconForRowAction({ key })}</>);
      return container.querySelector("svg")!.style.transform;
    };
    expect(transformOf(PIN_BOTTOM_ACTION_KEY)).toBe("rotate(180deg)");
    expect(transformOf(PIN_TOP_ACTION_KEY)).toBe("");
  });

  it("keeps a host icon and maps built-in keys to this kit's glyphs", () => {
    const host = <span data-testid="host" />;
    expect(iconForRowAction({ key: "edit", icon: host })).toBe(host);
    expect(iconForRowAction({ key: "edit" })).toBeUndefined();
    const keys = [
      DUPLICATE_ROW_ACTION_KEY,
      DELETE_ROW_ACTION_KEY,
      PIN_TOP_ACTION_KEY,
      PIN_BOTTOM_ACTION_KEY,
      UNPIN_ROW_ACTION_KEY,
    ];
    for (const key of keys) {
      const { container } = render(<>{iconForRowAction({ key })}</>);
      expect(container.querySelector("svg")).not.toBeNull();
    }
  });

  it("keeps a host glyph, takes text on `false`, and otherwise draws its own", () => {
    const host = <span data-testid="host" />;

    expect(iconForRowEditPart("row-edit-save", host)).toBe(host);
    expect(iconForRowEditPart("row-edit-save", false)).toBeUndefined();
    expect(iconForRowEditPart("not-a-row-edit-part")).toBeUndefined();
    for (const part of ROW_EDIT_PARTS) {
      const { container } = render(<>{iconForRowEditPart(part)}</>);

      expect(container.querySelector("svg"), part).not.toBeNull();
    }
  });
});
