/** How the v6 rules read a prop that is on, off or decided at run time. */
import { type Prop } from "../tableProps";

/** Whether a prop is written as `true`: its name alone, or the value. */
export function isOn(prop: Prop | undefined): boolean {
  return (
    prop?.kind === "flag" ||
    (prop?.kind === "code" && prop.value.trim() === "true")
  );
}

/** `defaults.urlSync`: a nested table's defaults, which turn both props off. */
const NESTED_DEFAULT = /^defaults(?:\(\)|\.value)?\.(?:urlSync|searchable)$/;

/** Whether a prop is `false`, as written or by a nested table's defaults. */
export function isOff(prop: Prop | undefined): boolean {
  if (prop?.kind !== "code") return false;
  const value = prop.value.trim();
  return value === "false" || NESTED_DEFAULT.test(value);
}
