import type { ActiveFilterChip } from "@adapttable/react";
import { FILTER_LABELS, useMobileTarget } from "@adapttable/react/adapter";
import { Anchor, Group, Pill } from "@mantine/core";
import type { CSSProperties } from "react";

/**
 * A long value wraps, and the pill grows with it. The radius stops at half a
 * phone chip, which keeps the corners of several lines clear of the text.
 */
const CHIP: CSSProperties = {
  flex: "0 1 auto",
  height: "auto",
  minHeight: "var(--pill-height)",
  whiteSpace: "normal",
  overflowWrap: "anywhere",
  borderRadius: "min(var(--pill-radius, 1000rem), 22px)",
};

/** A 24 px target that leaves the 22 px pill its height. */
const REMOVE: CSSProperties = {
  minWidth: 24,
  minHeight: 24,
  flexShrink: 0,
  marginBlock: -1,
};

/**
 * Props for {@link ActiveFilterChips}.
 *
 * @public
 */
export interface ActiveFilterChipsProps {
  /** The chips to render. */
  chips: readonly ActiveFilterChip[];
  /** Optional clear-all handler; the link is hidden when omitted. */
  onClearAll?: () => void;
  /** Accessible label for the strip. */
  label: string;
  /** Clear-all link text. */
  clearAllLabel: string;
  /** Accessible name for a chip's remove button, given the chip's label. */
  removeLabel?: (label: string) => string;
}

/**
 * A wrapping strip of removable filter chips. Renders nothing when empty.
 *
 * @public
 */
export function ActiveFilterChips({
  chips,
  onClearAll,
  label,
  clearAllLabel,
  removeLabel = FILTER_LABELS.removeFilter,
}: Readonly<ActiveFilterChipsProps>) {
  const touchTarget = useMobileTarget();
  if (chips.length === 0) return null;
  return (
    <Group
      data-adapttable-part="chips"
      gap={6}
      aria-label={label}
      component="ul"
      style={{ listStyle: "none", padding: 0, margin: 0 }}
    >
      {chips.map((chip) => (
        <Pill
          key={chip.key}
          component="li"
          data-adapttable-part="chip"
          attributes={{ remove: { "data-adapttable-part": "chip-remove" } }}
          style={CHIP}
          withRemoveButton
          onRemove={chip.onRemove}
          // Mantine's Pill defaults its close button to `aria-hidden` and
          // `tabIndex={-1}`, on the assumption that a surrounding widget owns
          // the keyboard. A filter chip has no such owner, so the button
          // states its own name and takes its own place in the tab order.
          removeButtonProps={{
            "aria-label": removeLabel(chip.label),
            "aria-hidden": false,
            tabIndex: 0,
            style: { ...REMOVE, ...touchTarget },
            // The glyph keeps its size when the target grows.
            iconSize: "1.1em",
          }}
        >
          {chip.label}
        </Pill>
      ))}
      {onClearAll && (
        <li data-adapttable-part="chip" style={{ display: "flex" }}>
          <Anchor
            data-adapttable-part="chip-remove"
            component="button"
            type="button"
            fz="xs"
            fw={600}
            style={touchTarget}
            onClick={onClearAll}
          >
            {clearAllLabel}
          </Anchor>
        </li>
      )}
    </Group>
  );
}
