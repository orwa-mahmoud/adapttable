import type { Attrs } from "@adapttable/vue";
import {
  eventHandlers,
  isDangerColor,
  isElementRef,
  useElementRef,
} from "@adapttable/vue/adapter";
import {
  type ComponentPublicInstance,
  defineComponent,
  h,
  mergeProps,
  onBeforeUnmount,
  type PropType,
  shallowRef,
  type VNode,
  type VNodeChild,
} from "vue";
import { VaButton } from "vuestic-ui";

import { LISTENER } from "./handlers";

/** The header's own buttons: they read as the header, not as actions on it. */
const HEADER_PARTS: ReadonlySet<unknown> = new Set([
  "sort-button",
  "filter-header-trigger",
  "resize-handle",
]);

/**
 * Vuestic UI's button preset: its filled default for the primary tone and the
 * current page,
 * `secondary` (no fill) when quiet or part of a column header, and the tinted
 * `primary` otherwise.
 */
function buttonPreset(attrs: Attrs): "primary" | "secondary" | undefined {
  if (attrs.tone === "primary" || attrs["aria-current"] === "page") {
    return undefined;
  }
  return attrs.text === true || HEADER_PARTS.has(attrs["data-adapttable-part"])
    ? "secondary"
    : "primary";
}

const VuesticButton = defineComponent(
  (
    props: {
      readonly attrs: Attrs;
      readonly content: VNodeChild;
    },
    { attrs }
  ) => {
    const control = shallowRef<ComponentPublicInstance>();
    // Vuestic UI puts listeners on the native button itself, where they would
    // still run for a button that has left the page; an unmounted button's
    // listeners are retired, as Vue retires an unmounted component's events.
    let retired = false;
    onBeforeUnmount(() => {
      retired = true;
    });
    const live =
      (handlers: unknown) =>
      (event: Event): void => {
        if (retired) return;
        for (const handler of eventHandlers<Event>(handlers)) handler(event);
      };
    useElementRef(
      () => {
        const target: unknown = control.value?.$el;
        if (target == null) return null;
        return target instanceof HTMLButtonElement ? target : null;
      },
      () => (isElementRef(props.attrs.ref) ? props.attrs.ref : undefined)
    );
    return () => {
      const incoming = mergeProps(props.attrs, attrs);
      const nativeAttrs = Object.fromEntries(
        Object.entries(incoming)
          .filter(
            ([name]) =>
              name !== "ref" &&
              name !== "type" &&
              name !== "text" &&
              name !== "tone"
          )
          .map(([name, value]) => [
            name,
            LISTENER.test(name) ? live(value) : value,
          ])
      );
      const type = incoming.type;
      return h(
        VaButton,
        {
          ...nativeAttrs,
          type: type === "submit" || type === "reset" ? type : "button",
          preset: buttonPreset(incoming),
          ...(isDangerColor(String(incoming["data-color"]))
            ? { color: "danger" }
            : undefined),
          ...(HEADER_PARTS.has(incoming["data-adapttable-part"])
            ? { textColor: "textPrimary" }
            : undefined),
          ref: control,
        },
        { default: () => props.content }
      );
    };
  },
  {
    name: "VuesticButton",
    props: {
      attrs: { type: Object as PropType<Attrs> },
      content: {
        type: [String, Number, Boolean, Array, Object] as PropType<VNodeChild>,
        default: undefined,
      },
    },
    inheritAttrs: false,
  }
);

/**
 * Vuestic UI's button renders a native `button`; one setup scope owns its DOM ref.
 */
export function vuesticButton(attrs: Attrs, content: VNodeChild): VNode {
  const key = attrs.key;
  return h(VuesticButton, {
    key:
      typeof key === "string" ||
      typeof key === "number" ||
      typeof key === "symbol"
        ? key
        : undefined,
    attrs,
    content,
  });
}
