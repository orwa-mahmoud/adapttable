import type { ConfirmHandler } from "@adapttable/vue";
import { type ConfirmContext, useOwnedConfirm } from "@adapttable/vue/adapter";
import { ElMessageBox, type MessageBoxActionHandlers } from "element-plus";
import { h } from "vue";

/** Dispose only this table's native dialogs through their public action handlers. */
export const useElementConfirm = (
  context: () => ConfirmContext
): ConfirmHandler =>
  useOwnedConfirm(context, (request, owner, dialog) => {
    ElMessageBox.confirm(
      ({ close }: MessageBoxActionHandlers) => {
        dialog.close = close;
        return h("span", request.message);
      },
      request.title,
      {
        confirmButtonText: request.confirmLabel,
        cancelButtonText: request.cancelLabel,
        type: request.danger ? "warning" : "info",
        distinguishCancelAndClose: true,
        appendTo: owner.container,
        customStyle: { direction: owner.dir },
      },
      owner.appContext
    )
      .then(request.onConfirm, () => undefined)
      .finally(dialog.release);
  });
