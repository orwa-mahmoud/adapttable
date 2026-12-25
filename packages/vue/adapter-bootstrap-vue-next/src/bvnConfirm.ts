import type { ConfirmHandler } from "@adapttable/vue";
import { BModal } from "bootstrap-vue-next";
import { type AppContext, h, onDeactivated, onScopeDispose, render } from "vue";

interface ConfirmContext {
  readonly active: boolean;
  readonly appContext?: AppContext | null;
  readonly container?: HTMLElement;
  readonly dir?: "ltr" | "rtl";
}
interface OwnedDialog {
  close?: () => void;
}

/**
 * A confirmation drawn with BootstrapVue Next's modal. The modal is rendered
 * into a host element of its own, in the app context of the table that asked,
 * so it needs no plugin or orchestrator from the page. Each table disposes
 * only the dialogs it opened.
 */
export function useBvnConfirm(context: () => ConfirmContext): ConfirmHandler {
  let dialogs: Set<OwnedDialog> | undefined;
  const closeOwned = () => {
    for (const dialog of dialogs ?? []) dialog.close?.();
  };
  onDeactivated(closeOwned);
  onScopeDispose(closeOwned);
  return (request) => {
    const owner = context();
    if (!owner.active || typeof window === "undefined") return;
    const dialog: OwnedDialog = {};
    const opener = document.activeElement;
    const host = document.createElement("div");
    host.dataset.adapttablePart = "confirm-host";
    (owner.container ?? document.body).append(host);
    dialogs ??= new Set();
    dialogs.add(dialog);
    let closed = false;
    const dispose = () => {
      if (closed) return;
      closed = true;
      dialogs?.delete(dialog);
      render(null, host);
      host.remove();
    };
    const restoreFocus = () => {
      const focused = document.activeElement;
      if (
        opener instanceof HTMLElement &&
        opener.isConnected &&
        (!focused || focused === document.body || host.contains(focused))
      )
        opener.focus({ preventScroll: true });
    };
    const vnode = h(BModal, {
      modelValue: true,
      title: request.title,
      body: request.message,
      okTitle: request.confirmLabel,
      cancelTitle: request.cancelLabel,
      okVariant: request.danger === true ? "danger" : "primary",
      cancelVariant: "outline-secondary",
      centered: true,
      noCloseOnBackdrop: true,
      noHeaderClose: true,
      // The host element already sits in the table or the page body.
      teleportDisabled: true,
      dir: owner.dir,
      class: "adapttable-bootstrap-vue-next-confirm",
      "data-adapttable-part": "confirm-dialog",
      onOk: () => {
        request.onConfirm();
      },
      onHidden: () => {
        restoreFocus();
        dispose();
      },
    });
    vnode.appContext = owner.appContext ?? null;
    render(vnode, host);
    // A dialog inside the table leaves the document with it, where a leave
    // motion never ends, so a disposed dialog goes at once.
    dialog.close = dispose;
  };
}
