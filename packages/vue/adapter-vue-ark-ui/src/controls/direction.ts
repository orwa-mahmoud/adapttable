import {
  type LocaleContext,
  LocaleProvider,
  useLocaleContext,
} from "@ark-ui/vue/locale";
import {
  computed,
  type ComputedRef,
  defineComponent,
  h,
  type PropType,
  type VNodeChild,
} from "vue";

export type ArkDirection = "ltr" | "rtl";

/** The script subtag that names each direction in a BCP 47 locale tag. */
const SCRIPT: Record<ArkDirection, string> = { rtl: "Arab", ltr: "Latn" };
/** Scripts Ark UI lays out right to left. */
const RTL_SCRIPT =
  /^(?:Adlm|Arab|Armi|Avst|Hebr|Mand|Mend|Nkoo|Rohg|Samr|Syrc|Thaa)$/u;
const DEFAULT_LOCALE = "en-US";

function localeDirection(locale: Intl.Locale): ArkDirection {
  return RTL_SCRIPT.test(locale.maximize().script ?? "") ? "rtl" : "ltr";
}

/**
 * Ark UI reads direction from the script of its locale tag. A table whose
 * direction differs from its language keeps the language and region and
 * names the script of the requested direction.
 */
export function arkLocale(
  dir: ArkDirection | undefined,
  tag: string | undefined
): string {
  const locale = new Intl.Locale(tag ?? DEFAULT_LOCALE);
  if (dir === undefined || localeDirection(locale) === dir)
    return locale.toString();
  return new Intl.Locale(locale.language, {
    script: SCRIPT[dir],
    region: locale.region,
  }).toString();
}

/** Stands in for a missing Ark locale provider; it is never read as a locale. */
const NO_PROVIDER: ComputedRef<LocaleContext> = computed(() => ({
  dir: "ltr",
  locale: "",
}));

/**
 * The nearest Ark locale provider, or `undefined` when there is none. Ark's
 * own lookup has no default, so the absence is asked for explicitly.
 */
export function useArkLocaleContext(): ComputedRef<LocaleContext> | undefined {
  const context = useLocaleContext(NO_PROVIDER);
  return context === NO_PROVIDER ? undefined : context;
}

/** Gives every Ark part below it the requested direction and language. */
export const ArkLocale = defineComponent(
  (
    props: {
      readonly dir?: ArkDirection;
      readonly locale?: string;
    },
    { slots }
  ) => {
    const inherited = useArkLocaleContext();
    const tag = computed(() =>
      arkLocale(props.dir, props.locale ?? inherited?.value.locale)
    );
    return () => h(LocaleProvider, { locale: tag.value }, slots);
  },
  {
    name: "ArkLocale",
    props: {
      dir: { type: String as PropType<ArkDirection | undefined> },
      locale: { type: String as PropType<string | undefined> },
    },
  }
);

export function arkDirection(
  dir: ArkDirection | undefined,
  children: () => VNodeChild,
  locale?: string
) {
  return h(ArkLocale, { dir, locale }, { default: children });
}

export function direction(value: unknown): ArkDirection | undefined {
  return value === "rtl" || value === "ltr" ? value : undefined;
}
