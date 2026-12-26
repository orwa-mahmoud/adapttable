/**
 * Touch-sized controls in the mobile layout.
 *
 * The cards wrap their rows in {@link MobileTarget}, and the filter chips, the
 * grouping panel and the saved-views menu are wrapped with the table's layout;
 * a control in them reads {@link useMobileTarget} and grows to a 44 px target
 * on a phone, while the same control on the desktop keeps its kit's size.
 */

import { createContext, type CSSProperties, useContext } from "react";

/**
 * Whether the controls below sit in the mobile layout.
 *
 * @public
 */
export const MobileTarget = /* @__PURE__ */ createContext(false);

/** The least side of a target for a finger, in pixels. */
export const TOUCH_PX = 44;

/** The least side of a target for a mouse pointer, in pixels. */
export const POINTER_PX = 24;

const TOUCH_TARGET: CSSProperties = {
  minWidth: TOUCH_PX,
  minHeight: TOUCH_PX,
  flexShrink: 0,
};

/**
 * The least target of a small button for a mouse pointer, for a button whose
 * library draws it smaller.
 *
 * @public
 */
export const POINTER_TARGET: CSSProperties = {
  minWidth: POINTER_PX,
  minHeight: POINTER_PX,
  flexShrink: 0,
};

/**
 * The touch-target style for a control in the mobile layout, or nothing on
 * desktop.
 *
 * @public
 */
export function useMobileTarget(): CSSProperties | undefined {
  return useContext(MobileTarget) ? TOUCH_TARGET : undefined;
}
