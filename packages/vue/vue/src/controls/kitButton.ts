/** A library's button over one plain set of attributes. */
import {
  type ComponentPublicInstance,
  defineComponent,
  h,
  mergeProps,
  type ShallowRef,
  type VNode,
  type VNodeChild,
} from "vue";

import type { Attrs } from "../attrs";
import { useControlRoot } from "./controlRoot";

/**
 * The key among a control's attributes, where they carry one Vue can use.
 *
 * @param attrs - The attributes a control was given.
 * @returns The key.
 *
 * @public
 */
export function attrsKey(attrs: Attrs): PropertyKey | undefined {
  const { key } = attrs;
  return typeof key === "string" ||
    typeof key === "number" ||
    typeof key === "symbol"
    ? key
    : undefined;
}

/** What a kit draws its library's button from. @public */
export interface KitButtonDraw {
  /** The attributes the button was given, with the kit's own marks. */
  readonly attrs: Attrs;
  /** Those that belong on the library's button. */
  readonly nativeAttrs: Record<string, unknown>;
  readonly type: "submit" | "reset" | "button";
  /** The ref the library's button takes. */
  readonly control: ShallowRef<ComponentPublicInstance | undefined>;
  readonly content: () => VNodeChild;
}

/** The marks a kit reads from a button's attributes and never passes on. */
const MARKS: ReadonlySet<string> = new Set(["ref", "type", "text", "tone"]);

/**
 * Build a kit's button from its library's: one setup scope owns the native
 * element's ref.
 *
 * @param name - The component's name.
 * @param draw - Draws the library's button.
 * @returns Draws a button from its attributes and content.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createKitButton(
  name: string,
  draw: (props: KitButtonDraw) => VNode
): (attrs: Attrs, content: VNodeChild) => VNode {
  const KitButton = defineComponent(
    (
      props: { readonly attrs: Attrs; readonly content: VNodeChild },
      { attrs }
    ) => {
      const control = useControlRoot(
        () => props.attrs,
        (target) => target instanceof HTMLButtonElement
      );
      return () => {
        const incoming = mergeProps(props.attrs, attrs);
        const { type } = incoming;
        return draw({
          attrs: incoming,
          nativeAttrs: Object.fromEntries(
            Object.entries(incoming).filter(([key]) => !MARKS.has(key))
          ),
          type: type === "submit" || type === "reset" ? type : "button",
          control,
          content: () => props.content,
        });
      };
    },
    { name, props: ["attrs", "content"], inheritAttrs: false }
  );
  return (attrs, content) =>
    h(KitButton, { key: attrsKey(attrs), attrs, content });
}
