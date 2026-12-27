import { useState } from "react";

/**
 * Whether a panel is open, for one that also opens by itself whenever there
 * is something new to ask in it.
 *
 * @param question - What there is to ask, or `undefined`. A new one opens the
 *   panel in the render that brings it.
 * @returns The open state and its setter.
 *
 * @public
 */
export function useOpenForQuestion(
  question: object | undefined
): [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState(question !== undefined);
  const [asked, setAsked] = useState(question);
  if (question !== asked) {
    setAsked(question);
    if (question) setOpen(true);
  }
  return [open, setOpen];
}
