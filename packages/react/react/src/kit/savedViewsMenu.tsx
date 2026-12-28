/**
 * The saved-views menu, built once from a kit's primitives.
 *
 * Core's saved views capture, list, apply and delete the table's URL state;
 * this file lays the menu out: a button that opens a panel listing the views
 * (a click applies one and closes the panel, the trailing button deletes it)
 * above a row that saves the current state under a typed name. A line above
 * that row says when a change was not kept.
 */

import { controlName, savedViewsErrorText } from "@adapttable/core/binding";
import {
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  useRef,
  useState,
} from "react";

import { outsideComposition } from "../editing/composition";
import type { SavedViewsSlotProps } from "../features/slotKeys";
import { keepFocusNear } from "../overlays/keepFocusNear";
import { useEscapeClose } from "../overlays/useEscapeClose";
import { useFieldEscape } from "../overlays/useFieldEscape";
import { useSavedViews } from "../url/useSavedViews";
import { anchoredTrigger } from "./anchoredTrigger";
import { useMobileTarget } from "./mobileTarget";
import { roomBeside } from "./panelHeight";
import { type KitUsePartClass, noPartClass } from "./partClass";
import { PressArea } from "./pressArea";
import type {
  KitPrimitives,
  KitPrimitivesOf,
  KitTextProps,
} from "./primitives";
import { usePanelOpen } from "./usePanelOpen";

/**
 * The spacing that keeps the saved-views menu in a kit's own rhythm.
 *
 * @public
 */
export interface KitSavedViewsLook {
  /** The scrolling panel: its padding, minimum and maximum height. */
  readonly panel: CSSProperties;
  /** One saved view's row: its name and delete button. */
  readonly row: CSSProperties;
  /** The rule between the views and the save row. */
  readonly divider: CSSProperties;
  /** The row that names and saves the current view. */
  readonly saveRow: CSSProperties;
  /** The name field in the save row. */
  readonly nameInput: CSSProperties;
}

/** The tallest the panel grows before it scrolls. */
const PANEL_MAX_HEIGHT = 360;

/** The parts of the saved-views menu. */
const VIEWS_PARTS = {
  button: "views-button",
  panel: "views-panel",
  row: "views-row",
  item: "views-item",
  remove: "views-delete",
  divider: "views-divider",
  error: "views-error",
  saveRow: "views-save-row",
  input: "views-input",
  save: "views-save",
} as const;

/** The line a kit without a text of its own shows. */
function PlainText({
  variant: _variant,
  tone: _tone,
  as: As = "div",
  ...rest
}: Readonly<KitTextProps>): ReactElement {
  return <As {...rest} />;
}

/**
 * Build the saved-views menu: the toolbar button and the panel it opens.
 *
 * @param kit - The kit's button, icon button, text input, popover and
 *   divider, the delete button's glyph, and its text for the error line.
 * @param useLook - The kit's spacing; called as a hook.
 * @returns The saved-views menu.
 *
 * @public
 */
