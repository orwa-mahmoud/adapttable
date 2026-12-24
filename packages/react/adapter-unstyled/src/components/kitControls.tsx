/**
 * The unstyled kit's small controls: each one the binding builds from native
 * elements, plus the header filter trigger, the multiple choice and the row
 * move menu, which keep their native disclosure markup.
 */
import { useHeaderFilterOverlay } from "@adapttable/react";
import {
  createAgentApproval,
  createBatchEditBar,
  createColumnGroupToggle,
  createEditableCellSlots,
  createFilterHeaderControl,
  createFilterHeaderRow,
  createFindBar,
  createGroupMoreButton,
  createRowEditActions,
  createRowReorderButtons,
  createRowReorderHandle,
  createTreeCell,
  createTreeToggle,
  type EditableCellSlots,
  type FilterHeaderControlProps,
  type FilterHeaderMultiProps,
  hasActiveHeaderFilter,
  headerFilterLabel,
  isComposingKey,
  mergeRefs,
  restoreFocusSoon,
  type RowMoveMenuSlotProps,
  useLatest,
  useMenuKeyboard,
  useMobileTarget,
} from "@adapttable/react/adapter";
import {
  type ChangeEvent,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import type { DataTableClassNames } from "../types";
import { AutoFilterForm } from "./AutoFilterForm";
import { FiltersIcon, iconForRowEditPart } from "./icons";
import {
  Button,
  Checkbox,
  FindInput,
  GroupToggleButton,
  IconButton,
  iconButtonOf,
  LinkButton,
  REORDER_BUTTON,
  ReorderButton,
  Select,
  SURFACE_BORDER,
  TextInput,
} from "./kitPrimitives";
import { placeOverlayFromTriggerStart } from "./overlayPlacement";
import { useFloatingMenu } from "./useFloatingMenu";

export type {
  AgentApprovalProps,
  BatchEditBarProps,
  ColumnGroupToggleProps,
  FilterHeaderRowProps,
  FindBarProps,
  GroupMoreButtonProps,
  RowEditActionsProps,
  RowReorderButtonsProps,
  RowReorderHandleProps,
  TreeCellProps,
  TreeToggleProps,
} from "@adapttable/react/adapter";
export type { FilterHeaderControlProps };

/** Under its field, at least as wide as it and at most 220 px tall. */
function placeUnderField(
  list: HTMLElement,
  field: HTMLElement,
  dir: "ltr" | "rtl"
): void {
  list.style.minWidth = `${String(field.offsetWidth)}px`;
  placeOverlayFromTriggerStart(list, field, dir, 220);
}

function HeaderMulti({
  label,
  summary,
  options,
  selected,
  className,
  menuClassName,
  onToggle,
}: Readonly<FilterHeaderMultiProps>) {
  const [open, setOpen] = useState(false);
  const { menuRef, listRef } = useFloatingMenu<HTMLFieldSetElement>(
    open,
    placeUnderField
  );
  // On the controls, which hold the focus in here; the disclosure never does.
  const closeOnEscape = (event: ReactKeyboardEvent<HTMLElement>) => {
    const menu = menuRef.current;
    if (event.key !== "Escape" || !menu?.open) return;
    event.preventDefault();
    menu.open = false;
    menu.querySelector("summary")?.focus();
  };
  return (
    <details
      ref={menuRef}
      style={{ position: "relative", width: "100%" }}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary
        aria-label={label}
        data-adapttable-part="filter-header-input"
        onKeyDown={closeOnEscape}
        className={className}
        style={{
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          boxSizing: "border-box",
          width: "100%",
          paddingBlock: 4,
          paddingInline: 8,
          border: "1px solid color-mix(in srgb, CanvasText 24%, Canvas)",
          borderRadius: 6,
          background: "Canvas",
          overflow: "hidden",
          listStyle: "none",
        }}
      >
        <span
          style={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {summary}
        </span>
        <span aria-hidden>▾</span>
      </summary>
      <fieldset
        ref={listRef}
        aria-label={label}
        data-adapttable-part="filter-header-menu"
        className={menuClassName}
        style={{
          position: "fixed",
          overflow: "auto",
          margin: 0,
          padding: 8,
          display: "flex",
          flexDirection: "column",
          gap: 6,
          background: "Canvas",
          color: "CanvasText",
          border: "1px solid color-mix(in srgb, CanvasText 24%, Canvas)",
          borderRadius: 6,
          boxShadow: "0 8px 20px rgb(0 0 0 / 12%)",
        }}
      >
        {options.map((option) => (
          <label
            key={option.value}
            style={{ display: "flex", gap: 8, alignItems: "center" }}
          >
            <input
              type="checkbox"
              checked={selected.includes(option.value)}
              onKeyDown={closeOnEscape}
              onChange={(event: ChangeEvent<HTMLInputElement>) => {
                onToggle(option.value, event.target.checked);
              }}
            />
            {option.label}
          </label>
        ))}
      </fieldset>
    </details>
  );
}

const headerKit = { TextInput, Select, Button, Checkbox, Multi: HeaderMulti };

/** The filter row under the column headers. */
export const FilterHeaderRow = /* @__PURE__ */ createFilterHeaderRow(headerKit);

/** One column's header filter. */
export const FilterHeaderControl =
  /* @__PURE__ */ createFilterHeaderControl(headerKit);

/** Filters icon on the column header — the same field the Filters panel draws. */
export function FilterHeaderTrigger<TRow>(
  props: Readonly<
    FilterHeaderControlProps<TRow> & { classNames?: DataTableClassNames }
  >
) {
  const active = hasActiveHeaderFilter(props);
  const { open, setOpen, source, sessionProps, resetKey } =
    useHeaderFilterOverlay(props);
  const { menuRef, listRef } = useFloatingMenu(
    open,
    placeOverlayFromTriggerStart,
    resetKey
  );
  // Escape is bound to the document, like the row-move confirm below, so it
  // works wherever focus sits. It runs in the capture phase, ahead of the
  // shared dismiss that remounts the panel, and closes in place so focus can
  // return to the funnel.
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || isComposingKey(event)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      setOpen(false);
      menuRef.current?.querySelector("summary")?.focus();
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [open, setOpen, menuRef]);
  return (
    <details
      key={resetKey}
      ref={menuRef}
      {...sessionProps}
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      data-adapttable-part="filter-header-trigger"
      className={props.className ?? props.classNames?.filterHeaderTrigger}
      style={{ position: "relative", display: "inline-block" }}
    >
      <summary
        aria-label={headerFilterLabel(props.def, props.labels)}
        data-active={active ? "" : undefined}
        style={{
          listStyle: "none",
          cursor: "pointer",
          display: "inline-flex",
          alignItems: "center",
          padding: 2,
        }}
      >
        <FiltersIcon size={14} />
      </summary>
      <div
        ref={listRef}
        role="dialog"
        aria-label={headerFilterLabel(props.def, props.labels)}
        data-adapttable-part="filter-header-cell"
        className={props.classNames?.filterHeaderCell}
        style={{
          position: "fixed",
          margin: 0,
          minWidth: "min(20rem, calc(100vw - 1rem))",
          overflowY: "auto",
          padding: "0.5rem",
          background: "Canvas",
          color: "CanvasText",
          border: SURFACE_BORDER,
        }}
      >
        <AutoFilterForm
          defs={[props.def]}
          source={source}
          labels={props.labels}
          registry={props.registry}
          classNames={props.classNames}
        />
      </div>
    </details>
  );
}

/** Find in the table. */
export const FindBar = /* @__PURE__ */ createFindBar({
  TextInput: FindInput,
  IconButton,
});

/** A row's edit, save and cancel buttons: plain native buttons. */
export const RowEditActions = /* @__PURE__ */ createRowEditActions(
  { Button, IconButton: /* @__PURE__ */ iconButtonOf({}) },
  iconForRowEditPart
);

/** Save or discard a batch of edits. */
export const BatchEditBar = /* @__PURE__ */ createBatchEditBar({ Button });

/** Approve or reject a pending agent write. */
export const AgentApproval = /* @__PURE__ */ createAgentApproval({ Button });

/** A tree row's expand toggle. */
export const TreeToggle = /* @__PURE__ */ createTreeToggle({ IconButton });

/** A tree row's first cell. */
export const TreeCell = /* @__PURE__ */ createTreeCell({ IconButton });

/** A column group's collapse toggle. */
export const ColumnGroupToggle = /* @__PURE__ */ createColumnGroupToggle({
  IconButton: GroupToggleButton,
});

/** Reveal more groups or rows: a link-like button. */
export const GroupMoreButton = /* @__PURE__ */ createGroupMoreButton({
  Button: LinkButton,
});

const MOVE_PANEL: CSSProperties = {
  position: "fixed",
  boxSizing: "border-box",
  margin: 0,
  overflowY: "auto",
  minWidth: "12rem",
  padding: "0.5rem",
  border: SURFACE_BORDER,
  borderRadius: "0.375rem",
  background: "Canvas",
  color: "CanvasText",
};

/** The places a row can move to, walked with the arrow keys. */
function MoveEntries({
  panelRef,
  label,
  items,
  onChoose,
  onClose,
}: Readonly<
  Pick<RowMoveMenuSlotProps, "label" | "items"> & {
    panelRef: RefObject<HTMLDivElement | null>;
    onChoose: (select: () => void) => void;
    onClose: () => void;
  }
>) {
  const { ref, onKeyDown } = useMenuKeyboard(onClose);
  return (
    <div
      ref={mergeRefs(panelRef, ref)}
      role="menu"
      aria-label={label}
      tabIndex={-1}
      data-adapttable-part="row-move-menu-content"
      style={MOVE_PANEL}
      onKeyDown={onKeyDown}
    >
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="menuitem"
          tabIndex={-1}
          disabled={item.disabled}
          title={item.disabledReason}
          data-adapttable-part="row-move-menu-item"
          style={{
            display: "block",
            width: "100%",
            minHeight: "2.75rem",
            textAlign: "start",
          }}
          onClick={() => onChoose(item.onSelect)}
        >
          {item.label}
          {item.disabledReason ? (
            <small style={{ display: "block" }}>{item.disabledReason}</small>
          ) : null}
        </button>
      ))}
    </div>
  );
}

