import { usePointerDismiss } from "@adapttable/react";
import {
  type Direction,
  OVERLAY_LAYER,
  type TableLabels,
} from "@adapttable/react/adapter";
import { Button, Group, Popover, Stack, Text } from "@mantine/core";
import { type ReactNode, useRef } from "react";

/** The panel and Mantine's dropdowns, which portal outside the trigger. */
const NESTED = ".mantine-Popover-dropdown, .mantine-Combobox-dropdown";

/** Props for {@link FilterPopover}. */
export interface FilterPopoverProps {
  /** Whether the overlay is showing. */
  open: boolean;
  /** Closes the overlay. Filters apply live, so this only dismisses it. */
  onClose: () => void;
  /** The filter fields to render inside. */
  filters: ReactNode;
  /** How many filters are currently set, for the header count. */
  activeFilterCount: number;
  /** Clear-filters handler (always supplied by the table chrome). */
  onClearFilters: () => void;
  /** Resolved labels, every key filled. */
  labels: Required<TableLabels>;
  /** Writing direction, so the overlay opens on the correct side. */
  dir?: Direction;
  /** The Filters trigger button — becomes the popover anchor. */
  children: ReactNode;
}

/**
 * Anchored filter card (the default filter container). Opens under the Filters
 * button and tracks it on scroll. No backdrop — the background stays visible
 * and interactive; clicking outside or pressing Escape closes it. Pair with
 * `filtersMode="drawer"` for the slide-in panel instead.
 */
export function FilterPopover({
  open,
  onClose,
  filters,
  activeFilterCount,
  onClearFilters,
  labels,
  dir = "ltr",
  children,
}: Readonly<FilterPopoverProps>) {
  const anchorRef = useRef<HTMLSpanElement>(null);

  usePointerDismiss(open, onClose, NESTED, {
    contains: (node) => anchorRef.current?.contains(node) === true,
    // Escape strands focus inside the removed card: hand it to the trigger.
    afterEscape: () => anchorRef.current?.querySelector("button")?.focus(),
  });

  return (
    <span ref={anchorRef} style={{ display: "contents" }}>
      <Popover
        opened={open}
        onChange={(nextOpen) => {
          if (!nextOpen) onClose();
        }}
        closeOnClickOutside={false}
        trapFocus
        // The dismissal above owns Escape: it leaves the key to an input
        // method that is composing a word.
        closeOnEscape={false}
        returnFocus={false}
        position={dir === "rtl" ? "bottom-start" : "bottom-end"}
        middlewares={{
          // Both axes. Without the main one a panel wider than the space
          // beside its trigger runs off the edge and clips its own labels.
          shift: { padding: 8 },
          flip: false,
          size: {
            padding: 8,
            apply: ({ availableHeight, elements }) => {
              elements.floating.style.maxHeight = `${Math.min(
                560,
                availableHeight
              )}px`;
            },
          },
        }}
        withinPortal
        zIndex={OVERLAY_LAYER.panel}
        shadow="md"
        radius="md"
        width={380}
      >
        <Popover.Target>{children}</Popover.Target>
        {/* The form grows while open (the "between" operator reveals a second
            bound), and with enough filters it outgrows the window. Pinned below
            the trigger, the panel has to stop at the viewport edge or its lower
            fields are painted off-screen and cannot be reached — a scroll to
            reach them dismisses the popover instead. */}
        <Popover.Dropdown
          // The card portals to `<body>`, so it loses the table's direction
          // unless we hand it over — same reason ColumnMenu sets `dir` here.
          dir={dir}
          mah="min(70vh, 560px)"
          maw="calc(100vw - 32px)"
          style={{ overflowY: "auto" }}
        >
          <Group justify="space-between" align="center" mb="sm">
            <Text fw={600} fz="sm">
              {labels.filters}
            </Text>
            <Button
              variant="subtle"
              size="compact-xs"
              onClick={onClearFilters}
              disabled={activeFilterCount === 0}
            >
              {labels.clearAll}
            </Button>
          </Group>
          <Stack gap="md">{filters}</Stack>
        </Popover.Dropdown>
      </Popover>
    </span>
  );
}
