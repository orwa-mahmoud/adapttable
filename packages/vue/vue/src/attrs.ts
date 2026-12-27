/** Complete semantic attribute forwarding for Vue's actual DOM target. */
import {
  type ComponentPublicInstance,
  computed,
  type ComputedRef,
  mergeProps,
  type VNodeProps,
} from "vue";
export type Attrs = Readonly<Record<string, unknown>>;
export type ElementRef<TElement extends Element = HTMLElement> = (
  element: TElement | null
) => void;
const eventNames: Readonly<Record<string, string>> = {
  onKeyDown: "onKeydown",
  onKeyUp: "onKeyup",
  onKeyPress: "onKeypress",
  onDoubleClick: "onDblclick",
  onPointerDown: "onPointerdown",
  onPointerUp: "onPointerup",
  onPointerMove: "onPointermove",
  onPointerEnter: "onPointerenter",
  onPointerLeave: "onPointerleave",
  onMouseDown: "onMousedown",
  onMouseUp: "onMouseup",
  onMouseMove: "onMousemove",
  onMouseEnter: "onMouseenter",
  onMouseLeave: "onMouseleave",
  onDragStart: "onDragstart",
  onDragEnd: "onDragend",
  onDragOver: "onDragover",
  onDragEnter: "onDragenter",
  onDragLeave: "onDragleave",
  onTouchStart: "onTouchstart",
  onTouchEnd: "onTouchend",
  onFocusCapture: "onFocusCapture",
};
/** Core style numbers use pixels except dimensionless CSS properties. */
const unitlessStyle = new Set([
  "animationIterationCount",
  "aspectRatio",
  "borderImageOutset",
  "borderImageSlice",
  "borderImageWidth",
  "columnCount",
  "columns",
  "fillOpacity",
  "flex",
  "flexGrow",
  "flexShrink",
  "floodOpacity",
  "fontWeight",
  "gridArea",
  "gridColumn",
  "gridColumnEnd",
  "gridColumnStart",
  "gridRow",
  "gridRowEnd",
  "gridRowStart",
  "lineClamp",
  "lineHeight",
  "opacity",
  "order",
  "orphans",
  "scale",
  "stopOpacity",
  "strokeDasharray",
  "strokeDashoffset",
  "strokeMiterlimit",
  "strokeOpacity",
  "strokeWidth",
  "tabSize",
  "widows",
  "zIndex",
  "zoom",
]);
/** A number written to this style key means pixels. */
function takesPixels(key: string, value: unknown): value is number {
  if (typeof value !== "number" || value === 0 || key.startsWith("--"))
    return false;
  const unprefixed = key.replace(
    /^(Webkit|Moz|ms|O)([A-Z])/,
    (_all, _prefix: string, first: string) => first.toLowerCase()
  );
  return !unitlessStyle.has(unprefixed);
}
/**
 * Write the pixel unit a number means. A style with no such number comes back
 * as the same object: this runs for every cell a table draws.
 */
