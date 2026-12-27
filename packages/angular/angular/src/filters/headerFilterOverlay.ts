/**
 * One header filter's overlay session: which column is open, when a finished
 * write dismisses it, and what counts as a press outside it.
 *
 * Core owns the session. This wires that controller to signals, including a
 * shared open host for a kit that remounts its headers on every write.
 */
import {
  bindHeaderFilterDismiss,
  type FilterDef,
  type FilterFormSource,
  type FilterTypeRegistry,
  type HeaderFilterOpenHost,
} from "@adapttable/core";
import {
  createHeaderFilterOverlay,
  headerFilterInsideSelector,
  isHeaderFilterOpen,
  restoreFocusSoon,
  watchOverlayDismiss,
} from "@adapttable/core/binding";
import {
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  type Signal,
} from "@angular/core";

import { injectElementId } from "../hooks/elementId";
import { onBrowser } from "../hooks/platform";
import { fromStore, type MaybeSignal, readMaybe } from "../store";

/** The current value of an optional signal or plain value. */
function readOptional<T>(value: MaybeSignal<T> | undefined): T | undefined {
  if (value === undefined) return undefined;
  return readMaybe(value);
}

/**
 * Open state for one header filter, plus a source that can dismiss the
 * overlay after a finished single-control write.
 *
 * Call it from a component. The definition and the source may be inputs:
 * nothing is read until the overlay is. `closeOnSelect` stays off unless it
 * is true. An outside press or Escape dismisses it; a nested kit dropdown
 * named in `nestedSelector` does not. Escape and a finished write hand the
 * focus back to the button that carries the session id. Pass
 * `pointerDismiss: false` when the kit closes the overlay itself.
 *
 * @param props - The column's definition, the filter source, and whether a
 *   finished write closes the overlay.
 * @param options - The shared open host, what else counts as inside, and
 *   whether a press outside dismisses.
 * @returns The open signal, the writer, the wrapped source, the session id
 *   and the reset key.
 *
 * @public
 */
export function injectHeaderFilterOverlay<TRow>(
  props: {
    readonly def: MaybeSignal<FilterDef<TRow>>;
    readonly source: MaybeSignal<FilterFormSource<TRow>>;
    readonly closeOnSelect?: MaybeSignal<boolean>;
    readonly registry?: MaybeSignal<FilterTypeRegistry>;
  },
  options?: {
    readonly nestedSelector?: MaybeSignal<string>;
    readonly pointerDismiss?: MaybeSignal<boolean>;
    readonly host?: MaybeSignal<HeaderFilterOpenHost | null>;
    readonly injector?: Injector;
  }
): {
  readonly open: Signal<boolean>;
  readonly setOpen: (open: boolean) => void;
  readonly source: Signal<FilterFormSource<TRow>>;
  readonly sessionId: string;
  readonly resetKey: Signal<number>;
} {
  const injector = options?.injector ?? inject(Injector);
  const id = injectElementId("hf", injector);
  const controller = createHeaderFilterOverlay({ key: "" });
  const snapshot = fromStore(controller, { injector });

  const sync = (): HeaderFilterOpenHost | null => {
    const host = readOptional(options?.host) ?? null;
    controller.configure({ key: readMaybe(props.def).key, host });
    return host;
  };

  // What still waits to give the focus back. A panel opened again before it
  // ran keeps the focus the reader has put in it.
  let cancelReturn = (): void => undefined;

  /** The panel goes away with the field in use: back to the funnel. */
  const returnFocus = (): void => {
    const session = headerFilterInsideSelector({
      sessionId: id,
      sharedHost: false,
    });
    // In a shadow root the page cannot see the funnel.
    const place = injector
      .get<ElementRef<HTMLElement> | null>(ElementRef, null)
      ?.nativeElement.getRootNode();
    const scope = place instanceof ShadowRoot ? place : document;
    const funnel = scope.querySelector<HTMLElement>(
      `${session} summary,${session} button`
    );
    funnel?.focus();
    cancelReturn = restoreFocusSoon(funnel);
  };

  const open = computed(() => {
    const host = readOptional(options?.host) ?? null;
    return isHeaderFilterOpen(
      host,
      readMaybe(props.def).key,
      snapshot().localOpen
    );
  });

  const source = computed(() => {
    const def = readMaybe(props.def);
    sync();
    return bindHeaderFilterDismiss(readMaybe(props.source), {
      def,
      closeOnSelect: readOptional(props.closeOnSelect) === true,
      dismiss: () => {
        controller.dismiss();
        returnFocus();
      },
      registry: readOptional(props.registry),
    });
  });

  effect(
    (onCleanup) => {
      const host = sync();
      const watch = readOptional(options?.pointerDismiss) !== false;
      if (!onBrowser(injector) || !watch || !open()) return;
      onCleanup(
        watchOverlayDismiss(
          document,
          headerFilterInsideSelector({
            sessionId: id,
            sharedHost: host != null,
            nestedSelector: readOptional(options?.nestedSelector),
          }),
          controller.dismiss,
          { afterEscape: returnFocus }
        )
      );
    },
    { injector }
  );

  return {
    open,
    setOpen: (next) => {
      if (next) cancelReturn();
      sync();
      controller.setOpen(next);
    },
    source,
    sessionId: id,
    resetKey: computed(() => snapshot().resetKey),
  };
}
