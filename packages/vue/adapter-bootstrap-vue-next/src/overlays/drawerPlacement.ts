/**
 * The side a drawer slides from, as a Bootstrap placement. Bootstrap's `end`
 * follows the stylesheet the page loaded (its RTL build mirrors it), so a
 * table whose direction differs from the page's asks for the other side.
 */
export function drawerPlacement(
  dir: string | undefined,
  view: Window | null | undefined
): "start" | "end" {
  const page = view?.getComputedStyle(view.document.documentElement).direction;
  const tableRtl = dir === undefined ? page === "rtl" : dir === "rtl";
  return tableRtl === (page === "rtl") ? "end" : "start";
}
