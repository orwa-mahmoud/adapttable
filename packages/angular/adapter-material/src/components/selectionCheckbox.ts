/** Angular Material selection control with the binding's native-input contract. */
import type { Attrs } from "@adapttable/angular";
import { AdaptAttrs } from "@adapttable/angular/adapter";
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  viewChild,
} from "@angular/core";
import { MatCheckbox, MatCheckboxModule } from "@angular/material/checkbox";

/** @internal */
@Component({
  selector: "adapt-selection-checkbox",
  imports: [AdaptAttrs, MatCheckboxModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  styles: `
    :host-context([data-adapttable-part="card"]) mat-checkbox,
    :host-context([data-adapttable-part="group-card"]) mat-checkbox {
      --mat-checkbox-state-layer-size: 44px;
    }
  `,
  template: `
    <mat-checkbox
      [checked]="attrs().checked === true"
      [indeterminate]="attrs().indeterminate === true"
      [disabled]="attrs().disabled === true"
      [aria-label]="textAttribute('aria-label')"
      [aria-labelledby]="textAttribute('aria-labelledby') || null"
      [aria-describedby]="textAttribute('aria-describedby')"
      [adaptAttrs]="inputAttrs()"
      [adaptAttrsTarget]="inputElement()"
      (change)="change($event.source)"
      (click)="$event.stopPropagation()"
    ></mat-checkbox>
  `,
})
export class AdaptSelectionCheckbox {
  readonly attrs = input.required<Attrs>();
  readonly part = input<string>();
  readonly className = input<string>();

  private readonly injector = inject(Injector);
  private readonly checkboxElement = viewChild<
    MatCheckbox,
    ElementRef<HTMLElement>
  >(MatCheckbox, { read: ElementRef });
  protected readonly inputElement = computed(
    () =>
      this.checkboxElement()?.nativeElement.querySelector<HTMLInputElement>(
        "input"
      ) ?? null
  );

  /** Material owns these attributes on its native input in every render. */
  protected textAttribute(name: string): string {
    const value = this.attrs()[name];
    return typeof value === "string" ? value : "";
  }

  /** Material owns change dispatch; refs, keyboard handlers and native mixed state remain intact. */
  protected readonly inputAttrs = computed((): Attrs => {
    const attrs = { ...this.attrs() };
    // Leave Material as the sole writer of its native accessibility inputs.
    delete attrs["aria-label"];
    delete attrs["aria-labelledby"];
    delete attrs["aria-describedby"];
    return {
      ...attrs,
      onChange: undefined,
      "data-adapttable-part":
        this.part() === "checkbox"
          ? undefined
          : (this.part() ?? attrs["data-adapttable-part"]),
      class: [
        "mdc-checkbox__native-control",
        "adapt-material-checkbox",
        attrs.class,
        this.className(),
      ]
        .filter(Boolean)
        .join(" "),
    };
  });

  protected change(box: MatCheckbox): void {
    const change = this.attrs().onChange;
    if (this.attrs().disabled !== true && typeof change === "function") {
      (change as () => void)();
    }
    // Material flips its box before the host has agreed.
    afterNextRender(
      () => {
        const { checked, indeterminate } = this.attrs();
        if (checked === undefined) return;
        box.checked = checked === true;
        box.indeterminate = indeterminate === true;
      },
      { injector: this.injector }
    );
  }
}
