/** Where a popup away from its control mounts, and the direction it reads in. */
import { computed, type ComputedRef, type CSSProperties } from "vue";

import { useFeatureState } from "../featureState";
import { useInheritedDirection } from "../filters/inheritedDirection";
import { FULLSCREEN_MODEL } from "../viewControls/contracts";

/**
 * The table's element while the table is in fullscreen. The browser then draws
 * nothing outside it, so a popup mounts inside.
 *
 * @returns Reads the element as it is now; nothing outside fullscreen, and
 *   nothing outside a table.
 *
 * @public
 */
export function useFullscreenContainer(): () => HTMLElement | undefined {
  const fullscreen = useFeatureState(FULLSCREEN_MODEL);
  return () => fullscreen.value?.container ?? undefined;
}

/** Where a list or a calendar mounts when it leaves its field. @public */
export interface PopupLayer {
  readonly teleported: true;
  /** The element it mounts in; absent, the library's own layer. */
  readonly appendTo: HTMLElement | undefined;
}

/**
 * The layer the table's overlays mount on: the library's own, or the table in
 * fullscreen. A list or a calendar there is cut off by no scroll box, pinned
 * cell or filter panel.
 *
 * @returns Reads the layer as it is now.
 *
 * @public
 */
export function usePopupLayer(): () => PopupLayer {
  const container = useFullscreenContainer();
  return () => ({ teleported: true, appendTo: container() });
}

/**
 * The direction of a popup away from its field, which stands in the page's
 * direction and not in the table's.
 *
 * @param field - The popup's field.
 * @param away - Whether the popup is away from it.
 * @returns The popup's style, and what reads the field's direction.
 *
 * @public
 */
export function usePopupDirection(
  field: () => HTMLElement | null | undefined,
  away: () => boolean
): readonly [ComputedRef<CSSProperties | undefined>, () => void] {
  const [direction, read] = useInheritedDirection(field, () => undefined);
  return [
    computed(() => (away() ? { direction: direction.value } : undefined)),
    read,
  ];
}
