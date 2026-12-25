/** The open state of a library's select, kept with one instance of it. */
import { shallowRef, watch } from "vue";

import type { Attrs } from "../attrs";
import { useScopeActivity } from "../store";

/** One draw of a select's list. @public */
export interface SelectTicket {
  /** Whether the list is shown. */
  readonly open: boolean;
  /** Whether this draw is still the last one, of a select that can be used. */
  readonly live: () => boolean;
  /** Whether a choice made in this draw still counts. */
  readonly current: () => boolean;
  /** Whether the list is open now, whichever draw asks. */
  readonly isOpen: () => boolean;
  readonly onOpenChange: (open: boolean) => void;
}

/**
 * Holds a library's select open and closed. A select that is disabled, or put
 * away with its table, closes, and an event kept from an earlier draw does
 * nothing.
 *
 * @param control - Reads what the select is given.
 * @returns Begins one draw of the select.
 *
 * @public
 */
export function useSelectSession(
  control: () => {
    readonly attrs: Attrs;
    readonly onOpenChange?: (open: boolean) => void;
  }
): () => SelectTicket {
  const active = useScopeActivity();
  const open = shallowRef(false);
  let generation = 0;
  const disabled = (): boolean => control().attrs.disabled === true;
  watch(
    [active, disabled],
    ([live, off]) => {
      generation++;
      if ((!live || off) && open.value) {
        open.value = false;
        control().onOpenChange?.(false);
      }
    },
    { flush: "sync" }
  );
  return () => {
    const drawn = control();
    const ticket = generation;
    const live = (): boolean =>
      active.value && !disabled() && ticket === generation;
    return {
      open: live() && open.value,
      live,
      current: () => live() && control() === drawn,
      isOpen: () => open.value,
      onOpenChange: (value) => {
        if (!live() || value === open.value) return;
        if (value) generation++;
        open.value = value;
        drawn.onOpenChange?.(value);
      },
    };
  };
}
