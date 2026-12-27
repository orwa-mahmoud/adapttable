/** The management panel owns rename state and structure; kits own controls. */
import { type SavedView } from "@adapttable/core";
import {
  createSavedViewRenameController,
  resolveFeatureLabels,
  SAVED_VIEW_LABELS,
  type SavedViewGlyph,
  savedViewRowControls,
  savedViewsErrorText,
  type SavedViewsPanelChromeProps as NeutralPanelProps,
  type SavedViewsPanelSlots as NeutralPanelSlots,
} from "@adapttable/core/binding";
import {
  cloneVNode,
  defineComponent,
  h,
  isVNode,
  onScopeDispose,
  type PropType,
  type VNodeChild,
  watch,
} from "vue";

import { holdMovedFocus } from "../holdFocus";
import { keepFocusNear } from "../keepFocusNear";
import { useExternalStore, useScopeActivity } from "../store";
import { useViewControlTarget } from "./viewControlTarget";

/** Keep focus on the row a control redraws, or on the one after it. */
const keepRowFocus = (): void => {
  keepFocusNear("saved-view-row", "saved-views-panel");
};
const SAVED_VIEW_GROUPS = [SAVED_VIEW_LABELS] as const;
export type SavedViewsPanelSlots = NeutralPanelSlots<VNodeChild>;
export type SavedViewsPanelChromeProps = NeutralPanelProps<VNodeChild> & {
  /**
   * The `error` of `useSavedViews`. While there is one, a line under the views
   * says they could not be updated; the reason itself is never shown.
   */
  readonly error?: unknown;
};
export type {
  SavedViewControlKey,
  SavedViewsPanelEmptyProps,
  SavedViewsPanelInputProps,
} from "@adapttable/core/binding";
/** Never the key of a row, which is the name the reader gave the view. */
const ERROR_KEY = Symbol("views-error");
const layout = {
  row: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "6px",
    minWidth: 0,
  },
  caption: {
    display: "flex",
    flexWrap: "nowrap",
    alignItems: "center",
    gap: "6px",
    flex: "1 1 12rem",
    minWidth: 0,
  },
  controls: {
    display: "flex",
    alignItems: "center",
    gap: "2px",
    flex: "0 0 auto",
    minWidth: 0,
  },
} as const;
function glyph({ paths, filled }: SavedViewGlyph): VNodeChild {
  return h(
    "svg",
    {
      width: 14,
      height: 14,
      viewBox: "0 0 24 24",
      fill: filled ? "currentColor" : "none",
      stroke: "currentColor",
      "stroke-width": 1.9,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
      focusable: "false",
    },
    paths.map((d) => h("path", { key: d, d }))
  );
}
export const SavedViewsPanelChrome = /*#__PURE__*/ defineComponent(
  (props: SavedViewsPanelChromeProps) => {
    const active = useScopeActivity();
    const target = useViewControlTarget();
    const rename = createSavedViewRenameController();
    const state = useExternalStore(rename);
    watch(
      () => props.views,
      (views) => {
        if (
          state.value.editing !== null &&
          !views.some(
            (view) => view.name === state.value.editing && !view.readOnly
          )
        )
          rename.cancel();
      },
      { flush: "sync" }
    );
    let generation = 0;
    // Getter sources avoid forcing retirement when only a slot wrapper changes.
    watch(
      [
        () => active.value,
        () => props.views,
        () => props.slots.Surface,
        () => props.slots.Row,
        () => props.slots.Input,
        () => props.slots.Empty,
        () => props.onApply,
        () => props.onRename,
        () => props.onMove,
        () => props.onSetDefault,
        () => props.onRemove,
      ],
      () => {
        generation++;
      },
      { flush: "sync" }
    );
    watch(
      () => state.value.editing,
      () => {
        generation++;
      },
      { flush: "sync" }
    );
    onScopeDispose(() => {
      generation++;
    });
    const rowFor = (view: SavedView, index: number): VNodeChild => {
      const labels = resolveFeatureLabels(props.labels, SAVED_VIEW_GROUPS);
      const controls = props.slots;
      const { Surface, Row, Input, Empty } = controls;
      const isEditing = state.value.editing === view.name;
      const ticket = generation;
      const live = active.value;
      const views = props.views;
      const run = (callback: () => void): void => {
        if (
          live &&
          active.value &&
          ticket === generation &&
          props.views === views &&
          props.slots.Surface === Surface &&
          props.slots.Row === Row &&
          props.slots.Input === Input &&
          props.slots.Empty === Empty &&
          views.includes(view)
        )
          callback();
      };
      const focus = (element: HTMLInputElement | null): void => {
        run(() => element?.focus());
      };
      return controls.Row({
        "data-adapttable-part": "saved-view-row",
        layout: { ...layout, control: target.value },
        viewName: view.name,
        isEditing,
        isDefault: view.isDefault === true,
        readOnly: view.readOnly === true,
        defaultLabel: labels.defaultViewBadge,
        readOnlyLabel: labels.readOnlyViewBadge,
        name: isEditing
          ? controls.Input({
              label: labels.viewName,
              ref: focus,
              value: state.value.draft,
              onChange: (next) => run(() => rename.setDraft(next)),
              onCommit: () =>
                run(() => {
                  keepRowFocus();
                  rename.commit(props.onRename, props.views);
                }),
              onCancel: () =>
                run(() => {
                  keepRowFocus();
                  rename.cancel();
                }),
            })
          : view.name,
        onApply: () => run(() => props.onApply(view.name)),
        applyLabel: labels.applyView,
        controls: savedViewRowControls({
          view,
          index,
          count: props.views.length,
          editing: isEditing,
          labels,
          onStartRename: () => run(() => rename.begin(view.name)),
          onMove: (delta) =>
            run(() => {
              holdMovedFocus("saved-view-row", "saved-views-panel", delta);
              props.onMove(view.name, delta);
            }),
          onSetDefault: () => run(() => props.onSetDefault(view.name)),
          onRemove: () =>
            run(() => {
              keepRowFocus();
              props.onRemove(view.name);
            }),
        }).map(({ glyph: shape, ...control }) => ({
          ...control,
          icon: glyph(shape),
        })),
      });
    };
    return () => {
      const labels = resolveFeatureLabels(props.labels, SAVED_VIEW_GROUPS);
      const controls = props.slots;
      for (const key of ["Surface", "Row", "Input", "Empty"] as const)
        if (!controls[key])
          throw new Error(
            `AdaptTable: required adapter control slot "SavedViewsPanel.${key}" is missing.`
          );
      const children: VNodeChild[] = props.views.length
        ? props.views.map((view, index) => {
            const row = rowFor(view, index);
            // Named, so a view that moves takes its own row along.
            return isVNode(row) ? cloneVNode(row, { key: view.name }) : row;
          })
        : [controls.Empty({ message: labels.savedViews })];
      const errorText = state.value.taken
        ? labels.viewNameTaken
        : savedViewsErrorText(props.error, labels);
      if (errorText !== undefined)
        children.push(
          h(
            "div",
            {
              key: ERROR_KEY,
              role: "alert",
              "data-adapttable-part": "views-error",
            },
            [controls.Empty({ message: errorText })]
          )
        );
      return controls.Surface({
        "data-adapttable-part": "saved-views-panel",
        className: props.className,
        title: labels.savedViews,
        footer: props.footer,
        children,
      });
    };
  },
  {
    name: "SavedViewsPanelChrome",
    props: {
      views: { type: Array as PropType<SavedViewsPanelChromeProps["views"]> },
      onApply: {
        type: Function as PropType<SavedViewsPanelChromeProps["onApply"]>,
      },
      onRename: {
        type: Function as PropType<SavedViewsPanelChromeProps["onRename"]>,
      },
      onMove: {
        type: Function as PropType<SavedViewsPanelChromeProps["onMove"]>,
      },
      onSetDefault: {
        type: Function as PropType<SavedViewsPanelChromeProps["onSetDefault"]>,
      },
      onRemove: {
        type: Function as PropType<SavedViewsPanelChromeProps["onRemove"]>,
      },
      labels: {
        type: Object as PropType<SavedViewsPanelChromeProps["labels"]>,
      },
      footer: {
        type: [String, Number, Boolean, Array, Object] as PropType<
          SavedViewsPanelChromeProps["footer"]
        >,
        default: undefined,
      },
      // Whatever the store failed with, so of any type.
      error: null,
      slots: { type: Object as PropType<SavedViewsPanelChromeProps["slots"]> },
      className: {
        type: String as PropType<SavedViewsPanelChromeProps["className"]>,
      },
    },
  }
);
