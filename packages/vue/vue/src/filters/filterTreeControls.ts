/** The filter tree's controls, apart from a kit's label, field and button. */
import type { FilterTreeSlots } from "@adapttable/core/binding";
import { type Component, h, type VNodeChild } from "vue";

type Attrs = Readonly<Record<string, unknown>>;

/** The parts a kit's filter tree is made of. @public */
export interface FilterTreeKit extends Pick<
  FilterTreeSlots<VNodeChild>,
  "Disclosure"
> {
  /** Names the field inside it. */
  readonly label: Component;
  /** Draws the kit's button. */
  readonly button: (attrs: Attrs, label: string) => VNodeChild;
  /** Draws the kit's input. */
  readonly input: (control: {
    readonly attrs: Attrs;
    readonly value: string;
    readonly onChange: (value: string) => void;
    readonly type: "text" | "number" | "date";
  }) => VNodeChild;
  /** Draws the kit's select. */
  readonly select: (control: {
    readonly attrs: Attrs;
    readonly value: string;
    readonly onChange: (value: string) => void;
    readonly options: Parameters<FilterTreeSlots["Select"]>[0]["options"];
  }) => VNodeChild;
}

/**
 * The filter tree's controls over a kit's own label, input, select, button and
 * disclosure.
 *
 * @param kit - The kit's parts.
 *
 * @public
 */
export function filterTreeControls(
  kit: FilterTreeKit
): FilterTreeSlots<VNodeChild> {
  const field = (
    control: {
      readonly label: string;
      readonly className?: string;
      readonly fieldClassName?: string;
      readonly labelClassName?: string;
    },
    part: string,
    draw: (attrs: Attrs) => VNodeChild
  ) =>
    h(
      kit.label,
      { class: control.fieldClassName, "data-adapttable-part": "filter-field" },
      {
        default: () => [
          h(
            "span",
            {
              class: control.labelClassName,
              "data-adapttable-part": "filter-label",
            },
            control.label
          ),
          draw({
            "aria-label": control.label,
            class: control.className,
            "data-adapttable-part": part,
          }),
        ],
      }
    );
  return {
    Select: (control) =>
      field(control, control.part, (attrs) =>
        kit.select({ ...control, attrs })
      ),
    Input: (control) =>
      field(control, "filter-input", (attrs) =>
        kit.input({ ...control, attrs })
      ),
    Button: (control) =>
      kit.button(
        {
          class: control.className,
          "data-adapttable-part": control.part,
          onClick: control.onClick,
        },
        control.label
      ),
    Disclosure: kit.Disclosure,
  };
}

/** The components of a library's collapsible section. @public */
export interface CollapsibleParts {
  /** Holds the section's `open` model. */
  readonly root: Component;
  /** Opens and closes it. */
  readonly trigger: Component;
  /** Holds what it reveals. */
  readonly content: Component;
}

/**
 * Draws the filter tree's Advanced section with a library's collapsible.
 *
 * @param parts - The library's own components.
 * @param triggerClass - The kit's button class.
 *
 * @public
 */
export function filterTreeDisclosure(
  parts: CollapsibleParts,
  triggerClass: string
): FilterTreeSlots<VNodeChild>["Disclosure"] {
  return (control) =>
    h(
      parts.root,
      {
        open: control.expanded,
        "onUpdate:open": control.onExpandedChange,
        "data-adapttable-part": "filter-tree",
        class: control.className,
      },
      {
        default: () => [
          h(
            parts.trigger,
            {
              "data-adapttable-part": "filter-tree-summary",
              class: [triggerClass, control.summaryClassName],
            },
            { default: () => control.label }
          ),
          h(parts.content, null, { default: () => control.children }),
        ],
      }
    );
}
