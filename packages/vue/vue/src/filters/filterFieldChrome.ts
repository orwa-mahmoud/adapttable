import {
  type FilterDef,
  type FilterFormSource,
  filterLabel,
  type FilterTypeRegistry,
  type FilterWidgetKind,
  filterWidgetKind,
  joinRelativeToken,
  listFilterValues,
  RELATIVE_PRESET_LABEL_KEYS,
  RELATIVE_PRESETS,
  splitRelativeToken,
  type TableLabels,
} from "@adapttable/core";
import { filterOpLabel } from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  h,
  type MaybeRefOrGetter,
  toValue,
  type VNodeChild,
} from "vue";

import { useInstanceId } from "../componentId";
import { useFilterActionOwner } from "./filterActionOwner";
import {
  type FilterOptionsState,
  useFilterOptions,
  useTextFilter,
} from "./filterModels";
import { optionsErrorLine } from "./optionsError";
import { useBooleanFilter } from "./useBooleanFilter";
import { useRangeFilter } from "./useRangeFilter";
export interface FilterInputProps {
  readonly label: string;
  readonly value: string;
  readonly type: "text" | "number" | "date";
  readonly attrs: Readonly<Record<string, unknown>>;
  readonly onChange: (value: string) => void;
}
export interface FilterSelectProps {
  readonly label: string;
  readonly value: string;
  readonly options: readonly { value: string; label: string }[];
  readonly attrs: Readonly<Record<string, unknown>>;
  readonly onChange: (value: string) => void;
}
export interface FilterCheckboxProps {
  readonly label: string;
  readonly checked: boolean;
  readonly attrs: Readonly<Record<string, unknown>>;
  readonly onChange: (checked: boolean) => void;
}
export interface FilterFieldSlots {
  readonly Input: (props: FilterInputProps) => VNodeChild;
  readonly Select: (props: FilterSelectProps) => VNodeChild;
  readonly Checkbox: (props: FilterCheckboxProps) => VNodeChild;
}
export type FilterFieldControl =
  | {
      readonly kind: "input";
      readonly key: string;
      readonly props: FilterInputProps;
    }
  | {
      readonly kind: "select";
      readonly key: string;
      readonly props: FilterSelectProps;
    }
  | {
      readonly kind: "checkbox";
      readonly key: string;
      readonly props: FilterCheckboxProps;
    };
export interface FilterFieldModel {
  readonly id: string;
  readonly label: string;
  readonly controls: readonly FilterFieldControl[];
  readonly checkboxGroupAttrs?: Readonly<Record<string, unknown>>;
  readonly loading: boolean;
  readonly error?: unknown;
  /** What the field says while `error` is set, in the table's language. */
  readonly errorText?: string;
}
export interface FilterFieldOptions<TRow> {
  readonly id?: string;
  readonly def: FilterDef<TRow>;
  readonly source: FilterFormSource<TRow>;
  readonly labels: Required<TableLabels>;
  readonly registry?: FilterTypeRegistry;
}
/**
 * A field model under construction: one widget kind adds its controls to it.
 *
 * @public
 */
export interface FilterFieldDraft<TRow> {
  /** The field's options, reading through the field's action owner. */
  readonly options: FilterFieldOptions<TRow>;
  /** The field's id; control ids derive from it. */
  readonly id: string;
  /** The field's caption. */
  readonly label: string;
  /** Add a select control. */
  readonly select: (
    key: string,
    value: string,
    items: FilterSelectProps["options"],
    onChange: FilterSelectProps["onChange"],
    caption?: string
  ) => void;
  /** Add a text, number or date input. */
  readonly input: (
    key: string,
    value: string,
    type: FilterInputProps["type"],
    onChange: FilterInputProps["onChange"],
    caption?: string,
    placeholder?: string
  ) => void;
  /** Lay the field out as a labelled checkbox group. */
  readonly checkboxGroup: () => void;
  /** Add a checkbox to the field's checkbox group. */
  readonly checkbox: (
    key: string,
    label: string,
    checked: boolean,
    onChange: FilterCheckboxProps["onChange"]
  ) => void;
  /** Report the field's option loading state. */
  readonly loads: (state: FilterOptionsState) => void;
}

/**
 * One widget kind's share of a field model: the state it sets up once, and
 * the controls it adds each time the field model is read.
 *
 * @public
 */
