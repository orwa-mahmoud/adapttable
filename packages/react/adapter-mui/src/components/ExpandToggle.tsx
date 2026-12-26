import { ExpandChevron, useMobileTarget } from "@adapttable/react/adapter";
import { IconButton } from "@mui/material";

/** The per-row expand/collapse chevron button (desktop cell + mobile card). */
export function ExpandToggle({
  id,
  expanded,
  onToggle,
  dir,
  expandLabel,
  collapseLabel,
}: Readonly<{
  id: string;
  expanded: boolean;
  onToggle: (id: string) => void;
  dir?: "ltr" | "rtl";
  expandLabel: string;
  collapseLabel: string;
}>) {
  const targetStyle = useMobileTarget();
  return (
    <IconButton
      style={targetStyle}
      size="small"
      aria-expanded={expanded}
      aria-label={expanded ? collapseLabel : expandLabel}
      onClick={() => onToggle(id)}
    >
      <ExpandChevron open={expanded} dir={dir} />
    </IconButton>
  );
}
