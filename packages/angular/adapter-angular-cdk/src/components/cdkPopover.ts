/** Shared CDK disclosure primitive owned by this neutral adapter. */
import { eventOrigin, isComposingKey } from "@adapttable/angular/adapter";
import { BidiModule } from "@angular/cdk/bidi";
import {
  CdkConnectedOverlay,
  type ConnectedPosition,
  OverlayModule,
} from "@angular/cdk/overlay";
import { NgTemplateOutlet } from "@angular/common";
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  input,
  model,
  type TemplateRef,
  viewChild,
} from "@angular/core";

/** Template context for the trigger of a CDK disclosure. */
export interface CdkPopoverTriggerContext {
  /** Toggle the controlled disclosure. */
  readonly $implicit: () => void;
  /** Whether the portal is attached. */
  readonly open: boolean;
}

/** Adapter-owned, backdrop-free CDK connected overlay. @public */
@Component({
  selector: "adapt-cdk-popover",
  imports: [BidiModule, OverlayModule, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <span
      #anchor
      cdkOverlayOrigin
      #origin="cdkOverlayOrigin"
      [dir]="dir()"
      style="display: inline-flex"
    >
      <ng-container
        [ngTemplateOutlet]="trigger()"
        [ngTemplateOutletContext]="{ $implicit: toggle, open: open() }"
      />
      <ng-template
        cdkConnectedOverlay
        [cdkConnectedOverlayOrigin]="origin"
        [cdkConnectedOverlayOpen]="open()"
        [cdkConnectedOverlayHasBackdrop]="false"
        [cdkConnectedOverlayDisableClose]="true"
        [cdkConnectedOverlayPositions]="positions"
        [cdkConnectedOverlayViewportMargin]="8"
        [cdkConnectedOverlayPush]="true"
        cdkConnectedOverlayPanelClass="adapt-cdk-overlay"
        (overlayOutsideClick)="outside($event)"
        (overlayKeydown)="keydown($event)"
        (detach)="close()"
      >
        <div class="adapt-cdk-surface" [dir]="dir()">
          <ng-container [ngTemplateOutlet]="content()" />
        </div>
      </ng-template>
    </span>
  `,
})
export class AdaptCdkPopover {
  readonly trigger = input.required<TemplateRef<CdkPopoverTriggerContext>>();
  readonly content = input.required<TemplateRef<unknown>>();
  readonly dir = input<"ltr" | "rtl">("ltr");
  readonly open = model(false);
  readonly toggle = (): void => {
    this.open.update((value) => !value);
  };
  private readonly connectedOverlay = viewChild(CdkConnectedOverlay);

  constructor() {
    afterRenderEffect(() => {
      const direction = this.dir();
      if (!this.open()) return;
      const overlay = this.connectedOverlay()?.overlayRef;
      if (!overlay) return;
      overlay.setDirection(direction);
      overlay.updatePosition();
    });
  }

  private readonly anchor =
    viewChild.required<ElementRef<HTMLElement>>("anchor");
  protected readonly positions: ConnectedPosition[] = [
    {
      originX: "start",
      originY: "bottom",
      overlayX: "start",
      overlayY: "top",
      offsetY: 4,
    },
    {
      originX: "start",
      originY: "top",
      overlayX: "start",
      overlayY: "bottom",
      offsetY: -4,
    },
  ];
  /** Close while keeping the host's open model synchronized. */
  close(): void {
    this.open.set(false);
  }
  /** Close from inside the content, which takes the focus away with it. */
  closeOntoTrigger(): void {
    this.close();
    this.anchor()
      .nativeElement.querySelector<HTMLElement>('button, [role="button"]')
      ?.focus();
  }
  protected outside(event: MouseEvent): void {
    const target = eventOrigin(event);
    if (target instanceof Node && this.anchor().nativeElement.contains(target))
      return;
    this.close();
  }
  protected keydown(event: KeyboardEvent): void {
    if (
      event.key !== "Escape" ||
      event.defaultPrevented ||
      isComposingKey(event)
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    this.closeOntoTrigger();
  }
}