export function toVueStyle(style: unknown): unknown {
  if (Array.isArray(style)) return style.map(toVueStyle);
  if (!style || typeof style !== "object") return style;
  let output: Record<string, unknown> | undefined;
  for (const [key, value] of Object.entries(style)) {
    if (!takesPixels(key, value)) continue;
    output ??= { ...style };
    output[key] = `${String(value)}px`;
  }
  return output ?? style;
}
/** React-style attribute names and their DOM names. */
const attributeAliases: Readonly<Record<string, string>> = {
  className: "class",
  htmlFor: "for",
  tabIndex: "tabindex",
};
/** Neutral onChange means input for text, change for checkboxes and selects. */
export function toVueAttrs(
  attrs: Attrs,
  options: { readonly changeEvent?: "input" | "change" } = {}
): Record<string, unknown> {
  const output: Record<string, unknown> = {};
  const defaultChange =
    attrs.type === "checkbox" || attrs.type === "radio" ? "change" : "input";
  const change = options.changeEvent ?? defaultChange;
  for (const [key, value] of Object.entries(attrs)) {
    let name = attributeAliases[key] ?? eventNames[key] ?? key;
    if (key === "onChange" && change === "input") name = "onInput";
    const converted = name === "style" ? toVueStyle(value) : value;
    if (name in output && name.startsWith("on"))
      output[name] = [output[name], converted];
    else output[name] = converted;
  }
  return output;
}
/** Binding listeners run first; Vue deduplicates the same listener identity. */
export function mergeVueAttrs(
  binding: Attrs,
  host: Attrs
): Record<string, unknown> {
  return mergeProps(toVueAttrs(binding), toVueAttrs(host));
}
/** A component wrapper must explicitly expose its actual semantic target. */
export function elementRef<TElement extends Element>(
  set: ElementRef<TElement>,
  target?: (component: ComponentPublicInstance) => TElement | null
): VNodeProps["ref"] {
  return (value: Element | ComponentPublicInstance | null) => {
    if (value === null) {
      set(null);
      return;
    }
    if ("$" in value) {
      if (!target)
        throw new Error(
          "AdaptTable: a component ref requires an explicit DOM target resolver."
        );
      set(target(value));
    } else set(value as TElement);
  };
}
/** Calls both refs, releasing the previous DOM target before replacement. */
export function composeElementRefs<TElement extends Element>(
  ...refs: readonly ElementRef<TElement>[]
): ElementRef<TElement> {
  let current: TElement | null = null;
  return (element) => {
    if (element === current) return;
    if (current !== null) for (const ref of refs) ref(null);
    current = element;
    if (element !== null) for (const ref of refs) ref(element);
  };
}
/**
 * A computed whose value keeps the previous object while the next one has
 * the same entries. Attributes are rebuilt as new objects on every read, and
 * class names written in a template on every render.
 *
 * @param read - Builds the object from reactive state.
 * @returns The object, replaced when an entry changes.
 *
 * @public
 */
export function keptAttrs<T extends object | undefined>(
  read: () => T
): ComputedRef<T> {
  return computed<T>((previous) => {
    const next = read();
    if (!previous || !next) return next;
    return sameAttrs(
      previous as Readonly<Record<string, unknown>>,
      next as Readonly<Record<string, unknown>>
    )
      ? previous
      : next;
  });
}

/**
 * Whether two attribute objects draw the same: the same keys, each value the
 * same, and a `style` object compared by its entries, since styles are
 * rebuilt as new objects.
 */
export function sameAttrs(
  previous: Readonly<Record<string, unknown>>,
  next: Readonly<Record<string, unknown>>
): boolean {
  const keys = Object.keys(next);
  return (
    keys.length === Object.keys(previous).length &&
    keys.every((key) =>
      key === "style"
        ? sameEntries(previous[key], next[key])
        : Object.is(previous[key], next[key])
    )
  );
}

/**
 * Whether two values of plain data (objects, arrays of them, strings,
 * numbers) hold the same contents, as styles and tree entries do.
 */
export function sameEntries(previous: unknown, next: unknown): boolean {
  if (Object.is(previous, next)) return true;
  if (!isKeyable(previous) || !isKeyable(next)) return false;
  if (Array.isArray(previous) || Array.isArray(next)) {
    return (
      Array.isArray(previous) &&
      Array.isArray(next) &&
      previous.length === next.length &&
      previous.every((item, index) => sameEntries(item, next[index]))
    );
  }
  const before = previous as Record<string, unknown>;
  const after = next as Record<string, unknown>;
  const keys = Object.keys(after);
  return (
    keys.length === Object.keys(before).length &&
    keys.every((key) => sameEntries(before[key], after[key]))
  );
}

/** Whether a value can key a weak map. */
export function isKeyable(value: unknown): value is object {
  return typeof value === "object" && value !== null;
}
