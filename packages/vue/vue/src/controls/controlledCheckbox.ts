/** A library checkbox held to the value the table gives it. */
import { type Ref, watch } from "vue";

import { scheduleTick } from "../scheduleTick";
import { useScopeActivity } from "../store";
import { useElementRef } from "../useElementRef";

/** What a kit's checkbox control is given. @public */
export interface KitCheckboxProps {
  readonly checked: boolean;
  readonly indeterminate?: boolean;
  readonly disabled?: boolean;
  readonly readonly?: boolean;
  /** Names the checkbox, whether or not the text is shown. */
  readonly label: string;
  readonly labelVisible?: boolean;
  /** Takes the native input when it is mounted, and `null` when it goes. */
  readonly inputRef?: (element: HTMLInputElement | null) => void;
}

/** What {@link useControlledCheckbox} hands a kit. @public */
export interface ControlledCheckbox {
  /** Paints the held values on the native input after the next update. */
  readonly reconcile: () => void;
  /** Passes on a change the reader asked for. */
  readonly requestChange: (value: unknown) => void;
}

/**
 * Keeps a library checkbox's native input on the values the table holds. A
 * native checkbox toggles itself when the reader activates it, before the
 * table has accepted the change.
 *
 * @param input - The native input the kit's component draws.
 * @param state - The values the control holds now.
 * @param change - Asks the table for the new value.
 * @returns The repaint and the change handler.
 *
 * @public
 */
export function useControlledCheckbox(
  input: Readonly<Ref<HTMLInputElement | null>>,
  state: () => Omit<KitCheckboxProps, "label" | "labelVisible">,
  change: (checked: boolean) => void
): ControlledCheckbox {
  const active = useScopeActivity();
  let generation = 0;
  const inputRef = () => state().inputRef;
  useElementRef(() => input.value, inputRef);
  /** The repaint of the input, ref owner and activity session there are now. */
  const repaint = (): (() => void) => {
    const field = input.value;
    const owner = inputRef();
    const ticket = generation;
    return () =>
      scheduleTick(() => {
        // A replacement control or activity session owns its own repaint.
        if (
          !field?.isConnected ||
          !active.value ||
          ticket !== generation ||
          input.value !== field ||
          inputRef() !== owner
        )
          return;
        const { checked, indeterminate } = state();
        field.checked = checked;
        field.indeterminate = indeterminate === true;
      });
  };
  const reconcile = (): void => {
    if (active.value) repaint()();
  };
  watch(
    [active, input, inputRef],
    () => {
      generation += 1;
      reconcile();
    },
    { flush: "sync" }
  );
  return {
    reconcile,
    requestChange: (value) => {
      const { disabled, readonly } = state();
      if (!active.value || disabled || readonly || typeof value !== "boolean")
        return;
      const settle = repaint();
      change(value);
      // Native activation finishes before the held value is painted again.
      settle();
    },
  };
}
