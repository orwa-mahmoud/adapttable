/** Removable chips for the active filters. */
import type { ActiveFilterChip } from "@adapttable/react";
import type { TableLabels } from "@adapttable/react/adapter";
import { Button, Tag, Wrap, WrapItem } from "@chakra-ui/react";
import type { CSSProperties } from "react";

import { useMobileTarget } from "./mobileTarget";

/** Half a phone chip: several lines keep their corners clear of the text. */
const CHIP_RADIUS = "22px";

/**
 * A 24 px target centred on the tag's own icon: the margins take back what it
 * adds, so the tag keeps its size.
 */
const REMOVE: CSSProperties = {
  minWidth: 24,
  minHeight: 24,
  flexShrink: 0,
  marginBlock: -2,
  marginInline: "-6px -4px",
};

/** Removable Chakra tag chips. */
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
    <Wrap
      data-adapttable-part="chips"
      aria-label={labels.filters}
      as="ul"
      listStyleType="none"
    >
      {chips.map((chip) => (
        <WrapItem key={chip.key} as="li" data-adapttable-part="chip">
          <Tag.Root size="md" borderRadius={CHIP_RADIUS}>
            {/* A long value wraps instead of being cut to one line. */}
            <Tag.Label display="block" overflowWrap="anywhere">
              {chip.label}
            </Tag.Label>
            <Tag.EndElement boxSize="auto">
              <Tag.CloseTrigger
                data-adapttable-part="chip-remove"
                aria-label={labels.removeFilter(chip.label)}
                style={{ ...REMOVE, ...touchTarget }}
                _icon={{ boxSize: "var(--tag-element-size)" }}
                onClick={chip.onRemove}
              />
            </Tag.EndElement>
          </Tag.Root>
        </WrapItem>
      ))}
      <WrapItem as="li" data-adapttable-part="chip">
        <Button
          data-adapttable-part="chip-remove"
          size="xs"
          variant="plain"
          style={touchTarget}
          onClick={onClearAll}
        >
          {labels.clearAll}
        </Button>
      </WrapItem>
    </Wrap>
  );
}