export interface FilterFieldPart {
  /** The widget kinds this part draws. */
  readonly kinds: readonly FilterWidgetKind[];
  /**
   * Set the part up inside the field's setup.
   *
   * @param def - Reads the field's definition.
   * @param source - Reads the field's filter bag.
   * @param choices - The field's option loader, shared between the parts.
   * @returns What the part adds to a field model.
   */
  readonly setup: <TRow>(
    def: () => FilterDef<TRow>,
    source: () => FilterFormSource<TRow>,
    choices: () => ComputedRef<FilterOptionsState>
  ) => (draft: FilterFieldDraft<TRow>) => void;
}

/** The text part: its operator and, when the operator takes one, a value. */
function useTextFieldPart<TRow>(
  def: () => FilterDef<TRow>,
  source: () => FilterFormSource<TRow>
): (draft: FilterFieldDraft<TRow>) => void {
  const text = useTextFilter(def, source);
  return (draft) => {
    const widget = text.value;
    const { labels } = draft.options;
    draft.select(
      "operator",
      widget.op,
      widget.ops.map((value) => ({
        value,
        label: filterOpLabel(labels, widget.opLabelKeys[value]),
      })),
      (value) => {
        const op = widget.ops.find((item) => item === value);
        if (op) widget.setOp(op);
      },
      labels.operator
    );
    if (widget.needsValue)
      draft.input(
        "value",
        widget.value,
        "text",
        (value) => widget.write(widget.op, value),
        undefined,
        draft.options.def.placeholder
      );
  };
}

/** The text field: its operator and, when the operator takes one, a value. @public */
export const textFieldPart: FilterFieldPart = {
  kinds: ["text"],
  setup: useTextFieldPart,
};

/** The range part: its operator, then one or two bounds. */
function useRangeFieldPart<TRow>(
  def: () => FilterDef<TRow>,
  source: () => FilterFormSource<TRow>
): (draft: FilterFieldDraft<TRow>) => void {
  const range = useRangeFilter(def, source);
  return (draft) => {
    const widget = range.value;
    const { labels } = draft.options;
    draft.select(
      "operator",
      widget.op ?? "",
      [
        { value: "", label: labels.boolAny },
        ...widget.ops.map((value) => ({
          value,
          label: filterOpLabel(
            labels,
            widget.opLabelKeys[value as keyof typeof widget.opLabelKeys]
          ),
        })),
      ],
      (value) => {
        const op = widget.ops.find((item) => item === value);
        widget.setOp(op);
        widget.write(op, widget.a, widget.b);
      },
      labels.operator
    );
    if (widget.op === "relative") {
      const { preset, n } = splitRelativeToken(widget.a);
      const write = (next: typeof preset, count: number): void =>
        widget.write(widget.op, joinRelativeToken(next, count), "");
      draft.select(
        "a",
        preset,
        RELATIVE_PRESETS.map((value) => ({
          value,
          label: labels[RELATIVE_PRESET_LABEL_KEYS[value]],
        })),
        (value) => {
          const next = RELATIVE_PRESETS.find((item) => item === value);
          if (next) write(next, n);
        },
        labels.opRelative
      );
      if (preset === "last" || preset === "next")
        draft.input(
          "count",
          String(n),
          "number",
          (value) => write(preset, Number(value)),
          labels.value
        );
      return;
    }
    const bound = (
      key: "a" | "b",
      caption: string,
      onChange: FilterInputProps["onChange"]
    ): void =>
      draft.input(
        key,
        widget[key],
        widget.inputType,
        onChange,
        caption,
        // A date box keeps its own hint: the order its day is typed in.
        widget.inputType === "date" ? undefined : caption
      );
    if (widget.op !== undefined && widget.arity !== "none")
      bound("a", widget.arity === "two" ? labels.from : labels.value, (value) =>
        widget.write(widget.op, value, widget.b)
      );
    if (widget.arity === "two")
      bound("b", labels.to, (value) =>
        widget.write(widget.op, widget.a, value)
      );
  };
}

/** The operator-first number and date range field. @public */
export const rangeFieldPart: FilterFieldPart = {
  kinds: ["dateRange", "numberRange"],
  setup: useRangeFieldPart,
};

/** The yes/no part: one choice of any, yes or no. */
function useBooleanFieldPart<TRow>(
  def: () => FilterDef<TRow>,
  source: () => FilterFormSource<TRow>
): (draft: FilterFieldDraft<TRow>) => void {
  const boolean = useBooleanFilter(def, source);
  return (draft) => {
    const widget = boolean.value;
    const { labels } = draft.options;
    draft.select(
      "value",
      widget.choice,
      [
        { value: "", label: labels.boolAny },
        { value: "true", label: labels.boolTrue },
        { value: "false", label: labels.boolFalse },
      ],
      (value) => {
        if (value === "" || value === "true" || value === "false")
          widget.write(value);
      }
    );
  };
}

