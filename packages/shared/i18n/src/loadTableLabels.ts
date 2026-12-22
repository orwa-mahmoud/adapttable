import type { TableLabels } from "@adapttable/core";
import type { FeatureLocaleLabels } from "@adapttable/core/binding";

import type { TableLocaleLabels } from "./halves";
import { type LocaleKey, resolveLocaleKey } from "./localeCatalog";

type Loader = () => Promise<TableLocaleLabels>;

/** One loader per bundled locale, so a bundler emits one chunk per language. */
const LOADERS = {
  en: () => import("./table/en").then((m) => m.enTable),
  ar: () => import("./table/ar").then((m) => m.arTable),
  cs: () => import("./table/cs").then((m) => m.csTable),
  de: () => import("./table/de").then((m) => m.deTable),
  es: () => import("./table/es").then((m) => m.esTable),
  fa: () => import("./table/fa").then((m) => m.faTable),
  fr: () => import("./table/fr").then((m) => m.frTable),
  he: () => import("./table/he").then((m) => m.heTable),
  hi: () => import("./table/hi").then((m) => m.hiTable),
  id: () => import("./table/id").then((m) => m.idTable),
  it: () => import("./table/it").then((m) => m.itTable),
  ja: () => import("./table/ja").then((m) => m.jaTable),
  ko: () => import("./table/ko").then((m) => m.koTable),
  pl: () => import("./table/pl").then((m) => m.plTable),
  pt: () => import("./table/pt").then((m) => m.ptTable),
  ru: () => import("./table/ru").then((m) => m.ruTable),
  tr: () => import("./table/tr").then((m) => m.trTable),
  ur: () => import("./table/ur").then((m) => m.urTable),
  zh: () => import("./table/zh").then((m) => m.zhTable),
  "zh-TW": () => import("./table/zh-TW").then((m) => m.zhTWTable),
} as const satisfies Record<LocaleKey, Loader>;

/**
 * Loads a table's strings for a BCP 47 tag: every string but the
 * assistant's, which travel with the features that draw them.
 *
 * Pass the loaders of the table's composed features and their strings arrive
 * in the same step, fetched side by side, so the table changes language
 * once. A tag resolves the way `loadLabels` resolves it, and an unknown
 * language resolves to `undefined`.
 *
 * @param locale - Any BCP 47 tag.
 * @param features - The composed features' own loaders.
 * @returns The strings, or `undefined` when no preset matches.
 *
 * @public
 */
export async function loadTableLabels(
  locale: string,
  features: readonly FeatureLocaleLabels[] = []
): Promise<TableLabels | undefined> {
  const key = resolveLocaleKey(locale);
  if (key === undefined) return undefined;
  const [table, ...rest] = await Promise.all([
    LOADERS[key](),
    ...features.map((load) => load(locale)),
  ]);
  if (rest.length === 0) return table;
  const merged: TableLabels = { ...table };
  for (const labels of rest) Object.assign(merged, labels);
  return merged;
}
