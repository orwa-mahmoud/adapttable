import type { TableLabels } from "@adapttable/core";
import { ar } from "@adapttable/i18n/locales/ar";
import { en } from "@adapttable/i18n/locales/en";

/**
 * The label sets the demos show: English, and Arabic for the right-to-left
 * pages. `@adapttable/i18n/catalog` answers for every bundled language and so
 * loads all twenty; a page with two imports the two.
 */
export const getLabels = (locale: string): Required<TableLabels> =>
  locale === "ar" ? ar : en;
