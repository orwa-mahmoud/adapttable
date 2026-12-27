import {
  type BulkActionRunnerState,
  injectBulkActionRunner,
} from "@adapttable/angular";
import type {
  BulkBarSlotProps,
  SelectionState,
} from "@adapttable/core/binding";
import { DestroyRef, inject, Injector, type Signal } from "@angular/core";

import { keepFocusNear } from "../focus/keepFocusNear";

/**
 * The bulk bar's runner, and the bar's own Clear.
 *
 * @public
 */
export interface BulkBarRunner extends BulkActionRunnerState {
  /** Clear the selection; focus stays in the table when the bar goes. */
  readonly clear: () => void;
}

/**
 * Runs a kit's bulk bar against its live props. Confirmation and labels are
 * read when the action runs; only a successful outcome clears selection.
 *
 * @public
 */
export function injectBulkBarRunner(
  props: Signal<BulkBarSlotProps<SelectionState>>
): BulkBarRunner {
  const destroyRef = inject(DestroyRef);
  const injector = inject(Injector);
  const runner = injectBulkActionRunner({
    confirm: (request) => props().confirm(request),
    get cancelLabel() {
      return props().labels.cancel;
    },
    onComplete: (outcome) => {
      if (!destroyRef.destroyed && outcome.status === "success") {
        props().selection.clear();
      }
    },
  });
  return {
    ...runner,
    clear: () => {
      keepFocusNear("bulk-bar", injector);
      props().selection.clear();
    },
  };
}
