/** Shared class logic for kit-specific command-palette templates. */
import { ChangeDetectionStrategy, Component, input } from "@angular/core";

/** Read a controlled combobox value from a native input event. @public */
export function commandPaletteInputValue(event: Event): string {
  return (event.target as HTMLInputElement).value;
}

/** Shown when the query matches nothing. @public */
@Component({
  selector: "adapt-command-empty",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p data-adapttable-part="command-empty">{{ props().message }}</p>
  `,
})
export class AdaptCommandEmpty {
  /** The empty line. */
  readonly props = input.required<{ readonly message: string }>();
}
