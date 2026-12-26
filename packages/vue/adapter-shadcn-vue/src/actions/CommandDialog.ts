import {
  commandDialogFrame,
  commandDialogOpener,
  type ManagedCommandPaletteSurfaceProps,
} from "@adapttable/vue/adapter";
import {
  ConfigProvider,
  DialogContent,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from "reka-ui";
import { defineComponent, h } from "vue";

type Props = ManagedCommandPaletteSurfaceProps & {
  readonly dir: "ltr" | "rtl";
  readonly container?: HTMLElement;
};

/** Dialog owns dismissal and focus; Chrome supplies the original opener and lifetime. */
export const ShadcnCommandDialog = defineComponent(
  (props: Props) => {
    const opener = commandDialogOpener(props);
    const dialog = () =>
      commandDialogFrame(
        {
          backdrop: DialogOverlay,
          content: DialogContent,
          portal: DialogPortal,
          root: DialogRoot,
          title: DialogTitle,
        },
        props,
        opener,
        {
          backdropClass: "fixed inset-0 z-50 bg-black/50",
          contentClass:
            "adapttable-shadcn-vue fixed left-1/2 top-1/2 z-50 grid w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg border bg-background p-4 text-foreground shadow-lg [&_[data-adapttable-part=command-list]]:max-h-80 [&_[data-adapttable-part=command-list]]:overflow-y-auto",
          titleClass: "sr-only",
          attrs: { "data-slot": "dialog-content" },
        }
      );
    return () => h(ConfigProvider, { dir: props.dir }, { default: dialog });
  },
  {
    name: "ShadcnCommandDialog",
    props: [
      "open",
      "isCurrent",
      "getOpener",
      "onClose",
      "label",
      "children",
      "className",
      "dir",
      "container",
    ],
  }
);
