/**
 * antd's table sorts on a click in its header cell and on Enter, so a control
 * that stands in the cell, or opens from it, keeps both to itself.
 */
import type { KeyboardEvent, MouseEvent } from "react";

export const stopClick = (event: MouseEvent): void => event.stopPropagation();

export const stopEnter = (event: KeyboardEvent): void => {
  if (event.key === "Enter") event.stopPropagation();
};
