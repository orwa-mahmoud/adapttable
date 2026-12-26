/**
 * The card list's layout: a grid that fits as many equal cards on a line as
 * the list is wide, with everything that is not a card on a line of its own.
 * A heading beside a card, or a spacer in one cell, is what these catch.
 */
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import {
  MobileCardsChrome,
  type MobileCardsChromeProps,
  type MobileCardSlot,
} from "./mobileCardsChrome";

const CARDS: MobileCardSlot[] = [
  { key: "a", content: "Ada" },
  { key: "b", content: "Bob" },
];

/** A kit's own list element, which is not a native list. */
function KitList(props: Readonly<Record<string, unknown>>): ReactNode {
  return <div {...props} />;
}

/** A kit's card element that draws a passthrough slot as its content alone. */
function KitCard(
  props: Readonly<{ children?: ReactNode; "data-passthrough"?: string }>
): ReactNode {
  if (props["data-passthrough"] != null) return <>{props.children}</>;
  return <article {...props} />;
}

const HOSTED = { List: KitList, Card: KitCard };

function draw(props: Partial<MobileCardsChromeProps>): HTMLElement {
  const { container } = render(
    <MobileCardsChrome regionProps={{}} cards={CARDS} {...props} />
  );
  return container;
}

const list = (container: HTMLElement): HTMLElement =>
  container.querySelector<HTMLElement>('[data-adapttable-part="cards"]')!;

/** Whether an element spans every column of the grid it sits in. */
function takesWholeLine(element: HTMLElement | null | undefined): boolean {
  if (!element) return false;
  const { gridColumn, gridColumnStart, gridColumnEnd } = element.style;
  return (
    gridColumn.replaceAll(" ", "") === "1/-1" ||
    (gridColumnStart === "1" && gridColumnEnd === "-1")
  );
}

describe("the card list's grid", () => {
  it("fits as many equal cards on a line as the list is wide", () => {
    const { style } = list(draw({}));
    expect(style.display).toBe("grid");
    expect(style.gridTemplateColumns).toContain("auto-fill");
    expect(style.gridTemplateColumns).toContain("18rem");
  });

  it("draws a tree one card to a line", () => {
    const { style } = list(draw({ oneCardPerLine: true }));
    expect(style.display).toBe("grid");
    expect(style.gridTemplateColumns).not.toContain("auto-fill");
    expect(style.gridTemplateColumns).toContain("1fr");
  });

  it("lets the kit's own list style win", () => {
    const { style } = list(
      draw({ hosts: HOSTED, listStyle: { display: "flex", gap: 8 } })
    );
    expect(style.display).toBe("flex");
    expect(style.gap).toBe("8px");
  });

  it("leaves a native list with the host's own class to the host", () => {
    const element = list(draw({ classNames: { cards: "my-cards" } }));
    expect(element.className).toBe("my-cards");
    expect(element.style.display).toBe("");
    expect(element.style.gridTemplateColumns).toBe("");
  });

  it("keeps the grid on a kit's own list element whatever class it carries", () => {
    const element = list(
      draw({ hosts: HOSTED, classNames: { cards: "kit-cards" } })
    );
    expect(element.style.display).toBe("grid");
  });
});

describe("what is not a card", () => {
  it("gives each spacer a whole line, through the card element in a native list", () => {
    const container = draw({ paddingTop: 120, paddingBottom: 480 });
    const spacers = [
      ...container.querySelectorAll<HTMLElement>(
        '[data-adapttable-part="virtual-spacer"]'
      ),
    ];
    expect(spacers.map((spacer) => spacer.tagName)).toEqual(["LI", "LI"]);
    expect(spacers.map((spacer) => spacer.style.height)).toEqual([
      "120px",
      "480px",
    ]);
    for (const spacer of spacers) expect(takesWholeLine(spacer)).toBe(true);
  });

  it("draws the spacer itself in a kit's own list, so no kit can drop the line", () => {
    const container = draw({ hosts: HOSTED, paddingTop: 120 });
    const spacer = container.querySelector<HTMLElement>(
      '[data-adapttable-part="virtual-spacer"]'
    )!;
    expect(spacer.tagName).toBe("DIV");
    expect(spacer.getAttribute("aria-hidden")).toBe("true");
    expect(spacer.style.height).toBe("120px");
    expect(takesWholeLine(spacer)).toBe(true);
    expect(spacer.parentElement).toBe(list(container));
  });

  it("draws no spacer of no height", () => {
    const container = draw({ paddingTop: 0, paddingBottom: 0 });
    expect(
      container.querySelector('[data-adapttable-part="virtual-spacer"]')
    ).toBeNull();
  });

  it("gives a slot that takes a whole line the line, over its own style", () => {
    const container = draw({
      cards: [
        {
          key: "sep",
          part: "separator-row",
          fullLine: true,
          props: { style: { display: "block" } },
          content: null,
        },
        ...CARDS,
      ],
    });
    const separator = container.querySelector<HTMLElement>(
      '[data-adapttable-part="separator-row"]'
    )!;
    expect(takesWholeLine(separator)).toBe(true);
    expect(separator.style.display).toBe("block");
    const card = container.querySelector<HTMLElement>(
      '[data-adapttable-part="card"]'
    )!;
    expect(takesWholeLine(card)).toBe(false);
  });

  it("wraps a slot that draws its own element in a line of the kit's list", () => {
    const measure = vi.fn();
    const container = draw({
      hosts: HOSTED,
      cards: [
        {
          key: "g1",
          fullLine: true,
          line: 0,
          measure,
          props: { "data-passthrough": "" },
          content: <section data-testid="group">Team A</section>,
        },
        ...CARDS,
      ],
    });
    const group = container.querySelector<HTMLElement>(
      '[data-testid="group"]'
    )!;
    const line = group.parentElement!;
    expect(line.parentElement).toBe(list(container));
    expect(takesWholeLine(line)).toBe(true);
    expect(line.getAttribute("data-card-line")).toBe("0");
    expect(line.hasAttribute("data-adapttable-part")).toBe(false);
    expect(measure).toHaveBeenCalledWith(line);
  });

  it("carries the line on the slot's own element when it has one", () => {
    const measure = vi.fn();
    const container = draw({
      cards: [
        {
          key: "g1",
          part: "group-card",
          fullLine: true,
          line: 3,
          measure,
          content: "Team A",
        },
      ],
    });
    const group = container.querySelector<HTMLElement>(
      '[data-adapttable-part="group-card"]'
    )!;
    expect(group.getAttribute("data-card-line")).toBe("3");
    expect(takesWholeLine(group)).toBe(true);
    expect(measure).toHaveBeenCalledWith(group);
  });

  it("gives the summary a whole line of a kit's own list", () => {
    const container = draw({
      hosts: HOSTED,
      summary: <footer data-testid="summary">Total</footer>,
    });
    const summary = container.querySelector<HTMLElement>(
      '[data-testid="summary"]'
    )!;
    expect(takesWholeLine(summary.parentElement)).toBe(true);
    expect(summary.parentElement?.parentElement).toBe(list(container));
  });

  it("leaves a native list's summary as the kit drew it", () => {
    const container = draw({
      summary: <li data-testid="summary">Total</li>,
    });
    expect(
      container.querySelector('[data-testid="summary"]')?.parentElement
    ).toBe(list(container));
  });
});
