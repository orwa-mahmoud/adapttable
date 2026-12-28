/** Navigation structure and localized text; every visible control is required. */
import { sameGridCell } from "@adapttable/core";
import {
  type ColumnSelectCheckboxChromeProps as NeutralColumnSelectCheckboxChromeProps,
  type ColumnSelectSlots as NeutralColumnSelectSlots,
  type FillHandleSlots as NeutralFillHandleSlots,
  FIND_LABELS,
  type FindBarProps,
  type FindBarSlots as NeutralFindBarSlots,
  findMatchCountText,
  focusedControl,
  focusedElement,
  type GridFocusState,
  handleFindBarKey,
  resolveFeatureLabels,
  selectionStatParts,
  type SelectionStatsChromeProps as NeutralSelectionStatsChromeProps,
  type SelectionStatsSlots as NeutralSelectionStatsSlots,
  type StatusBarChromeProps as NeutralStatusBarChromeProps,
  statusBarItems,
  type StatusBarSlotProps as NeutralStatusBarSlotProps,
  type StatusBarSlots as NeutralStatusBarSlots,
} from "@adapttable/core/binding";
import {
  defineComponent,
  h,
  onScopeDispose,
  type PropType,
  shallowRef,
  type VNodeChild,
  watch,
} from "vue";

import { scheduleTick } from "../scheduleTick";
import { useScopeActivity } from "../store";

const FIND_GROUPS = [FIND_LABELS] as const;

export type FindBarSlots = NeutralFindBarSlots<VNodeChild>;
export interface FindBarChromeProps extends FindBarProps {
  readonly slots: FindBarSlots;
}
function findBarStructure(
  { find, labels, className, slots }: FindBarChromeProps,
  focusRef: (node: { focus(): void } | null) => void
): VNodeChild {
  if (!find.open) return null;
  const text = resolveFeatureLabels(labels, FIND_GROUPS);
  return h("div", { "data-adapttable-part": "find-bar", class: className }, [
    slots.Search({
      label: text.findInTable,
      placeholder: text.findPlaceholder,
      value: find.query,
      focusRef,
      onChange: find.setQuery,
      onKeyDown: (event) => {
        if (handleFindBarKey(event, find)) {
          event.preventDefault();
          event.stopPropagation();
        }
      },
    }),
    h(
      "output",
      { "data-adapttable-part": "find-count" },
      findMatchCountText(text, find.index, find.matches.length)
    ),
    slots.Button({
      label: text.findPrevious,
      part: "find-previous",
      kind: "previous",
      disabled: find.matches.length === 0,
      onClick: find.previous,
    }),
    slots.Button({
      label: text.findNext,
      part: "find-next",
      kind: "next",
      disabled: find.matches.length === 0,
      onClick: find.next,
    }),
    slots.Button({
      label: text.findClose,
      part: "find-close",
      kind: "close",
      onClick: () => find.setOpen(false),
    }),
  ]);
}
const FindBarStructure = /*#__PURE__*/ defineComponent(
  (props: FindBarChromeProps) => {
    let input: { focus(): void } | null = null;
    let previous: HTMLElement | null = null;
    let live = true;
    const focusRef = (node: { focus(): void } | null): void => {
      if (!node || node === input) return;
      input = node;
      previous = focusedControl();
      scheduleTick(() => {
        if (live && props.find.open) node.focus();
      });
    };
    onScopeDispose(() => {
      live = false;
      const target = previous;
      scheduleTick(() => {
        if (
          target?.isConnected &&
          focusedElement(target.ownerDocument) === target.ownerDocument.body
        )
          target.focus();
      });
    });
    return () => findBarStructure(props, focusRef);
  },
  {
    props: {
      find: { type: Object as PropType<FindBarChromeProps["find"]> },
      labels: { type: Object as PropType<FindBarChromeProps["labels"]> },
      className: { type: String as PropType<FindBarChromeProps["className"]> },
      slots: { type: Object as PropType<FindBarChromeProps["slots"]> },
    },
  }
);
export function FindBarChrome(props: FindBarChromeProps): VNodeChild {
  return props.find.open ? h(FindBarStructure, props) : null;
}

