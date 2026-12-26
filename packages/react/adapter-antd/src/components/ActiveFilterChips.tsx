/** Removable chips for the active filters. */
import type { ActiveFilterChip } from "@adapttable/react";
import type { TableLabels } from "@adapttable/react/adapter";
import { Button, Flex, Tag } from "antd";
import { type CSSProperties, useMemo } from "react";

import { useMobileTarget } from "./mobileTarget";

/** A long value wraps, and the tag grows with it. */
const TAG: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  maxWidth: "100%",
  whiteSpace: "normal",
  overflowWrap: "anywhere",
};

/**
 * A 24 px target centred on the tag's own icon: the margins take back what it
 * adds, so the tag keeps its size.
 */
const CLOSE: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  minWidth: "24px",
  minHeight: "24px",
  flexShrink: 0,
  marginBlock: "-2px",
  marginInline: "-4px -7px",
};

/** Close controls that antd drew as a bare icon. */
const BARE_ICONS = new WeakSet<Element>();

/** Enter and Space press a bare icon, as they press a button. */
function pressOnKey(event: KeyboardEvent): void {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  (event.currentTarget as HTMLElement).click();
}

/**
 * Names a tag's close control, the last element antd draws in it, without
 * replacing its icon or handlers.
 *
 * Before antd 6.4 the control is a bare icon: `Tag` has no slot for its style,
 * and it is neither a button nor in the tab order. It is made one here.
 */
function closeControlRef(touchTarget: CSSProperties | undefined) {
  return (root: HTMLSpanElement | null): void => {
    const close = root?.lastElementChild;
    if (!(close instanceof HTMLElement)) return;
    close.dataset.adapttablePart = "chip-remove";
    if (close.getAttribute("role") !== "button") BARE_ICONS.add(close);
    if (!BARE_ICONS.has(close)) return;
    close.setAttribute("role", "button");
    close.tabIndex = 0;
    close.onkeydown = pressOnKey;
    Object.assign(close.style, CLOSE);
    if (!touchTarget) return;
    close.style.minWidth = `${String(touchTarget.minWidth)}px`;
    close.style.minHeight = `${String(touchTarget.minHeight)}px`;
  };
}

/** Removable antd tag chips. */
export function Chips({
  chips,
  onClearAll,
  labels,
}: Readonly<{
  chips: readonly ActiveFilterChip[];
  onClearAll: () => void;
  labels: Required<TableLabels>;
}>) {
  const touchTarget = useMobileTarget();
  const closeRef = useMemo(() => closeControlRef(touchTarget), [touchTarget]);
  if (chips.length === 0) return null;
  return (
    <Flex
      data-adapttable-part="chips"
      gap={4}
      wrap
      align="center"
      component="ul"
      style={{ listStyle: "none" }}
      aria-label={labels.filters}
    >
      {chips.map((chip) => (
        <li
          key={chip.key}
          data-adapttable-part="chip"
          style={{ listStyle: "none" }}
        >
          {/* The object form of `closable` forwards ARIA attributes onto the
              close control itself, which otherwise announces antd's own
              untranslated "Close". */}
          <Tag
            ref={closeRef}
            style={TAG}
            styles={{ close: { ...CLOSE, ...touchTarget } }}
            closable={{
              "aria-label": labels.removeFilter(chip.label),
            }}
            onClose={chip.onRemove}
          >
            {chip.label}
          </Tag>
        </li>
      ))}
      <li data-adapttable-part="chip" style={{ listStyle: "none" }}>
        <Button
          data-adapttable-part="chip-remove"
          size="small"
          type="link"
          style={touchTarget}
          onClick={onClearAll}
        >
          {labels.clearAll}
        </Button>
      </li>
    </Flex>
  );
}