/** The question before a move; the focus starts on the answer that keeps. */
function MoveConfirmation({
  panelRef,
  confirmation,
  onFinish,
}: Readonly<{
  panelRef: RefObject<HTMLDivElement | null>;
  confirmation: NonNullable<RowMoveMenuSlotProps["confirmation"]>;
  onFinish: (action: () => void) => void;
}>) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancelRef.current?.focus();
  }, []);
  return (
    <div
      ref={panelRef}
      data-adapttable-part="row-move-menu-content"
      style={MOVE_PANEL}
    >
      <div
        role="alertdialog"
        aria-label={confirmation.title}
        data-adapttable-part="row-move-confirmation"
      >
        <strong>{confirmation.title}</strong>
        <p>{confirmation.description}</p>
        <button type="button" onClick={() => onFinish(confirmation.onConfirm)}>
          {confirmation.confirmLabel}
        </button>{" "}
        <button
          ref={cancelRef}
          type="button"
          onClick={() => onFinish(confirmation.onCancel)}
        >
          {confirmation.cancelLabel}
        </button>
      </div>
    </div>
  );
}

function RowMoveMenu({
  label,
  items,
  confirmation,
}: Readonly<RowMoveMenuSlotProps>) {
  const targetStyle = useMobileTarget();
  const [open, setOpen] = useState(false);
  const asking = confirmation !== undefined;
  const { menuRef, listRef } = useFloatingMenu(
    open,
    placeOverlayFromTriggerStart,
    asking
  );
  const triggerRef = useRef<HTMLElement>(null);
  // A question is answered once: the menu that closes on an answer is not
  // another one.
  const answered = useRef(false);
  // A question opens the menu it is asked in, before its panel takes the focus.
  useLayoutEffect(() => {
    if (!asking || !menuRef.current) return;
    answered.current = false;
    menuRef.current.open = true;
  }, [asking, menuRef]);
  const shut = () => {
    setOpen(false);
    if (menuRef.current) menuRef.current.open = false;
  };
  const leave = () => {
    shut();
    queueMicrotask(() => restoreFocusSoon(triggerRef.current));
  };
  const finish = (answer: () => void) => {
    if (answered.current) return;
    answered.current = true;
    answer();
    leave();
  };
  const choose = (select: () => void) => {
    // The closed list cannot hold the focus. The move comes after, so what it
    // opens, the question or a dialog of the host's, still takes it.
    triggerRef.current?.focus();
    shut();
    select();
  };
  const finishRef = useLatest(finish);
  // Escape abandons the pending move. It is bound to the document rather than
  // to the dialog so it works wherever focus sits — the same route this kit's
  // filter panel takes for its own dismissal.
  useEffect(() => {
    if (!confirmation) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      finishRef.current(confirmation.onCancel);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [confirmation, finishRef]);
  return (
    <details
      ref={menuRef}
      data-adapttable-part="row-move-menu"
      style={{ display: "inline-block", position: "relative" }}
      onToggle={(event) => {
        const shown = event.currentTarget.open;
        setOpen(shown);
        if (shown) {
          answered.current = false;
        } else if (confirmation && !answered.current) {
          // Closed without an answer, by a press outside: the row stays.
          answered.current = true;
          confirmation.onCancel();
        }
      }}
    >
      <summary
        ref={triggerRef}
        aria-label={label}
        data-adapttable-part="row-move-menu-trigger"
        style={{
          ...REORDER_BUTTON,
          cursor: "pointer",
          listStyle: "none",
          ...targetStyle,
        }}
      >
        ⋮
      </summary>
      {confirmation ? (
        <MoveConfirmation
          panelRef={listRef}
          confirmation={confirmation}
          onFinish={finish}
        />
      ) : null}
      {open && !confirmation ? (
        <MoveEntries
          panelRef={listRef}
          label={label}
          items={items}
          onChoose={choose}
          onClose={leave}
        />
      ) : null}
    </details>
  );
}

const rowMove = { IconButton: ReorderButton, MoveMenu: RowMoveMenu };

/** A row's drag handle. */
export const RowReorderHandle = /* @__PURE__ */ createRowReorderHandle(rowMove);

/** A row's move up and down buttons. */
export const RowReorderButtons =
  /* @__PURE__ */ createRowReorderButtons(rowMove);

/** The editable cell's activation target and its gate buttons. */
export const editableCellSlots: EditableCellSlots =
  /* @__PURE__ */ createEditableCellSlots({ Button });