export type ColumnSelectSlots = NeutralColumnSelectSlots<VNodeChild>;
export interface ColumnSelectCheckboxChromeProps extends NeutralColumnSelectCheckboxChromeProps {
  readonly slots: ColumnSelectSlots;
}
const ColumnSelectStructure = /*#__PURE__*/ defineComponent(
  (props: ColumnSelectCheckboxChromeProps) => {
    const active = useScopeActivity();
    // Until the page is live nobody knows, and the box keeps its place unseen:
    // one that showed would fade away under a mouse.
    const canHover = shallowRef(true);
    const near = shallowRef(false);
    watch(
      active,
      (enabled, _previous, cleanup) => {
        if (
          !enabled ||
          typeof window === "undefined" ||
          typeof window.matchMedia !== "function"
        ) {
          canHover.value = !enabled;
          near.value = false;
          return;
        }
        const media = window.matchMedia("(hover: hover) and (pointer: fine)");
        const read = () => {
          canHover.value = media.matches;
        };
        read();
        media.addEventListener("change", read);
        cleanup(() => media.removeEventListener("change", read));
      },
      { immediate: true, flush: "sync" }
    );
    return () => {
      const shown = !canHover.value || near.value || props.checked;
      return h(
        "span",
        {
          role: "none",
          "data-adapttable-part": "column-select",
          "data-shown": shown ? "" : undefined,
          class: props.className,
          style: {
            display: "inline-flex",
            alignItems: "center",
            verticalAlign: "middle",
            opacity: shown ? 1 : 0,
            transition: "opacity 120ms ease",
          },
          onPointerenter: () => {
            near.value = true;
          },
          onPointerleave: () => {
            near.value = false;
          },
          onFocusin: () => {
            near.value = true;
          },
          onFocusout: () => {
            near.value = false;
          },
          onClick: (event: MouseEvent) => event.stopPropagation(),
          onMousedown: (event: MouseEvent) => event.stopPropagation(),
          onKeydown: (event: KeyboardEvent) => event.stopPropagation(),
        },
        [
          props.slots.Checkbox({
            label: props.label,
            checked: props.checked,
            onToggle: props.onToggle,
          }),
        ]
      );
    };
  },
  {
    props: {
      label: {
        type: String as PropType<ColumnSelectCheckboxChromeProps["label"]>,
      },
      checked: {
        type: Boolean as PropType<ColumnSelectCheckboxChromeProps["checked"]>,
        default: undefined,
      },
      onToggle: {
        type: Function as PropType<ColumnSelectCheckboxChromeProps["onToggle"]>,
      },
      className: {
        type: String as PropType<ColumnSelectCheckboxChromeProps["className"]>,
      },
      slots: {
        type: Object as PropType<ColumnSelectCheckboxChromeProps["slots"]>,
      },
    },
  }
);
export function ColumnSelectCheckboxChrome(
  props: ColumnSelectCheckboxChromeProps
): VNodeChild {
  return h(ColumnSelectStructure, props);
}

export type FillHandleSlots = NeutralFillHandleSlots<VNodeChild>;
export interface FillHandleChromeProps {
  readonly focus?: GridFocusState;
  readonly windowIndex: number;
  readonly col: number;
  readonly firstRowIndex?: number;
  readonly className?: string;
  readonly slots: FillHandleSlots;
}
export function FillHandleChrome(props: FillHandleChromeProps): VNodeChild {
  const focus = props.focus;
  if (
    !focus?.fillHandleCell ||
    !sameGridCell(focus.fillHandleCell, {
      row: (props.firstRowIndex ?? 0) + props.windowIndex,
      col: props.col,
    })
  )
    return null;
  return props.slots.Handle({
    label: focus.fillHandleLabel,
    handleProps: focus.getFillHandleProps(),
    className: props.className,
  });
}
export type SelectionStatsChromeProps =
  NeutralSelectionStatsChromeProps<VNodeChild>;
export function SelectionStatsChrome(
  props: SelectionStatsChromeProps
): VNodeChild {
  const parts = selectionStatParts(props.stats, props.labels, props.locale);
  return parts
    ? props.slots.Stats({ parts, className: props.className })
    : null;
}
export type StatusBarChromeProps = NeutralStatusBarChromeProps<VNodeChild>;
export function StatusBarChrome(props: StatusBarChromeProps): VNodeChild {
  const stats = SelectionStatsChrome({ ...props, slots: props.slots.stats });
  // A host that blanks a label leaves its figure out of the strip.
  const items = statusBarItems(props).filter((item) => item.text !== "");
  if (items.length === 0 && !stats) return null;
  if (!props.enabled && items.length === 0) return stats;
  return props.slots.Bar({ items, stats, className: props.className });
}
const LIVE_STYLE = {
  position: "absolute",
  width: "1px",
  height: "1px",
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
} as const;
export function GridFocusAnnouncer(props: {
  readonly focus?: GridFocusState;
  readonly className?: string;
}): VNodeChild {
  return props.focus?.enabled
    ? h(
        "span",
        {
          role: "status",
          "aria-live": "polite",
          "aria-atomic": "true",
          "data-adapttable-part": "grid-announcer",
          style: LIVE_STYLE,
          class: props.className,
        },
        props.focus.announcement
      )
    : null;
}

export type StatusBarSlots = NeutralStatusBarSlots<VNodeChild>;
export type StatusBarSlotProps = NeutralStatusBarSlotProps<VNodeChild>;
export type SelectionStatsSlots = NeutralSelectionStatsSlots<VNodeChild>;
