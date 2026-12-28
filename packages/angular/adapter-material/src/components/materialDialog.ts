/** Material dialog lifecycle shared by this kit's modal surfaces. */
import {
  restoreFocusSoon,
  watchClickedOpener,
} from "@adapttable/angular/adapter";
import { Dialog } from "@angular/cdk/dialog";
import { DOCUMENT } from "@angular/common";
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
  type TemplateRef,
  viewChild,
} from "@angular/core";
import {
  MatDialog,
  MatDialogModule,
  type MatDialogRef,
  MatDialogState,
} from "@angular/material/dialog";
import type { Subscription } from "rxjs";

let nextOverlayId = 0;

/** @internal */
@Component({
  selector: "adapt-material-dialog",
  imports: [MatDialogModule],
  // Its own, so that they open through the overlay services of the table.
  providers: [Dialog, MatDialog],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-template #content><ng-content /></ng-template>`,
})
export class AdaptMaterialDialog {
  readonly open = input(true);
  readonly label = input.required<string>();
  readonly dir = input<"ltr" | "rtl">("ltr");
  readonly sheet = input(false);
  readonly backdropClassName = input<string>();
  readonly dismiss = output<void>();
  private readonly dialog = inject(MatDialog);
  private readonly document = inject(DOCUMENT);
  private readonly backdropClass = `adapt-material-backdrop-${String(++nextOverlayId)}`;
  private readonly content =
    viewChild.required<TemplateRef<unknown>>("content");
  private current: MatDialogRef<unknown> | undefined;
  private closed: Subscription | undefined;
  private opener: HTMLElement | null = null;
  /** The button whose click asked for the dialog, before focus has moved. */
  private readonly openers = watchClickedOpener(this.document);

  constructor() {
    afterRenderEffect(() => {
      const open = this.open();
      const label = this.label();
      const dir = this.dir();
      const sheet = this.sheet();
      const marker = this.backdropClassName();
      if (!open) {
        this.close();
        return;
      }
      const sheetPosition =
        dir === "rtl" ? { left: "0", top: "0" } : { right: "0", top: "0" };
      const position = sheet ? sheetPosition : {};
      const width = sheet ? "420px" : "520px";
      const height = sheet ? "100%" : "";
      if (this.current) {
        // A label or direction update must not destroy the open form or its focus.
        const container = this.document.getElementById(this.current.id);
        container?.setAttribute("aria-label", label);
        container?.closest(".cdk-overlay-pane")?.setAttribute("dir", dir);
        this.current.updatePosition(position).updateSize(width, height);
      } else {
        this.opener = this.openers.current();
        const ref = this.dialog.open(this.content(), {
          ariaLabel: label,
          direction: dir,
          hasBackdrop: true,
          backdropClass: ["cdk-overlay-dark-backdrop", this.backdropClass],
          restoreFocus: true,
          autoFocus: "first-tabbable",
          maxWidth: "calc(100vw - 16px)",
          width,
          height,
          position,
          panelClass: [
            "adapt-material-overlay",
            sheet ? "adapt-material-sheet" : "adapt-material-dialog",
          ],
        });
        this.current = ref;
        this.closed = ref.afterClosed().subscribe(() => {
          if (this.current !== ref) return;
          this.current = undefined;
          this.closed = undefined;
          this.dismiss.emit();
          this.returnFocus();
        });
      }
      const backdrop = this.document.querySelector<HTMLElement>(
        `.${this.backdropClass}`
      );
      if (marker && backdrop) {
        backdrop.classList.add(marker);
        backdrop.dataset.state = "open";
      }
    });
    inject(DestroyRef).onDestroy(() => {
      this.openers.stop();
      this.close();
    });
  }

  private close(): void {
    const ref = this.current;
    this.current = undefined;
    this.closed?.unsubscribe();
    this.closed = undefined;
    if (ref && ref.getState() !== MatDialogState.CLOSED) ref.close();
    this.returnFocus();
  }

  /**
   * The opener recorded at open time. A rebuild of the toolbar can detach
   * that node while a button with the same kit class is still on the page.
   */
  private liveOpener(): HTMLElement | null {
    const opener = this.opener;
    if (!opener) return null;
    if (opener.isConnected) return opener;
    for (const name of opener.classList) {
      if (!name.startsWith("adapt-")) continue;
      const found = this.document.querySelector<HTMLElement>(
        `button.${CSS.escape(name)}`
      );
      if (found) return found;
    }
    return null;
  }

  /** Put focus back on the opener, including after the overlay finishes leaving. */
  private returnFocus(): void {
    const opener = this.liveOpener();
    this.opener = null;
    if (!opener?.isConnected) return;
    opener.focus();
    restoreFocusSoon(opener);
  }
}
