import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `findWithoutNav.test.tsx` suite: behaviour every React kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function findWithoutNavTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { Table: DataTable, render } = kit;
  const { findInTable, search } = kit.features;
  return collectConformanceTests(({ describe, it, beforeEach, afterEach }) => {
    /**
     * Find without cell navigation: a toolbar control and Ctrl/Cmd+F open it, and
     * the matches are marked and scrolled to from find's own state.
     */

    interface Row {
      id: string;
      name: string;
    }

    const ROWS: Row[] = [
      { id: "1", name: "Zoe" },
      { id: "2", name: "Ada" },
      { id: "3", name: "Adam" },
    ];
    const COLS: ColumnDef<Row>[] = [
      { key: "name", header: "Name", accessor: (r) => r.name },
    ];

    const part = (name: string) =>
      document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);
    const findInput = () =>
      document.querySelector<HTMLInputElement>(
        '[data-adapttable-part="find-bar"] input'
      );

    function table(button = true) {
      render(
        <DataTable<Row>
          data={ROWS}
          columns={COLS}
          rowKey={(r) => r.id}
          urlSync={false}
          forceMobile={false}
          features={[search(), findInTable({ button })]}
        />
      );
    }

    const scrolled = vi.fn();
    const scrolledElements: Element[] = [];
    const originalScroll = Element.prototype.scrollIntoView;
    beforeEach(() => {
      scrolled.mockClear();
      scrolledElements.length = 0;
      Element.prototype.scrollIntoView = function (
        this: Element,
        arg?: boolean | ScrollIntoViewOptions
      ) {
        scrolledElements.push(this);
        scrolled(arg);
      };
    });
    afterEach(() => {
      Element.prototype.scrollIntoView = originalScroll;
    });

    describe(`find without cell navigation (${kit.name})`, () => {
      it("opens from the toolbar control", () => {
        table();
        const button = part("find-button")!;
        expect(button).toHaveAttribute("aria-expanded", "false");

        fireEvent.click(button);

        expect(part("find-bar")).not.toBeNull();
      });

      it("leaves the focus in the search box while the bar is open", async () => {
        table();
        fireEvent.click(part("find-button")!);
        await waitFor(() => {
          expect(findInput()).toHaveFocus();
        });
        const search = screen.getByLabelText<HTMLInputElement>("Search");
        act(() => search.focus());

        fireEvent.change(search, { target: { value: "ad" } });

        expect(search).toHaveValue("ad");
        expect(part("find-bar")).not.toBeNull();
        expect(search).toHaveFocus();
      });

      it("draws no control without button: true", () => {
        table(false);
        expect(part("find-button")).toBeNull();
      });

      it("opens on Ctrl/Cmd+F with focus inside the table", () => {
        table(false);
        const cell = document.querySelector<HTMLElement>("tbody td")!;

        fireEvent.keyDown(cell, { key: "f", ctrlKey: true });

        expect(part("find-bar")).not.toBeNull();
      });

      it("opens on Cmd+F with focus inside the table", () => {
        table(false);
        const cell = document.querySelector<HTMLElement>("tbody td")!;

        fireEvent.keyDown(cell, { key: "f", metaKey: true });

        expect(part("find-bar")).not.toBeNull();
      });

      it("opens on Ctrl+F after a press on a plain cell", () => {
        table(false);
        const cell = document.querySelector<HTMLElement>("tbody td")!;

        fireEvent.pointerDown(cell);
        fireEvent.keyDown(document.body, { key: "f", ctrlKey: true });
        expect(part("find-bar")).not.toBeNull();
      });

      it("opens on Cmd+F after a press on a plain cell", () => {
        table(false);
        const cell = document.querySelector<HTMLElement>("tbody td")!;

        fireEvent.pointerDown(cell);
        fireEvent.keyDown(document.body, { key: "f", metaKey: true });
        expect(part("find-bar")).not.toBeNull();
      });

      it("leaves Ctrl/Cmd+F to the browser after a press outside the table", () => {
        table(false);
        const cell = document.querySelector<HTMLElement>("tbody td")!;

        fireEvent.pointerDown(cell);
        fireEvent.pointerDown(document.body);
        const taken = !fireEvent.keyDown(document.body, {
          key: "f",
          ctrlKey: true,
        });

        expect(taken).toBe(false);
        expect(part("find-bar")).toBeNull();
      });

      it("scrolls the current match cell itself into view as the walk moves", async () => {
        table();
        fireEvent.click(part("find-button")!);
        fireEvent.change(findInput()!, { target: { value: "ad" } });

        const current = () =>
          document.querySelector("[data-cell-match-current]");
        await waitFor(() => {
          expect(current()).toHaveTextContent("Ada");
        });
        await waitFor(() => {
          expect(scrolledElements.at(-1)).toBe(current());
        });

        fireEvent.click(part("find-next")!);
        await waitFor(() => {
          expect(current()).toHaveTextContent("Adam");
        });
        await waitFor(() => {
          expect(scrolledElements.at(-1)).toBe(current());
        });
      });

      it("exposes the match count in an output for screen readers", async () => {
        table();
        fireEvent.click(part("find-button")!);
        const count = part("find-count")!;
        expect(count.tagName).toBe("OUTPUT");
        expect(count).toHaveTextContent("No matches");

        fireEvent.change(findInput()!, { target: { value: "ad" } });
        await waitFor(() => {
          expect(part("find-count")).toHaveTextContent("1 of 2");
        });
      });

      it("marks the matches and brings the current one into view", async () => {
        table();
        fireEvent.click(part("find-button")!);
        fireEvent.change(findInput()!, { target: { value: "Ada" } });

        await waitFor(() => {
          expect(document.querySelector("[data-cell-match]")).not.toBeNull();
        });
        const current = document.querySelector("[data-cell-match-current]");
        expect(current).toHaveTextContent("Ada");
        await waitFor(() => {
          expect(scrolled).toHaveBeenCalled();
        });
      });
    });
  });
}
