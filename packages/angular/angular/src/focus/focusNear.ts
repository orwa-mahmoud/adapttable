import { focusAfterRemoval } from "@adapttable/core/binding";
import { afterNextRender, type Injector } from "@angular/core";

const CONTROLS =
  'button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex]:not([tabindex="-1"])';

/** Where focus may land when the group itself is gone. */
const AROUND = '[role="dialog"],[data-adapttable-part="root"]';

/**
 * Keep the keyboard near a control that goes away because it was pressed: a
 * chip that is removed, a view that is deleted, a bar that clears itself. Call
 * it before the control's state changes. If the page is then drawn without the
 * control and nothing else took focus, focus goes to the control now in its
 * place, else the one before it, else the nearest place around the group.
 *
 * @param part - The part name of the group the control sits in.
 * @param injector - The caller's injector, whose next drawing is waited for.
 * @public
 */
export function keepFocusNear(part: string, injector: Injector): void {
  const pressed = document.activeElement;
  const group = pressed?.closest(`[data-adapttable-part="${part}"]`);
  if (!pressed || !group) return;
  const around = group.closest(AROUND) ?? document;
  const at = [...group.querySelectorAll(CONTROLS)].indexOf(pressed);
  afterNextRender(
    () => {
      const now = document.activeElement;
      if (now !== null && now !== document.body && now.isConnected) return;
      const left = group.isConnected
        ? group.querySelectorAll(CONTROLS).length
        : 0;
      const near =
        left > 0 &&
        focusAfterRemoval({
          root: group,
          control: CONTROLS,
          index: Math.min(at, left),
          otherwise: [CONTROLS],
        });
      if (near) return;
      // The group is gone, so there is no place in it to count from.
      focusAfterRemoval({
        root: around,
        control: CONTROLS,
        index: -1,
        otherwise: ["button:not(:disabled)", CONTROLS],
      });
    },
    { injector }
  );
}
