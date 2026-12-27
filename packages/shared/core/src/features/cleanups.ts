/**
 * Run every cleanup. A failure is recorded and the rest still run.
 *
 * @param cleanups - The cleanups, in the order the binding chose.
 * @returns The failures, in the order they were thrown.
 *
 * @public
 */
export function invokeCleanups(
  cleanups: readonly (() => void)[]
): readonly unknown[] {
  const failures: unknown[] = [];
  for (const cleanup of cleanups) {
    try {
      cleanup();
    } catch (error) {
      failures.push(error);
    }
  }
  return failures;
}

/** Rethrow the first of these failures, if any. */
export function rethrowFirst(failures: readonly unknown[]): void {
  if (failures.length > 0) throw failures[0];
}