/** The yes/no field. @public */
export const booleanFieldPart: FilterFieldPart = {
  kinds: ["boolean"],
  setup: useBooleanFieldPart,
};

/** The single-choice field. @public */
export const selectFieldPart: FilterFieldPart = {
  kinds: ["select"],
  setup(_def, _source, choices) {
    const state = choices();
    return (draft) => {
      const { def, source, labels } = draft.options;
      draft.loads(state.value);
      draft.select(
        "value",
        String(source.extra[def.key] ?? ""),
        [{ value: "", label: labels.filterAll }, ...state.value.options],
        (value) => source.setExtra(def.key, value || undefined)
      );
    };
  },
};

/** The multiple-choice field: one checkbox per option. @public */
export const multiSelectFieldPart: FilterFieldPart = {
  kinds: ["multiSelect"],
  setup(_def, _source, choices) {
    const state = choices();
    return (draft) => {
      const { def, source } = draft.options;
      draft.checkboxGroup();
      draft.loads(state.value);
      const selected = listFilterValues(source.extra[def.key]);
      for (const item of state.value.options)
        draft.checkbox(
          item.value,
          item.label,
          selected.includes(item.value),
          (checked) =>
            source.setExtra(
              def.key,
              checked
                ? [...new Set([...selected, item.value])]
                : selected.filter((value) => value !== item.value)
            )
        );
    };
  },
};

/** Every built-in field part: what a field of any kind is drawn with. @public */
export const FILTER_FIELD_PARTS: readonly FilterFieldPart[] = [
  textFieldPart,
  rangeFieldPart,
  booleanFieldPart,
  selectFieldPart,
  multiSelectFieldPart,
];

/**
 * A function that runs `load` on its first call and returns that result on
 * every call after it.
 */
function firstCall<T>(load: () => T): () => T {
  let loaded: { readonly value: T } | undefined;
  return () => {
    loaded ??= { value: load() };
    return loaded.value;
  };
}

/** One common field model; kits supply only the native controls. */
export function useFilterField<TRow>(
  input: MaybeRefOrGetter<FilterFieldOptions<TRow>>
) {
  return useFilterFieldWith(input, FILTER_FIELD_PARTS);
}

function fieldWidgetKind(
  type: string,
  registry: FilterTypeRegistry | undefined,
  parts: readonly { readonly kinds: readonly FilterWidgetKind[] }[]
): FilterWidgetKind | undefined {
  if (registry) return filterWidgetKind({ type }, registry);
  const kind = type as FilterWidgetKind;
  return parts.some((part) => part.kinds.includes(kind)) ? kind : undefined;
}

/**
 * A field model drawn by only the given parts, so the kinds a field never
 * draws stay out of its bundle.
 *
 * @param input - The field's options.
 * @param parts - The widget kinds the field can draw.
 * @returns The field model.
 * @throws When the definition's kind has no part among `parts`.
 *
 * @public
 */
