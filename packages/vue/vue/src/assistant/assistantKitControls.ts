/** The assistant's controls, apart from a kit's button, select and field. */
import { assistantButtonStyle } from "@adapttable/core/binding";
import { h, type VNodeChild } from "vue";

import type {
  ApprovalReviewSlots,
  TableAssistantComposerProps,
  TableAssistantSlots,
} from "./contracts";

/** What a kit's assistant controls are made of. @public */
export interface AssistantKit extends Pick<
  TableAssistantSlots,
  "Composer" | "Menu" | "Sheet"
> {
  /** Begins every class name the kit's stylesheet gives the assistant. */
  readonly classPrefix: string;
  /** Draws the kit's button. */
  readonly button: (
    attrs: Readonly<Record<string, unknown>>,
    content: VNodeChild[]
  ) => VNodeChild;
  /** Draws the kit's select. */
  readonly select: (control: {
    readonly attrs: Readonly<Record<string, unknown>>;
    readonly value: string;
    readonly options: readonly {
      readonly value: string;
      readonly label: string;
    }[];
    readonly onChange: (value: string) => void;
  }) => VNodeChild;
}

/**
 * The assistant's controls over a kit's own button, select, text area, menu
 * and sheet.
 *
 * @param kit - The kit's parts.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function assistantKitControls(kit: AssistantKit): TableAssistantSlots {
  const { classPrefix, button, select, Composer, Menu, Sheet } = kit;
  const surface = `${classPrefix}-surface`;
  return {
    Composer,
    Menu,
    Sheet,
    Button: (props) =>
      button(
        {
          "data-adapttable-part": props.part,
          "aria-label": props.label,
          "aria-expanded": props.expanded,
          style: assistantButtonStyle(props.part),
          title: props.tooltip,
          class: props.className,
          disabled: props.disabled,
          onClick: props.onClick,
        },
        [
          props.icon,
          props.iconOnly && props.icon ? null : (props.children ?? props.label),
        ]
      ),
    Badge: (props) =>
      h(
        "span",
        {
          "data-adapttable-part": props.part,
          "data-tone": props.tone,
          class: [`${classPrefix}-assistant-badge`, props.className],
        },
        props.label
      ),
    Panel: (props) =>
      h(
        "section",
        {
          "data-adapttable-part": props.part,
          "aria-label": props.label,
          class: [surface, `${classPrefix}-assistant-panel`, props.className],
        },
        [props.children]
      ),
    Window: (props) =>
      h(
        "section",
        {
          "data-adapttable-part": props.part,
          "aria-label": props.label,
          class: [surface, `${classPrefix}-assistant-window`, props.className],
          style: props.style,
        },
        [props.children]
      ),
    LanguageChip: (props) =>
      select({
        attrs: {
          "data-adapttable-part": props.part,
          "aria-label": props.label,
          class: props.className,
          disabled: props.disabled,
        },
        value: props.value,
        options: props.options,
        onChange: props.onChange,
      }),
  };
}

/**
 * The approval review's controls over the assistant's own button.
 *
 * @param button - The assistant's button.
 * @param listClass - The class of the list that holds the approvals.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function approvalKitControls(
  button: TableAssistantSlots["Button"],
  listClass: string
): ApprovalReviewSlots {
  return {
    Approve: button,
    Reject: button,
    Action: button,
    List: (props) =>
      h(
        "ul",
        {
          "data-adapttable-part": props.part,
          "aria-label": props.label,
          class: [listClass, props.className],
        },
        [props.children]
      ),
  };
}

/**
 * Hands the composer's text on, and keeps the field at the value the table
 * holds when the change is turned down.
 *
 * @param props - The composer's props.
 *
 * @public
 */
export function composerInput(
  props: Pick<TableAssistantComposerProps, "value" | "onChange">
): (event: Event) => void {
  return (event) => {
    const target = event.currentTarget;
    if (target instanceof HTMLTextAreaElement) {
      props.onChange(target.value);
      target.value = props.value;
    }
  };
}
