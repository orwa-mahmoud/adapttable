import { inject, type InjectionKey, provide } from "vue";

const overlayContainer: InjectionKey<() => HTMLElement | undefined> = Symbol(
  "adapttable-naive-overlay-container"
);

/** The table hands the element its overlays mount in to the controls it draws. */
export function provideNaiveOverlayContainer(
  read: () => HTMLElement | undefined
): void {
  const inherited = inject(overlayContainer, () => undefined);
  provide(overlayContainer, () => read() ?? inherited());
}

/** Where an overlay mounts: the table's fullscreen container, when it has one. */
export function useNaiveOverlayContainer(): () => HTMLElement | undefined {
  return inject(overlayContainer, () => undefined);
}
