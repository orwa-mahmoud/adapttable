/** The row-expansion chevron, shared by rows and cards. */
import {
  type Direction,
  ExpandChevron,
  PressArea,
  type TableLabels,
} from "@adapttable/react/adapter";
import { IconButton } from "@radix-ui/themes";

import { useMobileTarget } from "./mobileTarget";

/** Chevron toggle for a row's detail panel. */
export function ExpandToggle({
  open,
  dir,
  labels,
  onToggle,
}: Readonly<{
  open: boolean;
  dir?: Direction;
  labels: Pick<Required<TableLabels>, "expandRow" | "collapseRow">;
  onToggle: () => void;
}>) {
  const targetStyle = useMobileTarget();
  return (
    <IconButton
      style={targetStyle}
      size="1"
      variant="ghost"
      color="gray"
      aria-expanded={open}
      aria-label={open ? labels.collapseRow : labels.expandRow}
      onClick={onToggle}
    >
      <PressArea>
        <ExpandChevron open={open} dir={dir} />
      </PressArea>
    </IconButton>
  );
}
