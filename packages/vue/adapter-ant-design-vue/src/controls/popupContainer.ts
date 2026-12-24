import {
  FULLSCREEN_MODEL,
  useFeatureState,
  useInheritedDirection,
} from "@adapttable/vue/adapter";
import {
  computed,
  type ComputedRef,
  type CSSProperties,
  type Ref,
  shallowRef,
  watch,
} from "vue";

/**
 * Ant Design Vue hands these overflow options to its aligner as they are, and
 * the aligner bounds the flip by the viewport only when `alwaysByViewport` is
 * set; otherwise it measures the whole document, so a popup near the bottom
 * of a long page never opens upward.
 */
export const VIEWPORT_OVERFLOW = {
  adjustX: 1,
  adjustY: 1,
  alwaysByViewport: true,
} as const;

/** Where a list or a calendar mounts when it leaves its field. */
export interface PopupLayer {
  readonly teleported: true;
  readonly appendTo: HTMLElement | undefined;
}

/**
 * The layer the table's overlays mount on: Ant Design Vue's own, or the table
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
 * Where an Ant Design Vue overlay mounts. By default it stays beside its
 * trigger, inside the surface that owns it, so an outside click on a filter
 * panel never mistakes the menu for the page. A caller that portals names its
 * own element or selector; Ant Design Vue otherwise falls back to the body.
 */
export function popupContainer(
  teleported: boolean,
  appendTo?: HTMLElement | string
): ((trigger?: HTMLElement) => HTMLElement) | undefined {
  if (teleported) {
    if (appendTo === undefined) return undefined;
    return (trigger) => {
      if (typeof appendTo !== "string") return appendTo;
      const owner = trigger?.ownerDocument ?? document;
      return owner.querySelector<HTMLElement>(appendTo) ?? owner.body;
    };
  }
  return (trigger) =>
    trigger?.parentElement ?? trigger?.ownerDocument.body ?? document.body;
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
  field: () => HTMLElement | null,
  away: () => boolean
): readonly [ComputedRef<CSSProperties | undefined>, () => void] {
  const [direction, read] = useInheritedDirection(field, () => undefined);
  return [
    computed(() => (away() ? { direction: direction.value } : undefined)),
    read,
  ];
}

/**
 * A key for a control that draws its own popup. Ant Design Vue mounts a popup
 * the first time it opens and leaves it there, so a control whose list has
 * opened is drawn anew when its container moves, as in fullscreen.
 *
 * @param container - Where the popup mounts.
 * @returns The key, and what notes that the popup opened.
 */
export function usePopupKey(
  container: () => HTMLElement | string | undefined
): readonly [Readonly<Ref<number>>, () => void] {
  const key = shallowRef(0);
  let opened = false;
  watch(
    container,
    () => {
      if (opened) key.value += 1;
      opened = false;
    },
    { flush: "sync" }
  );
  return [
    key,
    () => {
      opened = true;
    },
  ];
}

/** What {@link usePopupAlign} hands Ant Design Vue's aligner. */
export interface PopupAlign {
  readonly overflow: typeof VIEWPORT_OVERFLOW;
  /** Where the field stands; the aligner only sees that it changed. */
  readonly place: string;
}

/**
 * Keeps an open popup that is away from its field beside it: inside the
 * viewport, and with the field when a box around it scrolls. Ant Design Vue
 * places a popup again when its alignment changes.
 *
 * @param field - The popup's field.
 * @param away - Whether the popup is open and away from it.
 * @returns The popup's alignment.
 */
export function usePopupAlign(
  field: () => HTMLElement | null,
  away: () => boolean
): ComputedRef<PopupAlign> {
  const place = shallowRef("");
  watch(
    away,
    (following, _previous, cleanup) => {
      const document = field()?.ownerDocument;
      if (!following || !document) return;
      const follow = (event: Event) => {
        const element = field();
        if (!element || !(event.target instanceof Node)) return;
        if (!event.target.contains(element)) return;
        const { left, top } = element.getBoundingClientRect();
        place.value = `${String(left)} ${String(top)}`;
      };
      document.addEventListener("scroll", follow, true);
      cleanup(() => document.removeEventListener("scroll", follow, true));
    },
    { flush: "post" }
  );
  return computed(() => ({ overflow: VIEWPORT_OVERFLOW, place: place.value }));
}
