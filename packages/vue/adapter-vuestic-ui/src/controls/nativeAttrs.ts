import { eventHandlers } from "@adapttable/vue/adapter";
import { onBeforeUnmount, onMounted, onUpdated } from "vue";

import { LISTENER } from "./handlers";

type AttrBag = Readonly<Record<string, unknown>>;

/** HTML attributes whose presence is their value, as Vue renders them. */
const BOOLEAN_ATTRIBUTES: ReadonlySet<string> = new Set([
  "autofocus",
  "checked",
  "disabled",
  "formnovalidate",
  "hidden",
  "inert",
  "multiple",
  "novalidate",
  "open",
  "readonly",
  "required",
  "selected",
]);

/** An attribute's text as Vue writes it, or `null` to leave it off. */
function attributeText(name: string, value: unknown): string | null {
  if (value == null) return null;
  if (BOOLEAN_ATTRIBUTES.has(name)) return value === false ? null : "";
  if (typeof value === "boolean") return String(value);
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return JSON.stringify(value);
}

/** `onKeydownCapture` → the DOM event name and whether it listens in capture. */
function listenerTarget(name: string): {
  readonly type: string;
  readonly capture: boolean;
} {
  const capture = name.endsWith("Capture");
  const bare = capture ? name.slice(2, -"Capture".length) : name.slice(2);
  return { type: bare.toLowerCase(), capture };
}

/**
 * Vuestic UI's form controls keep fall-through attributes on their wrapper, or
 * drop them, so a name, a description, a part or a listener meant for the
 * native control never reaches it. This hook gives the element `target`
 * returns the attributes and listeners `bag` holds, after every render, and
 * takes back the ones a later render no longer has.
 */
export function useNativeAttrs(
  target: () => Element | null,
  bag: () => AttrBag
): () => void {
  let owner: Element | null = null;
  const attributes = new Map<string, string>();
  const listeners = new Map<string, EventListener>();
  let current: AttrBag = {};

  const release = () => {
    if (!owner) return;
    for (const name of attributes.keys()) owner.removeAttribute(name);
    for (const [name, listener] of listeners) {
      const { type, capture } = listenerTarget(name);
      owner.removeEventListener(type, listener, capture);
    }
    attributes.clear();
    listeners.clear();
    owner = null;
  };
  /** Adds one stable listener per event, reading the latest render's handlers, and drops the ones gone. */
  const syncListeners = (element: Element) => {
    for (const name of Object.keys(current)) {
      if (!LISTENER.test(name) || listeners.has(name)) continue;
      const listener: EventListener = (event) => {
        for (const handler of eventHandlers<Event>(current[name]))
          handler(event);
      };
      const { type, capture } = listenerTarget(name);
      element.addEventListener(type, listener, capture);
      listeners.set(name, listener);
    }
    for (const [name, listener] of listeners)
      if (!(name in current)) {
        const { type, capture } = listenerTarget(name);
        element.removeEventListener(type, listener, capture);
        listeners.delete(name);
      }
  };
  /** Writes the attributes the bag holds and takes back the ones gone. */
  const syncAttributes = (element: Element) => {
    const wanted = new Map<string, string>();
    for (const [name, value] of Object.entries(current)) {
      if (LISTENER.test(name)) continue;
      const text = attributeText(name, value);
      if (text !== null) wanted.set(name, text);
    }
    for (const name of attributes.keys())
      if (!wanted.has(name)) {
        element.removeAttribute(name);
        attributes.delete(name);
      }
    for (const [name, text] of wanted) {
      if (element.getAttribute(name) !== text) element.setAttribute(name, text);
      attributes.set(name, text);
    }
  };
  const apply = () => {
    const element = target();
    if (element !== owner) {
      release();
      owner = element;
    }
    if (!owner) return;
    current = bag();
    syncListeners(owner);
    syncAttributes(owner);
  };
  onMounted(apply);
  onUpdated(apply);
  onBeforeUnmount(release);
  return apply;
}

/** Split a fall-through bag into what styles the host and what names the control. */
export function splitHostAttrs(attrs: AttrBag): {
  readonly host: AttrBag;
  readonly control: AttrBag;
} {
  const host: Record<string, unknown> = {};
  const control: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(attrs))
    if (name === "class" || name === "style") host[name] = value;
    else control[name] = value;
  return { host, control };
}
