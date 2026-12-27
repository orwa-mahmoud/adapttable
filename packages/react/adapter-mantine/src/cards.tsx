import {
  type CardsBodyProps,
  createAdapterCardsFeature,
  useMountStagger,
} from "@adapttable/react/adapter";
import { useRef } from "react";

import { MobileCards } from "./components/MobileCards";
import { SortChoice } from "./components/SortChoice";

function Cards<TRow>({ view, props }: Readonly<CardsBodyProps<TRow>>) {
  const bodyRef = useRef<HTMLDivElement>(null);
  useMountStagger(bodyRef, [view.tableProps.rows.length], {
    enabled: props.animate === true,
  });
  return (
    <MobileCards
      {...view.tableProps}
      density={view.density}
      bodyRef={bodyRef}
      className={props.classNames?.card}
    />
  );
}

/**
 * Rows as cards on a phone, drawn with Mantine's own cards, and the sort choice
 * beside them. Without it the table scrolls sideways on a phone.
 *
 * @public
 */
export const cards = /* @__PURE__ */ createAdapterCardsFeature({
  Cards,
  SortChoice,
});
