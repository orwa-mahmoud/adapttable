/** The markup of the saved views panel, around a kit's own controls. */
import { h, type VNodeChild } from "vue";

import type { Attrs } from "../attrs";
import type { DataTableClassNames } from "../tableAdapterContracts";
import { savedViewNameKeys } from "./savedViewNameKeys";
import type { SavedViewsPanelSlots } from "./SavedViewsPanelChrome";

/** A button of the panel: the one that applies a view, or one of its controls. @public */
export interface SavedViewsPanelButton {
  /** Set on a control of a row that holds several. */
  readonly key?: PropertyKey;
  /** What the button's hint says. */
  readonly text: string;
  /** The button's accessible name. */
  readonly name: string;
  readonly disabled?: boolean;
  readonly attrs: Attrs;
  readonly children: VNodeChild[];
}

/** What a kit draws the saved views panel with. @public */
export interface SavedViewsPanelKit {
  /** The card around the panel. */
  readonly surface: (attrs: Attrs, children: () => VNodeChild[]) => VNodeChild;
  /** A class of the kit's own for the panel's heading. */
  readonly titleClass?: string;
  readonly button: (props: SavedViewsPanelButton) => VNodeChild;
  /** The mark of a default or a read-only view. */
  readonly badge: (props: {
    readonly part: "saved-view-default" | "saved-view-readonly";
    readonly label: string;
  }) => VNodeChild;
  /** The field a view is renamed in. */
  readonly input: (props: {
    readonly attrs: Attrs;
    readonly value: string;
    readonly onChange: (value: string) => void;
    readonly ref: (node: HTMLInputElement | null) => void;
    /** The same `ref`, for a component that hands over its field untyped. */
    readonly inputRef: (node: unknown) => void;
  }) => VNodeChild;
}

/**
 * The slots of `SavedViewsPanelChrome` in the markup the kits share.
 *
 * @param names - The table's class names.
 * @param kit - The kit's own card, button, badge and field.
 * @returns The panel's slots.
 *
 * @public
 */
export function savedViewsPanelSlots(
  names: () => DataTableClassNames,
  kit: SavedViewsPanelKit
): SavedViewsPanelSlots {
  return {
    Surface: (props) =>
      kit.surface(
        {
          "data-adapttable-part": props["data-adapttable-part"],
          class: props.className,
        },
        () => [
          h(
            "h2",
            {
              class: kit.titleClass,
              "data-adapttable-part": "saved-views-title",
            },
            props.title
          ),
          props.children,
          props.footer
            ? h("span", { "data-adapttable-part": "saved-views-footer" }, [
                props.footer,
              ])
            : null,
        ]
      ),
    Row: (props) =>
      h(
        "div",
        {
          key: props.viewName,
          class: names().viewsRow,
          "data-adapttable-part": props["data-adapttable-part"],
          style: props.layout.row,
        },
        [
          h(
            "div",
            {
              "data-adapttable-part": "saved-view-caption",
              style: props.layout.caption,
            },
            [
              props.isEditing
                ? props.name
                : kit.button({
                    text: props.applyLabel,
                    name: props.viewName,
                    attrs: { class: names().viewsItem, onClick: props.onApply },
                    children: [props.name],
                  }),
              props.isDefault
                ? kit.badge({
                    part: "saved-view-default",
                    label: props.defaultLabel,
                  })
                : null,
              props.readOnly
                ? kit.badge({
                    part: "saved-view-readonly",
                    label: props.readOnlyLabel,
                  })
                : null,
            ]
          ),
          h(
            "div",
            {
              "data-adapttable-part": "saved-view-controls",
              style: props.layout.controls,
            },
            props.controls.map((control) =>
              kit.button({
                key: control.key,
                text: control.label,
                name: control.label,
                disabled: !control.onPress,
                attrs: {
                  class: names().viewsDelete,
                  "aria-label": control.label,
                  "aria-pressed": control.pressed,
                  disabled: !control.onPress,
                  onClick: control.onPress,
                  style: props.layout.control,
                },
                children: [control.icon],
              })
            )
          ),
        ]
      ),
    Input: (props) =>
      kit.input({
        attrs: {
          class: names().viewsInput,
          "aria-label": props.label,
          onKeydown: savedViewNameKeys(props),
        },
        value: props.value,
        onChange: props.onChange,
        ref: props.ref,
        inputRef: (node) => {
          if (node instanceof HTMLInputElement || node === null)
            props.ref(node);
        },
      }),
    Empty: ({ message }) => h("p", message),
  };
}
