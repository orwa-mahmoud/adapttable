import {
  DELETE_ROW_ACTION_KEY,
  PIN_TOP_ACTION_KEY,
} from "@adapttable/core/binding";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import {
  createRowActionIcons,
  createRowEditIcons,
  dotsGlyph,
  pathGlyph,
  rowEditIconsIn,
  verticalDotsGlyph,
} from "./rowGlyphs";

const Frame = ({
  size = 16,
  children,
}: Readonly<{ size?: number; children: ReactNode }>) => (
  <svg width={size}>{children}</svg>
);
const named = (name: string) =>
  function Named() {
    return <i>{name}</i>;
  };
const textOf = (node: ReactNode) => render(<>{node}</>).container.textContent;

describe("verticalDotsGlyph", () => {
  it("draws three dots one above the other, at the size asked for", () => {
    const Glyph = verticalDotsGlyph<{ size?: number }>(Frame);
    const { container } = render(<Glyph size={20} />);
    expect(container.querySelector("svg")).toHaveAttribute("width", "20");
    const dots = [...container.querySelectorAll("circle")];
    expect(dots.map((dot) => dot.getAttribute("cx"))).toEqual([
      "12",
      "12",
      "12",
    ]);
    const heights = dots.map((dot) => Number(dot.getAttribute("cy")));
    expect(heights).toEqual([5, 12, 19]);
  });
});

describe("pathGlyph", () => {
  it("draws its paths in the kit's frame, at the size asked for", () => {
    const Glyph = pathGlyph<{ size?: number }>(Frame, "M1 1", "M2 2");
    const { container } = render(<Glyph size={24} />);
    expect(container.querySelector("svg")).toHaveAttribute("width", "24");
    expect(
      [...container.querySelectorAll("path")].map((path) =>
        path.getAttribute("d")
      )
    ).toEqual(["M1 1", "M2 2"]);
  });
});

describe("dotsGlyph", () => {
  it("draws a dot at each point in the kit's frame, at the size asked for", () => {
    const Glyph = dotsGlyph<{ size?: number }>(Frame, [7.5, 3], [7.5, 11]);
    const { container } = render(<Glyph size={24} />);
    expect(container.querySelector("svg")).toHaveAttribute("width", "24");
    expect(
      [...container.querySelectorAll("circle")].map((dot) => [
        dot.getAttribute("cx"),
        dot.getAttribute("cy"),
      ])
    ).toEqual([
      ["7.5", "3"],
      ["7.5", "11"],
    ]);
  });
});

describe("createRowActionIcons", () => {
  const iconFor = createRowActionIcons({
    Duplicate: named("copy"),
    Delete: named("bin"),
    PinTop: named("up"),
    PinBottom: named("down"),
    Unpin: named("off"),
  });

  it("takes the host's icon, then the kit's for that action", () => {
    expect(iconFor({ key: DELETE_ROW_ACTION_KEY, icon: "mine" })).toBe("mine");
    expect(textOf(iconFor({ key: DELETE_ROW_ACTION_KEY }))).toBe("bin");
    expect(textOf(iconFor({ key: PIN_TOP_ACTION_KEY }))).toBe("up");
    expect(iconFor({ key: "archive" })).toBeUndefined();
  });
});

describe("createRowEditIcons", () => {
  const iconFor = createRowEditIcons({
    Edit: named("pencil"),
    Save: named("tick"),
    Cancel: named("cross"),
  });

  it("takes the host's icon, then the kit's for that control", () => {
    expect(iconFor("row-edit-save", "mine")).toBe("mine");
    expect(textOf(iconFor("row-edit-save"))).toBe("tick");
    expect(iconFor("other")).toBeUndefined();
  });

  it("shows the caption when the host turns the icon off", () => {
    expect(iconFor("row-edit-save", false)).toBeUndefined();
  });
});

describe("rowEditIconsIn", () => {
  it("draws a different glyph for each control, in the kit's frame", () => {
    const iconFor = rowEditIconsIn(Frame);
    const drawn = ["row-edit-begin", "row-edit-save", "row-edit-cancel"].map(
      (part) => {
        const { container } = render(<>{iconFor(part)}</>);
        expect(container.querySelector("svg")).toHaveAttribute("width", "16");
        return container.innerHTML;
      }
    );
    expect(new Set(drawn).size).toBe(3);
    expect(iconFor("row-edit-save", "mine")).toBe("mine");
  });
});
