/** Shared class logic for kit-specific command-palette templates. */
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  inject,
  input,
} from "@angular/core";

/** Read a controlled combobox value from a native input event. @public */
export function commandPaletteInputValue(event: Event): string {
  return (event.target as HTMLInputElement).value;
}

/**
 * What a kit's command search box is given.
 *
 * @public
 */
export interface CommandInputSlotProps {
  /** The combobox props the chrome computed. */
  readonly inputProps: {
    readonly value: string;
    readonly onChange: (next: string) => void;
    readonly onKeyDown: (event: KeyboardEvent) => void;
    readonly ref: (element: HTMLInputElement | null) => void;
    readonly "aria-controls": string;
    readonly "aria-activedescendant": string | undefined;
    readonly "aria-label": string;
    readonly placeholder: string;
  };
}

/**
 * The input of a kit's command search box. It hands itself to the palette,
 * which gives it the focus, and hands on what is typed and pressed.
 *
 * @public
 */
@Directive({
  selector: "input[adaptCommandField]",
  host: {
    "(input)": "adaptCommandField().inputProps.onChange(field.value)",
    "(keydown)": "adaptCommandField().inputProps.onKeyDown($event)",
  },
})
export class AdaptCommandField {
  /** The search box's props. */
  readonly adaptCommandField = input.required<CommandInputSlotProps>();

  protected readonly field =
    inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;

  constructor() {
    afterNextRender(() => {
      this.adaptCommandField().inputProps.ref(this.field);
    });
  }
}

/**
 * What a kit's command row is given.
 *
 * @public
 */
export interface CommandItemSlotProps {
  /** The command this row runs. */
  readonly command: { readonly label: string; readonly disabled?: boolean };
  /** Whether the highlight is on this row. */
  readonly active: boolean;
  /** The option's own props. */
  readonly itemProps: {
    readonly id: string;
    readonly "aria-selected": boolean;
    readonly "aria-disabled": boolean | undefined;
    readonly onClick: () => void;
    readonly onMouseEnter: () => void;
  };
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
