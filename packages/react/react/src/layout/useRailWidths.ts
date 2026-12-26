/**
 * The rails' rendered widths, read from the table header while anything is
 * pinned, so pinned columns sit exactly past them.
 */

import type {
  MeasuredRailWidths,
  observeRailWidths,
} from "@adapttable/core/binding";
import { useLayoutEffect, useState } from "react";

import { useChangedState } from "../hooks/useChangedState";

/**
 * Watch the header's rail cells.
 *
 * @param observe - Reads the rails, handed over while anything is pinned;
 *   nothing is measured without it.
 * @returns A ref for the header, and the widths once measured.
 */
export function useRails(
  observe: typeof observeRailWidths | undefined
): [(node: HTMLElement | null) => void, MeasuredRailWidths | undefined] {
  const [head, setHead] = useState<HTMLElement | null>(null);
  const [widths, setWidths] = useChangedState<MeasuredRailWidths | undefined>(
    undefined
  );
  useLayoutEffect(() => {
    if (!observe || !head) {
      setWidths(undefined);
      return undefined;
    }
    return observe(head, setWidths);
  }, [observe, head, setWidths]);
  return [setHead, widths];
}
