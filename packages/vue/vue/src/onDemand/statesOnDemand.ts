import {
  defineComponent,
  h,
  onMounted,
  onUpdated,
  shallowRef,
  type VNode,
  type VNodeChild,
  watch,
} from "vue";

import type { Attrs } from "../attrs";
import type {
  DataTableSurfaceSlots,
  SurfaceEmptyProps,
  SurfaceErrorProps,
  SurfaceRefreshingProps,
} from "../layout/dataTableSurfaceChrome";
import { isHydrating } from "../store";
import { type OnDemand, onDemand } from "./onDemand";
import { plainEmpty, plainError, type StateButton } from "./plainStates";

/** What a kit draws inside the element of each state it has a control for. */
export interface KitSurfaceStates {
  readonly Empty?: (props: Omit<SurfaceEmptyProps, "attrs">) => VNodeChild;
  readonly Error?: (props: Omit<SurfaceErrorProps, "attrs">) => VNodeChild;
  readonly Refreshing?: (
    props: Omit<SurfaceRefreshingProps, "attrs">
  ) => VNodeChild;
}

interface SurfaceStateProps {
  readonly root: Attrs;
  readonly states: OnDemand<KitSurfaceStates>;
  readonly plain: () => VNodeChild;
  readonly kit: (states: KitSurfaceStates) => VNodeChild;
}

/** What would say the state once more inside the element that says it. */
const REGIONS = '[role="alert"], [role="status"], [aria-live]';

/**
 * One state. Its element holds the role and the part and stays the same when
 * the kit's control arrives, and that arrival is silent: a screen reader hears
 * the state once.
 */
const SurfaceState = /* @__PURE__ */ defineComponent(
  (props: SurfaceStateProps) => {
    const element = shallowRef<HTMLElement | null>(null);
    // The server drew the plain state, so the browser takes that over.
    const drawn = shallowRef(
      isHydrating() ? undefined : props.states.loaded.value
    );
    /** Whether the state was said in plain markup first. */
    const said = shallowRef(false);
    function swap(): void {
      const loaded = props.states.loaded.value;
      if (drawn.value || !loaded) return;
      // A press or a focus on its button is not cut short.
      if (element.value?.matches(":focus-within, :active")) return;
      said.value = true;
      drawn.value = loaded;
    }
    /** The state's element is the one live region. */
    function oneRegion(): void {
      for (const region of element.value?.querySelectorAll(REGIONS) ?? []) {
        region.removeAttribute("role");
        region.removeAttribute("aria-live");
      }
    }
    onMounted(() => {
      oneRegion();
      props.states.request();
      swap();
    });
    onUpdated(oneRegion);
    watch(props.states.loaded, swap, { flush: "post" });
    return () =>
      h(
        "div",
        {
          ...props.root,
          ref: element,
          "aria-live": said.value ? "off" : undefined,
        },
        [drawn.value ? props.kit(drawn.value) : props.plain()]
      );
  },
  {
    name: "SurfaceState",
    inheritAttrs: false,
    props: ["root", "states", "plain", "kit"],
  }
);

/**
 * A kit's empty, error and refreshing states, loaded when the first of them is
 * drawn. Until then, and if they do not load, a state is the plain markup with
 * the kit's own button.
 *
 * @param load - Imports what the kit draws inside each state's element.
 * @param button - The kit's button, for the plain markup.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function statesOnDemand(
  load: () => Promise<KitSurfaceStates>,
  button: StateButton
): Required<
  Pick<DataTableSurfaceSlots<unknown>, "Empty" | "Error" | "Refreshing">
> {
  const states = onDemand(load);
  const state = (
    key: string,
    root: Attrs,
    plain: () => VNodeChild,
    kit: (states: KitSurfaceStates) => VNodeChild
  ): VNode => h(SurfaceState, { key, root, states, plain, kit });
  return {
    Empty: ({ attrs, ...props }) => {
      const plain = () => plainEmpty(props, button);
      return state("empty", attrs, plain, (kit) =>
        kit.Empty ? kit.Empty(props) : plain()
      );
    },
    Error: ({ attrs, ...props }) => {
      const plain = () => plainError(props, button);
      return state("error", attrs, plain, (kit) =>
        kit.Error ? kit.Error(props) : plain()
      );
    },
    Refreshing: ({ attrs, ...props }) => {
      const plain = () => props.label;
      return state("refreshing", attrs, plain, (kit) =>
        kit.Refreshing ? kit.Refreshing(props) : plain()
      );
    },
  };
}
