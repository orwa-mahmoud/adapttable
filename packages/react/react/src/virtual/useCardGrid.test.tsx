/**
 * A phone's windowed cards count their lines from the list that is drawn now.
 */
import { act, render } from "@testing-library/react";
import { type ReactNode, useRef } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { useCardGrid } from "./useCardGrid";

/** The lists watched now, each with what tells of its new size. */
const watched = new Map<Element, () => void>();

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      private target: Element | undefined;
      private readonly notify: () => void;
      constructor(callback: () => void) {
        this.notify = callback;
      }
      observe(target: Element) {
        this.target = target;
        watched.set(target, this.notify);
      }
      disconnect() {
        if (this.target) watched.delete(this.target);
      }
    }
  );
  // The columns a browser would have resolved, which jsdom does not lay out.
  const real = globalThis.getComputedStyle;
  vi.spyOn(globalThis, "getComputedStyle").mockImplementation((target) =>
    target instanceof HTMLElement && target.dataset.columns
      ? ({
          display: "grid",
          gridTemplateColumns: target.dataset.columns,
          rowGap: "0px",
        } as CSSStyleDeclaration)
      : real(target)
  );
});
afterEach(() => {
  watched.clear();
  vi.unstubAllGlobals();
});

function Cards({
  windowed = true,
  children,
}: Readonly<{ windowed?: boolean; children: ReactNode }>) {
  const root = useRef<HTMLDivElement>(null);
  const { perLine } = useCardGrid(windowed, root);
  return (
    <div ref={root} data-testid="root" data-per-line={perLine}>
      {children}
    </div>
  );
}

const list = (name: string, columns: string) => (
  <ul
    key={name}
    id={name}
    data-adapttable-part="cards"
    data-columns={columns}
  />
);
const perLine = () =>
  document.querySelector<HTMLElement>('[data-testid="root"]')?.dataset.perLine;

it("follows the list through a new size, rows in between and another list", () => {
  const view = render(<Cards>{list("first", "200px 200px")}</Cards>);
  expect(perLine()).toBe("2");
  const first = document.querySelector<HTMLElement>("#first")!;

  // The phone is turned: the same list has room for three.
  first.dataset.columns = "200px 200px 200px";
  act(() => watched.get(first)?.());
  expect(perLine()).toBe("3");

  view.rerender(<Cards>rows</Cards>);
  expect(perLine()).toBe("1");
  expect(watched.size).toBe(0);

  view.rerender(<Cards>{list("second", "200px 200px")}</Cards>);
  expect(perLine()).toBe("2");
  expect([...watched.keys()].map((element) => element.id)).toEqual(["second"]);

  view.unmount();
  expect(watched.size).toBe(0);
});

it("reads one card a line while no list is windowed", () => {
  render(<Cards windowed={false}>{list("first", "200px 200px")}</Cards>);
  expect(perLine()).toBe("1");
  expect(watched.size).toBe(0);
});
