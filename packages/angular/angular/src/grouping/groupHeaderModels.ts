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
    selectState: computed(() => {
      const open = group();
      const current = selection();
      return open && current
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
/** The group checkbox's record: its state, and a toggle of the group's rows. */
function groupSelectionAttrs(
  props: () => {
    readonly labels: { readonly selectAll: string };
    readonly selection: SelectionState | null;
  },
  view: ReturnType<typeof groupEntryView>
): Signal<Attrs> {
  return computed(() => ({
    type: "checkbox",
    "data-adapttable-part": "group-select",
    "aria-label": props().labels.selectAll,
    checked: view.selectState() === "all",
    indeterminate: view.selectState() === "some",
    onChange: () => {
      const group = view.group();
      if (group) props().selection?.toggleGroupLeaves(group.leafIds);
    },
  }));
}
/** Shared AdaptGroupHeaderRow signals; adapters supply native templates and controls. @public */
@Directive({})
export abstract class AdaptGroupHeaderRowModel {
  readonly props =
    input.required<
      GroupHeaderRowSlotProps<unknown, SelectionState, ColumnDef<unknown>>
    >();
  protected readonly chevron: Signal<IconDescriptor> = computed(() => ({
    ...expandChevronIcon({ open: this.view.expanded() }),
    width: 14,
    height: 14,
  }));
  protected readonly aggregateOps: Signal<
    Parameters<typeof groupRowLayout>[2]
  > = computed(() => {
    const current = this.props().entry;
    return current.kind === "groupMore" ? undefined : current.aggregateOps;
  });
  protected readonly view = groupEntryView(
    () => this.props().entry,
    () => this.props().selection
  );
  protected readonly toggleName = groupToggleName(
    () => this.props(),
    this.view
  );
  protected readonly selectionAttrs = groupSelectionAttrs(
    () => this.props(),
    this.view
  );
  protected readonly layout = computed(() =>
    groupRowLayout<unknown, ColumnDef<unknown>>(
      this.props().columns,
      this.view.aggregateCells(),
      this.aggregateOps()
    )
  );
  protected readonly labelCellStyle = computed(() => ({
    fontWeight: 600,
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
  protected readonly chevron: Signal<IconDescriptor> = computed(() => ({
    ...expandChevronIcon({ open: this.view.expanded() }),
    width: 14,
    height: 14,
  }));
  protected readonly aggregateOps: Signal<
    Parameters<typeof groupRowLayout>[2]
  > = computed(() => {
    const current = this.props().entry;
    return current.kind === "groupMore" ? undefined : current.aggregateOps;
  });
  protected readonly view = groupEntryView(
    () => this.props().entry,
    () => this.props().selection
  );
  protected readonly toggleName = groupToggleName(
    () => this.props(),
    this.view
  );
  protected readonly selectionAttrs = groupSelectionAttrs(
    () => this.props(),
    this.view
  );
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
