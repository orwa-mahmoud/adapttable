import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { TableAssistantProps } from "@adapttable/vue/adapter";
import { expect, vi } from "vitest";
import { type Component, createApp, h, shallowRef } from "vue";

import { part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared suite for the assistant panel's keyboard drives it. */
export interface VueAssistantPanelFocusKit extends VueKitTable {
  /** The kit's `TableAssistant`. */
  readonly TableAssistant: Component;
}

/**
 * A press on a button of the panel that leaves or turns off with it keeps the
 * keyboard in the panel.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function assistantPanelFocusTests(
  kit: VueAssistantPanelFocusKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    /** A turn that filled two cells and allowed two actions for good. */
    function undoable() {
      const undone = shallowRef<readonly string[]>([]);
      const allowed = shallowRef(["orders.settle", "orders.close"]);
      const receipt = (key: string) => ({
        capability: "edit.cells",
        idempotencyKey: key,
        status: "executed" as const,
        undoable: !undone.value.includes(key),
        subject: { kind: "sort" as const },
      });
      const assistant = (): TableAssistantProps["assistant"] => ({
        status: "ready",
        draft: "",
        setDraft: vi.fn(),
        send: vi.fn(),
        stop: vi.fn(),
        suggestions: [],
        runSuggestion: vi.fn(),
        messages: [
          {
            id: "turn",
            role: "assistant",
            text: "Done",
            receipts: [receipt("one"), receipt("two")],
          },
        ],
        undo: { messageId: "turn", available: undone.value.length < 2 },
        undoTurn: () => {
          undone.value = ["one", "two"];
        },
        undoAction: (key: string) => {
          undone.value = [...undone.value, key];
        },
        alwaysAllowed: allowed.value.map((capability) => ({
          capability,
          name: capability,
        })),
        revokeAlwaysAllow: (capability: string) => {
          allowed.value = allowed.value.filter((name) => name !== capability);
        },
      });
      const root = document.createElement("div");
      document.body.append(root);
      const app = createApp({
        render: () =>
          h(kit.TableAssistant, {
            assistant: assistant(),
            open: true,
            onOpenChange: vi.fn(),
            presentation: "panel",
          }),
      });
      kit.install?.(app);
      app.mount(root);
      cleanup.push(() => {
        app.unmount();
        root.remove();
      });
    }
    /** The control of a part: the element itself, or the button inside it. */
    const control = (name: string, at = 0) => {
      const place = document.querySelectorAll<HTMLElement>(part(name))[at];
      const found = place?.matches("button,textarea,input")
        ? place
        : place?.querySelector<HTMLElement>("button,textarea,input");
      if (!found) throw new Error(`Missing ${name}`);
      return found;
    };
    const press = async (button: HTMLElement) => {
      button.focus();
      button.click();
      await settle();
    };
    const holds = (name: string) =>
      document.activeElement?.closest(part(name)) !== null;

    it("keeps the keyboard in the panel once an undo's button goes", async () => {
      undoable();
      await settle();
      await press(control("assistant-receipts-toggle-button"));
      await press(control("assistant-receipt-undo-button"));
      expect(holds("assistant-receipt-undo-button")).toBe(true);
      await press(control("assistant-receipt-undo-button"));
      expect(holds("assistant-input")).toBe(true);
    });

    it("keeps the keyboard in the panel once a turn is undone", async () => {
      undoable();
      await settle();
      await press(control("assistant-receipts-toggle-button"));
      await press(control("assistant-receipts-undo-all-button"));
      expect(holds("assistant-input")).toBe(true);
    });

    it("keeps the keyboard in the panel once a permission is taken back", async () => {
      undoable();
      await settle();
      await press(control("assistant-always-allowed-revoke"));
      expect(holds("assistant-always-allowed-revoke")).toBe(true);
      await press(control("assistant-always-allowed-revoke"));
      expect(holds("assistant-input")).toBe(true);
    });

    it("opens no phone keyboard for a reader who tapped", async () => {
      undoable();
      await settle();
      await press(control("assistant-always-allowed-revoke"));
      const last = control("assistant-always-allowed-revoke");
      const tap = new MouseEvent("pointerdown", { bubbles: true });
      Object.defineProperty(tap, "pointerType", { value: "touch" });
      last.dispatchEvent(tap);
      await press(last);
      expect(holds("assistant-input")).toBe(false);
    });
  });
}
