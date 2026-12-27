import { isElementRef, useElementRef } from "@adapttable/vue/adapter";
import { defineComponent, h, shallowRef, watch } from "vue";

import { arkInput, type ArkInputControl } from "../controls/basic";

interface NameInputProps {
  readonly control: ArkInputControl;
  readonly ownsEscape: boolean;
}

/**
 * Ark closes its top layer from a capturing listener on the document, before
 * the field sees the key. A name being typed owns its Escape, so the window,
 * which hears it first, marks it handled and Ark keeps the layer open. That
 * holds for an input method's Escape too, which Ark does not know in Safari.
 */
const ArkNameInput = defineComponent(
  (props: NameInputProps) => {
    const input = shallowRef<HTMLElement | null>(null);
    const capture = (element: HTMLElement | null) => {
      input.value = element;
    };
    useElementRef(
      () => input.value,
      () => {
        const { ref } = props.control.attrs;
        return isElementRef(ref) ? ref : undefined;
      }
    );
    watch(
      input,
      (element, _previous, onCleanup) => {
        const view = element?.ownerDocument.defaultView;
        if (!view) return;
        const claim = (event: KeyboardEvent) => {
          if (
            props.ownsEscape &&
            event.key === "Escape" &&
            event.target === element
          )
            event.preventDefault();
        };
        view.addEventListener("keydown", claim, true);
        onCleanup(() => view.removeEventListener("keydown", claim, true));
      },
      { flush: "sync" }
    );
    return () =>
      arkInput({
        ...props.control,
        attrs: { ...props.control.attrs, ref: capture },
      });
  },
  { name: "ArkNameInput", props: ["control", "ownsEscape"] }
);

/** A view's name field; `ownsEscape` while an Escape in it ends the name. */
export function arkNameInput(control: ArkInputControl, ownsEscape: boolean) {
  return h(ArkNameInput, { control, ownsEscape });
}
