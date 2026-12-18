import {
  defineComponent,
  h,
  inject,
  type InjectionKey,
  onMounted,
  type PropType,
  provide,
  shallowRef,
  Teleport,
  type VNodeChild,
} from "vue";

const portalContainer: InjectionKey<() => HTMLElement | undefined> = Symbol(
  "adapttable-ark-portal-container"
);

/** The kit forwards the binding's fullscreen container without owning fullscreen state. */
export function provideArkPortalContainer(
  read: () => HTMLElement | undefined
): void {
  const inherited = inject(portalContainer, () => undefined);
  provide(portalContainer, () => read() ?? inherited());
}

/**
 * Ark UI for Vue has no portal part: its overlays travel with Vue's Teleport.
 * A server renders no layer, so the first client render draws none either and
 * hydration finds the same markup.
 */
const ArkPortal = defineComponent(
  (props: { readonly to?: HTMLElement | string }, { slots }) => {
    const container = inject(portalContainer, () => undefined);
    const mounted = shallowRef(false);
    onMounted(() => {
      mounted.value = true;
    });
    return () =>
      mounted.value &&
      h(
        Teleport,
        { to: props.to ?? container() ?? "body" },
        slots.default?.() ?? []
      );
  },
  {
    name: "ArkPortal",
    props: {
      to: {
        type: [String, Object] as PropType<(HTMLElement | string) | undefined>,
      },
    },
    inheritAttrs: false,
  }
);

export function arkPortal(
  children: () => VNodeChild,
  to?: HTMLElement | string
) {
  return h(ArkPortal, { to }, { default: children });
}
