import type { ConfirmHandler } from "@adapttable/vue";
import { Modal } from "ant-design-vue";
import { type AppContext, onDeactivated, onScopeDispose } from "vue";

interface ConfirmContext {
  readonly active: boolean;
  readonly appContext?: AppContext | null;
  readonly container?: HTMLElement;
  readonly dir?: "ltr" | "rtl";
}
interface OwnedDialog {
  close?: () => void;
}

/** Dispose only this table's dialogs through their public `destroy` handles. */
export function useAntdConfirm(context: () => ConfirmContext): ConfirmHandler {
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
    // The dialog records the focused element only once its enter motion ends,
    // so a quick dismissal would otherwise leave focus on the page body.
    const opener = document.activeElement;
    dialogs ??= new Set();
    dialogs.add(dialog);
    const handle = Modal.confirm({
      title: request.title,
      content: request.message,
      okText: request.confirmLabel,
      cancelText: request.cancelLabel,
      okButtonProps: { danger: request.danger === true },
      centered: true,
      maskClosable: false,
      direction: owner.dir,
      getContainer: owner.container,
      appContext: owner.appContext ?? undefined,
      onOk: () => {
        request.onConfirm();
      },
      afterClose: () => {
        dialogs?.delete(dialog);
        const focused = document.activeElement;
        if (
          opener instanceof HTMLElement &&
          opener.isConnected &&
          (!focused ||
            focused === document.body ||
            focused.closest(".ant-modal-root"))
        )
          opener.focus({ preventScroll: true });
      },
    });
    dialog.close = () => {
      // A dialog inside the table leaves the document with it, where a leave
      // motion never ends: it would come back half closed with a cached table.
      if (owner.container)
        handle.update({ transitionName: "", maskTransitionName: "" });
      handle.destroy();
    };
  };
}
