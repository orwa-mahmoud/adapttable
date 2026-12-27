/** The search box a table hands its kit. */
import type { Signal } from "@angular/core";

/**
 * The live text of a debounced search box, and its setter.
 *
 * @public
 */
export interface SearchInput {
  /** What the box shows, committed or not. */
  readonly value: Signal<string>;
  /** Type into the box; the trimmed term commits after the delay or on blur. */
  readonly setValue: (next: string) => void;
  /** Commit a term now, skipping the delay. */
  readonly commit: (term: string) => void;
}

/**
 * A search box over a table's committed term: its text, its delay and what its
 * element carries.
 *
 * @public
 */
export interface SearchField extends SearchInput {
  /** The input's attributes: its text, its name and its handler. */
  readonly attrs: () => Readonly<Record<string, unknown>>;
}
