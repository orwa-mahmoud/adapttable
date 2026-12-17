import type { Attrs } from "@adapttable/vue";
import { scheduleTick } from "@adapttable/vue/adapter";
import { DialogBackdrop, DialogContent, DialogPositioner } from "@ark-ui/vue";
import { h, mergeProps, onScopeDispose, type VNodeChild, watch } from "vue";

import { arkPortal } from "./portal";

/** Mounts an overlay only while it is open, so a closed one leaves no layer. */
export const OVERLAY_PRESENCE = {
  lazyMount: true,
  unmountOnExit: true,
} as const;

export interface ArkDialogLayer {
  readonly content: Attrs;
  readonly children: () => VNodeChild;
  readonly backdrop?: Attrs;
  readonly positionerClass?: string;
  readonly to?: HTMLElement | string;
}

/** The portalled backdrop, positioner and content every Ark dialog is drawn in. */
export function arkDialogLayer(layer: ArkDialogLayer) {
  return arkPortal(
    () => [
      h(
        DialogBackdrop,
        mergeProps(
          { class: "adapttable-ark-ui-backdrop" },
          layer.backdrop ?? {}
        )
      ),
      h(
        DialogPositioner,
        {
          class: ["adapttable-ark-ui-dialog-positioner", layer.positionerClass],
        },
        {
          default: () =>
            h(DialogContent, layer.content, { default: layer.children }),
        }
      ),
    ],
    layer.to
  );
}

/**
 * Returns focus when an overlay closes, or when Chrome removes it while it is
 * open. The owner decides the element, so an outside press or a replaced owner
 * can keep the focus it already has.
 */
export function useReturnFocus(
  open: () => boolean,
  target: () => HTMLElement | null | undefined
): void {
  const restore = () =>
    scheduleTick(() => {
      const element = target();
      if (element?.isConnected) element.focus();
    });
  // Removal can end the owner's activity before `open` reads false, so the
  // last state the overlay showed decides.
  let shown = false;
  watch(
    open,
    (isOpen) => {
      if (!isOpen && shown) restore();
      shown = isOpen;
    },
    { flush: "sync", immediate: true }
  );
  onScopeDispose(() => {
    if (shown) restore();
  });
}
