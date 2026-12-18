import type { ConfirmHandler } from "@adapttable/vue";
import {
  type AppContext,
  defineComponent,
  h,
  onDeactivated,
  onScopeDispose,
  type PropType,
  render,
  shallowRef,
} from "vue";

import { vuesticButton } from "./controls/button";
import { VuesticDialog } from "./overlays/VuesticDialog";

interface ConfirmContext {
  readonly active: boolean;
  readonly appContext?: AppContext | null;
  readonly container?: HTMLElement;
  readonly dir?: "ltr" | "rtl";
}
type ConfirmRequest = Parameters<ConfirmHandler>[0];
interface OwnedDialog {
  close?: () => void;
}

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
    props: {
      request: { type: Object as PropType<ConfirmRequest>, required: true },
      dir: { type: String as PropType<"ltr" | "rtl"> },
      container: { type: Object as PropType<HTMLElement>, required: true },
      register: {
        type: Function as PropType<(close: () => void) => void>,
        required: true,
      },
      onClosed: { type: Function as PropType<() => void>, required: true },
    },
  }
);

/**
 * Confirmations open in Vuestic UI modals inside the table's container, in the
 * host app's context so its Vuestic UI configuration applies. Each table
 * closes only the dialogs it opened when it is deactivated or unmounted.
 */
export function useVuesticConfirm(
  context: () => ConfirmContext
): ConfirmHandler {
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
    dialogs ??= new Set();
    dialogs.add(dialog);
    const host = document.createElement("div");
    (owner.container ?? document.body).append(host);
    let removed = false;
    const remove = () => {
      if (removed) return;
      removed = true;
      dialogs?.delete(dialog);
      render(null, host);
      host.remove();
    };
    const vnode = h(VuesticConfirmDialog, {
      request,
      dir: owner.dir,
      container: host,
      register: (close: () => void) => {
        dialog.close = () => {
          close();
          // A dialog inside the table leaves the document with it, where a
          // closing motion never ends.
          if (!host.isConnected || owner.container) remove();
        };
      },
      onClosed: remove,
    });
    vnode.appContext = owner.appContext ?? null;
    render(vnode, host);
  };
}
