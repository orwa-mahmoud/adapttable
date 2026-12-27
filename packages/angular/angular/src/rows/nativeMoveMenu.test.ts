/** A row's move menu: asking before a move, and how the question ends. */
import type { RowMoveMenuSlotProps } from "@adapttable/core/binding";
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdaptNativeMoveMenu } from "./nativeMoveMenu";

const onConfirm = vi.fn();
const onCancel = vi.fn();
const QUESTION: NonNullable<RowMoveMenuSlotProps["confirmation"]> = {
  title: "Move row?",
  description: "Move Ada under Grace",
  confirmLabel: "Move",
  cancelLabel: "Cancel",
  onConfirm,
  onCancel,
};

@Component({
  imports: [AdaptNativeMoveMenu],
  template: `
    <details #menu="adaptNativeMoveMenu" [adaptNativeMoveMenu]="props()">
      <summary>Move</summary>
      <button type="button" (click)="menu.choose(move)">Under Grace</button>
      <button type="button" (click)="menu.finish(yes)">Yes</button>
    </details>
  `,
})
class Host {
  readonly asks = signal(true);
  readonly props = signal<RowMoveMenuSlotProps>({ label: "Move", items: [] });
  readonly yes = onConfirm;
  /** What a table's destination does: ask first when the policy says so. */
  readonly move = vi.fn(() => {
    if (this.asks())
      this.props.set({ label: "Move", items: [], confirmation: QUESTION });
  });
}

async function mount() {
  const fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement as HTMLElement);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const details = document.querySelector("details")!;
  const [destination, yes] = [...document.querySelectorAll("button")];
  details.open = true;
  return {
    fixture,
    details,
    destination: destination!,
    yes: yes!,
    host: fixture.componentInstance,
    summary: document.querySelector("summary")!,
  };
}

function escape(target: EventTarget): KeyboardEvent {
  const event = new KeyboardEvent("keydown", {
    key: "Escape",
    bubbles: true,
    cancelable: true,
  });
  target.dispatchEvent(event);
  return event;
}

afterEach(() => {
  TestBed.resetTestingModule();
  document.body.innerHTML = "";
});

describe("a row's move menu", () => {
  it("closes onto its button once a move needs no question", async () => {
    const { fixture, details, destination, host, summary } = await mount();
    host.asks.set(false);
    destination.click();
    await fixture.whenStable();
    expect(host.move).toHaveBeenCalledTimes(1);
    expect(details.open).toBe(false);
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(summary);
    });
  });

  it("closes on Escape before a choice, and leaves the key once shut", async () => {
    const { details, destination, host, summary } = await mount();
    const heard = vi.fn();
    document.body.addEventListener("keydown", heard);
    expect(escape(destination).defaultPrevented).toBe(true);
    expect(details.open).toBe(false);
    expect(host.move).not.toHaveBeenCalled();
    expect(heard).not.toHaveBeenCalled();
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(summary);
    });
    expect(escape(summary).defaultPrevented).toBe(false);
    expect(heard).toHaveBeenCalledTimes(1);
    document.body.removeEventListener("keydown", heard);
  });

  it("stays open to ask, and takes Escape anywhere on the page as no", async () => {
    const { fixture, details, destination, summary } = await mount();
    destination.click();
    await fixture.whenStable();
    expect(details.open).toBe(true);
    expect(onCancel).not.toHaveBeenCalled();

    expect(escape(document.body).defaultPrevented).toBe(true);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(details.open).toBe(false);
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(summary);
    });
    // Its own closing answers nothing a second time.
    details.dispatchEvent(new Event("toggle"));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("answers no when the reader closes it on the question, yes only once", async () => {
    const { fixture, details, destination, yes } = await mount();
    destination.click();
    await fixture.whenStable();
    details.open = false;
    details.dispatchEvent(new Event("toggle"));
    expect(onCancel).toHaveBeenCalledTimes(1);

    details.open = true;
    details.dispatchEvent(new Event("toggle"));
    yes.click();
    yes.click();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
