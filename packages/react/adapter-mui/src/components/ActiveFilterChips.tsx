/** Removable chips for the active filters. */
import type { ActiveFilterChipsSlotProps } from "@adapttable/react/adapter";
import {
  alpha,
  Button,
  Chip,
  IconButton,
  Stack,
  type SxProps,
  type Theme,
} from "@mui/material";

/**
 * Reproduces `MuiChip-deleteIcon` at `size="small"` — the glyph size, the
 * half-step gaps either side and the hover tint — on a control that is a real
 * button. MUI's own `deleteIcon` is decoration cloned into a chip root that
 * already carries `role="button"`, so it cannot be one.
 */
const removeButtonSx: SxProps<Theme> = {
  p: 0,
  marginInlineStart: 0.5,
  marginInlineEnd: -0.5,
  fontSize: (theme) => theme.typography.pxToRem(16),
  color: (theme) => alpha(theme.palette.text.primary, 0.26),
  "&:hover": {
    backgroundColor: "transparent",
    color: (theme) => alpha(theme.palette.text.primary, 0.4),
  },
};

/** Removable MUI chips. */
export function Chips({
  chips,
  onClearAll,
  labels,
}: Readonly<ActiveFilterChipsSlotProps>) {
  if (chips.length === 0) return null;
  return (
    <Stack
      data-adapttable-part="chips"
      direction="row"
      spacing={0.5}
      useFlexGap
      component="ul"
      aria-label={labels.filters}
      sx={{ listStyle: "none", p: 0, m: 0, flexWrap: "wrap" }}
    >
      {chips.map((chip) => (
        <li key={chip.key} data-adapttable-part="chip">
          <Chip
            size="small"
            label={
              <>
                {chip.label}
                <IconButton
                  data-adapttable-part="chip-remove"
                  disableRipple
                  aria-label={labels.removeFilter(chip.label)}
                  onClick={chip.onRemove}
                  sx={removeButtonSx}
                >
                  ×
                </IconButton>
              </>
            }
          />
        </li>
      ))}
      <li data-adapttable-part="chip">
        <Button
          data-adapttable-part="chip-remove"
          size="small"
          onClick={onClearAll}
        >
          {labels.clearAll}
        </Button>
      </li>
    </Stack>
  );
}
