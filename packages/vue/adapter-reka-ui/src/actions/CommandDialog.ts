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
export const RekaCommandDialog = defineComponent(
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
          backdropClass: "at-reka-backdrop",
          contentClass: "at-reka-surface at-reka-command-dialog",
          titleClass: "at-reka-visually-hidden",
        }
      );
    return () => h(ConfigProvider, { dir: props.dir }, { default: dialog });
  },
  {
    name: "RekaCommandDialog",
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
