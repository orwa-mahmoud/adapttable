/** Removable chips for the active filters. */
import type { ActiveFilterChip } from "@adapttable/react";
import type { TableLabels } from "@adapttable/react/adapter";
import { Badge, Button, Flex, IconButton } from "@radix-ui/themes";
import type { CSSProperties } from "react";

import { useMobileTarget } from "./mobileTarget";

/**
 * A long value wraps, and the badge grows with it. The radius is half a phone
 * chip, which keeps the corners of several lines clear of the text.
 */
const CHIP: CSSProperties = {
  boxSizing: "border-box",
  maxWidth: "100%",
  whiteSpace: "normal",
  overflowWrap: "anywhere",
  borderRadius: 22,
};

/**
 * A 24 px target centred on the glyph: the margins reach over the badge's own
 * padding, so the badge keeps its size.
 */
const REMOVE: CSSProperties = {
  boxSizing: "border-box",
  minWidth: 24,
  minHeight: 24,
  flexShrink: 0,
  margin: "-4px -8px",
};

/** Removable Radix badge chips. */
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
      asChild
      gap="1"
      wrap="wrap"
      align="center"
      aria-label={labels.filters}
    >
      <ul
        data-adapttable-part="chips"
        style={{ listStyle: "none", padding: 0, margin: 0 }}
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
                style={{ ...REMOVE, ...touchTarget }}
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
            // A ghost button reaches outside its box; a touch target stays in
            // it, clear of the chip beside it.
            style={
              touchTarget && {
                ...touchTarget,
                boxSizing: "border-box",
                margin: 0,
              }
            }
            onClick={onClearAll}
          >
            {labels.clearAll}
          </Button>
        </li>
      </ul>
    </Flex>
  );
}
