import type { Attrs, ElementRef } from "@adapttable/vue";
import {
  mergeVueAttrs,
  useElementRef,
  useInheritedDirection,
} from "@adapttable/vue/adapter";
import { NSelect, type SelectInst } from "naive-ui";
import {
  type ComponentPublicInstance,
  defineComponent,
  h,
  shallowRef,
  useAttrs,
  useId,
  type VNode,
} from "vue";

import { eventHandler, withoutAttributes } from "./attributes";
import { htmlRoot } from "./elementTarget";
import { useNaiveOverlayContainer } from "./overlayContainer";

export interface NaiveSelectControl {
  readonly attrs: Attrs;
  readonly value: string;
  readonly optionPart?: string;
  readonly virtualScroll?: boolean;
  /** Mount the list with the table's overlays instead of beside its field. */
  readonly teleported?: boolean;
  readonly options: readonly {
    readonly value: string;
    readonly label: string;
    readonly disabled?: boolean;
    readonly title?: string;
  }[];
  readonly onChange: (value: string) => void;
}

function textAttribute(attrs: Attrs, name: string): string | undefined {
  const value = attrs[name];
  return typeof value === "string" ? value : undefined;
}

/**
 * The value NSelect shows. It draws any string it holds, an empty one too, so
 * nothing chosen has to be `null` for the placeholder to show.
 */
function chosenValue({ options, value }: NaiveSelectControl): string | null {
  if (value !== "" || options.some((option) => option.value === ""))
    return value;
  return null;
}

const NaiveSelectControl = defineComponent(
  (props: { readonly control: NaiveSelectControl }) => {
    const inherited = useAttrs();
    const show = shallowRef(false);
    const container = useNaiveOverlayContainer();
    const select = shallowRef<(ComponentPublicInstance & SelectInst) | null>(
      null
    );
    // A list away from its field stands in the page's direction, not in the
    // table's.
    const [direction, readDirection] = useInheritedDirection(
      () => (select.value ? htmlRoot(select.value) : null),
      () => undefined
    );
    useElementRef(
      () => {
        // SelectInst has no native target ref; inputProps.ref is replaced by the kit.
        // Vue's public host and our public inputProps role locate the actual input.
        const host = select.value ? htmlRoot(select.value) : null;
        return (
          host?.querySelector<HTMLInputElement>('input[role="combobox"]') ??
          null
        );
      },
      () =>
        typeof props.control.attrs.ref === "function"
          ? (props.control.attrs.ref as ElementRef)
          : undefined
    );
    const listId = `adapttable-naive-options-${useId()}`;
    let dismissingOwnMenu = false;
    return () => {
      const control = props.control;
      const { id, onKeydown, onKeydownCapture, ...nativeAttrs } = mergeVueAttrs(
        control.attrs,
        inherited
      );
      const attrs = withoutAttributes(nativeAttrs, [
        "ref",
        "onChange",
        "onInput",
      ]);
      const keydown = eventHandler<KeyboardEvent>(onKeydown);
      const keydownCapture = eventHandler<KeyboardEvent>(onKeydownCapture);
      return h(NSelect, {
        ...attrs,
        size: "small",
        filterable: true,
        virtualScroll: control.virtualScroll,
        // Named, as Naive UI would else mount it in the popover around the
        // field, whose scroll box cuts it off.
        to: control.teleported ? (container() ?? "body") : false,
        show: show.value,
        value: chosenValue(control),
        options: [...control.options],
        inputProps: {
          id: typeof id === "string" ? id : undefined,
          role: "combobox",
          "aria-autocomplete": "list",
          "aria-expanded": show.value,
          "aria-controls": listId,
          "aria-label": textAttribute(attrs, "aria-label"),
          "aria-labelledby": textAttribute(attrs, "aria-labelledby"),
          "aria-describedby": textAttribute(attrs, "aria-describedby"),
          name: textAttribute(attrs, "name"),
        },
        menuProps: {
          id: listId,
          role: "listbox",
          dir: control.teleported ? direction.value : undefined,
          "aria-label": textAttribute(attrs, "aria-label"),
        },
        nodeProps: (option) => ({
          "data-adapttable-part": control.optionPart,
          title: typeof option.title === "string" ? option.title : undefined,
          "aria-disabled": option.disabled === true,
          role: "option",
          "aria-selected": option.value === control.value,
        }),
        "onUpdate:value": (value: string) => control.onChange(value),
        "onUpdate:show": (value: boolean) => {
          if (value) readDirection();
          show.value = value;
        },
        onKeydownCapture: (event: KeyboardEvent) => {
          dismissingOwnMenu = event.key === "Escape" && show.value;
          keydownCapture?.(event);
        },
        onKeydown: (event: KeyboardEvent) => {
          keydown?.(event);
          if (dismissingOwnMenu) {
            event.stopPropagation();
            // Naive restores its selection label; our canonical control is the input.
            select.value?.focusInput();
          }
          dismissingOwnMenu = false;
        },
        ref: select,
      });
    };
  },
  {
    name: "NaiveSelectControl",
    inheritAttrs: false,
    props: ["control"],
  }
);

/** Compound host hooks and native input semantics use public Naive pass-throughs. */
export function naiveSelect(control: NaiveSelectControl): VNode {
  return h(NaiveSelectControl, { control });
}
