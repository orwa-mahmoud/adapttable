import { injectHeaderFilterOverlay } from "@adapttable/angular";
import {
  defaultFilterRegistry,
  type FilterFormSource,
  type FilterTypeRegistry,
  type TableSource,
} from "@adapttable/core";
import {
  type FilterHeaderControlProps,
  FILTERS_ICON,
  hasActiveHeaderFilter,
  headerFilterLabel,
  type IconDescriptor,
} from "@adapttable/core/binding";
import { computed, type Signal } from "@angular/core";

/**
 * What a kit's header filter funnel draws.
 *
 * @public
 */
export interface HeaderFilterTrigger {
  /** The funnel's glyph. */
  readonly icon: IconDescriptor;
  /** The name of the funnel and of the panel it opens. */
  readonly caption: Signal<string>;
  /** Whether the column is filtered now. */
  readonly active: Signal<boolean>;
  /** The column's overlay session. */
  readonly overlay: {
    /** Whether the panel is open. */
    readonly open: Signal<boolean>;
    /** Open or close the panel. */
    readonly setOpen: (open: boolean) => void;
    /** The source the field writes: a finished write may close the panel. */
    readonly source: Signal<FilterFormSource<unknown>>;
    /** Marks what belongs to this session, for presses outside it. */
    readonly sessionId: string;
    /** Changes when the field starts over. */
    readonly resetKey: Signal<number>;
  };
  /** The filter types the field reads. */
  readonly registry: Signal<FilterTypeRegistry>;
  /** The source the field writes: a finished write may close the panel. */
  readonly source: Signal<TableSource<never>>;
}

/**
 * The state of one header filter funnel, from its slot's props.
 *
 * @param props - The slot's props.
 * @param options - `pointerDismiss: false` for a kit whose library closes the
 *   panel on a press outside it.
 * @returns What the kit's button and panel draw.
 *
 * @public
 */
export function injectHeaderFilterTrigger(
  props: Signal<FilterHeaderControlProps<unknown>>,
  options?: { readonly pointerDismiss?: boolean }
): HeaderFilterTrigger {
  const registry = computed(() => props().registry ?? defaultFilterRegistry);
  const overlay = injectHeaderFilterOverlay<unknown>(
    {
      def: computed(() => props().def),
      source: computed(() => props().source),
      closeOnSelect: computed(() => props().closeOnSelect === true),
      registry,
    },
    options
  );
  return {
    // Built with the funnel: a bundler keeps an object spread at the top of a
    // module, and a table without header filters would carry it.
    icon: { ...FILTERS_ICON, width: 14, height: 14 },
    caption: computed(() => headerFilterLabel(props().def, props().labels)),
    active: computed(() => hasActiveHeaderFilter(props())),
    overlay,
    registry,
    // Still the table's own source at runtime; the slot erases its row type.
    source: computed(() => overlay.source() as TableSource<never>),
  };
}
