import type { ApplicationRef } from "@angular/core";

/** Angular's code for a tick asked for within a tick. */
const RECURSIVE_TICK = 101;

/**
 * Draw what a press or a key just opened, before the next key arrives, so
 * that key is typed into the editor. A host that presses the button from an
 * effect of its own does so while Angular draws: that same round draws it.
 *
 * @param app - The application to draw.
 */
export function drawNow(app: ApplicationRef): void {
  try {
    app.tick();
  } catch (error) {
    const code: unknown =
      error instanceof Error ? Reflect.get(error, "code") : 0;
    if (Math.abs(Number(code)) !== RECURSIVE_TICK) throw error;
  }
}
