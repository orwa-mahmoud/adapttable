/**
 * Focus for a control that goes away because it was pressed: a chip that is
 * removed, a view that is deleted, a bar that clears itself.
 */

const CONTROLS = [
  "a[href]",
  "button:not(:disabled)",
  "input:not(:disabled)",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

/** Where focus may land when the group itself is gone. */
const AROUND = '[role="dialog"],[data-adapttable-part="root"]';

/**
 * Call it as the control is pressed, before its state changes. If the control
 * is gone on the next frame and nothing else took focus, focus goes to the
 * next control of its group, else the one before it, else the nearest control
 * around the group.
 *
 * @param part - The part name of the group the control sits in.
 */
export function keepFocusNear(part: string): void {
  const pressed = document.activeElement;
  if (!(pressed instanceof HTMLElement)) return;
  const group = pressed.closest(`[data-adapttable-part="${part}"]`);
  if (!group) return;
  const around = [
    ...(group.closest(AROUND) ?? document).querySelectorAll<HTMLElement>(
      CONTROLS
    ),
  ];
  const at = around.indexOf(pressed);
  const before = around.slice(0, Math.max(at, 0)).reverse();
  const after = around.slice(at + 1);
  const inGroup = (control: HTMLElement) => group.contains(control);
  const outside = (control: HTMLElement) => !group.contains(control);
  const next = [
    ...after.filter(inGroup),
    ...before.filter(inGroup),
    ...before.filter(outside),
    ...after.filter(outside),
  ];
  refocusOnceLost(() => next);
}

/**
 * {@link keepFocusNear} for a control inside one of several alike parts, when
 * the part itself may be drawn anew: focus goes to the first control of the
 * part that then stands in its place.
 *
 * @param part - The part name.
 */
export function keepFocusInPlace(part: string): void {
  const own = `[data-adapttable-part="${part}"]`;
  const place = document.activeElement?.closest(own);
  const siblings = place?.parentElement;
  if (!place || !siblings) return;
  const at = [...siblings.querySelectorAll(own)].indexOf(place);
  refocusOnceLost(() => [
    ...(siblings
      .querySelectorAll(own)
      [at]?.querySelectorAll<HTMLElement>(CONTROLS) ?? []),
  ]);
}

/**
 * On the next frame, focus the first of these that can take it, unless
 * something holds focus by then.
 *
 * @param controls - Where focus should go, best first, read on that frame.
 */
export function refocusOnceLost(controls: () => readonly HTMLElement[]): void {
  requestAnimationFrame(() => {
    const now = document.activeElement;
    if (now !== null && now !== document.body && now.isConnected) return;
    for (const control of controls()) {
      if (!control.isConnected || !control.matches(CONTROLS)) continue;
      control.focus();
      if (document.activeElement === control) return;
    }
  });
}
