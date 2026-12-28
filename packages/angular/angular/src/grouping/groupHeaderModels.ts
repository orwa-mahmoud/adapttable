import { type Attrs, type ColumnDef } from "@adapttable/angular";
import {
  controlName,
  expandChevronIcon,
  type GroupHeaderCardSlotProps,
  type GroupHeaderRowSlotProps,
  groupIndentStyle,
  groupRowParts,
  type IconDescriptor,
  resolveMobileLabel,
  type SelectionState,
} from "@adapttable/core/binding";
import {
  groupAggregateEntries,
  groupLeafCount,
  groupRowLayout,
  groupSelectionState,
} from "@adapttable/core/grouping";
import { computed, Directive, input, type Signal } from "@angular/core";
type Entry = GroupHeaderRowSlotProps<
  unknown,
  SelectionState,
  ColumnDef<unknown>
>["entry"];
function groupEntryView(
  entry: () => Entry,
  selection: () => SelectionState | null
) {
  const group = computed(() => {
    const current = entry();
    return current.kind === "group" ? current : undefined;
  });
  return {
    parts: computed(() => groupRowParts(entry().kind)),
    /** Neither a footer nor a "show more" row has a toggle or a count. */
    plain: computed(() => entry().kind !== "group"),
    expanded: computed(() => {
      const current = entry();
      return current.kind !== "group" || !current.collapsed;
    }),
    collapsed: computed(() => {
      const current = entry();
      return current.kind === "group" && current.collapsed ? "true" : null;
    }),
    group,
    footer: computed(() => {
      const current = entry();
      return current.kind === "groupFooter" ? current : undefined;
    }),
    more: computed(() => {
      const current = entry();
      return current.kind === "groupMore" ? current : undefined;
    }),
    // A group whose rows are all still on the server has none to select.
    selectState: computed(() => {
      const open = group();
      const current = selection();
      return open && current && open.leafIds.length > 0
        ? groupSelectionState(open.leafIds, current.selectedIds)
        : undefined;
    }),
    count: computed(() => {
      const open = group();
      return open ? groupLeafCount(open) : 0;
    }),
    aggregateCells: computed(() => {
      const current = entry();
      return current.kind === "groupMore" ? undefined : current.aggregateCells;
    }),
  };
}
/** The toggle's name: what it does, and the group it does it to. */
function groupToggleName(
  props: () => {
    readonly labels: {
      readonly collapseGroup: string;
      readonly expandGroup: string;
    };
  },
  view: ReturnType<typeof groupEntryView>
): Signal<string> {
  return computed(() => {
    const { collapseGroup, expandGroup } = props().labels;
    return controlName(
      view.expanded() ? collapseGroup : expandGroup,
      view.group()?.label
    );
  });
}
/** The group checkbox's record: its name, its state, and a toggle of the group's rows. */
function groupSelectionAttrs(
  props: () => {
    readonly labels: { readonly selectAll: string };
    readonly selection: SelectionState | null;
  },
  view: ReturnType<typeof groupEntryView>
): Signal<Attrs & { readonly "aria-label": string }> {
  return computed(() => ({
    type: "checkbox",
    "data-adapttable-part": "group-select",
    "aria-label": controlName(props().labels.selectAll, view.group()?.label),
    checked: view.selectState() === "all",
    indeterminate: view.selectState() === "some",
    onChange: () => {
      const group = view.group();
      if (group) props().selection?.toggleGroupLeaves(group.leafIds);
    },
  }));
}
/** What a group's header row and header card both read. */
function groupHeaderSignals(
  props: () => Pick<
    GroupHeaderRowSlotProps<unknown, SelectionState, ColumnDef<unknown>>,
    "entry" | "selection" | "labels"
  >
) {
  const view = groupEntryView(
    () => props().entry,
    () => props().selection
  );
  const chevron: Signal<IconDescriptor> = computed(() => ({
    ...expandChevronIcon({ open: view.expanded() }),
    width: 14,
    height: 14,
  }));
  const aggregateOps: Signal<Parameters<typeof groupRowLayout>[2]> = computed(
    () => {
      const current = props().entry;
      return current.kind === "groupMore" ? undefined : current.aggregateOps;
    }
  );
  return {
    chevron,
    aggregateOps,
    view,
    toggleName: groupToggleName(props, view),
    selectionAttrs: groupSelectionAttrs(props, view),
  };
}
/** Shared AdaptGroupHeaderRow signals; adapters supply native templates and controls. @public */
@Directive({})
export abstract class AdaptGroupHeaderRowModel {
  readonly props =
    input.required<
      GroupHeaderRowSlotProps<unknown, SelectionState, ColumnDef<unknown>>
    >();
  private readonly header = groupHeaderSignals(() => this.props());
  protected readonly chevron = this.header.chevron;
  protected readonly aggregateOps = this.header.aggregateOps;
  protected readonly view = this.header.view;
  protected readonly toggleName = this.header.toggleName;
  protected readonly selectionAttrs = this.header.selectionAttrs;
  protected readonly layout = computed(() =>
    groupRowLayout<unknown, ColumnDef<unknown>>(
      this.props().columns,
      this.view.aggregateCells(),
      this.aggregateOps()
    )
  );
  protected readonly labelCellStyle = computed(() => ({
    fontWeight: 600,
    // The cell never gets narrower than a word of its caption. A kit whose
    // cells break anywhere would stand a long caption on end, letter by letter.
    overflowWrap: "break-word",
    ...groupIndentStyle(this.props().entry.level),
  }));
}
/** Shared AdaptGroupHeaderCard signals; adapters supply native templates and controls. @public */
@Directive({})
export abstract class AdaptGroupHeaderCardModel {
  readonly props =
    input.required<
      GroupHeaderCardSlotProps<unknown, SelectionState, ColumnDef<unknown>>
    >();
  private readonly header = groupHeaderSignals(() => this.props());
  protected readonly chevron = this.header.chevron;
  protected readonly aggregateOps = this.header.aggregateOps;
  protected readonly view = this.header.view;
  protected readonly toggleName = this.header.toggleName;
  protected readonly selectionAttrs = this.header.selectionAttrs;
  protected readonly aggregates = computed(() =>
    groupAggregateEntries<unknown, ColumnDef<unknown>>(
      this.props().columns,
      this.view.aggregateCells(),
      this.aggregateOps()
    )
  );
  protected caption(column: ColumnDef<unknown>): string | undefined {
    return resolveMobileLabel(column);
  }
}
