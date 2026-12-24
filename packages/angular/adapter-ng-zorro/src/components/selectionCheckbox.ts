/** NG-ZORRO selection control with the binding's native-input contract. */
import type { Attrs } from "@adapttable/angular";
import { AdaptAttrs } from "@adapttable/angular/adapter";
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  Injector,
  input,
  viewChild,
} from "@angular/core";
import { NzCheckboxComponent, NzCheckboxModule } from "ng-zorro-antd/checkbox";

/** @internal */
@Component({
  selector: "adapt-selection-checkbox",
  imports: [AdaptAttrs, NzCheckboxModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  styles: `
    :host-context([data-adapttable-part="card"]) label,
    :host-context([data-adapttable-part="group-card"]) label {
      min-width: 44px;
      min-height: 44px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
  `,
  template: `
    <label
      nz-checkbox
      [nzChecked]="attrs().checked === true"
      [nzIndeterminate]="attrs().indeterminate === true"
      [nzDisabled]="attrs().disabled === true"
      [adaptAttrs]="inputAttrs()"
      [adaptAttrsTarget]="inputElement()"
      (nzCheckedChange)="change()"
      (click)="$event.stopPropagation()"
    ></label>
  `,
})
export class AdaptSelectionCheckbox {
  readonly attrs = input.required<Attrs>();
  readonly part = input<string>();
  readonly className = input<string>();

  private readonly injector = inject(Injector);
  private readonly checkbox = viewChild(NzCheckboxComponent);
  protected readonly inputElement = computed(
    (): HTMLInputElement | null =>
      this.checkbox()?.inputElement?.nativeElement ?? null
  );

  /** NZ owns change dispatch; refs, keyboard handlers and native mixed state remain intact. */
  protected readonly inputAttrs = computed((): Attrs => ({
    ...this.attrs(),
    onChange: undefined,
    "data-adapttable-part": this.part() ?? this.attrs()["data-adapttable-part"],
    class: ["ant-checkbox-input", this.attrs().class, this.className()]
      .filter(Boolean)
      .join(" "),
  }));

  protected change(): void {
    const change = this.attrs().onChange;
    if (this.attrs().disabled !== true && typeof change === "function") {
      (change as () => void)();
    }
    // NG-ZORRO flips its box before the host has agreed.
    afterNextRender(
      () => {
        const { checked, indeterminate } = this.attrs();
        if (checked === undefined) return;
        this.checkbox()?.writeValue(checked === true);
        const element = this.inputElement();
        if (element) element.indeterminate = indeterminate === true;
      },
      { injector: this.injector }
    );
  }
}
