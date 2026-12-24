import { showsCards, VIEWS_STATE } from "@adapttable/core/binding";

import { useFeatureState } from "../features/providers";
import { useIsMobile } from "../hooks/useIsMobile";

/**
 * Whether the table draws its rows as cards: on a phone, when the host forces
 * the phone layout, or in the `cards` mode of the `views` feature, which is
 * the phone layout at any width.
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
  return showsCards(useFeatureState(VIEWS_STATE)) || (forceMobile ?? phone);
}
