/**
 * One Escape closes one layer: while a name is being typed, the field is the
 * innermost one, and what stands around it closes on the next Escape.
 *
 * The libraries around a field listen on the document, most of them in the
 * capture phase, so they answer before the field hears the key. The window
 * hears it first of all; that is where the field takes what is its own.
 */

import { isComposingKey } from "@adapttable/core/binding";
import { useEffect } from "react";

import { useLatest } from "../hooks/useLatest";

/**
 * Take an Escape pressed in a field, or anywhere in an element that holds
 * one, before any layer around it.
 *
 * An Escape that belongs to a composing input method reaches the input method
 * alone: neither the field nor a layer answers it.
 *
 * @param active - Whether the field is on screen. Nothing is bound otherwise.
 * @param field - The native input, or the element whose keys are its own.
 * @param answer - What the field does with the key; `undefined` when it has
 *   nothing to undo, and the layer around it answers instead.
 */
export function useFieldEscape(
  active: boolean,
  field: { readonly current: HTMLElement | null },
  answer: (() => void) | undefined
): void {
  const latest = useLatest(answer);
  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== "Escape" || !(event.target instanceof Node)) return;
      if (!field.current?.contains(event.target)) return;
      if (isComposingKey(event)) {
        event.stopImmediatePropagation();
        return;
      }
      if (!latest.current) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      latest.current();
    };
    globalThis.addEventListener("keydown", onKey, true);
    return () => {
      globalThis.removeEventListener("keydown", onKey, true);
    };
  }, [active, field, latest]);
}
