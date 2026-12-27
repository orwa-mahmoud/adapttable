import type { AssistantLocaleLabels } from "./halves";
import { type LocaleKey, resolveLocaleKey } from "./localeCatalog";

type Loader = () => Promise<AssistantLocaleLabels>;

/** One loader per bundled locale, so a bundler emits one chunk per language. */
const LOADERS = {
  en: () => import("./assistant/en").then((m) => m.enAssistant),
  ar: () => import("./assistant/ar").then((m) => m.arAssistant),
  cs: () => import("./assistant/cs").then((m) => m.csAssistant),
  de: () => import("./assistant/de").then((m) => m.deAssistant),
  es: () => import("./assistant/es").then((m) => m.esAssistant),
  fa: () => import("./assistant/fa").then((m) => m.faAssistant),
  fr: () => import("./assistant/fr").then((m) => m.frAssistant),
  he: () => import("./assistant/he").then((m) => m.heAssistant),
  hi: () => import("./assistant/hi").then((m) => m.hiAssistant),
  id: () => import("./assistant/id").then((m) => m.idAssistant),
  it: () => import("./assistant/it").then((m) => m.itAssistant),
  ja: () => import("./assistant/ja").then((m) => m.jaAssistant),
  ko: () => import("./assistant/ko").then((m) => m.koAssistant),
  pl: () => import("./assistant/pl").then((m) => m.plAssistant),
  pt: () => import("./assistant/pt").then((m) => m.ptAssistant),
  ru: () => import("./assistant/ru").then((m) => m.ruAssistant),
  tr: () => import("./assistant/tr").then((m) => m.trAssistant),
  ur: () => import("./assistant/ur").then((m) => m.urAssistant),
  zh: () => import("./assistant/zh").then((m) => m.zhAssistant),
  "zh-TW": () => import("./assistant/zh-TW").then((m) => m.zhTWAssistant),
} as const satisfies Record<LocaleKey, Loader>;

/**
 * Loads the strings the assistant and its proposals draw, for a BCP 47 tag.
 *
 * The assistant and approval features hand this to `loadTableLabels`, so a
 * table without them never names these chunks. A tag resolves the way
 * `loadLabels` resolves it, and an unknown language resolves to `undefined`.
 *
 * @param locale - Any BCP 47 tag.
 * @returns The strings, or `undefined` when no preset matches.
 *
 * @public
 */
export async function loadAssistantLabels(
  locale: string
): Promise<AssistantLocaleLabels | undefined> {
  const key = resolveLocaleKey(locale);
  return key === undefined ? undefined : LOADERS[key]();
}
