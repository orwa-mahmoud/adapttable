import type { ConfirmHandler } from "@adapttable/vue";
import { describe, expect, it, vi } from "vitest";
import { defineComponent, h, KeepAlive, nextTick, shallowRef } from "vue";

import { DataTable } from "../src";
import { useArkConfirm } from "../src/arkConfirm";
import { cards } from "../src/cards";
import { rowActions } from "../src/row-actions";
import { overlayReady } from "./ark";
import { mount, node } from "./mount";

interface Row {
  id: string;
  team: string;
}
const rows: Row[] = [{ id: "a", team: "Core" }];
const part = (name: string) => `[data-adapttable-part="${name}"]`;
const DIALOG = '[role="alertdialog"].adapttable-ark-ui-confirm';

async function flush() {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 20));
  await nextTick();
}

function removal(run: (row: Row) => void) {
  return rowActions<Row>([
    {
      key: "remove",
      label: "Remove",
      onClick: run,
      confirm: {
        title: "Delete record",
        message: (row) => `Remove ${row.team}?`,
        confirmLabel: "Delete now",
        danger: true,
      },
    },
  ]);
}

function table(run: (row: Row) => void, mobile: boolean) {
  return h(DataTable<Row>, {
    data: rows,
    columns: [{ key: "team" }],
    rowKey: (row) => row.id,
    urlSync: false,
    forceMobile: mobile,
    rowActionsLayout: "menu",
    features: [cards(), removal(run)],
  });
}

/** Opens the row menu and chooses Remove, as a pointer does. */
async function askToRemove(root: ParentNode): Promise<HTMLButtonElement> {
  const trigger = node<HTMLButtonElement>(root, part("row-actions-trigger"));
  trigger.focus();
  trigger.click();
  await flush();
  const item = [
    ...document.querySelectorAll<HTMLElement>('[role="menuitem"]'),
  ].find((entry) => entry.textContent?.trim() === "Remove");
  if (!item) throw new Error("Missing the Remove item");
  item.click();
  await flush();
  return trigger;
}

describe("Ark UI row action confirmation", () => {
  for (const mobile of [false, true]) {
    for (const answer of ["cancel", "escape", "confirm"] as const) {
      it(`asks in an Ark alert dialog and returns focus to the trigger after ${answer}, mobile=${mobile}`, async () => {
        const run = vi.fn();
        const view = mount(() => table(run, mobile));
        await flush();
        const trigger = await askToRemove(view.root);
        const dialog = node<HTMLElement>(document, DIALOG);
        const title = node<HTMLElement>(dialog, '[data-part="title"]');
        expect(title.textContent).toBe("Delete record");
        expect(dialog.getAttribute("aria-labelledby")).toBe(title.id);
        expect(dialog.textContent).toContain("Remove Core?");
        // An alert dialog opens on its least destructive answer.
        await vi.waitFor(() =>
          expect(document.activeElement).toBe(
            node(dialog, ".adapttable-ark-ui-confirm-cancel")
          )
        );
        expect(
          node(dialog, ".adapttable-ark-ui-confirm-accept").hasAttribute(
            "data-danger"
          )
        ).toBe(true);
        await overlayReady();
        if (answer === "escape")
          dialog.dispatchEvent(
            new KeyboardEvent("keydown", {
              key: "Escape",
              bubbles: true,
              cancelable: true,
            })
          );
        else
          node<HTMLButtonElement>(
            dialog,
            answer === "confirm"
              ? ".adapttable-ark-ui-confirm-accept"
              : ".adapttable-ark-ui-confirm-cancel"
          ).click();
        await vi.waitFor(() =>
          expect(document.querySelector(DIALOG)).toBeNull()
        );
        await flush();
        expect(
          document.querySelector(".adapttable-ark-ui-confirm-host")
        ).toBeNull();
        expect(document.activeElement).toBe(trigger);
        if (answer === "confirm")
          expect(run).toHaveBeenCalledExactlyOnceWith(rows[0]);
        else expect(run).not.toHaveBeenCalled();
      });
    }
  }

  it("closes an open confirmation when its cached table leaves, and never runs it", async () => {
    const run = vi.fn();
    const shown = shallowRef(true);
    const Table = defineComponent({ render: () => table(run, false) });
    const view = mount(() =>
      h(KeepAlive, null, {
        default: () => (shown.value ? h(Table) : h("p", "Away")),
      })
    );
    await flush();
    await askToRemove(view.root);
    const accept = node<HTMLButtonElement>(
      document,
      `${DIALOG} .adapttable-ark-ui-confirm-accept`
    );
    shown.value = false;
    await flush();
    expect(document.querySelector(DIALOG)).toBeNull();
    expect(
      document.querySelector(".adapttable-ark-ui-confirm-host")
    ).toBeNull();
    accept.click();
    expect(run).not.toHaveBeenCalled();
  });

  it("asks nothing while its table is inactive", () => {
    let ask: ConfirmHandler | undefined;
    mount(() =>
      h(
        defineComponent(() => {
          ask = useArkConfirm(() => ({ active: false }));
          return () => h("p");
        })
      )
    );
    const onConfirm = vi.fn();
    ask?.({
      title: "Delete",
      message: "Sure?",
      confirmLabel: "Delete",
      cancelLabel: "Keep",
      onConfirm,
    });
    expect(document.querySelector(DIALOG)).toBeNull();
    expect(
      document.querySelector(".adapttable-ark-ui-confirm-host")
    ).toBeNull();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("asks on the page for a table without a container and confirms an ordinary action once", async () => {
    let ask: ConfirmHandler | undefined;
    mount(() =>
      h(
        defineComponent(() => {
          ask = useArkConfirm(() => ({ active: true, dir: "rtl" }));
          return () => h("p");
        })
      )
    );
    // The control that asked leaves the page before the answer.
    const opener = document.createElement("button");
    document.body.append(opener);
    opener.focus();
    const onConfirm = vi.fn();
    ask?.({
      title: "Archive",
      message: "Archive the row?",
      confirmLabel: "Archive",
      cancelLabel: "Keep",
      onConfirm,
    });
    await flush();
    const host = node<HTMLElement>(
      document.body,
      ":scope > .adapttable-ark-ui-confirm-host"
    );
    const dialog = node<HTMLElement>(host, DIALOG);
    expect(dialog.getAttribute("dir")).toBe("rtl");
    const accept = node<HTMLButtonElement>(
      dialog,
      ".adapttable-ark-ui-confirm-accept"
    );
    expect(accept.hasAttribute("data-danger")).toBe(false);
    opener.remove();
    await overlayReady();
    accept.click();
    await vi.waitFor(() => expect(document.querySelector(DIALOG)).toBeNull());
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(document.activeElement).not.toBe(opener);
  });
});