export function createSavedViewsMenu(
  kit: KitPrimitivesOf<
    "Button" | "IconButton" | "TextInput" | "Popover" | "Divider"
  > & {
    /** The delete button's glyph. */
    readonly deleteIcon: ReactNode;
    /**
     * The kit's text, which draws the line saying a change was not kept.
     * Absent, the line is a plain element.
     */
    readonly Text?: KitPrimitives["Text"];
    /**
     * The host's class for a part the menu draws itself: the panel, each row
     * and the save row. Absent, they carry none.
     */
    readonly usePartClass?: KitUsePartClass;
  },
  useLook: () => KitSavedViewsLook
): (props: Readonly<SavedViewsSlotProps>) => ReactElement {
  const { Button, IconButton, TextInput, Popover, Divider } = kit;
  const Text = kit.Text ?? PlainText;
  const usePartClass = kit.usePartClass ?? noPartClass;
  return function SavedViewsMenu({
    options,
    labels,
  }: Readonly<SavedViewsSlotProps>): ReactElement {
    const look = useLook();
    const classOf = usePartClass();
    const removeTarget = useMobileTarget();
    const { views, save, apply, remove, error } = useSavedViews(options);
    const errorText = savedViewsErrorText(error, labels);
    const [name, setName] = useState("");
    const anchorRef = useRef<HTMLButtonElement | null>(null);
    const { open, side, setOpen } = usePanelOpen(anchorRef);
    const nameRef = useRef<HTMLInputElement | null>(null);
    const trimmed = name.trim();
    const canSave =
      trimmed !== "" &&
      !views.some((view) => view.name === trimmed && view.readOnly === true);
    const saveNamed = () => {
      if (!canSave) return;
      save(trimmed);
      setName("");
      // The save button turns disabled; focus stays in the panel, on the
      // field, so the next name can be typed and Escape still closes it.
      nameRef.current?.focus();
    };
    // One owner for Escape: it closes from wherever focus sits in the panel
    // and hands focus back to the button.
    const close = () => {
      setOpen(false);
      anchorRef.current?.focus();
    };
    useEscapeClose(open, close);
    // A typed name is a layer of its own: Escape clears it first.
    useFieldEscape(
      open,
      nameRef,
      name === ""
        ? undefined
        : () => {
            setName("");
          }
    );
    return (
      <Popover
        open={open}
        onOpenChange={setOpen}
        side={side}
        placement="bottom-start"
        flush
        aria-label={labels.savedViews}
        trigger={anchoredTrigger({
          Button,
          anchorRef,
          part: VIEWS_PARTS.button,
          open,
          children: labels.savedViews,
        })}
      >
        <div
          data-adapttable-part={VIEWS_PARTS.panel}
          className={classOf(VIEWS_PARTS.panel)}
          style={{
            ...look.panel,
            maxHeight:
              look.panel.maxHeight ??
              roomBeside(anchorRef.current, PANEL_MAX_HEIGHT),
            overflowY: look.panel.overflowY ?? "auto",
          }}
        >
          {views.map((view) => (
            <div
              key={view.name}
              data-adapttable-part={VIEWS_PARTS.row}
              className={classOf(VIEWS_PARTS.row)}
              style={look.row}
            >
              <Button
                variant="text"
                fullWidth
                justify="start"
                data-adapttable-part={VIEWS_PARTS.item}
                onClick={() => {
                  apply(view.name);
                  close();
                }}
              >
                {view.name}
              </Button>
              <IconButton
                aria-label={controlName(labels.deleteView, view.name)}
                data-adapttable-part={VIEWS_PARTS.remove}
                style={removeTarget}
                disabled={view.readOnly === true}
                onClick={() => {
                  keepFocusNear(VIEWS_PARTS.panel);
                  remove(view.name);
                }}
              >
                {removeTarget ? (
                  kit.deleteIcon
                ) : (
                  <PressArea>{kit.deleteIcon}</PressArea>
                )}
              </IconButton>
            </div>
          ))}
          {views.length > 0 ? (
            <Divider
              data-adapttable-part={VIEWS_PARTS.divider}
              style={look.divider}
            />
          ) : null}
          {errorText === undefined ? null : (
            <Text
              variant="caption"
              tone="danger"
              role="alert"
              data-adapttable-part={VIEWS_PARTS.error}
            >
              {errorText}
            </Text>
          )}
          <div
            data-adapttable-part={VIEWS_PARTS.saveRow}
            className={classOf(VIEWS_PARTS.saveRow)}
            style={look.saveRow}
          >
            <TextInput
              elementRef={nameRef}
              aria-label={labels.viewName}
              placeholder={labels.viewName}
              data-adapttable-part={VIEWS_PARTS.input}
              value={name}
              style={look.nameInput}
              onValueChange={setName}
              onKeyDown={outsideComposition((event) => {
                if (event.key === "Enter") saveNamed();
              })}
            />
            <Button
              variant="filled"
              disabled={!canSave}
              data-adapttable-part={VIEWS_PARTS.save}
              onClick={saveNamed}
            >
              {labels.saveView}
            </Button>
          </div>
        </div>
      </Popover>
    );
  };
}
