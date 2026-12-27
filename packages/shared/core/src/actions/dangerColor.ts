/**
 * Whether an action's `color` names a destructive one. A kit that has a danger
 * look of its own, rather than a colour by name, draws the action with it.
 *
 * @param color - The action's `color`.
 * @returns `true` for `"danger"`, `"red"` and `"error"`.
 */
export function isDangerColor(color: string | undefined): boolean {
  return color === "danger" || color === "red" || color === "error";
}
