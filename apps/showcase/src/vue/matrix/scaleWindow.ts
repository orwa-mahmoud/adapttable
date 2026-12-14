import {
  type BigPerson,
  type ScaleParams,
  scaleRowHeight,
} from "../../shared/scaleScenario";
import type { ShowcaseKit } from "./showcaseKit";

/**
 * The scale page's window choice and declared row height, as the React page
 * composes them, so a benchmark's knobs mean the same on every binding.
 */
export function scaleWindowFeatures(kit: ShowcaseKit, params: ScaleParams) {
  const rowHeight = scaleRowHeight(params);
  return [
    ...(params.virtual === undefined
      ? []
      : [
          kit.virtualize(
            params.virtual
              ? {
                  estimateRowSize: 48,
                  virtualizeColumns: params.virtualCols,
                  virtualOverscan: params.overscan,
                }
              : false
          ),
        ]),
    ...(rowHeight === undefined
      ? []
      : [kit.rowAppearance<BigPerson>({ rowHeight })]),
  ];
}
