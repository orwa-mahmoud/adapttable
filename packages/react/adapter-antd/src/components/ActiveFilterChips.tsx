/** Removable chips for the active filters. */
import type { ActiveFilterChip } from "@adapttable/react";
import type { TableLabels } from "@adapttable/react/adapter";
import { Button, Flex, Tag } from "antd";
import type { CSSProperties } from "react";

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
  minWidth: 24,
  minHeight: 24,
  flexShrink: 0,
  marginBlock: -2,
  marginInline: "-4px -7px",
};

/** Name the actual close control without replacing Ant Design's icon or handlers. */
function nameCloseControl(root: HTMLSpanElement | null) {
  const close = root?.querySelector<HTMLElement>('[role="button"]');
  if (!close) return;
  close.dataset.adapttablePart = "chip-remove";
  return () => {
    delete close.dataset.adapttablePart;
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
            ref={nameCloseControl}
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
