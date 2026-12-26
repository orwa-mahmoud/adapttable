/** The session of a kit's row move menu, apart from how the kit draws it. */
import type { RowMoveMenuSlotProps } from "@adapttable/core/binding";
import { type Component, h, shallowRef, type VNodeChild, watch } from "vue";

import { returnMenuFocus } from "../controls/menuFocus";
import { useScopeActivity } from "../store";

/** One draw of a row's move menu. @public */
export interface RowMoveTicket {
  /** False while the table is put away. */
  readonly live: boolean;
  readonly items: RowMoveMenuSlotProps["items"];
  /** The move that waits for the reader's word, when one does. */
  readonly confirmation: RowMoveMenuSlotProps["confirmation"];
  /** Whether what this draw handed out still speaks for the row. */
  readonly isCurrent: () => boolean;
  /** Answers the confirmation this draw showed, and no later one. */
  readonly finish: (kind: "onConfirm" | "onCancel") => void;
}

/**
 * Ties a kit's move menu to the table's present session, so a late choice or
 * answer from a cached table moves nothing.
 *
 * @param props - What the binding hands the kit's move menu.
 * @returns Begins one draw.
 *
 * @public
 */
export function useRowMoveSession(
  props: RowMoveMenuSlotProps
): () => RowMoveTicket {
  const active = useScopeActivity();
  let lifetime = 0;
  watch(active, () => lifetime++, { flush: "sync" });
  return () => {
    const live = active.value;
    const ticket = lifetime;
    const { items, confirmation } = props;
    const isCurrent = (): boolean =>
      live && active.value && ticket === lifetime;
    return {
      live,
      items,
      confirmation,
      isCurrent,
      finish: (kind) => {
        const now = props.confirmation;
        if (
          isCurrent() &&
          confirmation &&
          now?.onConfirm === confirmation.onConfirm &&
          now.onCancel === confirmation.onCancel
        )
          confirmation[kind]();
      },
    };
  };
}

/** The components of a library that opens its menu and dialog by model. @public */
export interface RowMoveParts {
  /** Holds the menu's `open` model. */
  readonly menu: Component;
  /** Holds the confirmation's `open` model. */
  readonly dialog: Component;
}

/** One draw of a move menu framed by {@link useRowMoveFrame}. @public */
export interface RowMoveFrameDraw extends Omit<RowMoveTicket, "live"> {
  /** Chooses one destination. */
  readonly select: (item: RowMoveMenuSlotProps["items"][number]) => void;
  /** Keeps focus off the trigger while a confirmation follows the menu. */
  readonly onMenuClosed: (event: Event) => void;
  /** Hands focus back to the trigger once the confirmation is gone. */
  readonly onDialogClosed: (event: Event) => void;
}

/** What {@link useRowMoveFrame} hands a kit. @public */
export interface RowMoveFrame {
  /** The ref of the control that opens the menu. */
  readonly setTrigger: (element: unknown) => void;
  /** Draws the menu and its confirmation around the kit's own content. */
  readonly draw: (
    content: (draw: RowMoveFrameDraw) => {
      readonly menu: () => VNodeChild;
      readonly dialog: () => VNodeChild;
    }
  ) => VNodeChild;
}

/**
 * Holds a move menu and its confirmation open and closed for a library that
 * leaves both to the caller.
 *
 * @param parts - The library's own components.
 * @param props - What the binding hands the kit's move menu.
 * @returns The trigger's ref and the draw.
 *
 * @public
 */
export function useRowMoveFrame(
  parts: RowMoveParts,
  props: RowMoveMenuSlotProps
): RowMoveFrame {
  const active = useScopeActivity();
  const begin = useRowMoveSession(props);
  const open = shallowRef(false);
  let trigger: HTMLElement | null = null;
  watch(
    active,
    (live) => {
      if (!live) open.value = false;
    },
    { flush: "sync" }
  );
  // The confirmation is drawn from the first move that asks on, and stays: it
  // returns focus as it closes. A row nobody moved holds no dialog.
  let asked = false;
  return {
    setTrigger: (element) => {
      trigger = element instanceof HTMLElement ? element : null;
    },
    draw: (content) => {
      asked ||= props.confirmation !== undefined;
      const { live, ...ticket } = begin();
      const { isCurrent, confirmation } = ticket;
      const { menu, dialog } = content({
        ...ticket,
        select: (item) => {
          if (isCurrent() && props.items.includes(item) && !item.disabled)
            item.onSelect();
        },
        onMenuClosed: (event) => {
          if (!isCurrent() || props.confirmation) event.preventDefault();
          else returnMenuFocus(event, trigger);
        },
        onDialogClosed: (event) => {
          if (!isCurrent() || props.confirmation) event.preventDefault();
          else returnMenuFocus(event, trigger);
        },
      });
      return h("span", { "data-adapttable-part": "row-move-menu" }, [
        h(
          parts.menu,
          {
            open: live && open.value,
            "onUpdate:open": (value: boolean) => {
              if (isCurrent()) open.value = value;
            },
          },
          { default: menu }
        ),
        asked
          ? h(
              parts.dialog,
              {
                open: live && confirmation !== undefined,
                "onUpdate:open": (value: boolean) => {
                  if (!value) ticket.finish("onCancel");
                },
              },
              { default: dialog }
            )
          : null,
      ]);
    },
  };
}
