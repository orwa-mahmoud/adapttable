/**
 * What the choice controls of a filter field offer and write back: the
 * operator select, and the relative-date select with the count beside it.
 *
 * Every kit draws these with its own select and number field; the choices,
 * their captions and the stored token come from here.
 */
import type { TableLabels } from "../types";
import { filterOpLabel } from "./filterWidgets";
import type { HeaderFilterOption } from "./headerFilterCells";
import {
  joinRelativeToken,
  RELATIVE_PRESET_LABEL_KEYS,
  RELATIVE_PRESETS,
  type RelativePreset,
  splitRelativeToken,
} from "./relativeDates";

/**
 * A filter field's operators as choices, in display order.
 *
 * @param ops - The operators the field offers.
 * @param labelKeys - The label key of each operator.
 * @param labels - Fully resolved labels.
 * @returns One choice per operator; an operator with no label key reads as
 *   itself.
 *
 * @public
 */
export function filterOpOptions(
  ops: readonly string[],
  labelKeys: Readonly<Partial<Record<string, keyof TableLabels>>>,
  labels: Readonly<Partial<TableLabels>>
): HeaderFilterOption[] {
  return ops.map((op) => {
    const key = labelKeys[op];
    return { value: op, label: key ? filterOpLabel(labels, key) : op };
  });
}

/**
 * A relative date's controls: the window, and how many days when it counts.
 *
 * @public
 */
export interface RelativeTokenEditor {
  /** The chosen window. */
  readonly preset: RelativePreset;
  /** The count a `last` or `next` window reaches over. */
  readonly n: number;
  /** Whether the window takes a count. */
  readonly counted: boolean;
  /** Every window, in display order. */
  readonly options: HeaderFilterOption[];
  /** The token to store once another window is chosen. */
  readonly writePreset: (preset: string) => string;
  /** The token to store once the count changes; an empty count is 1. */
  readonly writeCount: (n: string | number | null) => string;
}

/**
 * The controls of a stored relative-date token.
 *
 * @param token - The stored token; anything else opens on `today`.
 * @param labels - Fully resolved labels.
 * @returns The controls.
 *
 * @public
 */
export function relativeTokenEditor(
  token: string,
  labels: Readonly<
    Pick<
      Required<TableLabels>,
      (typeof RELATIVE_PRESET_LABEL_KEYS)[RelativePreset]
    >
  >
): RelativeTokenEditor {
  const { preset, n } = splitRelativeToken(token);
  return {
    preset,
    n,
    counted: preset === "last" || preset === "next",
    options: RELATIVE_PRESETS.map((item) => ({
      value: item,
      label: labels[RELATIVE_PRESET_LABEL_KEYS[item]],
    })),
    writePreset: (next) => joinRelativeToken(next as RelativePreset, n),
    writeCount: (next) => joinRelativeToken(preset, Number(next)),
  };
}
