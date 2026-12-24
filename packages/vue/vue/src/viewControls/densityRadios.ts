import { type ComponentPublicInstance, watch } from "vue";

import { scheduleTick } from "../scheduleTick";
import { useScopeActivity } from "../store";
import type { DensityChooserSlots } from "./viewControlsChrome";

/** What {@link useDensityRadios} hands a kit. @public */
export interface DensityRadios {
  /** The ref of the radio that stands for `value`. */
  readonly radioRef: (
    value: string,
    instance: Element | ComponentPublicInstance | null
  ) => void;
  /** Passes on the density the reader chose. */
  readonly change: (value: unknown) => void;
}

/**
 * Keeps a library's density radios on the density the table holds. Native
 * activation unchecks a radio's sibling before the table has accepted the
 * change.
 *
 * @param kit - The kit's name, for the error of a radio without an input.
 * @param control - The density control as the table gives it now.
 * @returns The radios' ref and the change handler.
 *
 * @public
 */
export function useDensityRadios(
  kit: string,
  control: () => Parameters<DensityChooserSlots["Control"]>[0]
): DensityRadios {
  const active = useScopeActivity();
  const fields = new Map<string, HTMLInputElement>();
  let generation = 0;
  const reconcile = (): void => {
    const ticket = generation;
    const owned = [...fields];
    scheduleTick(() => {
      if (!active.value || ticket !== generation) return;
      for (const [value, field] of owned)
        if (fields.get(value) === field && field.isConnected)
          field.checked = value === control().value;
    });
  };
  watch(
    active,
    () => {
      generation += 1;
      reconcile();
    },
    { flush: "sync" }
  );
  watch(() => control().value, reconcile);
  return {
    radioRef: (value, instance) => {
      if (instance === null) {
        fields.delete(value);
        return;
      }
      const host: unknown = "$el" in instance ? instance.$el : instance;
      if (
        !(host instanceof HTMLLabelElement) ||
        !(host.control instanceof HTMLInputElement)
      )
        throw new Error(
          `AdaptTable: ${kit} radio button must own a native input through its label.`
        );
      fields.set(value, host.control);
      reconcile();
    },
    change: (value) => {
      if (!active.value || (value !== "compact" && value !== "comfortable"))
        return;
      control().onChange(value);
      reconcile();
    },
  };
}
