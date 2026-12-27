import { focusedElement, isComposingKey } from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  onMounted,
  type ShallowRef,
  shallowRef,
  watch,
} from "vue";

import type { Attrs } from "../attrs";
import { scheduleTick } from "../scheduleTick";
import { useScopeActivity } from "../store";
import type { EditableCellEditorProps } from "./editableCellChrome";

/** Takes the editor's field when it is mounted, and `null` when it goes. */
export type FieldRef = (
  target: HTMLInputElement | HTMLTextAreaElement | null
) => void;

/** The element around a kit's cell editor. @public */
export interface CellEditorHost {
  /** False once the table's scope is put away: the editor is not drawn then. */
  readonly present: ComputedRef<boolean>;
  /** Whether the editor's own popup, such as a select's list, is open. */
  readonly popup: ShallowRef<boolean>;
  /** Makes the ref of the native field drawn now, for its present owner. */
  readonly fieldRef: () => FieldRef;
  /** The attributes of the element around the editor. */
  readonly hostAttrs: Attrs;
}

function isNativeField(target: EventTarget | null): target is HTMLElement {
  return (
    target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
  );
}

/**
 * The part of a kit's cell editor every library needs: the field it types in
 * carries the edit's validation state, a key reaches the edit unless the
 * editor's own popup is open, and leaving the editor commits it. The kit draws
 * the control.
 *
 * @param props - What the binding hands the editor.
 * @param isField - Whether a focused element is the field: a native one,
 *   unless the kit's select focuses an element of its own.
 * @returns The editor's presence, popup, field ref and host attributes.
 *
 * @public
 */
export function useCellEditorHost(
  props: EditableCellEditorProps<unknown>,
  isField: (target: EventTarget | null) => target is HTMLElement = isNativeField
): CellEditorHost {
  const active = useScopeActivity();
  const mounted = shallowRef(false);
  const host = shallowRef<HTMLElement | null>(null);
  const field = shallowRef<HTMLElement | null>(null);
  const popup = shallowRef(false);
  onMounted(() => {
    mounted.value = true;
  });
  watch(
    active,
    (live) => {
      if (!live) popup.value = false;
    },
    { flush: "sync" }
  );
  function validation(): void {
    const target = field.value;
    if (!target || !active.value || !target.isConnected) return;
    for (const name of ["aria-invalid", "aria-describedby"] as const) {
      const value = props.attrs[name];
      if (typeof value === "string" || typeof value === "boolean")
        target.setAttribute(name, String(value));
      else target.removeAttribute(name);
    }
  }
  watch([field, active, () => props.attrs], validation, { flush: "post" });
  return {
    present: computed(() => !mounted.value || active.value),
    popup,
    fieldRef: () => {
      const owner = props.editorRef;
      return (target) => {
        field.value = target;
        owner(target);
      };
    },
    hostAttrs: {
      ref: (target: unknown) => {
        host.value = target && target instanceof HTMLElement ? target : null;
      },
      // The focus event names a select's field without the library's own refs.
      onFocusinCapture: ({ target }: FocusEvent) => {
        if (!isField(target)) return;
        field.value = target;
        validation();
      },
      onKeydownCapture: (event: KeyboardEvent) => {
        if (
          active.value &&
          !popup.value &&
          !event.defaultPrevented &&
          !isComposingKey(event)
        )
          props.onKeyDown(event);
      },
      onFocusout: ({ relatedTarget }: FocusEvent) => {
        if (
          relatedTarget instanceof Node &&
          host.value?.contains(relatedTarget)
        )
          return;
        const commit = props.onBlur;
        scheduleTick(() => {
          if (
            active.value &&
            !popup.value &&
            host.value &&
            !host.value.contains(focusedElement())
          )
            commit();
        });
      },
    },
  };
}
