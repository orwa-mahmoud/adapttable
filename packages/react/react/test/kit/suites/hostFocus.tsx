import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { ColumnDef } from "@adapttable/react";
import { act, fireEvent, waitFor, within } from "@testing-library/react";
import { type ReactNode, useState } from "react";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/** Past the time in which a closing menu settles the focus. */
const SETTLED_MS = 150;

/** Between a menu's opening and the choice made in it. */
const READING_MS = 50;

/**
 * The shared host focus suite: a row's menu gives the focus back to its button
 * as it closes, unless what was chosen in it opened something in the host.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function hostFocusTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  const { grouping, rowReorder } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    interface Row {
      id: string;
      name: string;
      team: string;
    }
    const ROWS: Row[] = [
      { id: "1", name: "Ada", team: "Core" },
      { id: "2", name: "Bea", team: "Web" },
    ];
    const COLUMNS: ColumnDef<Row>[] = [
      { key: "name", header: "Name" },
      { key: "team", header: "Team" },
    ];
    /** What the host does once it is told: nothing, or one of these. */
    type Answer = "nothing" | "a field" | "a dialog";

    /** A page whose host answers a row's menu. */
    function Page({
      answer,
      children,
    }: Readonly<{
      answer: Answer;
      children: (tell: () => void) => ReactNode;
    }>) {
      const [asking, setAsking] = useState(false);
      const tell = () => {
        if (answer === "a dialog") setAsking(true);
        if (answer === "a field") {
          document.querySelector<HTMLElement>("[data-host-field]")!.focus();
        }
      };
      return (
        <>
          <input data-host-field="" aria-label="Reason" />
          {asking ? (
            <dialog open aria-label="Why">
              <input ref={focusOnMount} data-host-dialog="" aria-label="Why" />
            </dialog>
          ) : null}
          {children(tell)}
        </>
      );
    }

    const part = (name: string) =>
      document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);
    const partSoon = (name: string) =>
      waitFor(() => {
        const found = part(name);
        expect(found).not.toBeNull();
        return found!;
      });
    /** A real press is a pointer-down then a click; kits open on either. */
    const open = (trigger: HTMLElement) => {
      trigger.focus();
      fireEvent.pointerDown(trigger, { button: 0 });
      fireEvent.click(trigger);
    };
    /** A reader takes longer than a frame to choose; a menu settles in one. */
    const readTheMenu = () =>
      act(
        () =>
          new Promise((resolve) => {
            setTimeout(resolve, READING_MS);
          })
      );
    /** Whoever should hold the focus holds it, and still does later. */
    const expectFocus = async (answer: Answer, trigger: string) => {
      const holder = {
        nothing: `[data-adapttable-part="${trigger}"]`,
        "a field": "[data-host-field]",
        "a dialog": "[data-host-dialog]",
      }[answer];
      const held = () => document.activeElement?.matches(holder);
      await waitFor(() => expect(held()).toBe(true));
      await act(
        () =>
          new Promise((resolve) => {
            setTimeout(resolve, SETTLED_MS);
          })
      );
      expect(held()).toBe(true);
    };
    const ANSWERS: readonly Answer[] = ["nothing", "a field", "a dialog"];

    describe(`the focus after a row's menu (${kit.name})`, () => {
      it("a move menu closed by Escape, with nothing chosen", async () => {
        const moved = vi.fn();
        render(
          <DataTable<Row>
            data={ROWS}
            columns={COLUMNS}
            rowKey={(row) => row.id}
            urlSync={false}
            forceMobile={false}
            features={[
              grouping("team"),
              rowReorder<Row>(() => undefined, { onGroupMove: moved }),
            ]}
          />
        );
        open(part("row-move-menu-trigger")!);
        const place = await partSoon("row-move-menu-item");
        await readTheMenu();
        place.focus();
        fireEvent.keyDown(place, { key: "Escape", code: "Escape" });
        await expectFocus("nothing", "row-move-menu-trigger");
        await waitFor(() => expect(part("row-move-menu-item")).toBeNull());
        expect(moved).not.toHaveBeenCalled();
      });

      for (const answer of ANSWERS) {
        for (const movePolicy of ["auto", "confirm"] as const) {
          it(`a move (${movePolicy}) that opens ${answer} in the host`, async () => {
            render(
              <Page answer={answer}>
                {(tell) => (
                  <DataTable<Row>
                    data={ROWS}
                    columns={COLUMNS}
                    rowKey={(row) => row.id}
                    urlSync={false}
                    forceMobile={false}
                    features={[
                      grouping("team"),
                      rowReorder<Row>(() => undefined, {
                        movePolicy,
                        onGroupMove: tell,
                      }),
                    ]}
                  />
                )}
              </Page>
            );
            open(part("row-move-menu-trigger")!);
            await partSoon("row-move-menu-item");
            await readTheMenu();
            fireEvent.click(part("row-move-menu-item")!);
            if (movePolicy === "confirm") {
              const question = await partSoon("row-move-confirmation");
              fireEvent.click(
                within(question).getByRole("button", {
                  name: "Move",
                  hidden: true,
                })
              );
            }
            await expectFocus(answer, "row-move-menu-trigger");
          });
        }

        it(`a row action that opens ${answer} in the host`, async () => {
          render(
            <Page answer={answer}>
              {(tell) => (
                <DataTable<Row>
                  data={ROWS}
                  columns={COLUMNS}
                  rowKey={(row) => row.id}
                  urlSync={false}
                  forceMobile={false}
                  rowActionsLayout="menu"
                  rowActions={[{ key: "edit", label: "Edit", onClick: tell }]}
                />
              )}
            </Page>
          );
          open(part("row-actions-trigger")!);
          const entry = await waitFor(() => {
            const found = [
              ...document.querySelectorAll<HTMLElement>(
                '[data-adapttable-part="action-button"]'
              ),
            ].find((button) => button.textContent.includes("Edit"));
            expect(found).toBeDefined();
            return found!;
          });
          await readTheMenu();
          fireEvent.click(entry);
          await expectFocus(answer, "row-actions-trigger");
        });
      }
    });
  });
}

/** What a dialog does for its first field as it opens. */
function focusOnMount(field: HTMLInputElement | null): void {
  field?.focus();
}
