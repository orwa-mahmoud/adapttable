import {
  ExpandChevron,
  PressArea,
  useMobileTarget,
} from "@adapttable/react/adapter";
import { ActionIcon } from "@mantine/core";

import { unclipped } from "./primitives";

/** Props for {@link ExpandToggle}. */
export interface ExpandToggleProps {
  /** Whether the row's detail panel is currently open. */
  expanded: boolean;
  /** Accessible label while collapsed. */
  expandLabel: string;
  /** Accessible label while expanded. */
  collapseLabel: string;
  /** Toggle the detail panel. */
  onToggle: () => void;
}

/**
 * The chevron that toggles a row's detail panel — shared by the desktop
 * table's leading cell and the mobile card. It is a real button, so the
 * row-click interactive-child guard already keeps it from activating
 * `onRowClick`.
 */
export function ExpandToggle({
  expanded,
  expandLabel,
  collapseLabel,
  onToggle,
}: Readonly<ExpandToggleProps>) {
  const targetStyle = unclipped(useMobileTarget());
  return (
    <ActionIcon
      style={targetStyle}
      variant="subtle"
      color="gray"
      size="sm"
      fz={14}
      aria-expanded={expanded}
      aria-label={expanded ? collapseLabel : expandLabel}
      onClick={onToggle}
    >
      <PressArea>
        <ExpandChevron open={expanded} />
      </PressArea>
    </ActionIcon>
  );
}
