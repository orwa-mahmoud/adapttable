import { useInheritedDirection } from "@adapttable/vue/adapter";
import { computed, type ComputedRef, type CSSProperties } from "vue";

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
