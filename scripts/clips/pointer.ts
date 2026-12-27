/**
 * The pointer a clip shows.
 *
 * A page recording has no cursor in it, so the recorder draws one: an arrow
 * that follows the mouse, a ring when a button goes down, and a small label
 * when a key is pressed. It sits in the browser's top layer, where a kit's
 * dialogs and popovers also open, and is put back on top whenever one of
 * them opens after it.
 */
import type { Page } from "@playwright/test";

/** What the page offers the recorder, on `window`. */
interface ClipPointer {
  /** Put the pointer above everything that has opened since. */
  raise(): void;
  /** Show a ring, as a press of the button does. */
  pulse(): void;
  /** Show the name of a key beside the pointer for a moment. */
  key(label: string): void;
}

declare global {
  interface Window {
    /** The recorder's pointer, on the pages it records. */
    adapttableClipPointer?: ClipPointer;
  }
}

/**
 * Runs in the page before its own scripts: builds the pointer and wires it
 * to the mouse.
 */
function mountPointer(): void {
  if (window !== window.top || window.adapttableClipPointer) return;

  const pointer = document.createElement("div");
  pointer.setAttribute("popover", "manual");
  pointer.setAttribute("aria-hidden", "true");
  pointer.dataset.clipPointer = "";
  pointer.style.cssText = [
    "position: fixed !important",
    "inset: 0 auto auto 0 !important",
    "margin: 0 !important",
    "padding: 0 !important",
    "border: 0 !important",
    "width: 0 !important",
    "height: 0 !important",
    "overflow: visible !important",
    "background: transparent !important",
    "pointer-events: none !important",
    "direction: ltr !important",
  ].join(";");

  const ring = document.createElement("span");
  ring.style.cssText =
    "position:absolute;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;border:2px solid rgb(37 99 235);background:rgb(37 99 235 / 0.18);opacity:0;";

  const arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  arrow.setAttribute("width", "22");
  arrow.setAttribute("height", "22");
  arrow.setAttribute("viewBox", "0 0 22 22");
  arrow.style.cssText =
    "position:absolute;left:0;top:0;filter:drop-shadow(0 1px 2px rgb(0 0 0 / 0.35));";
  const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
  shape.setAttribute(
    "d",
    "M2 1 L2 17 L6.5 13 L9.5 20 L12.5 18.7 L9.6 12 L15.5 12 Z"
  );
  shape.setAttribute("fill", "#111827");
  shape.setAttribute("stroke", "#ffffff");
  shape.setAttribute("stroke-width", "1.4");
  shape.setAttribute("stroke-linejoin", "round");
  arrow.append(shape);

  const keyLabel = document.createElement("span");
  keyLabel.style.cssText =
    "position:absolute;left:20px;top:18px;padding:2px 8px;border-radius:6px;font:600 13px/1.4 system-ui,sans-serif;white-space:nowrap;color:#ffffff;background:#111827;box-shadow:0 1px 3px rgb(0 0 0 / 0.35);opacity:0;";

  pointer.append(ring, arrow, keyLabel);

  const raise = (): void => {
    if (!pointer.isConnected) return;
    if (pointer.matches(":popover-open")) pointer.hidePopover();
    pointer.showPopover();
  };
  const pulse = (): void => {
    ring.animate(
      [
        { opacity: 0.9, transform: "scale(0.4)" },
        { opacity: 0, transform: "scale(1.25)" },
      ],
      { duration: 420, easing: "ease-out" }
    );
  };
  const key = (label: string): void => {
    keyLabel.textContent = label;
    keyLabel.animate(
      [{ opacity: 1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }],
      { duration: 900, easing: "ease-out" }
    );
  };
  window.adapttableClipPointer = { raise, pulse, key };

  const mount = (): void => {
    if (pointer.isConnected) return;
    document.documentElement.append(pointer);
    raise();
  };
  window.addEventListener(
    "mousemove",
    (event) => {
      pointer.style.transform = `translate(${String(event.clientX)}px, ${String(event.clientY)}px)`;
    },
    { capture: true, passive: true }
  );
  window.addEventListener("mousedown", pulse, { capture: true, passive: true });
  if (document.documentElement) mount();
  document.addEventListener("DOMContentLoaded", mount);
}

/** Give every page of this recording the pointer. */
export async function installPointer(page: Page): Promise<void> {
  await page.addInitScript(mountPointer);
}

/** Put the pointer above every surface that has opened. */
export async function raisePointer(page: Page): Promise<void> {
  await page.evaluate(() => window.adapttableClipPointer?.raise());
}

/** Show the ring a click shows, for a press made from the keyboard. */
export async function pulsePointer(page: Page): Promise<void> {
  await page.evaluate(() => window.adapttableClipPointer?.pulse());
}

/** Show the name of the key that is about to be pressed. */
export async function showKey(page: Page, label: string): Promise<void> {
  await page.evaluate((text) => window.adapttableClipPointer?.key(text), label);
}
