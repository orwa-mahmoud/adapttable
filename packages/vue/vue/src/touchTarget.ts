import { h, type VNode, type VNodeChild } from "vue";

const TOUCH_TARGET = {
  display: "inline-flex",
  minWidth: "44px",
  minHeight: "44px",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
} as const;

/**
 * A 44 px label around a control smaller than a finger, such as a checkbox: a
 * press anywhere in it reaches the control.
 *
 * @param control - The drawn control.
 * @returns The control in its target.
 *
 * @public
 */
export function touchTarget(control: VNodeChild): VNode {
  return h("label", { style: TOUCH_TARGET }, [control]);
}
