// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Load failure, with a retry when the source can ask again.
 */
import type { TableLabels } from "@adapttable/angular";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";

/**
 * The error a table shows in place of its rows.
 *
 * @public
 */
@Component({
  selector: "adapt-error-state",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="alert alert-danger" role="alert" data-adapttable-part="error">
      <strong class="alert-heading">{{ labels().errorTitle }}</strong>
      <p>{{ labels().errorMessage }}</p>
      <p>
        <small>{{ error().message }}</small>
      </p>
      @if (retry(); as retry) {
        <button
          class="btn btn-outline-secondary btn-sm"
          type="button"
          data-ngx-bootstrap-part="retry-button"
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
