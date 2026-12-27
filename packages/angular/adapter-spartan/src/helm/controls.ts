/**
 * Package-owned Helm layer, adapted from Spartan 1.5 (MIT).
 * These directives are internal: applications customize the documented CSS
 * tokens and table classNames, never import the copied implementation.
 */
import { type Attrs } from "@adapttable/angular";
import {
  afterEveryRender,
  afterNextRender,
  afterRenderEffect,
  type AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  Directive,
  ElementRef,
  inject,
  Injector,
  input,
} from "@angular/core";
import { BrnButton } from "@spartan-ng/brain/button";
import { BrnCheckbox } from "@spartan-ng/brain/checkbox";
import {
  BrnFieldControl,
  BrnFieldControlDescribedBy,
} from "@spartan-ng/brain/field";
import { BrnInput } from "@spartan-ng/brain/input";
import { injectBrnProgress } from "@spartan-ng/brain/progress";
import { BrnSeparator } from "@spartan-ng/brain/separator";
import {
  BrnTooltip,
  provideBrnTooltipDefaultOptions,
} from "@spartan-ng/brain/tooltip";

/** Internal Helm button: behavior stays in Brain. */
@Directive({
  selector: "button[adaptHlmButton], a[adaptHlmButton]",
  hostDirectives: [{ directive: BrnButton, inputs: ["disabled"] }],
  host: { class: "at-spartan-button", "data-slot": "button" },
})
export class HlmButton {}

/** Internal Helm input, including textarea and native date/number fields. */
@Directive({
  selector: "[adaptHlmInput]",
  hostDirectives: [
    { directive: BrnInput, inputs: ["id", "forceInvalid"] },
    { directive: BrnFieldControlDescribedBy, inputs: ["aria-describedby"] },
  ],
  host: {
    class: "at-spartan-input",
    "data-slot": "input",
    "[attr.aria-invalid]":
      "control.forceInvalid() || field.invalid() ? 'true' : null",
  },
})
export class HlmInput {
  protected readonly control = inject(BrnInput);
  protected readonly field = inject(BrnFieldControl);
}

/**
 * The Helm native-select variant keeps native option semantics on the control
 * carrying the public part. This includes the keyboard multi-select editor.
 */
@Directive({
  selector: "select[adaptHlmNativeSelect]",
  hostDirectives: [
    BrnFieldControl,
    { directive: BrnFieldControlDescribedBy, inputs: ["aria-describedby"] },
  ],
  host: { class: "at-spartan-select", "data-slot": "native-select" },
})
export class HlmNativeSelect {}

/** Internal Helm option: use platform colors inside the native popup. */
@Directive({
  selector: "option[adaptHlmNativeOption]",
  host: { class: "at-spartan-option", "data-slot": "native-select-option" },
})
export class HlmNativeOption {}

/** Internal Helm badge: a pill for a count or a value that can be removed. */
@Directive({
  selector: "[adaptHlmBadge]",
  host: { class: "at-spartan-badge", "data-slot": "badge" },
})
export class HlmBadge {}

/** Internal Helm alert, in its destructive variant. */
@Directive({
  selector: "[adaptHlmAlert]",
  host: {
    class: "at-spartan-alert",
    "data-slot": "alert",
    "data-variant": "destructive",
  },
})
export class HlmAlert {}

/** Internal Helm separator: the role and orientation stay in Brain. */
@Directive({
  selector: "[adaptHlmSeparator]",
  hostDirectives: [
    { directive: BrnSeparator, inputs: ["orientation", "decorative"] },
  ],
  host: { class: "at-spartan-separator", "data-slot": "separator" },
})
export class HlmSeparator {}

/** Internal Helm card: one bordered surface. */
@Directive({
  selector: "[adaptHlmCard]",
  host: { class: "at-spartan-card", "data-slot": "card" },
})
export class HlmCard {}

/** Internal Helm card header: the line above the content. */
@Directive({
  selector: "[adaptHlmCardHeader]",
  host: { class: "at-spartan-card-header", "data-slot": "card-header" },
})
export class HlmCardHeader {}

/** Internal Helm card title. */
@Directive({
  selector: "[adaptHlmCardTitle]",
  host: { class: "at-spartan-card-title", "data-slot": "card-title" },
})
export class HlmCardTitle {}

/** Internal Helm card content. */
@Directive({
  selector: "[adaptHlmCardContent]",
  host: { class: "at-spartan-card-content", "data-slot": "card-content" },
})
export class HlmCardContent {}

/** Internal Helm card footer: the line below the content. */
@Directive({
  selector: "[adaptHlmCardFooter]",
  host: { class: "at-spartan-card-footer", "data-slot": "card-footer" },
})
export class HlmCardFooter {}

/** The Helm card and its parts, imported together. */
export const HLM_CARD = [
  HlmCard,
  HlmCardHeader,
  HlmCardTitle,
  HlmCardContent,
  HlmCardFooter,
] as const;

