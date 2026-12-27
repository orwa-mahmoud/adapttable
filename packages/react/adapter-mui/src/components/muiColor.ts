import { isDangerColor } from "@adapttable/react/adapter";

/** Map a destructive colour token to MUI's `"error"` palette, else default. */
export function muiColor(color: string | undefined): "default" | "error" {
  return isDangerColor(color) ? "error" : "default";
}
