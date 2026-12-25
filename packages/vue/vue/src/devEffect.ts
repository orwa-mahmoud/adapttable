import { watchEffect } from "vue";

/**
 * A development-only effect: it runs after each render, once every feature
 * has published what it asks for, and says what a table is missing.
 *
 * Call it as a statement of its own. The production build drops the call and
 * everything in it.
 *
 * @param effect - Reads the table and calls `devWarn`.
 */
export function devEffect(effect: () => void): void {
  watchEffect(effect, { flush: "post" });
}
