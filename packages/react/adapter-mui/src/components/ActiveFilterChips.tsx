/** Removable chips for the active filters. */
import {
  type ActiveFilterChipsSlotProps,
  useMobileTarget,
} from "@adapttable/react/adapter";
import {
  alpha,
  Button,
  Chip,
  IconButton,
  Stack,
  type SxProps,
  type Theme,
} from "@mui/material";

/** A long value wraps, and the chip grows with it from its own 24 px. */
const chipSx: SxProps<Theme> = {
  height: "auto",
  minHeight: 24,
  "& .MuiChip-label": {
    display: "flex",
    alignItems: "center",
    py: "2px",
    whiteSpace: "normal",
    overflowWrap: "anywhere",
  },
};

/**
 * Reproduces `MuiChip-deleteIcon` at `size="small"` — the glyph size, the
 * 4 px gaps either side and the hover tint — on a control that is a real
 * button. MUI's own `deleteIcon` is decoration cloned into a chip root that
 * already carries `role="button"`, so it cannot be one. The 24 px target
 * reaches over the end of the text and the label's padding, so the chip keeps
 * its size.
 */
const removeButtonSx: SxProps<Theme> = {
  p: 0,
  minWidth: 24,
  minHeight: 24,
  justifyContent: "flex-end",
  paddingInlineEnd: "4px",
  marginBlock: "-2px",
  marginInline: "-7px -8px",
  fontSize: (theme) => theme.typography.pxToRem(16),
  color: (theme) => alpha(theme.palette.text.primary, 0.26),
  "&:hover": {
    backgroundColor: "transparent",
    color: (theme) => alpha(theme.palette.text.primary, 0.4),
  },
  "&.Mui-focusVisible": {
    outline: "2px solid",
    outlineColor: "primary.main",
    outlineOffset: "-4px",
  },
};

/** Removable MUI chips. */
export function Chips({
  chips,
  onClearAll,
  labels,
}: Readonly<ActiveFilterChipsSlotProps>) {
  const touchTarget = useMobileTarget();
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
            sx={chipSx}
            label={
              <>
                {chip.label}
                <IconButton
                  data-adapttable-part="chip-remove"
                  disableRipple
                  aria-label={labels.removeFilter(chip.label)}
                  onClick={chip.onRemove}
                  sx={removeButtonSx}
                  style={
                    touchTarget && {
                      ...touchTarget,
                      justifyContent: "center",
                      paddingInlineEnd: 0,
                    }
                  }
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
          style={touchTarget}
          onClick={onClearAll}
        >
          {labels.clearAll}
        </Button>
      </li>
    </Stack>
  );
}
