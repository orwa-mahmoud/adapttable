import type { TableLabels } from "@adapttable/core";
import { loadLabels } from "@adapttable/i18n";
import { ar } from "@adapttable/i18n/locales/ar";
import { en } from "@adapttable/i18n/locales/en";

/** The languages the demos switch between: English, and Arabic for right to left. */
const bundled: Readonly<Record<string, Required<TableLabels>>> = { ar, en };

/** The language the address asks for, when it is another one: it is fetched. */
const asked =
  typeof window === "undefined"
    ? null
    : new URLSearchParams(window.location.search).get("locale");
const fetched =
  asked !== null && !(asked in bundled) ? await loadLabels(asked) : undefined;

/** The labels of a demo: every page loads two languages, and the one asked for. */
export const getLabels = (locale: string): Required<TableLabels> =>
  bundled[locale] ?? (locale === asked ? fetched : undefined) ?? en;
