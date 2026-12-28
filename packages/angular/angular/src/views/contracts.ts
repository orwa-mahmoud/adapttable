/**
 * What the `views` feature hands the shell, and what a host's custom layout
 * receives. The shell reads these types only; the code arrives with the
 * feature.
 */
import type {
  KeyedVirtualization,
  TableSource,
  UrlStateAdapter,
} from "@adapttable/core";
import type {
  ViewsContribution,
  ViewsFeatureState,
} from "@adapttable/core/binding";
import {
  InjectionToken,
  type Injector,
  type Signal,
  type TemplateRef,
  type WritableSignal,
} from "@angular/core";

import type { Attrs } from "../attrContracts";
import type { DataTable } from "../dataTable";
import type { AdaptTableFeature } from "../featureHost";
import type { RowSelection } from "../selection/selection";
import type { KeyedVirtualizationOptions } from "../virtual/tableVirtualization";

/**
 * The host layout the side-panel layout draws in place of the body: its
 * template, the template's context, and the box it is drawn in.
 *
 * @public
 */
export interface ViewBodyOutlet {
  readonly template: TemplateRef<unknown>;
  readonly context: { readonly $implicit: unknown };
  /** The `view-body` box: its part, and its scroll style under `maxHeight`. */
  readonly box: Attrs;
  /** Whether the table's failure is drawn below the layout. */
  readonly failed?: boolean;
}

/**
 * Where a table's host view body is published: the shell fills it, the
 * side-panel layout reads it. Provided by `provideAdaptTableState()`.
 *
 * @public
 */
export const ADAPTTABLE_VIEW_BODY = new InjectionToken<
  WritableSignal<Signal<ViewBodyOutlet | null> | null>
>("ADAPTTABLE_VIEW_BODY");

/**
 * What the `views` feature reads before the table exists.
 *
 * @public
 */
export interface ViewsStateInput {
  readonly feature: AdaptTableFeature;
  readonly urlAdapter: UrlStateAdapter;
  readonly urlKey: string | undefined;
  readonly injector: Injector;
}

/**
 * What the `views` feature reads once the table exists.
 *
 * @public
 */
export interface ViewsAttachInput<TRow> {
  readonly table: DataTable<TRow>;
  readonly source: Signal<TableSource<TRow>>;
  readonly selection: Signal<RowSelection | undefined>;
  /** The table's `maxHeight`: a box that scrolls instead of the page. */
  readonly maxHeight: () => number | string | undefined;
  readonly virtualOverscan: () => number | undefined;
  readonly virtualScrollMargin: () => number | undefined;
  /** Whether the viewport is a phone's, before the `cards` mode applies. */
  readonly phone: Signal<boolean>;
  /** The keyed window `virtualize()` brings, when composed. */
  readonly lines:
    | ((options: KeyedVirtualizationOptions) => {
        readonly virtualization: Signal<KeyedVirtualization>;
        readonly scrollToIndex: (index: number) => void;
      })
    | undefined;
  /** The screen height a server, or a table adopting its page, starts from. */
  readonly initialViewport?: number;
  /** Whether the page is being printed: the layout then draws every line. */
  readonly printing?: Signal<boolean>;
  /** Where an element starts on the page, followed while `enabled`. */
  readonly pageOffset: (options: {
    readonly enabled: Signal<boolean>;
    readonly element: () => Element | null;
    readonly injector: Injector;
  }) => Signal<number>;
  readonly injector: Injector;
}

/**
 * A `views` table's mode and active row, and what it adds once the table
 * exists.
 *
 * @public
 */
export interface ViewsRuntime {
  /** The mode shown and the active row, kept in the URL. */
  readonly state: Signal<ViewsFeatureState>;
  /** The runtime contribution and the host body, for one table. */
  attach<TRow>(input: ViewsAttachInput<TRow>): {
    readonly contribution: Signal<ViewsContribution>;
    readonly body: Signal<ViewBodyOutlet | null>;
    /** The element that body is drawn in, which scrolls under `maxHeight`. */
    readonly scrollBox: Signal<HTMLElement | null>;
  };
}

/**
 * The code `views()` files for the shell.
 *
 * @public
 */
export interface ViewsImplementation {
  readonly state: (input: ViewsStateInput) => ViewsRuntime;
}
