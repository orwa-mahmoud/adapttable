/**
 * MUI spaces a button's start icon with left and right margins, which only a
 * right-to-left style plugin mirrors. These follow the text direction.
 */
export const START_ICON = {
  "& .MuiButton-startIcon": { marginInline: "-2px 8px" },
} as const;
