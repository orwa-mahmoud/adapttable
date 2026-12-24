/**
 * antd's small controls: each one the binding builds from antd's
 * primitives, plus the header filter trigger and the row move menu, which use
 * antd's own components.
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
  hasActiveHeaderFilter,
  headerFilterLabel,
  restoreFocusSoon,
  type RowMoveMenuSlotProps,
  useLatest,
  useMenuKeyboard,
  useMobileTarget,
  useOpenForQuestion,
} from "@adapttable/react/adapter";
import {
  Button as AntButton,
  ConfigProvider,
  Flex,
  Popover as AntPopover,
  Typography as AntTypography,
} from "antd";
import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  useContext,
  useEffect,
  useId,
  useRef,
} from "react";

import { FiltersIcon, iconForRowEditPart } from "../icons";
import { AutoFilterForm } from "./AutoFilterForm";
import {
  Button,
  Checkbox,
  IconButton,
  INLINE_DIALOG,
  Popover,
  Select,
  TextButton,
  TextInput,
} from "./kitPrimitives";
import { usePanelFocus } from "./usePanelFocus";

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

const headerKit = { TextInput, Select, Button, Checkbox, Popover };

/** The filter row under the column headers. */
export const FilterHeaderRow = /* @__PURE__ */ createFilterHeaderRow(headerKit);

/** One column's header filter. */
export const FilterHeaderControl =
  /* @__PURE__ */ createFilterHeaderControl(headerKit);

const stopClick = (event: MouseEvent): void => event.stopPropagation();

const stopEnter = (event: KeyboardEvent): void => {
  if (event.key === "Enter") event.stopPropagation();
};

/** Opened and closed by the binding's overlay session, never by antd. */
const NO_TRIGGER: never[] = [];

const INLINE_FLEX: CSSProperties = { display: "inline-flex" };

/** The named region inside antd's popover; the popover draws the surface. */
const HEADER_FILTER_PANEL: CSSProperties = {
  ...INLINE_DIALOG,
  minWidth: "20rem",
};

/** Funnel on the column header — the same field the Filters panel draws. */
export function FilterHeaderTrigger<TRow>(
  props: Readonly<FilterHeaderControlProps<TRow>>
) {
  const active = hasActiveHeaderFilter(props);
  const panelId = useId();
  const label = headerFilterLabel(props.def, props.labels);
  const { getPopupContainer } = useContext(ConfigProvider.ConfigContext);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { open, setOpen, source, sessionProps } = useHeaderFilterOverlay(
    props,
    {
      nestedSelector:
        ".ant-dropdown,.ant-select-dropdown,.ant-picker-dropdown,[role='listbox']",
      afterEscape: () => triggerRef.current?.focus(),
    }
  );
  const { panelRef, afterOpenChange } = usePanelFocus();
  return (
    <AntPopover
      afterOpenChange={afterOpenChange}
      // The binding's overlay session opens and closes the field; antd places
      // it under the trigger, keeps it on screen and draws its surface.
      open={open}
      trigger={NO_TRIGGER}
      placement="bottomLeft"
      arrow={false}
      // Fullscreen hides everything outside the promoted element, the body
      // included; the field opens inside it while it is up.
      getPopupContainer={(node) =>
        (document.fullscreenElement as HTMLElement | null) ??
        getPopupContainer?.(node) ??
        document.body
      }
      content={
        // Closed means gone: the field and its form leave with the session.
        open ? (
          // React hands the popover's events on to the header it is drawn in,
          // which sorts on a click and on Enter.
          <Flex onClick={stopClick} onKeyDown={stopEnter}>
            <dialog
              {...sessionProps}
              ref={panelRef}
              id={panelId}
              open
              tabIndex={-1}
              aria-label={label}
              data-adapttable-part="filter-header-cell"
              style={HEADER_FILTER_PANEL}
            >
              <AutoFilterForm
                defs={[props.def]}
                source={source}
                labels={props.labels}
                registry={props.registry}
              />
            </dialog>
          </Flex>
        ) : null
      }
    >
      <span {...sessionProps} style={INLINE_FLEX}>
        <AntButton
          ref={triggerRef}
          type={active ? "primary" : "text"}
          size="small"
          aria-label={label}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          data-adapttable-part="filter-header-trigger"
          data-active={active ? "" : undefined}
          onMouseDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            setOpen(!open);
          }}
        >
          <FiltersIcon size={14} />
        </AntButton>
      </span>
    </AntPopover>
  );
}

/** Find in the table. */
export const FindBar = /* @__PURE__ */ createFindBar({ TextInput, IconButton });

/** A row's edit, save and cancel buttons. */
export const RowEditActions = /* @__PURE__ */ createRowEditActions(
  { Button: TextButton, IconButton },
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
  IconButton,
});

/** Reveal more groups or rows. */
export const GroupMoreButton = /* @__PURE__ */ createGroupMoreButton({
  Button,
});

