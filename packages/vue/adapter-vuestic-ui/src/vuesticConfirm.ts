import type { ConfirmHandler, ConfirmRequest } from "@adapttable/vue";
import {
  type ConfirmContext,
  mountConfirmHost,
  useOwnedConfirm,
} from "@adapttable/vue/adapter";
import { defineComponent, h, shallowRef } from "vue";

import { vuesticButton } from "./controls/button";
import { VuesticDialog } from "./overlays/VuesticDialog";

/** One confirmation in a Vuestic UI modal, removed once its closing motion ends. */
const VuesticConfirmDialog = defineComponent(
  (props: {
    readonly request: ConfirmRequest;
    readonly dir?: "ltr" | "rtl";
    readonly container: HTMLElement;
    readonly register: (close: () => void) => void;
    readonly onClosed: () => void;
  }) => {
    const open = shallowRef(true);
    const close = () => {
      open.value = false;
    };
    props.register(close);
    return () => {
      const request = props.request;
      return h(
        VuesticDialog,
        {
          open: open.value,
          title: request.title,
          dir: props.dir,
          container: props.container,
          className: "adapttable-vuestic-ui-confirm",
          width: "min(26rem, calc(100vw - 2rem))",
          onDismiss: close,
          afterClose: props.onClosed,
          footer: [
            vuesticButton(
              {
                type: "button",
                text: true,
                class: "adapttable-vuestic-ui-confirm-cancel",
                onClick: close,
              },
              request.cancelLabel
            ),
            vuesticButton(
              {
                type: "button",
                tone: "primary",
                color: request.danger === true ? "danger" : undefined,
                class: "adapttable-vuestic-ui-confirm-ok",
                onClick: () => {
                  close();
                  request.onConfirm();
                },
              },
              request.confirmLabel
            ),
          ],
        },
        { default: () => request.message }
      );
    };
  },
  {
    name: "VuesticConfirmDialog",
    props: ["request", "dir", "container", "register", "onClosed"],
  }
);

/**
 * Confirmations open in Vuestic UI modals inside the table's container, in the
 * host app's context so its Vuestic UI configuration applies. Each table
 * closes only the dialogs it opened when it is deactivated or unmounted.
 */
export const useVuesticConfirm = (
  context: () => ConfirmContext
): ConfirmHandler =>
  useOwnedConfirm(context, (request, owner, dialog) => {
    const { element, draw, dispose } = mountConfirmHost(owner, dialog);
    draw(
      h(VuesticConfirmDialog, {
        request,
        dir: owner.dir,
        container: element,
        register: (close: () => void) => {
          dialog.close = () => {
            close();
            // A dialog inside the table leaves the document with it, where a
            // closing motion never ends.
            if (!element.isConnected || owner.container) dispose();
          };
        },
        onClosed: dispose,
      })
    );
  });
