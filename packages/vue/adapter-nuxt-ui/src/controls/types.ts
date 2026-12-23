import type { Attrs, ElementRef } from "@adapttable/vue";

export interface NuxtInputControl {
  readonly value: string;
  readonly label: string;
  readonly type?:
    "text" | "number" | "date" | "search" | "datetime-local" | "time";
  readonly attrs: Attrs;
  readonly onChange: (value: string) => void;
  readonly focusRef?: ElementRef<HTMLInputElement>;
}

/**
 * What Nuxt UI hands the `leading` slot of a button or an input: the class
 * builders of the control's theme, at the control's own size and state.
 */
export interface NuxtLeadingSlot {
  readonly ui: {
    readonly leadingIcon: (options?: { readonly class?: unknown }) => string;
  };
}

export interface NuxtSelectControl {
  readonly value: string;
  readonly label: string;
  readonly attrs: Attrs;
  readonly options: readonly { value: string; label: string }[];
  readonly onChange: (value: string) => void;
  readonly focusRef?: ElementRef<HTMLButtonElement>;
}
