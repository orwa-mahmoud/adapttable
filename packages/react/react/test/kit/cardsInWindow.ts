import {
  CARDS_BODY,
  type CardsBodyProps,
  type FeatureRender,
} from "@adapttable/react/adapter";
import type { StaticTableFeature } from "@adapttable/react/features";

/** The run of rows a test draws, as a real virtualizer would hand it over. */
export interface CardWindow {
  readonly rows: readonly {
    readonly row: unknown;
    readonly index: number;
    readonly key: string;
  }[];
  readonly paddingTop: number;
  readonly paddingBottom: number;
}

/**
 * A kit's `cards()`, its card list handed a fixed window of the rows.
 *
 * @param cards - The kit's feature.
 * @param window - The rows to draw and the space around them.
 * @returns The feature, drawing that window.
 */
export function cardsInWindow(
  cards: StaticTableFeature,
  { rows, paddingTop, paddingBottom }: CardWindow
): StaticTableFeature {
  const inWindow = (fill: FeatureRender<never>): FeatureRender<never> => ({
    ...fill,
    render: (given: never) => {
      const { view, props } = given as CardsBodyProps<unknown>;
      const windowed: CardsBodyProps<unknown> = {
        props,
        view: {
          ...view,
          tableProps: {
            ...view.tableProps,
            rowEntries: rows,
            paddingTop,
            paddingBottom,
            measureElement: () => undefined,
          },
        },
      };
      return fill.render(windowed as never);
    },
  });
  return {
    ...cards,
    renders: cards.renders?.map((fill) =>
      fill.slot.id === CARDS_BODY.id ? inWindow(fill) : fill
    ),
  };
}
