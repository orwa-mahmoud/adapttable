/** The session of a header filter's popup, apart from how the kit draws it. */
import type { Direction } from "@adapttable/core";
import { isComposingKey } from "@adapttable/core/binding";
import { type ComputedRef, type ShallowRef, shallowRef, watch } from "vue";

import { useScopeActivity } from "../store";
import type { FilterHeaderControlOptions } from "./filterHeaderControl";
import { useInheritedDirection } from "./inheritedDirection";

/** What a kit's popup says about itself to {@link useHeaderFilterPopup}. @public */
export interface HeaderFilterPopupOptions {
  /** Closes a popup that holds its own open state. */
  readonly hide?: () => void;
  /** Whether a control inside the popup took the Escape already. */
  readonly handled?: (event: KeyboardEvent) => boolean;
}

/** What {@link useHeaderFilterPopup} hands a kit. @public */
export interface HeaderFilterPopup {
  /** False while the table is put away. */
  readonly active: Readonly<ShallowRef<boolean>>;
  /** Whether the popup is shown. */
  readonly open: ShallowRef<boolean>;
  readonly trigger: Readonly<ShallowRef<HTMLElement | null>>;
  /** The ref of the popup's trigger. */
  readonly setTrigger: (element: HTMLElement | null) => void;
  /** The popup's direction: its own, or the one its trigger stands in. */
  readonly direction: ComputedRef<Direction | undefined>;
  /** Reads the direction the trigger stands in. */
  readonly readDirection: () => void;
  /** Closes the popup on Escape and hands focus back to its trigger. */
  readonly dismiss: (event: KeyboardEvent) => void;
}

/**
 * Holds a header filter's popup open and closed, with its trigger, direction
 * and Escape.
 *
 * @param props - What the binding hands the kit's header filter control.
 * @param options - What the kit's popup says about itself.
 * @returns The popup's session.
 *
 * @public
 */
export function useHeaderFilterPopup<TRow>(
  props: Pick<FilterHeaderControlOptions<TRow>, "def" | "dir">,
  options: HeaderFilterPopupOptions = {}
): HeaderFilterPopup {
  const active = useScopeActivity();
  const open = shallowRef(false);
  const trigger = shallowRef<HTMLElement | null>(null);
  const hide = (): void => {
    open.value = false;
    options.hide?.();
  };
  // A different definition is a different control, so its popup starts closed.
  watch(
    () => `${props.def.key}:${props.def.type}`,
    () => {
      open.value = false;
    }
  );
  const [direction, readDirection] = useInheritedDirection(
    () => trigger.value,
    () => props.dir
  );
  return {
    active,
    open,
    trigger,
    setTrigger: (element) => {
      trigger.value = element;
    },
    direction,
    readDirection,
    dismiss: (event) => {
      const anchor = trigger.value;
      if (
        event.key !== "Escape" ||
        (options.handled?.(event) ?? event.defaultPrevented) ||
        isComposingKey(event) ||
        anchor?.getAttribute("aria-expanded") !== "true"
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      hide();
      if (active.value && anchor.isConnected) anchor.focus();
    },
  };
}
