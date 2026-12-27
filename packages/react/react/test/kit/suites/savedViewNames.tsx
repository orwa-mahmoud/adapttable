import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { defaultLabels } from "@adapttable/react/adapter";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, vi } from "vitest";

import { kitComponent, type ReactKitUnderTest } from "../kit";

/** What a browser reports for an Escape, and for one an input method took. */
const ESCAPE = { key: "Escape", keyCode: 27 };
const TAKEN = { key: "Escape", keyCode: 229 };

/**
 * The shared `savedViewNames.test.tsx` suite: one Escape closes one layer. It
 * ends the name being typed first, and what stands around the field next.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function savedViewNamesTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  const { savedViews } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    describe(`naming a saved view (${kit.name})`, () => {
      it("Escape ends a rename before a layer around the panel hears it", () => {
        const SavedViewsPanel = kitComponent(kit, "SavedViewsPanel");
        const onRename = vi.fn();
        // A library's dialog closes from a capturing listener on the document.
        const layer = vi.fn();
        const listen = (event: KeyboardEvent) => {
          if (event.key === "Escape") layer();
        };
        document.addEventListener("keydown", listen, true);
        try {
          render(
            <SavedViewsPanel
              views={[{ name: "Mine", search: "t.q=a" }]}
              onApply={vi.fn()}
              onRename={onRename}
              onMove={vi.fn()}
              onSetDefault={vi.fn()}
              onRemove={vi.fn()}
            />
          );
          fireEvent.click(
            screen.getByRole("button", { name: "Rename view: Mine" })
          );
          const field = screen.getByDisplayValue("Mine");
          fireEvent.change(field, { target: { value: "Draft" } });

          fireEvent.keyDown(field, TAKEN);
          expect(screen.getByDisplayValue("Draft")).toBeInTheDocument();
          expect(layer).not.toHaveBeenCalled();

          fireEvent.keyDown(field, ESCAPE);
          expect(screen.queryByDisplayValue("Draft")).toBeNull();
          expect(layer).not.toHaveBeenCalled();

          fireEvent.keyDown(document.activeElement ?? document.body, ESCAPE);
          expect(layer).toHaveBeenCalledOnce();
          expect(onRename).not.toHaveBeenCalled();
        } finally {
          document.removeEventListener("keydown", listen, true);
        }
      });

      it("a name another view has keeps the field open and says why", () => {
        const SavedViewsPanel = kitComponent(kit, "SavedViewsPanel");
        const onRename = vi.fn();
        render(
          <SavedViewsPanel
            views={[
              { name: "Mine", search: "t.q=a" },
              { name: "Yours", search: "t.q=b" },
            ]}
            onApply={vi.fn()}
            onRename={onRename}
            onMove={vi.fn()}
            onSetDefault={vi.fn()}
            onRemove={vi.fn()}
          />
        );
        fireEvent.click(
          screen.getByRole("button", { name: "Rename view: Mine" })
        );
        const field = screen.getByDisplayValue("Mine");
        fireEvent.change(field, { target: { value: "Yours" } });
        fireEvent.keyDown(field, { key: "Enter" });
        expect(onRename).not.toHaveBeenCalled();
        expect(screen.getByDisplayValue("Yours")).toBe(field);
        expect(screen.getByRole("alert")).toHaveTextContent(
          defaultLabels.viewNameTaken
        );
        fireEvent.change(field, { target: { value: "Ours" } });
        expect(screen.queryByRole("alert")).toBeNull();
        fireEvent.keyDown(field, { key: "Enter" });
        expect(onRename).toHaveBeenCalledWith("Mine", "Ours");
      });

      it("Escape clears a new name first and closes the menu next", async () => {
        render(
          <DataTable<{ id: string; name: string }>
            data={[{ id: "1", name: "Ada" }]}
            columns={[{ key: "name", header: "Name" }]}
            rowKey={(row) => row.id}
            urlSync={false}
            forceMobile={false}
            features={[savedViews({ storageKey: "view-names" })]}
          />
        );
        const trigger = () =>
          document.querySelector<HTMLElement>(
            '[data-adapttable-part="views-button"]'
          );
        fireEvent.click(trigger()!);
        const field = await waitFor(() => {
          const input = document.querySelector<HTMLInputElement>(
            `input[aria-label="${defaultLabels.viewName}"], [aria-label="${defaultLabels.viewName}"] input`
          );
          expect(input).not.toBeNull();
          return input!;
        });
        act(() => {
          field.focus();
        });
        const expanded = () => trigger()?.getAttribute("aria-expanded");

        fireEvent.keyDown(field, TAKEN);
        expect(expanded()).toBe("true");
        fireEvent.change(field, { target: { value: "Draft" } });
        fireEvent.keyDown(field, TAKEN);
        expect(field).toHaveValue("Draft");

        fireEvent.keyDown(field, ESCAPE);
        expect(field).toHaveValue("");
        expect(expanded()).toBe("true");

        fireEvent.keyDown(field, ESCAPE);
        await waitFor(() => {
          expect(expanded()).toBe("false");
        });
      });
    });
  });
}
