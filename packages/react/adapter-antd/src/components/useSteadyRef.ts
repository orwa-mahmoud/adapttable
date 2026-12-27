import { type Ref, type RefObject, useImperativeHandle, useRef } from "react";

/**
 * A ref for an antd field that hands the field over once, when it mounts.
 *
 * antd builds a new handle on every render and gives it to the ref each time,
 * so a ref that focuses the field as it arrives would take the focus back
 * whenever the field is drawn again.
 *
 * @param ref - Who takes the field.
 * @returns The ref to put on the antd component.
 */
export function useSteadyRef<T>(ref: Ref<T>): RefObject<T | null> {
  const field = useRef<T>(null);
  useImperativeHandle<T | null, T | null>(ref, () => field.current, []);
  return field;
}
