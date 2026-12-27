import { afterNextRender, type Signal, signal } from "@angular/core";

/**
 * Whether the browser has drawn this component. It stays `false` on a server
 * and in the draw that hydrates its page, so a dialog that starts open waits
 * for it: a library's layer has no place in the server's markup.
 *
 * @returns `true` from the end of the first draw.
 *
 * @public
 */
export function injectDrawn(): Signal<boolean> {
  const drawn = signal(false);
  afterNextRender(() => {
    drawn.set(true);
  });
  return drawn.asReadonly();
}