/** Internal Helm progress track: the value and its ARIA stay in Brain. */
@Directive({
  selector: "brn-progress[adaptHlmProgress]",
  host: { class: "at-spartan-progress", "data-slot": "progress" },
})
export class HlmProgress {}

/**
 * Internal Helm progress indicator. It fills from the start of the line in
 * either direction; with no value its stylesheet animates it instead.
 */
@Directive({
  selector: "brn-progress-indicator[adaptHlmProgressIndicator]",
  host: {
    class: "at-spartan-progress-indicator",
    "data-slot": "progress-indicator",
    "[style.inline-size.%]": "percent()",
  },
})
export class HlmProgressIndicator {
  private readonly progress = injectBrnProgress();
  /** How much of the track is filled, or nothing while that is unknown. */
  protected readonly percent = computed(() => {
    const value = this.progress.value();
    return value === null || value === undefined
      ? null
      : (value / this.progress.max()) * 100;
  });
}

/** Internal Helm tooltip: hover, focus and placement stay in Brain. */
@Directive({
  selector: "[adaptHlmTooltip]",
  hostDirectives: [
    { directive: BrnTooltip, inputs: ["brnTooltip: adaptHlmTooltip"] },
  ],
  providers: [
    provideBrnTooltipDefaultOptions({
      tooltipContentClasses: "at-spartan-tooltip",
      arrowClasses: () => "at-spartan-tooltip-arrow",
    }),
  ],
})
export class HlmTooltip {}

/** Give an element an attribute, or none, writing only what differs. */
function setOrRemove(
  element: HTMLElement,
  name: string,
  value: string | null
): void {
  if (element.getAttribute(name) === value) return;
  if (value === null) element.removeAttribute(name);
  else element.setAttribute(name, value);
}

/** Internal Helm checkbox style applied to Brain's focusable button. */
@Directive({ selector: "brn-checkbox[adaptHlmCheckbox]" })
export class HlmCheckbox implements AfterViewInit {
  private readonly checkbox = inject(BrnCheckbox);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** The record a host-held box shows, whatever a click made of it. */
  readonly held = input<Attrs | "">("", { alias: "adaptHlmCheckbox" });

  constructor() {
    const injector = inject(Injector);
    // Brain flips its box before the host has agreed.
    this.checkbox.checkedChange.subscribe(() => {
      afterNextRender(
        () => {
          const held = this.held();
          if (held === "" || held.checked === undefined) return;
          this.checkbox.checked.set(held.checked === true);
          this.checkbox.indeterminate.set(held.indeterminate === true);
        },
        { injector }
      );
    });
    afterRenderEffect(() => {
      this.checkbox.class();
      this.addStyleClass();
    });
    afterEveryRender(() => {
      this.describeButton();
    });
  }

  /** A server runs no render hook, and its page shows the box styled too. */
  ngAfterViewInit(): void {
    this.addStyleClass();
    this.describeButton();
  }

  private addStyleClass(): void {
    this.checkbox.checkbox().nativeElement.classList.add("at-spartan-checkbox");
  }

  private describeButton(): void {
    const host = this.host.nativeElement;
    const button = this.checkbox.checkbox().nativeElement;
    // Part markers move once; their absence on the host in later renders
    // must not remove the marker from the actual control.
    for (const name of ["data-adapttable-part", "data-spartan-part"]) {
      const value = host.getAttribute(name);
      if (value === null) continue;
      button.setAttribute(name, value);
      host.removeAttribute(name);
    }
    for (const name of ["aria-invalid", "aria-busy", "data-conflict"]) {
      setOrRemove(button, name, host.getAttribute(name));
    }
    setOrRemove(button, "value", host.getAttribute("data-value"));
    setOrRemove(
      button,
      "aria-required",
      this.checkbox.required() ? "true" : null
    );
  }
}

/** Selection attrs are translated to Brain inputs, rather than native inputs. */
@Component({
  selector: "adapt-spartan-selection",
  imports: [BrnCheckbox, HlmCheckbox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  styles: `
    :host-context([data-adapttable-part="card"]) label {
      display: inline-flex;
      min-width: 44px;
      min-height: 44px;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
  `,
  template: `<label
    ><brn-checkbox
      [adaptHlmCheckbox]="attrs()"
      data-spartan-part="checkbox"
      [class]="userClass() ?? ''"
      [checked]="attrs()['checked'] === true"
      [indeterminate]="attrs()['indeterminate'] === true"
      [disabled]="attrs()['disabled'] === true"
      [aria-label]="label()"
      (checkedChange)="toggle()"
  /></label>`,
})
export class SpartanSelection {
  readonly attrs = input.required<Attrs>();
  readonly class = input<string | undefined>();
  readonly userClass = this.class;

  protected label(): string {
    const label = this.attrs()["aria-label"];
    return typeof label === "string" ? label : "";
  }

  protected toggle(): void {
    const handler = this.attrs().onChange;
    if (typeof handler === "function") {
      (handler as (event: Event) => void)(new Event("change"));
    }
  }
}
