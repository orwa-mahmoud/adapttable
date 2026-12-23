import type { Attrs } from "@adapttable/vue";
import {
  type FilterPanelSurfaceProps,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import {
  DialogRoot,
  PopoverContent,
  PopoverPositioner,
  PopoverRoot,
} from "@ark-ui/vue";
import {
  defineComponent,
  h,
  mergeProps,
  onMounted,
  type PropType,
  shallowRef,
  watch,
} from "vue";

import { arkDialogLayer, OVERLAY_PRESENCE, useReturnFocus } from "./dialog";
import { arkDirection } from "./direction";
import { arkPortal } from "./portal";
import { useTargetAttrs } from "./target";

type SurfaceProps = FilterPanelSurfaceProps & {
  readonly modal: boolean;
  readonly part?: string;
  readonly backdropClassName?: string;
  readonly drawerClassName?: string;
  readonly contentAttrs?: Attrs;
  readonly isCurrent?: () => boolean;
};
type CloseReason = "escape" | "outside" | "done";
interface OutsideEvent {
  readonly detail: { readonly originalEvent: Event };
  preventDefault(): void;
}
interface ParentClosedEvent {
  readonly detail: { readonly targetLayer?: HTMLElement | null };
  preventDefault(): void;
}

/** Ark owns collision placement, focus trapping, dismissal and layer order. */
export const ArkSurface = defineComponent(
  (props: SurfaceProps) => {
    const active = useScopeActivity();
    const targetAttrs = useTargetAttrs(() => props.contentAttrs ?? {});
    // Ark moves focus into a popover only when it opens. A managed panel mounts
    // already open, so the first render is closed and the surface opens once it
    // is mounted; server and client then render the same closed markup.
    const mounted = shallowRef(false);
    onMounted(() => {
      mounted.value = true;
    });
    let reason: CloseReason = "done";
    let openingAnchor = props.anchor;
    const current = () =>
      props.isCurrent ? props.isCurrent() : active.value && !props.open;
    // Managed Chrome's guard survives accepted panel removal, but not owner
    // replacement or disposal. Direct filter surfaces stay mounted on close.
    useReturnFocus(
      () => props.open && active.value,
      () =>
        current() && reason !== "outside" && openingAnchor === props.anchor
          ? openingAnchor
          : null
    );
    watch(
      () => props.open,
      (open) => {
        if (open) {
          reason = "done";
          openingAnchor = props.anchor;
        }
      },
      { flush: "sync" }
    );
    const changed = (details: { readonly open: boolean }) => {
      if (!details.open && active.value && (props.isCurrent?.() ?? true))
        props.onClose(reason);
    };
    const interactOutside = (event: OutsideEvent) => {
      const target = event.detail.originalEvent.target;
      if (target instanceof Node && props.anchor?.contains(target)) {
        event.preventDefault();
        return;
      }
      reason = "outside";
    };
    // Ark takes a surface opened while another is closing for its child and
    // closes both. Only one opened from inside the closing surface is.
    const parentClosed = (event: ParentClosedEvent) => {
      if (!event.detail.targetLayer?.contains(props.anchor ?? null))
        event.preventDefault();
    };
    // Ark finds its content by id to focus into it and to dismiss it; a
    // binding-owned id replaces Ark's, so Ark is told to use it.
    const contentId = () => {
      const id = props.contentAttrs?.id;
      return typeof id === "string" ? id : undefined;
    };
    const rootProps = () => ({
      ids: contentId() === undefined ? undefined : { content: contentId() },
      open: props.open && active.value && mounted.value,
      modal: props.modal,
      ...OVERLAY_PRESENCE,
      // The surface returns focus itself: an outside click keeps the focus it made.
      restoreFocus: false,
      onOpenChange: changed,
      onEscapeKeyDown: () => {
        reason = "escape";
      },
      onInteractOutside: interactOutside,
      onRequestDismiss: parentClosed,
    });
    const contentProps = () =>
      mergeProps(targetAttrs(), {
        dir: props.dir,
        "aria-label": props.label,
        "data-adapttable-part":
          props.part ?? (props.modal ? "filters-panel" : "filters-popover"),
        class: [
          "adapttable-ark-ui-surface",
          props.modal
            ? "adapttable-ark-ui-drawer-panel"
            : "adapttable-ark-ui-popover",
          props.className,
          props.modal ? props.drawerClassName : undefined,
        ],
        onClickCapture: () => {
          reason = "done";
        },
      });
    const modal = () =>
      h(
        DialogRoot,
        { ...rootProps(), "aria-label": props.label },
        {
          default: () =>
            arkDialogLayer({
              content: contentProps(),
              children: () => props.children,
              backdrop: {
                "data-adapttable-part": "filters-backdrop",
                class: props.backdropClassName,
              },
              positionerClass: "adapttable-ark-ui-drawer-positioner",
              to: props.container ?? undefined,
            }),
        }
      );
    const children = () => props.children;
    const popoverContent = () =>
      h(PopoverContent, contentProps(), { default: children });
    const popoverLayer = () =>
      h(
        PopoverPositioner,
        { class: "adapttable-ark-ui-popover-positioner" },
        { default: popoverContent }
      );
    const popover = () =>
      h(
        PopoverRoot,
        {
          ...rootProps(),
          portalled: true,
          positioning: {
            placement: "bottom-start",
            gutter: 8,
            overflowPadding: 8,
            getAnchorRect: () => props.anchor?.getBoundingClientRect() ?? null,
          },
        },
        {
          default: () => arkPortal(popoverLayer, props.container ?? undefined),
        }
      );
    return () => arkDirection(props.dir, props.modal ? modal : popover);
  },
  {
    name: "ArkSurface",
    props: {
      open: {
        type: Boolean as PropType<SurfaceProps["open"]>,
        default: undefined,
      },
      label: { type: String as PropType<SurfaceProps["label"]> },
      dir: { type: String as PropType<SurfaceProps["dir"]> },
      anchor: { type: Object as PropType<SurfaceProps["anchor"]> },
      container: { type: Object as PropType<SurfaceProps["container"]> },
      children: {
        type: [String, Number, Boolean, Array, Object] as PropType<
          SurfaceProps["children"]
        >,
        default: undefined,
      },
      onClose: { type: Function as PropType<SurfaceProps["onClose"]> },
      modal: {
        type: Boolean as PropType<SurfaceProps["modal"]>,
        default: undefined,
      },
      part: { type: String as PropType<SurfaceProps["part"]> },
      className: { type: String as PropType<SurfaceProps["className"]> },
      backdropClassName: {
        type: String as PropType<SurfaceProps["backdropClassName"]>,
      },
      drawerClassName: {
        type: String as PropType<SurfaceProps["drawerClassName"]>,
      },
      contentAttrs: { type: Object as PropType<SurfaceProps["contentAttrs"]> },
      isCurrent: { type: Function as PropType<SurfaceProps["isCurrent"]> },
    },
  }
);
