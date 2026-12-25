import { scheduleTick, usePopupDirection } from "@adapttable/vue/adapter";
import { type ShallowRef, shallowRef } from "vue";

import { useComboboxNaming } from "./comboboxNaming";
import { usePopupAlign, usePopupKey } from "./popupContainer";

/** What the table asks of Ant Design Vue's select. */
export interface AntdSelectControl {
  focus(): void;
  blur(): void;
  $forceUpdate(): void;
  readonly $el: unknown;
}

/**
 * The open state, the names and the list placement of an Ant Design Vue
 * select, whether it holds one choice or several.
 *
 * @param control - The select.
 * @param popup - Where its list mounts.
 * @param onVisibleChange - Told when the list opens and closes.
 */
export function usePopupSelect(
  control: ShallowRef<AntdSelectControl | undefined>,
  popup: {
    readonly teleported: () => boolean;
    readonly appendTo: () => HTMLElement | string | undefined;
  },
  onVisibleChange: (open: boolean) => void
) {
  const naming = useComboboxNaming(control);
  const element = (): HTMLElement | null => {
    const host: unknown = control.value?.$el;
    return host instanceof HTMLElement ? host : null;
  };
  const [popupStyle, readDirection] = usePopupDirection(
    element,
    popup.teleported
  );
  const open = shallowRef(false);
  const popupAlign = usePopupAlign(
    element,
    () => popup.teleported() && open.value
  );
  const [popupKey, noteOpened] = usePopupKey(popup.appendTo);
  return {
    naming,
    open,
    popupStyle,
    popupAlign,
    popupKey,
    visibleChange: (next: boolean): void => {
      if (next) {
        readDirection();
        noteOpened();
      }
      open.value = next;
      onVisibleChange(next);
    },
    /** Shows the choice the host holds, once it has answered a change. */
    settle: (): void => {
      scheduleTick(() => control.value?.$forceUpdate());
    },
    exposed: {
      // A parent ref resolves before this template ref does, so a focus
      // requested while the select mounts waits a tick for it.
      focus: (): void => {
        if (control.value) control.value.focus();
        else scheduleTick(() => control.value?.focus());
      },
      blur: (): void => control.value?.blur(),
    },
  };
}
