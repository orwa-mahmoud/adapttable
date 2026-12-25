/** The browser's own dialog and disclosure, as the assistant's sheet and menu. */
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdaptNativeExamples, AdaptNativeSheet } from "./nativeAssistant";

@Component({
  imports: [AdaptNativeSheet],
  template: `
    <ng-template #body />
    <button type="button">Behind</button>
    <dialog
      [adaptNativeSheet]="{
        label: 'Ask AI',
        part: 'assistant-sheet',
        open: open(),
        onClose: onClose,
        children: body,
      }"
    >
      <button type="button">First</button>
      <textarea data-adapttable-part="assistant-input"></textarea>
    </dialog>
  `,
})
class SheetHost {
  readonly open = signal(false);
  readonly onClose = vi.fn();
}

@Component({
  imports: [AdaptNativeExamples],
  template: `
    <details
      #menu="adaptNativeExamples"
      [adaptNativeExamples]="{
        label: 'Examples',
        part: 'assistant-examples',
        disabled: disabled(),
        items: [],
        onSelect: onSelect,
      }"
    >
      <summary><b>Examples</b></summary>
      <button type="button" (click)="menu.select('sort')">Sort</button>
    </details>
  `,
})
class ExamplesHost {
  readonly disabled = signal(false);
  readonly onSelect = vi.fn();
}

/** What a browser's modal dialog does; JSDOM has neither method. */
function modalDialogs() {
  const showModal = vi.fn(function (this: HTMLDialogElement) {
    this.open = true;
  });
  const close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false;
  });
  Object.assign(HTMLDialogElement.prototype, { showModal, close });
  return { showModal, close };
}

async function mount<T>(host: new () => T) {
  const fixture = TestBed.createComponent(host);
  document.body.append(fixture.nativeElement as HTMLElement);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return fixture;
}

const one = <T extends Element>(selector: string): T =>
  document.querySelector<T>(selector)!;

const native = {
  showModal: Object.getOwnPropertyDescriptor(
    HTMLDialogElement.prototype,
    "showModal"
  ),
  close: Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "close"),
};

afterEach(() => {
  TestBed.resetTestingModule();
  document.body.innerHTML = "";
  for (const name of ["showModal", "close"] as const) {
    const own = native[name];
    if (own) Object.defineProperty(HTMLDialogElement.prototype, name, own);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, name);
  }
});

describe("AdaptNativeSheet", () => {
  it("opens as a modal with the message box focused, and closes with the state", async () => {
    const { showModal } = modalDialogs();
    const fixture = await mount(SheetHost);
    const dialog = one<HTMLDialogElement>("dialog");
    expect(dialog.open).toBe(false);

    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    expect(showModal).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(one("textarea"));

    fixture.componentInstance.open.set(false);
    await fixture.whenStable();
    expect(dialog.open).toBe(false);
  });

  it("opens and closes where the browser has no modal dialogs", async () => {
    Object.assign(HTMLDialogElement.prototype, {
      showModal: undefined,
      close: undefined,
    });
    const fixture = await mount(SheetHost);
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    expect(one<HTMLDialogElement>("dialog").open).toBe(true);
    expect(document.activeElement).toBe(one("textarea"));
    fixture.componentInstance.open.set(false);
    await fixture.whenStable();
    expect(one<HTMLDialogElement>("dialog").open).toBe(false);
  });

  it("asks the assistant to close on Escape, and stays until it does", async () => {
    modalDialogs();
    const fixture = await mount(SheetHost);
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    const dialog = one<HTMLDialogElement>("dialog");
    // A browser turns Escape in a modal dialog into a cancel event.
    const cancel = new Event("cancel", { cancelable: true });
    dialog.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(fixture.componentInstance.onClose).toHaveBeenCalledTimes(1);
    expect(dialog.open).toBe(true);
  });
});

describe("AdaptNativeExamples", () => {
  const press = (target: Element) => {
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return event;
  };

  it("closes onto its summary, then runs the chosen example", async () => {
    const fixture = await mount(ExamplesHost);
    const details = one<HTMLDetailsElement>("details");
    details.open = true;
    press(one("button"));
    expect(details.open).toBe(false);
    expect(document.activeElement).toBe(one("summary"));
    expect(fixture.componentInstance.onSelect).toHaveBeenCalledWith("sort");
  });

  it("stays shut, and runs nothing, while the examples are blocked", async () => {
    const fixture = await mount(ExamplesHost);
    expect(press(one("summary b")).defaultPrevented).toBe(false);
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    expect(press(one("summary b")).defaultPrevented).toBe(true);
    const entry = press(one("button"));
    expect(entry.defaultPrevented).toBe(false);
    expect(fixture.componentInstance.onSelect).not.toHaveBeenCalled();
  });

  it("takes Escape while open, and leaves it to the panel once shut", async () => {
    await mount(ExamplesHost);
    const details = one<HTMLDetailsElement>("details");
    const heard = vi.fn();
    document.body.addEventListener("keydown", heard, { once: true });
    const escape = () => {
      const event = new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      });
      one("button").dispatchEvent(event);
      return event;
    };
    details.open = true;
    expect(escape().defaultPrevented).toBe(true);
    expect(details.open).toBe(false);
    expect(document.activeElement).toBe(one("summary"));
    expect(heard).not.toHaveBeenCalled();
    expect(escape().defaultPrevented).toBe(false);
    expect(heard).toHaveBeenCalledTimes(1);
  });
});
