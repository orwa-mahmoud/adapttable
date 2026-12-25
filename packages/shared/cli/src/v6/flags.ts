/** How the v6 rules read a prop that is on, off or decided at run time. */
import { type Prop } from "../tableProps";

/** Whether a prop is written as `true`: its name alone, or the value. */
export function isOn(prop: Prop | undefined): boolean {
  return (
    prop?.kind === "flag" ||
    (prop?.kind === "code" && prop.value.trim() === "true")
  );
}

/** Whether a prop is written as `false`. */
export function isOff(prop: Prop | undefined): boolean {
  return prop?.kind === "code" && prop.value.trim() === "false";
}
