/**
 * A value or a signal of one, shared by the root and the row-pair measurer.
 *
 * The measurer lives in the window chunk. Importing it from `store.ts` would
 * be a relative edge into the root entry, so both files share this module.
 */
import { isSignal, type Signal } from "@angular/core";

/**
 * A value, or a signal of one. Options that may change after creation take
 * either, so a component can pass its `input()` straight through.
 *
 * @public
 */
export type MaybeSignal<T> = T | Signal<T>;

/**
 * An optional value, or a signal that may hold none — a component's
 * optional `input()` passes straight through.
 *
 * @public
 */
export type MaybeSignalOptional<T> = T | Signal<T | undefined>;

/** The current value of a {@link MaybeSignal}, tracked when it is a signal. */
export function readMaybe<T>(value: MaybeSignal<T>): T {
  return isSignal(value) ? value() : value;
}
