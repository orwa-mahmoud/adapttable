/** The open session of a kit's context menu, apart from how the kit draws it. */
import type { Direction } from "@adapttable/core";
import type { ContextMenuSurfaceProps } from "@adapttable/core/binding";
import {
  type Component,
  h,
  onScopeDispose,
  type ShallowRef,
  shallowRef,
  Teleport,
  type VNodeChild,
  watch,
} from "vue";

import { useScopeActivity } from "../store";

/** One draw of an open context menu. @public */
export interface ContextMenuTicket {
  /** Where the menu was opened. */
  readonly at: ContextMenuSurfaceProps<VNodeChild>["at"];
  /** Whether what this draw handed out still speaks for the open menu. */
  readonly isCurrent: () => boolean;
  /** Asks the table to close the menu. */
  readonly close: () => void;
}

/** What {@link useContextMenuSession} hands a kit. @public */
export interface ContextMenuSession {
  /** Whether the library's menu is shown. */
  readonly open: ShallowRef<boolean>;
  /** Whether the menu drawn last is still the open one. */
  readonly isLatest: () => boolean;
  /** Begins one draw; `null` while the table is put away. */
  readonly draw: () => ContextMenuTicket | null;
}

/**
 * Ties a library's menu to the table's own open session, so a late close from
 * an earlier position or a cached table never closes the menu open now.
 *
 * @param props - What the binding hands the kit's context menu surface.
 * @returns The session.
 *
 * @public
 */
export function useContextMenuSession(
  props: Pick<ContextMenuSurfaceProps<VNodeChild>, "at" | "onClose">
): ContextMenuSession {
  const active = useScopeActivity();
  const open = shallowRef(true);
  let live = true;
  let generation = 0;
  let latest = (): boolean => false;
  onScopeDispose(() => {
    live = false;
  });
  watch(
    [active, () => props.at],
    () => {
      generation++;
      open.value = true;
    },
    { flush: "sync", immediate: true }
  );
  return {
    open,
    isLatest: () => latest(),
    draw: () => {
      if (!active.value) return null;
      const { at, onClose } = props;
      const ticket = generation;
      const isCurrent = (): boolean =>
        live &&
        active.value &&
        ticket === generation &&
        props.at === at &&
        props.onClose === onClose;
      latest = isCurrent;
      return {
        at,
        isCurrent,
        close: () => {
          if (!isCurrent()) return;
          onClose();
          // A rejected controlled close keeps the same session open.
          open.value = true;
        },
      };
    },
  };
}

/** The components of a library whose menu opens around a trigger. @public */
export interface ContextMenuParts {
  /** Holds the menu's `open` model. */
  readonly root: Component;
  /** The element the library places its menu against. */
  readonly trigger: Component;
  /** Mounts the menu where its `to` says. */
  readonly portal: Component;
}

/**
 * Draws a library's context menu against the anchor the table placed at the
 * pointer. The library positions the menu; the table decides when it closes.
 *
 * @param parts - The library's own components.
 * @param props - What the binding hands the kit's context menu surface.
 * @param content - Draws the menu's list.
 * @returns The surface's render function.
 *
 * @public
 */
export function useContextMenuFrame(
  parts: ContextMenuParts,
  props: ContextMenuSurfaceProps<VNodeChild> & { readonly dir?: Direction },
  content: () => VNodeChild
): () => VNodeChild {
  const active = useScopeActivity();
  const trigger = () =>
    h(parts.trigger, {
      as: "span",
      "aria-hidden": true,
      tabindex: -1,
      style: {
        position: "absolute",
        inset: 0,
        width: 0,
        height: 0,
        pointerEvents: "none",
      },
    });
  return () => {
    const anchor = props.anchorRef.current;
    if (!active.value || !anchor) return null;
    const { at } = props;
    return h(
      parts.root,
      {
        open: true,
        modal: false,
        dir: props.dir,
        "onUpdate:open": (open: boolean) => {
          if (!open && active.value && props.at === at) props.onClose();
        },
      },
      {
        default: () => [
          h(Teleport, { to: anchor }, [trigger()]),
          h(
            parts.portal,
            { to: props.container ?? "body" },
            { default: content }
          ),
        ],
      }
    );
  };
}
