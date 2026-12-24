import { expect } from "vitest";

/** What a host's class or stylesheet may set on a glyph's button. */
const HOSTS_OWN = [
  "margin",
  "margin-top",
  "margin-bottom",
  "margin-inline-start",
  "min-width",
  "min-height",
  "position",
];

/** What the library's own stylesheet does to the button. */
export interface PressedButton {
  /** Whether it clips what overflows the button. */
  readonly clips: boolean;
}

/**
 * Asserts that a button reaches 24 px through the press area of its glyph, and
 * that every size, margin and position of the button stays the host's to set.
 *
 * @param button - The button under test.
 * @param library - What the library's own stylesheet does to it.
 */
export function expectPressArea(
  button: Element | null,
  { clips }: PressedButton = { clips: false }
): void {
  if (!(button instanceof HTMLElement)) throw new Error("no button was drawn");
  const areas = [
    ...button.querySelectorAll<HTMLElement>("span[aria-hidden]"),
  ].filter((span) => span.style.position === "absolute");
  expect(areas).toHaveLength(1);
  const [area] = areas;
  expect(area).toBeEmptyDOMElement();
  expect(area?.previousSibling).not.toBeNull();
  expect(area?.parentElement).toHaveStyle({ position: "relative" });
  expect(button.style.overflow).toBe(clips ? "visible" : "");
  expect(
    HOSTS_OWN.filter((name) => button.style.getPropertyValue(name))
  ).toEqual([]);
}
