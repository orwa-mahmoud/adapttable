import { computed, type ComputedRef, inject, provide, type Ref } from "vue";

/** Vuetify's defaults, by component. */
type Defaults = Record<string, Record<string, unknown> | undefined>;

/**
 * Where Vuetify keeps the application's defaults. What stands in a dialog or a
 * menu starts from these again, whatever was provided around the menu.
 */
const ROOT_DEFAULTS = Symbol.for("vuetify:defaults:root");

/**
 * Mounts every overlay of the table's controls in one element, also those
 * opened from another overlay.
 *
 * @param attach - Reads the element, or nothing for Vuetify's own place.
 * @returns The defaults to provide around the table.
 */
export function useOverlayDefaults(
  attach: () => HTMLElement | undefined
): ComputedRef<Defaults | undefined> {
  const application = inject<Ref<Defaults | undefined> | null>(
    ROOT_DEFAULTS,
    null
  );
  const overlays = computed(() => {
    const element = attach();
    if (!element) return undefined;
    const place = { attach: element };
    return { VDialog: place, VMenu: place, VTooltip: place };
  });
  provide(
    ROOT_DEFAULTS,
    computed(() => {
      const given = application?.value;
      if (!overlays.value) return given;
      const all: Defaults = { ...given };
      for (const [name, place] of Object.entries(overlays.value))
        all[name] = { ...given?.[name], ...place };
      return all;
    })
  );
  return overlays;
}
