/**
 * What the browser's own `<dialog>` and `<details>` need to serve as the
 * assistant's sheet and examples menu, for a kit with no overlay of its own.
 */
import {
  afterRenderEffect,
  Directive,
  ElementRef,
  inject,
  input,
} from "@angular/core";

import type {
  TableAssistantMenuProps,
  TableAssistantSheetProps,
} from "./assistantSlots";

/** Open or close a dialog; `true` when this call opened it. */
function syncDialog(dialog: HTMLDialogElement, open: boolean): boolean {
  if (open === dialog.open) return false;
  if (open) {
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.open = true;
    return true;
  }
  if (typeof dialog.close === "function") dialog.close();
  else dialog.open = false;
  return false;
}

/**
 * The assistant's sheet as a native modal dialog: it follows the open state,
 * gives the message box the focus, and closes through the assistant.
 *
 * @public
 */
@Directive({
  selector: "dialog[adaptNativeSheet]",
  host: { "(cancel)": "cancel($event)" },
})
export class AdaptNativeSheet {
  /** The sheet's props. */
  readonly adaptNativeSheet = input.required<TableAssistantSheetProps>();

  constructor() {
    const dialog =
      inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;
    afterRenderEffect(() => {
      if (!syncDialog(dialog, this.adaptNativeSheet().open)) return;
      dialog
        .querySelector<HTMLElement>('[data-adapttable-part="assistant-input"]')
        ?.focus();
    });
  }

  protected cancel(event: Event): void {
    event.preventDefault();
    this.adaptNativeSheet().onClose();
  }
}

/**
 * The assistant's examples as a native disclosure: a blocked one stays shut,
 * and choosing an entry or pressing Escape closes it back onto its summary.
 *
 * @public
 */
@Directive({
  selector: "details[adaptNativeExamples]",
  exportAs: "adaptNativeExamples",
  host: { "(click)": "press($event)", "(keydown)": "keyed($event)" },
})
export class AdaptNativeExamples {
  /** The menu's props. */
  readonly adaptNativeExamples = input.required<TableAssistantMenuProps>();

  private readonly details =
    inject<ElementRef<HTMLDetailsElement>>(ElementRef).nativeElement;

  /** Close the list, then use one example. */
  select(id: string): void {
    if (this.adaptNativeExamples().disabled) return;
    this.close();
    this.adaptNativeExamples().onSelect(id);
  }

  protected press(event: Event): void {
    if (!this.adaptNativeExamples().disabled) return;
    const summary = this.details.querySelector("summary");
    if (summary?.contains(event.target as Node)) event.preventDefault();
  }

  protected keyed(event: KeyboardEvent): void {
    if (event.key !== "Escape" || !this.details.open) return;
    event.preventDefault();
    event.stopPropagation();
    this.close();
  }

  private close(): void {
    this.details.open = false;
    this.details.querySelector("summary")?.focus();
  }
}
