import { h, type VNode } from "vue";

import { ElementDateInput } from "./ElementDateInput";
import ElementInput from "./ElementInput.vue";

/** What a filter or an editor hands the field that holds its value. */
export interface ValueFieldProps extends Readonly<Record<string, unknown>> {
  readonly value: string;
  readonly type: "text" | "number" | "date" | "datetime-local" | "time";
  readonly onChange: (value: string) => void;
}

/** Where the date picker's calendar mounts, and who hears it open. */
export interface DateFieldOptions {
  readonly teleported?: boolean;
  readonly appendTo?: HTMLElement | string;
  readonly onOpenChange?: (open: boolean) => void;
}

/**
 * The kit's field for one value: Element Plus's date picker for a calendar
 * day, its input for everything else. A date and time and a time of day stay
 * the input, which keeps the seconds a picker with one fixed format drops.
 */
export function elementValueField(
  props: ValueFieldProps,
  date: DateFieldOptions = {}
): VNode {
  if (props.type !== "date") return h(ElementInput, props);
  const { type: _type, ...field } = props;
  return h(ElementDateInput, { ...field, ...date });
}
