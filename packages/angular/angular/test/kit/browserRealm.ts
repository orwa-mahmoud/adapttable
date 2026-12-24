/**
 * One process that renders as the server and hydrates as the browser. The two
 * have separate globals in an app; a hydration test runs both in one.
 */

/** DOM constructor families installed by Angular's Domino server adapter. */
const SERVER_DOM_TYPES = new Set([
  "CSSStyleDeclaration",
  "CharacterData",
  "Comment",
  "DOMImplementation",
  "DOMTokenList",
  "Document",
  "DocumentFragment",
  "DocumentType",
  "Element",
  "NamedNodeMap",
  "Node",
  "NodeList",
  "NodeFilter",
  "ProcessingInstruction",
  "Text",
  "Window",
  "Event",
  "UIEvent",
  "MouseEvent",
  "CustomEvent",
  "KeyboardEvent",
]);

/** The window jsdom runs the page's scripts in; Vitest's `window` is the test's. */
export function jsdomWindow(): Window & typeof globalThis {
  const dom: unknown = Reflect.get(globalThis, "jsdom");
  const browser: unknown =
    typeof dom === "object" && dom !== null
      ? Reflect.get(dom, "window")
      : undefined;
  if (typeof browser !== "object" || browser === null)
    throw new Error("A hydration test runs in Vitest's jsdom environment.");
  return browser as Window & typeof globalThis;
}

/**
 * Render as the server, then put the browser's DOM constructors back:
 * Angular's server adapter assigns its own to the globals, and a library that
 * reads an element's prototype in the browser would find the server's.
 *
 * @param render - The server render.
 * @returns What it answers.
 */
export async function withBrowserTypes<T>(
  render: () => Promise<T>
): Promise<T> {
  const browserTypes = Object.getOwnPropertyNames(jsdomWindow())
    .filter(
      (name) => SERVER_DOM_TYPES.has(name) || /^(HTML|SVG).*Element$/.test(name)
    )
    .flatMap((name) => {
      const descriptor = Object.getOwnPropertyDescriptor(globalThis, name);
      const value: unknown = Reflect.get(globalThis, name);
      return descriptor && typeof value === "function"
        ? [{ name, descriptor, value }]
        : [];
    });
  try {
    return await render();
  } finally {
    for (const { name, descriptor, value } of browserTypes) {
      if (Reflect.get(globalThis, name) === value) continue;
      if ("value" in descriptor) {
        Object.defineProperty(globalThis, name, descriptor);
      } else {
        // Vitest exposes browser constructors through accessor-backed globals.
        Reflect.set(globalThis, name, value);
      }
    }
  }
}
