/**
 * Run a host's bulk action against selected ids, confirming first when the
 * action asks to, over `@adapttable/core`'s bulk action runner.
 */
import type {
  BulkAction,
  BulkActionContext,
  BulkActionOutcome,
  ConfirmHandler,
} from "@adapttable/core";
import { createBulkActionRunner } from "@adapttable/core/binding";
import { computed, type MaybeRefOrGetter, type Ref, toValue, watch } from "vue";

import { useExternalStore } from "../store";

/**
 * How a bulk action runner confirms and reports.
 *
 * @public
 */
export interface UseBulkActionRunnerOptions {
  /** Confirmation handler for actions that declare a `confirm` block. */
  readonly confirm: ConfirmHandler;
  /** Cancel label for confirm dialogs. */
  readonly cancelLabel: string;
  /** Called after every run with its outcome, success or failure. */
  readonly onComplete?: (outcome: BulkActionOutcome) => void;
}

/**
 * A bulk action runner's state and its run function.
 *
 * @public
 */
export interface BulkActionRunner {
  /** Key of the action currently running, or `null`. */
  readonly pending: Readonly<Ref<string | null>>;
  /** The value the last run rejected with, or `null`; cleared on the next run. */
  readonly error: Readonly<Ref<unknown>>;
  /**
   * Run a bulk action against the given ids, confirming first if needed.
   * Omit `context` for the plain page-selection scope.
   */
  readonly run: (
    action: BulkAction,
    ids: string[],
    context?: BulkActionContext
  ) => void;
}

/**
 * A headless bulk action runner for a host's own bulk bar.
 *
 * @param options - The confirm handler, cancel label and completion callback,
 *   as a value, ref or getter.
 * @returns See {@link BulkActionRunner}.
 *
 * @public
 */
export function useBulkActionRunner(
  options: MaybeRefOrGetter<UseBulkActionRunnerOptions>
): BulkActionRunner {
  const runner = createBulkActionRunner({ ...toValue(options) });
  watch(
    () => toValue(options),
    (next) => runner.configure({ ...next }),
    { flush: "sync" }
  );
  const snapshot = useExternalStore(runner);
  return {
    pending: computed(() => snapshot.value.pending),
    error: computed(() => snapshot.value.error),
    run: runner.run,
  };
}
