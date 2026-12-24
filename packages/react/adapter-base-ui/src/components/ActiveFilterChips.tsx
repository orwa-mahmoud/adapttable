/** Removable chips for the active filters. */
import type { ActiveFilterChip } from "@adapttable/react";
import type { TableLabels } from "@adapttable/react/adapter";
import type { CSSProperties } from "react";

import { Badge, Button, IconButton } from "../ui";
import { useMobileTarget } from "./mobileTarget";

/**
 * A long value wraps, and the badge grows with it. The radius is half a phone
 * chip, which keeps the corners of several lines clear of the text.
 */
const CHIP: CSSProperties = {
  maxWidth: "100%",
  whiteSpace: "normal",
  overflowWrap: "anywhere",
  borderRadius: 24,
};

const REMOVE: CSSProperties = { minWidth: 24, minHeight: 24, flexShrink: 0 };

/** Removable badge chips. */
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
    <ul
      data-adapttable-part="chips"
      aria-label={labels.filters}
      style={{
        listStyle: "none",
        padding: 0,
        margin: 0,
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "0.25rem",
      }}
    >
      {chips.map((chip) => (
        <li key={chip.key} data-adapttable-part="chip">
          <Badge size="2" radius="full" style={CHIP}>
            {chip.label}
            <IconButton
              data-adapttable-part="chip-remove"
              size="1"
              variant="ghost"
              radius="full"
              color="gray"
              style={touchTarget ?? REMOVE}
              aria-label={labels.removeFilter(chip.label)}
              onClick={chip.onRemove}
            >
              ×
            </IconButton>
          </Badge>
        </li>
      ))}
      <li data-adapttable-part="chip">
        <Button
          data-adapttable-part="chip-remove"
          size="1"
          variant="ghost"
          style={touchTarget}
          onClick={onClearAll}
        >
          {labels.clearAll}
        </Button>
      </li>
    </ul>
  );
}
