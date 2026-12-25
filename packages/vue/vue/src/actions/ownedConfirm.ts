/** The confirmations a table opens in its kit's own dialogs. */
import type { ConfirmHandler, ConfirmRequest } from "@adapttable/core";
import {
  type AppContext,
  onDeactivated,
  onScopeDispose,
  render,
  type VNode,
} from "vue";

/** The table a confirmation belongs to. @public */
export interface ConfirmContext {
  /** Whether the table is on the page; one put away opens no dialog. */
  readonly active: boolean;
  /** The host app's context, for its configuration of the UI library. */
  readonly appContext?: AppContext | null;
  /** Where the dialog mounts; the page's body without it. */
  readonly container?: HTMLElement;
  readonly dir?: "ltr" | "rtl";
}

/** One open dialog of a table. @public */
export interface OwnedDialog {
  /** Set by the kit: closes the dialog without an answer. */
  close?: () => void;
  /** Tells the table that the dialog has gone. */
  readonly release: () => void;
}

/**
 * A table's confirmations in its kit's own dialogs. The table closes the
 * dialogs it opened, and only those, when it is deactivated or unmounted.
 *
 * @param context - Reads the table as it is when it asks.
 * @param open - Opens the kit's dialog for a request.
 * @returns The table's `confirm`.
 *
 * @public
 */
export function useOwnedConfirm(
  context: () => ConfirmContext,
  open: (
    request: ConfirmRequest,
    owner: ConfirmContext,
    dialog: OwnedDialog
  ) => void
): ConfirmHandler {
  const dialogs = new Set<OwnedDialog>();
  const closeOwned = (): void => {
    for (const dialog of dialogs) dialog.close?.();
  };
  onDeactivated(closeOwned);
  onScopeDispose(closeOwned);
  return (request) => {
    const owner = context();
    if (!owner.active || typeof window === "undefined") return;
    const dialog: OwnedDialog = {
      release: () => {
        dialogs.delete(dialog);
      },
    };
    dialogs.add(dialog);
    open(request, owner, dialog);
  };
}

/** An element of its own that a dialog is drawn into. @public */
export interface ConfirmHost {
  readonly element: HTMLElement;
  /** Draws the dialog, in the host app's context. */
  readonly draw: (dialog: VNode) => void;
  /** Takes the dialog off the page at once. */
  readonly dispose: () => void;
}

/**
 * Mounts a dialog that no page component draws: in an element of its own,
 * inside the table that asked or at the end of the page.
 *
 * @param owner - The table that asked.
 * @param dialog - The table's record of the dialog.
 * @returns The element, and how to draw and remove the dialog.
 *
 * @public
 */
export function mountConfirmHost(
  owner: ConfirmContext,
  dialog: OwnedDialog
): ConfirmHost {
  const element = document.createElement("div");
  (owner.container ?? document.body).append(element);
  let disposed = false;
  return {
    element,
    draw: (vnode) => {
      vnode.appContext = owner.appContext ?? null;
      render(vnode, element);
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      dialog.release();
      render(null, element);
      element.remove();
    },
  };
}
