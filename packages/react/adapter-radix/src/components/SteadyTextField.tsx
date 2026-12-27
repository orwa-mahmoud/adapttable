/** Radix's text field with a ref that stays attached between renders. */
import { TextField } from "@radix-ui/themes";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  useImperativeHandle,
  useRef,
} from "react";

/**
 * Radix hands its input a new ref on every render, so a ref that focuses the
 * field as it arrives would take the focus back each time the field redraws.
 * This one hands the input over once, when it mounts.
 */
export const SteadyTextField = /* @__PURE__ */ forwardRef<
  HTMLInputElement,
  ComponentPropsWithoutRef<typeof TextField.Root>
>(function SteadyTextField(props, ref) {
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle<HTMLInputElement | null, HTMLInputElement | null>(
    ref,
    () => input.current,
    []
  );
  return <TextField.Root {...props} ref={input} />;
});
