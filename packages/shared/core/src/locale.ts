/**
 * Locale tags — `@adapttable/core/locale`.
 *
 * The one locale-tag resolver every locale-shaped lookup shares. A label
 * package that only needs to pick a language imports `normalizeLocaleTag` or
 * `resolveLocaleTag` from here and loads nothing else; `resolveLabels` brings
 * the complete English strings with it. The two tag resolvers are also
 * exported from `@adapttable/core/binding`, from the same source module.
 *
 * @packageDocumentation
 */
export { resolveLabels } from "./labels";
export { normalizeLocaleTag, resolveLocaleTag } from "./utils/localeTag";

// Types this entry's own signatures hand back.
export type { TableLabels } from "./index";
