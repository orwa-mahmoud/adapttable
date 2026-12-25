import type { ConfirmHandler } from "@adapttable/vue";
import {
  type ConfirmContext,
  mountConfirmHost,
  useOwnedConfirm,
} from "@adapttable/vue/adapter";
import { BModal } from "bootstrap-vue-next";
import { h } from "vue";

/**
 * A confirmation drawn with BootstrapVue Next's modal. The modal is rendered
 * into a host element of its own, in the app context of the table that asked,
 * so it needs no plugin or orchestrator from the page. Each table disposes
 * only the dialogs it opened.
 */
export const useBvnConfirm = (context: () => ConfirmContext): ConfirmHandler =>
  useOwnedConfirm(context, (request, owner, dialog) => {
    const opener = document.activeElement;
    const host = mountConfirmHost(owner, dialog);
    host.element.dataset.adapttablePart = "confirm-host";
    const restoreFocus = () => {
      const focused = document.activeElement;
      if (
        opener instanceof HTMLElement &&
        opener.isConnected &&
        (!focused ||
          focused === document.body ||
          host.element.contains(focused))
      )
        opener.focus({ preventScroll: true });
    };
    host.draw(
      h(BModal, {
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
          host.dispose();
        },
      })
    );
    // A dialog inside the table leaves the document with it, where a leave
    // motion never ends, so a disposed dialog goes at once.
    dialog.close = host.dispose;
  });
