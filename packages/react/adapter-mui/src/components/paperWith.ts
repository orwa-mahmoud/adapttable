import type { KitDataAttributes } from "@adapttable/react/adapter";
import type { PaperProps } from "@mui/material";

/**
 * Paper slot props carrying the structure's part name. An overlay keeps its own
 * paper, which places it on the screen; only the props are added.
 */
export function paperWith(
  part: string | undefined,
  props: PaperProps
): PaperProps & KitDataAttributes {
  const paper: PaperProps & KitDataAttributes = {
    ...props,
    "data-adapttable-part": part,
  };
  return paper;
}
