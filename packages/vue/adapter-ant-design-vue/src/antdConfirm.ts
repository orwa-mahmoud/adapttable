import type { ConfirmHandler } from "@adapttable/vue";
import { type ConfirmContext, useOwnedConfirm } from "@adapttable/vue/adapter";
import { Modal } from "ant-design-vue";

/** Dispose only this table's dialogs through their public `destroy` handles. */
export const useAntdConfirm = (context: () => ConfirmContext): ConfirmHandler =>
  useOwnedConfirm(context, (request, owner, dialog) => {
    // The dialog records the focused element only once its enter motion ends,
    // so a quick dismissal would otherwise leave focus on the page body.
    const opener = document.activeElement;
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
        dialog.release();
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
  });
