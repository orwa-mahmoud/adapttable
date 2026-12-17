import { defineComponent, onScopeDispose, watchEffect } from "vue";

/**
 * Bootstrap's colour mode on the document element, where Bootstrap reads it
 * for the whole page: the table's drawers, menus and assistant open in a
 * portal on the body, outside any element around the table.
 */
export function useBootstrapColorMode(dark: () => boolean): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const previous = root.getAttribute("data-bs-theme");
  watchEffect(() => {
    root.setAttribute("data-bs-theme", dark() ? "dark" : "light");
  });
  onScopeDispose(() => {
    if (previous === null) root.removeAttribute("data-bs-theme");
    else root.setAttribute("data-bs-theme", previous);
  });
}

/** Sets Bootstrap's colour mode for the page while it is mounted. */
export const BootstrapColorMode = defineComponent(
  (props: { dark: boolean }, { slots }) => {
    useBootstrapColorMode(() => props.dark);
    return () => slots.default?.();
  },
  { name: "BootstrapColorMode", props: ["dark"] }
);
