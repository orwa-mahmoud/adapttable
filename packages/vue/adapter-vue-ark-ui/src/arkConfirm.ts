import type { ConfirmHandler } from "@adapttable/vue";
import {
  DialogCloseTrigger,
  DialogDescription,
  DialogRoot,
  DialogTitle,
} from "@ark-ui/vue";
import {
  type AppContext,
  defineComponent,
  h,
  onDeactivated,
  onScopeDispose,
  type PropType,
  render,
  shallowRef,
} from "vue";

import { arkButton } from "./controls/basic";
import { arkDialogLayer, OVERLAY_PRESENCE } from "./controls/dialog";

type ConfirmRequest = Parameters<ConfirmHandler>[0];

interface ConfirmContext {
  readonly active: boolean;
  readonly appContext?: AppContext | null;
  readonly container?: HTMLElement;
  readonly dir?: "ltr" | "rtl";
}
interface OwnedDialog {
  close?: () => void;
}

/** One confirmation in an Ark UI alert dialog, removed once its closing motion ends. */
const ArkConfirmDialog = defineComponent(
  (props: {
    readonly request: ConfirmRequest;
    readonly dir?: "ltr" | "rtl";
    readonly host: HTMLElement;
    readonly opener: Element | null;
    readonly register: (close: () => void) => void;
    readonly onClosed: () => void;
  }) => {
    const open = shallowRef(true);
    const cancel = shallowRef<HTMLElement | null>(null);
    const close = () => {
      open.value = false;
    };
    props.register(close);
    const setCancel = (target: unknown) => {
      const element: unknown =
        target && typeof target === "object" && "$el" in target
          ? target.$el
          : target;
      cancel.value = element instanceof HTMLElement ? element : null;
    };
    const children = () => [
      h(DialogTitle, null, { default: () => props.request.title }),
      h(DialogDescription, null, { default: () => props.request.message }),
      h("div", { class: "adapttable-ark-ui-dialog-actions" }, [
        h(
          DialogCloseTrigger,
          {
            ref: setCancel,
            class: [
              "adapttable-ark-ui-button",
              "adapttable-ark-ui-confirm-cancel",
            ],
          },
          { default: () => props.request.cancelLabel }
        ),
        arkButton(
          {
            class: [
              "adapttable-ark-ui-button--primary",
              "adapttable-ark-ui-confirm-accept",
            ],
            "data-danger": props.request.danger === true ? "" : undefined,
            onClick: () => {
              close();
              props.request.onConfirm();
            },
          },
          props.request.confirmLabel
        ),
      ]),
    ];
    return () =>
      h(
        DialogRoot,
        {
          ...OVERLAY_PRESENCE,
          role: "alertdialog",
          open: open.value,
          closeOnInteractOutside: false,
          // An alert dialog opens on its least destructive answer.
          initialFocusEl: () => cancel.value,
          // An answered confirmation returns focus to the control that asked.
          finalFocusEl: () =>
            props.opener instanceof HTMLElement && props.opener.isConnected
              ? props.opener
              : null,
          onOpenChange: (details: { readonly open: boolean }) => {
            if (!details.open) close();
          },
          onExitComplete: () => props.onClosed(),
        },
        {
          default: () =>
            arkDialogLayer({
              content: {
                class: [
                  "adapttable-ark-ui-surface",
                  "adapttable-ark-ui-confirm-dialog",
                  "adapttable-ark-ui-confirm",
                ],
                dir: props.dir,
              },
              children,
              to: props.host,
            }),
        }
      );
  },
  {
    name: "ArkConfirmDialog",
    props: {
      request: { type: Object as PropType<ConfirmRequest>, required: true },
      dir: { type: String as PropType<"ltr" | "rtl"> },
      host: { type: Object as PropType<HTMLElement>, required: true },
      opener: { type: Object as PropType<Element | null>, default: null },
      register: {
        type: Function as PropType<(close: () => void) => void>,
        required: true,
      },
      onClosed: { type: Function as PropType<() => void>, required: true },
    },
  }
);

/**
 * A confirmation drawn with Ark UI's dialog. It renders into a host element of
 * its own, in the app context of the table that asked, so it needs nothing
 * from the page. Each table closes only the dialogs it opened.
 */
export function useArkConfirm(context: () => ConfirmContext): ConfirmHandler {
  let dialogs: Set<OwnedDialog> | undefined;
  const closeOwned = () => {
    for (const dialog of dialogs ?? []) dialog.close?.();
  };
  onDeactivated(closeOwned);
  onScopeDispose(closeOwned);
  return (request) => {
    const owner = context();
    if (!owner.active || typeof window === "undefined") return;
    const dialog: OwnedDialog = {};
    const host = document.createElement("div");
    host.className = "adapttable-ark-ui-confirm-host";
    (owner.container ?? document.body).append(host);
    dialogs ??= new Set();
    dialogs.add(dialog);
    let disposed = false;
    const dispose = () => {
      if (disposed) return;
      disposed = true;
      dialogs?.delete(dialog);
      render(null, host);
      host.remove();
    };
    const vnode = h(ArkConfirmDialog, {
      request,
      dir: owner.dir,
      host,
      opener: document.activeElement,
      register: (close: () => void) => {
        // A table that leaves the page takes its dialog with it at once,
        // where a closing motion would never end.
        dialog.close = () => {
          close();
          dispose();
        };
      },
      onClosed: dispose,
    });
    vnode.appContext = owner.appContext ?? null;
    render(vnode, host);
  };
}