export function useFilterFieldWith<TRow>(
  input: MaybeRefOrGetter<FilterFieldOptions<TRow>>,
  parts: readonly FilterFieldPart[]
) {
  const generated = useInstanceId(() => "");
  if (!generated && !toValue(input).id)
    throw new Error(
      "AdaptTable: a headless filter field needs an explicit id."
    );
  const def = () => toValue(input).def;
  const source = () => toValue(input).source;
  /** The field's options. */
  const useFieldOptions = () => useFilterOptions(def);
  // Loaded the first time a part asks for them, then shared by every part.
  const choices = firstCall(useFieldOptions);
  const fills = parts.map((part) => ({
    kinds: part.kinds,
    fill: part.setup(def, source, choices),
  }));
  const owner = useFilterActionOwner(def, source);
  return computed<FilterFieldModel>(() => {
    const options = { ...toValue(input), source: owner.value.source };
    const id = options.id ?? `adapttable-filter-${generated}`;
    const label = filterLabel(options.def);
    const kind = fieldWidgetKind(options.def.type, options.registry, fills);
    const fill =
      kind === undefined
        ? undefined
        : fills.find((part) => part.kinds.includes(kind))?.fill;
    if (!fill)
      throw new Error(
        `AdaptTable: filter type "${options.def.type}" needs a registered adapter field renderer.`
      );
    const attrs = (part: string, suffix: string) => ({
      id: `${id}-${suffix}`,
      "aria-label": label,
      "data-adapttable-part": part,
    });
    const controls: FilterFieldControl[] = [];
    let checkboxGroupAttrs: FilterFieldModel["checkboxGroupAttrs"];
    let loading = false;
    let error: unknown;
    fill({
      options,
      id,
      label,
      select(key, value, items, onChange, caption = label) {
        controls.push({
          kind: "select",
          key,
          props: {
            label: caption,
            value,
            options: items,
            attrs: {
              ...attrs(
                key === "operator" ? "filter-operator" : "filter-select",
                key
              ),
              "aria-label": caption,
            },
            onChange,
          },
        });
      },
      input(key, value, type, onChange, caption = label, placeholder) {
        controls.push({
          kind: "input",
          key,
          props: {
            label: caption,
            value,
            type,
            attrs: {
              ...attrs("filter-input", key),
              "aria-label": caption,
              placeholder,
            },
            onChange,
          },
        });
      },
      checkboxGroup() {
        checkboxGroupAttrs = {
          role: "group",
          "aria-labelledby": id,
          "data-adapttable-part": "filter-checkbox-group",
        };
      },
      checkbox(key, caption, checked, onChange) {
        controls.push({
          kind: "checkbox",
          key,
          props: {
            label: caption,
            checked,
            attrs: {
              ...attrs("filter-checkbox", key),
              "aria-label": caption,
            },
            onChange,
          },
        });
      },
      loads(state) {
        loading = state.loading;
        error = state.error;
      },
    });
    return {
      id,
      label,
      controls,
      checkboxGroupAttrs,
      loading,
      error,
      errorText: error === undefined ? undefined : options.labels.errorMessage,
    };
  });
}
export interface FilterFieldClassNames {
  readonly filterField?: string;
  readonly filterLabel?: string;
  readonly filterControl?: string;
  readonly filterCheckboxGroup?: string;
  readonly filterOptionsLoading?: string;
  readonly filterOptionsError?: string;
}
export function FilterFieldChrome(props: {
  readonly classNames?: FilterFieldClassNames;
  readonly model: FilterFieldModel;
  readonly controls: FilterFieldSlots;
  readonly className?: string;
}): VNodeChild {
  const { model, controls } = props;
  const fields = model.controls.map((control) => {
    const slotKey = {
      input: "Input",
      select: "Select",
      checkbox: "Checkbox",
    } as const;
    if (typeof controls[slotKey[control.kind]] !== "function")
      throw new Error(
        `AdaptTable: FilterFieldChrome requires the ${control.kind} control slot.`
      );
    let node: VNodeChild;
    switch (control.kind) {
      case "input":
        node = controls.Input(control.props);
        break;
      case "select":
        node = controls.Select(control.props);
        break;
      case "checkbox":
        node = controls.Checkbox(control.props);
        break;
    }
    return h(
      "div",
      {
        key: control.key,
        class: props.classNames?.filterControl,
        style: { display: "grid", minWidth: 0 },
      },
      [node]
    );
  });
  const checkboxFields = model.loading
    ? [
        h(
          "span",
          {
            "data-adapttable-part": "filter-options-loading",
            class: props.classNames?.filterOptionsLoading,
          },
          "…"
        ),
      ]
    : fields;
  return h(
    "div",
    {
      "data-adapttable-part": "filter-field",
      class: [props.className, props.classNames?.filterField],
      // A field of several boxes names them as a group: a box alone says only
      // which part of the filter it holds.
      ...(model.controls.length > 1 && !model.checkboxGroupAttrs
        ? { role: "group", "aria-labelledby": model.id }
        : {}),
      "aria-busy": model.loading || undefined,
      style: {
        display: "grid",
        gridTemplateColumns: model.checkboxGroupAttrs
          ? "minmax(0, 1fr)"
          : "repeat(2, minmax(0, 1fr))",
        gap: "8px",
      },
    },
    [
      h(
        "span",
        {
          id: model.id,
          class: props.classNames?.filterLabel,
          "data-adapttable-part": "filter-label",
          style: { gridColumn: "1 / -1" },
        },
        model.label
      ),
      model.checkboxGroupAttrs
        ? h(
            "div",
            {
              ...model.checkboxGroupAttrs,
              class: props.classNames?.filterCheckboxGroup,
              style: {
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: "8px",
              },
            },
            checkboxFields
          )
        : fields,
      model.errorText === undefined
        ? null
        : optionsErrorLine(model.errorText, {
            class: props.classNames?.filterOptionsError,
          }),
    ]
  );
}
