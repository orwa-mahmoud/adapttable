import { showsCards, VIEWS_STATE } from "@adapttable/core/binding";

import { useFeatureSlotFilled, useFeatureState } from "../features/providers";
import { useIsMobile } from "../hooks/useIsMobile";
import { CARDS_BODY } from "../kit/cardsRegion";

/**
 * Whether the table draws its rows as cards: on a phone, when the host forces
 * the phone layout, or in the `cards` mode of the `views` feature, which is
 * the phone layout at any width. The cards come with `cards()`: a table
 * without it draws its rows in the table at every width.
 *
 * @param props - The layout the host asks for.
 * @returns `true` while the rows are cards, so there are no header cells.
 */
export function useDrawsCards({
  forceMobile,
  mobileBreakpoint,
}: {
  readonly forceMobile?: boolean;
  readonly mobileBreakpoint?: number;
}): boolean {
  const phone = useIsMobile(mobileBreakpoint);
  const cardsMode = showsCards(useFeatureState(VIEWS_STATE));
  const drawn = useFeatureSlotFilled(CARDS_BODY);
  return drawn && (cardsMode || (forceMobile ?? phone));
}