const MOVE_PANEL: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 4,
  minWidth: "12rem",
};

/** The places a row can move to, walked with the arrow keys. */
function MoveEntries({
  label,
  items,
  onChosen,
  onClose,
}: Readonly<
  Pick<RowMoveMenuSlotProps, "label" | "items"> & {
    /** Runs once a place is chosen. */
    onChosen: () => void;
    onClose: () => void;
  }
>) {
  const { ref, onKeyDown } = useMenuKeyboard(onClose);
  return (
    <div
      ref={ref}
      role="menu"
      aria-label={label}
      tabIndex={-1}
      data-adapttable-part="row-move-menu-content"
      style={MOVE_PANEL}
      onClick={stopClick}
      onKeyDown={onKeyDown}
    >
      {items.map((item) => (
        <AntButton
          key={item.id}
          type="text"
          role="menuitem"
          tabIndex={-1}
          block
          disabled={item.disabled}
          data-adapttable-part="row-move-menu-item"
          style={{ height: "auto", textAlign: "start", whiteSpace: "normal" }}
          onClick={() => {
            item.onSelect();
            onChosen();
          }}
        >
          <span
            style={{
              display: "flex",
              flexDirection: "column",
              width: "100%",
            }}
          >
            <AntTypography.Text>{item.label}</AntTypography.Text>
            {item.disabledReason ? (
              <AntTypography.Text type="secondary">
                {item.disabledReason}
              </AntTypography.Text>
            ) : null}
          </span>
        </AntButton>
      ))}
    </div>
  );
}

/** The question before a move; the focus starts on the answer that keeps. */
function MoveConfirmation({
  confirmation,
  onClose,
}: Readonly<{
  confirmation: NonNullable<RowMoveMenuSlotProps["confirmation"]>;
  onClose: () => void;
}>) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancelRef.current?.focus({ preventScroll: true });
  }, []);
  return (
    <Flex
      vertical
      data-adapttable-part="row-move-menu-content"
      style={MOVE_PANEL}
      onClick={stopClick}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        // Closing the popover is the single cancel path: its `onOpenChange`
        // abandons the pending move.
        onClose();
      }}
    >
      <div
        role="alertdialog"
        aria-label={confirmation.title}
        data-adapttable-part="row-move-confirmation"
        style={{ display: "flex", flexDirection: "column", gap: 8 }}
      >
        <AntTypography.Text strong>{confirmation.title}</AntTypography.Text>
        <AntTypography.Text>{confirmation.description}</AntTypography.Text>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <AntButton
            ref={cancelRef}
            size="small"
            onClick={() => {
              confirmation.onCancel();
              onClose();
            }}
          >
            {confirmation.cancelLabel}
          </AntButton>
          <AntButton
            type="primary"
            size="small"
            onClick={() => {
              confirmation.onConfirm();
              onClose();
            }}
          >
            {confirmation.confirmLabel}
          </AntButton>
        </div>
      </div>
    </Flex>
  );
}

function RowMoveMenu({
  label,
  items,
  confirmation,
}: Readonly<RowMoveMenuSlotProps>) {
  const targetStyle = useMobileTarget();
  const [open, setOpen] = useOpenForQuestion(confirmation);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmationRef = useLatest(confirmation);

  const restoreTriggerFocus = () => {
    queueMicrotask(() => restoreFocusSoon(triggerRef.current));
  };
  const close = () => {
    setOpen(false);
    restoreTriggerFocus();
  };

  return (
    <span data-adapttable-part="row-move-menu">
      <AntPopover
        open={open}
        trigger="click"
        placement="bottomLeft"
        content={
          confirmation ? (
            <MoveConfirmation confirmation={confirmation} onClose={close} />
          ) : (
            <MoveEntries
              label={label}
              items={items}
              onClose={close}
              onChosen={() => {
                setTimeout(() => {
                  if (!confirmationRef.current) close();
                }, 0);
              }}
            />
          )
        }
        destroyOnHidden
        onOpenChange={(next) => {
          if (!next) {
            confirmationRef.current?.onCancel();
            restoreTriggerFocus();
          }
          setOpen(next);
        }}
      >
        <AntButton
          ref={triggerRef}
          type="text"
          size="small"
          style={targetStyle}
          aria-label={label}
          data-adapttable-part="row-move-menu-trigger"
          onClick={(event) => event.stopPropagation()}
        >
          ⋮
        </AntButton>
      </AntPopover>
    </span>
  );
}

const rowMove = { IconButton, MoveMenu: RowMoveMenu };

/** A row's drag handle. */
export const RowReorderHandle = /* @__PURE__ */ createRowReorderHandle(rowMove);

/** A row's move up and down buttons. */
export const RowReorderButtons =
  /* @__PURE__ */ createRowReorderButtons(rowMove);

/** The editable cell's activation target and its gate buttons. */
export const editableCellSlots: EditableCellSlots =
  /* @__PURE__ */ createEditableCellSlots({ Button });
