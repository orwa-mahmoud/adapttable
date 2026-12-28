/** Accessible names for the actual native Brain popover pane. */
import { FlexibleConnectedPositionStrategy } from "@angular/cdk/overlay";
import { DOCUMENT } from "@angular/common";
import {
  afterEveryRender,
  Directive,
  effect,
  forwardRef,
  inject,
  Injector,
  input,
  untracked,
} from "@angular/core";
import {
  BrnOverlay,
  provideBrnOverlayDefaultOptions,
} from "@spartan-ng/brain/overlay";
import {
  BRN_POPOVER_OVERLAY_DEFAULT_OPTIONS,
  BrnPopover,
} from "@spartan-ng/brain/popover";

/** Brain exposes the pane id and state, but no accessible-name input. @internal */
@Directive({
  selector:
    "[brnPopover][adaptHlmPopoverLabel],[adaptHlmPopover][adaptHlmPopoverLabel]",
})
export class HlmPopoverLabel {
  readonly adaptHlmPopoverLabel = input.required<string>();
  readonly label = this.adaptHlmPopoverLabel;
  private readonly popover = inject(BrnPopover, { self: true });
  private readonly document = inject(DOCUMENT);

  constructor() {
    const update = (): void => {
      const label = this.label();
      const pane = this.document.getElementById(this.popover.id());
      // Native CDK right offsets use the window viewport. A root scrollbar
      // gutter must not make the top-layer containing block narrower.
      // Only non-flexible hosts span the viewport; other hosts bound the pane.
      const host = pane?.closest<HTMLElement>("[popover]");
      if (host?.style.width === "100%" && this.document.defaultView) {
        const inlineSize = `${String(this.document.defaultView.innerWidth)}px`;
        if (host.style.inlineSize !== inlineSize)
          host.style.setProperty("inline-size", inlineSize, "important");
      }
      // CDK computes physical right offsets against innerWidth. The native
      // top layer's containing block excludes a reserved root gutter, so a
      // right-anchored host otherwise lands one gutter too far left.
      if (host && this.document.defaultView) {
        const rightAnchored =
          host.style.right !== "" &&
          host.style.right !== "auto" &&
          (host.style.left === "" || host.style.left === "auto");
        const gutter = rightAnchored
          ? Math.max(
              0,
              this.document.defaultView.innerWidth -
                this.document.documentElement.getBoundingClientRect().width
            )
          : 0;
        host.style.translate = `${String(gutter)}px`;
      }
      if (pane && pane.getAttribute("aria-label") !== label)
        pane.setAttribute("aria-label", label);
    };
    const injector = inject(Injector);
    const viewport = this.document.defaultView;
    // Every row menu carries this directive, so only an open one listens.
    effect((onCleanup) => {
      if (this.popover.stateComputed() !== "open") return;
      const rendered = untracked(() => afterEveryRender(update, { injector }));
      viewport?.addEventListener("resize", update);
      onCleanup(() => {
        rendered.destroy();
        viewport?.removeEventListener("resize", update);
      });
    });
  }
}

/**
 * Brain's popover for a panel that can be wider than the room beside its
 * button, as on a phone: the panel keeps its width and shifts until it stands
 * inside the screen. Brain gives it the room that is left instead.
 *
 * @internal
 */
@Directive({
  selector: "[adaptHlmPopover]",
  providers: [
    { provide: BrnPopover, useExisting: forwardRef(() => HlmPopover) },
    { provide: BrnOverlay, useExisting: forwardRef(() => HlmPopover) },
    provideBrnOverlayDefaultOptions(BRN_POPOVER_OVERLAY_DEFAULT_OPTIONS),
  ],
})
export class HlmPopover extends BrnPopover {
  private readonly page = inject(DOCUMENT);

  protected override getPositionStrategy() {
    const strategy = super.getPositionStrategy();
    if (strategy instanceof FlexibleConnectedPositionStrategy) {
      const width = this.page.documentElement.clientWidth;
      // CDK's RTL offsets must also leave room for a classic scrollbar.
      const scrollbar =
        width > 0
          ? Math.max(0, (this.page.defaultView?.innerWidth ?? width) - width)
          : 0;
      strategy.withViewportMargin(8 + scrollbar).withPush(true);
    }
    return strategy;
  }
}
