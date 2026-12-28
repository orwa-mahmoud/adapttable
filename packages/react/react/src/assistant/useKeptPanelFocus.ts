/**
 * Keeping the keyboard in the assistant's panel.
 *
 * Answering an approval, stopping a turn, undoing one and taking a permission
 * back each remove or switch off the button that did it. The browser then
 * drops the focus on the page, and the next Tab starts from its top.
 */
import { focusedElement } from "@adapttable/core/binding";
import {
  type FocusEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
} from "react";

/**
 * Buttons that leave others of their kind behind, which the reader goes on to
 * first. An approval's are not among them: the next approval is read before
 * it is answered.
 */
const SIBLINGS: Readonly<Record<string, readonly string[]>> = {
  "assistant-receipt-undo-button": [
    "assistant-receipt-undo-button",
    "assistant-receipts-undo-all-button",
  ],
  "assistant-receipts-undo-all-button": ["assistant-receipts-undo-all-button"],
  "assistant-always-allowed-revoke": ["assistant-always-allowed-revoke"],
};

/** What the panel's root listens with. */
export interface PanelFocusProps {
  readonly onFocusCapture: (event: FocusEvent<HTMLElement>) => void;
  readonly onBlurCapture: (event: FocusEvent<HTMLElement>) => void;
  readonly onPointerDownCapture: (event: PointerEvent<HTMLElement>) => void;
  readonly onKeyDownCapture: () => void;
}

/** Whether a control can no longer hold the focus. */
function isGone(control: HTMLElement): boolean {
  return !control.isConnected || control.matches(":disabled");
}

/** The first control of `parts` in the panel that takes the focus. */
function firstOf(
  panel: HTMLElement | null,
  parts: readonly string[]
): HTMLElement | null {
  for (const part of parts) {
    const found = panel?.querySelector<HTMLElement>(
      `[data-adapttable-part="${part}"]:not(:disabled)`
    );
    if (found) return found;
  }
  return null;
}

/**
 * Hand the focus on when the control that held it goes: to another of its
 * kind, else to the message box. A reader who moved on keeps their place, and
 * so does one who tapped, whose phone would open its keyboard.
 *
 * @param panel - The assistant's surface.
 * @returns What the surface listens with.
 */
export function useKeptPanelFocus(
  panel: RefObject<HTMLElement | null>
): PanelFocusProps {
  const held = useRef<{ control: HTMLElement; part: string } | null>(null);
  const tapped = useRef(false);

  // After every render: the one that took the control away is among them, and
  // a message box that rests while the turn runs takes the focus in a later.
  useEffect(() => {
    const last = held.current;
    if (!last || !isGone(last.control)) return;
    const { body } = last.control.ownerDocument;
    const activeElement = focusedElement(last.control.ownerDocument);
    const lost =
      activeElement === null ||
      activeElement === body ||
      activeElement === last.control;
    if (!lost || tapped.current) {
      held.current = null;
      return;
    }
    firstOf(panel.current, [
      ...(SIBLINGS[last.part] ?? []),
      "assistant-input",
    ])?.focus({ preventScroll: true });
  });

  return useMemo(
    () => ({
      onFocusCapture: ({ target }) => {
        const part =
          target.closest<HTMLElement>("[data-adapttable-part]")?.dataset
            .adapttablePart ?? "";
        held.current = { control: target, part };
      },
      // Left for another place, not removed: nothing is owed to it.
      onBlurCapture: ({ target }) => {
        queueMicrotask(() => {
          if (held.current?.control === target && !isGone(target)) {
            held.current = null;
          }
        });
      },
      onPointerDownCapture: ({ pointerType }) => {
        tapped.current = pointerType === "touch";
      },
      onKeyDownCapture: () => {
        tapped.current = false;
      },
    }),
    []
  );
}
