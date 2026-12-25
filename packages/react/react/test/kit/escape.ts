import { act, fireEvent } from "@testing-library/react";

/** How long a library may take to start listening and to close, in tries of 20 ms. */
const TRIES = 250;

/**
 * Presses Escape on the page until an overlay has closed. A library's dialog,
 * menu or drawer may start listening a frame after it opens, so a press that
 * comes too early is repeated.
 *
 * @param closed - Whether the overlay has closed.
 */
export async function escapeUntil(closed: () => boolean): Promise<void> {
  for (let attempt = 0; attempt < TRIES && !closed(); attempt++) {
    fireEvent.keyDown(document.body, { key: "Escape" });
    if (closed()) return;
    await act(
      () =>
        new Promise<void>((resolve) => {
          setTimeout(resolve, 20);
        })
    );
  }
}
