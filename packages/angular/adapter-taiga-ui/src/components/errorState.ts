import { type TableLabels } from "@adapttable/angular";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { TuiAppearance } from "@taiga-ui/core";

import { TAIGA_CONTROLS } from "../taigaControls";

/**
 * Load failure, with a retry when the source can ask again.
 */

/**
 * The error a table shows in place of its rows.
 *
 * @public
 */
@Component({
  imports: [...TAIGA_CONTROLS, TuiAppearance],
  selector: "adapt-error-state",
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    /* Taiga's large notification: its spacing, type and corners. */
    [data-adapttable-part="error"] {
      display: grid;
      justify-items: start;
      gap: 0.5rem;
      box-sizing: border-box;
      min-block-size: var(--tui-height-l);
      padding: 1rem var(--tui-padding-l);
      border-radius: var(--tui-radius-l);
      font: var(--tui-typography-body-m);
      text-align: start;
    }
    [data-adapttable-part="error"] > p {
      margin: 0;
    }
  `,
  template: `
    <div tuiAppearance="negative" role="alert" data-adapttable-part="error">
      <strong>{{ labels().errorTitle }}</strong>
      <p>{{ labels().errorMessage }}</p>
      <small>{{ error().message }}</small>
      @if (retry(); as retry) {
        <button
          tuiButton
          size="s"
          appearance="secondary"
          type="button"
          data-taiga-part="retry-button"
          [disabled]="retrying()"
          data-adapttable-part="retry-button"
          (click)="retry()"
        >
          {{ labels().retry }}
        </button>
      }
    </div>
  `,
})
export class AdaptErrorState {
  /** The failure to surface. */
  readonly error = input.required<Error>();
  /** Labels for the heading, the message and the retry. */
  readonly labels = input.required<Required<TableLabels>>();
  /**
   * Ask the source to try again, or absent when it cannot — a static row
   * list has nothing to re-fetch.
   */
  readonly retry = input<(() => void) | undefined>();
  /** Whether a retry is on its way. */
  readonly retrying = input(false);
}
