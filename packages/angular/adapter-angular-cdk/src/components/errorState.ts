/**
 * Load failure, with a retry when the source can ask again.
 */
import type { TableLabels } from "@adapttable/angular";
import { A11yModule } from "@angular/cdk/a11y";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";

/**
 * The error a table shows in place of its rows.
 *
 * @public
 */
@Component({
  imports: [A11yModule],
  selector: "adapt-error-state",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="alert" data-adapttable-part="error">
      <strong>{{ labels().errorTitle }}</strong>
      <p>{{ labels().errorMessage }}</p>
      <small>{{ error().message }}</small>
      @if (retry(); as retry) {
        <button
          cdkMonitorElementFocus
          data-adapttable-cdk-control
          type="button"
          data-adapttable-part="retry-button"
          [disabled]="retrying()"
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
