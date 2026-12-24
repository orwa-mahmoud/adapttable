import {
  FULLSCREEN_MODEL,
  useFeatureState,
  useInheritedDirection,
} from "@adapttable/vue/adapter";
import {
  computed,
  type ComputedRef,
  type CSSProperties,
  onMounted,
  shallowRef,
} from "vue";

/** Where a list or a calendar mounts when it leaves its field. */
export interface PopupLayer {
  readonly teleported: true;
  readonly appendTo: HTMLElement | undefined;
}

/**
 * The layer the table's overlays mount on: Element Plus's own, or the table
 * in fullscreen. A list or a calendar there is cut off by no scroll box, pinned
 * cell or filter panel.
 *
 * @returns Reads the layer as it is now.
 */
export function usePopupLayer(): () => PopupLayer {
  const fullscreen = useFeatureState(FULLSCREEN_MODEL);
  return () => ({
    teleported: true,
    appendTo: fullscreen.value?.container ?? undefined,
  });
}

/**
 * The direction of a popup away from its field, which stands in the page's
 * direction and not in the table's.
 *
 * @param field - The popup's field.
 * @param away - Whether the popup is away from it.
 * @returns The popup's style, and what reads the field's direction.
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

/**
 * Whether a select's list mounts away from its field. Element Plus renders the
 * closed list too, so a server would send a teleported one apart from the
 * page. The list stays beside its field until the field is mounted, and the
 * server's page holds all of it.
 */
export function useTeleportedList(wanted: () => boolean): ComputedRef<boolean> {
  const mounted = shallowRef(false);
  onMounted(() => {
    mounted.value = true;
  });
  return computed(() => mounted.value && wanted());
}
