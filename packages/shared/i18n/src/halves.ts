/**
 * The two halves of a language. A table loads the first; the assistant and
 * the approval strip bring the second, so a table without them never
 * downloads their strings.
 */
import type { TableLabels } from "@adapttable/core";
import type { ASSISTANT_LABELS } from "@adapttable/core/binding";

/**
 * The strings the assistant and its proposals draw, in one language.
 *
 * @public
 */
export type AssistantLocaleLabels = Required<
  Pick<TableLabels, keyof typeof ASSISTANT_LABELS>
>;

/**
 * Every string of a table but the assistant's, in one language.
 *
 * @public
 */
export type TableLocaleLabels = Omit<
  Required<TableLabels>,
  keyof AssistantLocaleLabels
>;
