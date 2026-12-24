import { isComposingKey, scheduleTick } from "@adapttable/vue/adapter";
import {
  type ComponentPublicInstance,
  onMounted,
  onUpdated,
  type Ref,
  shallowRef,
} from "vue";

import { popupContainer } from "./popupContainer";

const OPEN_KEYS = new Set(["Enter", " ", "ArrowDown", "ArrowUp"]);

/**
 * What Vuestic UI's select leaves open for a keyboard and a screen reader, and
 * the table closes:
 *
 * - The combobox itself takes focus. The kit's only tab stop is its toggle
 *   icon, which a screen reader announces by the icon's glyph name.
 * - Enter, Space and the arrow keys open the list. On the kit's icon, Enter
 *   toggles twice and the arrows do nothing.
 * - An Escape that closes the list stops there, so an enclosing popover,
 *   dialog or menu stays open.
 * - The list mounts beside its combobox unless the caller portals it, so a
 *   click in the list is never a click outside the surface that owns it.
 * - The list holds focus while it is open. When it closes with focus left
 *   nowhere, the combobox takes it back, so what surrounds the select sees
 *   focus leave from there.
 */
export function useSelectControl(options: {
  readonly disabled: () => boolean;
  readonly teleported: () => boolean;
  readonly appendTo: () => HTMLElement | string | undefined;
  readonly onVisibleChange: (open: boolean) => void;
  /** Called with the open list's dropdown, to name its parts. */
  readonly onListOpen?: (content: HTMLElement) => void;
}): {
  readonly setControl: (instance: unknown) => void;
  readonly open: Ref<boolean>;
  readonly target: Ref<HTMLElement | string | undefined>;
  readonly visibleChange: (next: boolean) => void;
  /** Opens the list from its keys, and closes an open list on Escape. */
  readonly keydown: (event: KeyboardEvent) => void;
  readonly focus: () => void;
  readonly blur: () => void;
} {
  const control = shallowRef<ComponentPublicInstance>();
  const open = shallowRef(false);
  const target = shallowRef<HTMLElement | string>();

  /** The select renders a fragment, so its combobox follows the start anchor. */
  const combobox = (): HTMLElement | null => {
    const first: unknown = control.value?.$el;
    if (first instanceof HTMLElement) return first;
    if (!(first instanceof Node)) return null;
    const element = first.nextSibling;
    return element instanceof HTMLElement ? element : null;
  };
  const prepare = () => {
    const root = combobox();
    if (!root) return;
    const tabindex = options.disabled() ? "-1" : "0";
    if (root.getAttribute("tabindex") !== tabindex)
      root.setAttribute("tabindex", tabindex);
    const icon = root.querySelector(".va-select__toggle-icon");
    if (icon) {
      icon.setAttribute("tabindex", "-1");
      icon.setAttribute("aria-hidden", "true");
    }
    target.value = popupContainer(
      options.teleported(),
      options.appendTo()
    )(root);
  };
  onMounted(prepare);
  onUpdated(prepare);

  const ownEscape = (event: Event) => {
    if (event instanceof KeyboardEvent && event.key === "Escape")
      event.stopPropagation();
  };
  const visibleChange = (next: boolean) => {
    if (open.value === next) return;
    open.value = next;
    options.onVisibleChange(next);
    if (!next) {
      scheduleTick(() => {
        const root = combobox();
        const focused = root?.ownerDocument.activeElement;
        if (root && (!focused || focused === root.ownerDocument.body))
          root.focus();
      });
      return;
    }
    scheduleTick(() => {
      const id = combobox()?.getAttribute("aria-controls");
      const list = id ? document.getElementById(id) : null;
      const content = list?.closest<HTMLElement>(
        ".va-dropdown__content-wrapper"
      );
      if (!content) return;
      // The kit's own Escape listener sits on the same wrapper and was added
      // first, so the list has already closed when the event stops here.
      content.addEventListener("keydown", ownEscape);
      // A list away from its field stands in the page's direction, not in the
      // table's.
      const field = combobox();
      if (options.teleported() && field)
        content.style.direction = getComputedStyle(field).direction;
      options.onListOpen?.(content);
    });
  };
  return {
    setControl(instance) {
      control.value =
        instance !== null && typeof instance === "object" && "$el" in instance
          ? (instance as ComponentPublicInstance)
          : undefined;
    },
    open,
    target,
    visibleChange,
    keydown(event) {
      // Escape on the combobox closes its open list first and goes no further,
      // so the surface around it stays open.
      if (event.key === "Escape" && open.value && !isComposingKey(event)) {
        event.stopPropagation();
        visibleChange(false);
        return;
      }
      if (
        open.value ||
        options.disabled() ||
        !OPEN_KEYS.has(event.key) ||
        event.defaultPrevented ||
        isComposingKey(event) ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return;
      // Caught before the kit sees it, so its icon and its anchor do not both
      // toggle the list for the same key.
      event.preventDefault();
      event.stopPropagation();
      visibleChange(true);
    },
    // A parent ref resolves before this template ref does, so a focus requested
    // while the select mounts waits a tick for it.
    focus() {
      // A parent can ask for focus while the select is still mounting: before
      // its combobox is focusable, or in the document. It is prepared first,
      // and focused once it is in the document.
      prepare();
      const root = combobox();
      if (root?.isConnected) root.focus();
      else
        scheduleTick(() => {
          prepare();
          combobox()?.focus();
        });
    },
    blur() {
      combobox()?.blur();
    },
  };
}
