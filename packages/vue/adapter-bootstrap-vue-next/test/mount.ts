import { afterEach } from "vitest";
import { createApp, type VNodeChild } from "vue";

const cleanups: (() => void)[] = [];
afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()));
export function mount(render: () => VNodeChild) {
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp({ render });
  app.mount(root);
  let mounted = true;
  const unmount = () => {
    if (mounted) {
      app.unmount();
      root.remove();
      mounted = false;
    }
  };
  cleanups.push(unmount);
  return { root, unmount };
}
export function node<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}
/**
 * BootstrapVue Next runs its show and hide motion over animation frames, and
 * fires `shown` / `hidden` once it ends: about three frames in jsdom.
 */
export const KIT_MOTION_MS = 120;
