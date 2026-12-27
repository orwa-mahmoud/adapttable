/**
 * What windows a wide table's columns. It ships with `virtualize()`, so a
 * table that draws every column does not load it: the shell reaches it through
 * the slot in `windowMathSlot.ts`. `injectColumnWindow` runs the same code for
 * a host's own markup.
 */
import type {
  ColumnViewport,
  ColumnWindowPlan,
} from "@adapttable/core/binding";
import {
  computed,
  effect,
  type Injector,
  type Signal,
  signal,
} from "@angular/core";

import { onBrowser } from "../hooks/platform";
import { readWindowMath } from "../layout/windowMathSlot";
import { type MaybeSignal, readMaybe } from "../maybeSignal";

/** What a column window follows. */
export interface ColumnWindowInput<TColumn> {
  readonly columns: Signal<readonly TColumn[]>;
  readonly enabled: MaybeSignal<boolean>;
  readonly widths?: Signal<Readonly<Record<string, number>> | undefined>;
  readonly pinnedKeys?: Signal<ReadonlySet<string> | undefined>;
  readonly getScrollElement: () => HTMLElement | null;
  readonly overscan?: number;
  readonly injector: Injector;
}

/** The columns in view, or every column while the window is off. */
export function columnWindowOver<TColumn extends { readonly key: string }>(
  options: ColumnWindowInput<TColumn>
): Signal<Readonly<ColumnWindowPlan<TColumn>>> {
  const { injector } = options;
  const viewport = signal<ColumnViewport>(
    { start: 0, width: 0 },
    {
      equal: (left, right) =>
        left.start === right.start && left.width === right.width,
    }
  );
  effect(
    (onCleanup) => {
      // A server's element has no width to read.
      if (!onBrowser(injector) || !readMaybe(options.enabled)) return;
      const element = options.getScrollElement();
      if (!element) return;
      const readViewport = readWindowMath()?.readColumnViewport;
      if (!readViewport) return;
      const read = (): void => {
        viewport.set(readViewport(element));
      };
      read();
      element.addEventListener("scroll", read, { passive: true });
      const observer =
        typeof ResizeObserver === "undefined" ? null : new ResizeObserver(read);
      observer?.observe(element);
      onCleanup(() => {
        element.removeEventListener("scroll", read);
        observer?.disconnect();
      });
    },
    { injector }
  );
  return computed(() => {
    const columns = options.columns();
    const enabled = readMaybe(options.enabled);
    const plan = enabled ? readWindowMath()?.columnWindowPlan : undefined;
    if (!plan) {
      return { enabled: false, columns, paddingStart: 0, paddingEnd: 0 };
    }
    return plan({
      columns,
      enabled,
      viewport: viewport(),
      widths: options.widths?.(),
      pinnedKeys: options.pinnedKeys?.(),
      overscan: options.overscan,
    });
  });
}

/** What the column window reads from a table. */
export interface WindowedColumnsTable<TColumn> {
  readonly columns: Signal<readonly TColumn[]>;
  readonly layout: Signal<{
    readonly state: {
      readonly widths: Readonly<Record<string, number>>;
      readonly pinned: Readonly<Record<string, unknown>>;
    };
  }>;
}

/** A table's column window, over its layout's widths and pins. */
export function tableColumnWindow<TColumn extends { readonly key: string }>(
  table: WindowedColumnsTable<TColumn>,
  options: Pick<
    ColumnWindowInput<TColumn>,
    "enabled" | "getScrollElement" | "injector"
  >
): Signal<Readonly<ColumnWindowPlan<TColumn>>> {
  return columnWindowOver({
    ...options,
    columns: table.columns,
    widths: computed(() => table.layout().state.widths),
    pinnedKeys: computed(() => {
      const { pinned } = table.layout().state;
      return new Set(
        Object.keys(pinned).filter((key) => pinned[key] !== undefined)
      );
    }),
  });
}
