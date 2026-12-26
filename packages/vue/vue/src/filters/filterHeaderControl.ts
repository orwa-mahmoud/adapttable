import {
  defaultFilterRegistry,
  renderRegisteredFilter,
} from "@adapttable/core";
import {
  type FilterHeaderControlProps,
  type FilterHeaderMultiProps,
  type FilterHeaderRangeProps,
  type FilterHeaderSearchProps,
  type FilterHeaderSelectProps,
  type FilterHeaderSlots as NeutralFilterHeaderSlots,
  headerFilterBooleanOptions,
  headerFilterCellKind,
  headerFilterMultiModel,
  headerFilterRangeModel,
  headerFilterSelectModel,
} from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  h,
  type MaybeRefOrGetter,
  toValue,
  type VNodeChild,
} from "vue";

import { renderDisplayValue } from "../displayValue";
import { useFilterActionOwner } from "./filterActionOwner";
import { useFilterOptions, useTextFilter } from "./filterModels";
import { optionsErrorLine } from "./optionsError";
import { useBooleanFilter } from "./useBooleanFilter";
import { useRangeFilter } from "./useRangeFilter";

/** Required kit controls for compact header filtering. */
export type FilterHeaderSlots = NeutralFilterHeaderSlots<VNodeChild>;
/** Compact control options, including the multi-choice menu class. */
export interface FilterHeaderControlOptions<
  TRow,
> extends FilterHeaderControlProps<TRow> {
  readonly menuClassName?: string;
  /** Explicit presentation direction; omission preserves inherited direction. */
  readonly dir?: "ltr" | "rtl";
}
/** A compact header control projected from the shared filter models. */
export type FilterHeaderControlModel =
  | { readonly kind: "text"; readonly props: FilterHeaderSearchProps }
  | {
      readonly kind: "select";
      readonly props: FilterHeaderSelectProps;
      /** Says that the choices did not load, when they did not. */
      readonly errorText?: string;
    }
  | {
      readonly kind: "multi";
      readonly props: FilterHeaderMultiProps;
      /** Says that the choices did not load, when they did not. */
      readonly errorText?: string;
    }
  | {
      readonly kind: "range";
      readonly className?: string;
      readonly lower: FilterHeaderRangeProps;
      readonly upper?: FilterHeaderRangeProps;
    }
  | { readonly kind: "custom"; readonly content: VNodeChild };

/** Compact filter values and writes share the existing field lifetime. */
export function useFilterHeaderControl<TRow>(
  input: MaybeRefOrGetter<FilterHeaderControlOptions<TRow>>
) {
  const definition = () => toValue(input).def;
  const source = () => toValue(input).source;
  const text = useTextFilter(definition, source);
  const range = useRangeFilter(definition, source);
  const boolean = useBooleanFilter(definition, source);
  const owner = useFilterActionOwner(definition, source);
  const custom = useRegisteredFilterRender(input);
  const choices = useFilterOptions(() => {
    const options = toValue(input);
    const kind = headerFilterCellKind(
      options.def,
      options.registry ?? defaultFilterRegistry
    );
    return custom.value === undefined && (kind === "select" || kind === "multi")
      ? options.def
      : { ...options.def, options: undefined };
  });
  return computed<FilterHeaderControlModel | undefined>(() => {
    const options = toValue(input);
    const registry = options.registry ?? defaultFilterRegistry;
    const ownedSource = owner.value.source;
    if (custom.value !== undefined)
      return { kind: "custom", content: custom.value };
    const common = { className: options.className };
    const errorText =
      choices.value.error === undefined
        ? undefined
        : options.labels.errorMessage;
    switch (headerFilterCellKind(options.def, registry)) {
      case "text": {
        const widget = text.value;
        return {
          kind: "text",
          props: {
            ...common,
            label: widget.label,
            placeholder: options.labels.search,
            value: widget.value,
            onChange: (value) => widget.write(widget.op, value),
          },
        };
      }
      case "select": {
        const model = headerFilterSelectModel(
          options.def,
          ownedSource,
          choices.value.options,
          options.labels
        );
        return {
          kind: "select",
          errorText,
          props: {
            ...common,
            label: model.label,
            value: model.value,
            options: model.options,
            onChange: model.write,
          },
        };
      }
      case "multi": {
        const model = headerFilterMultiModel(
          options.def,
          ownedSource,
          choices.value.options,
          options.labels
        );
        return {
          kind: "multi",
          errorText,
          props: {
            ...common,
            label: model.label,
            summary: model.summary,
            options: model.options,
            selected: model.selected,
            menuClassName: options.menuClassName,
            onToggle: model.toggle,
          },
        };
      }
      case "boolean": {
        const widget = boolean.value;
        return {
          kind: "select",
          props: {
            ...common,
            label: widget.label,
            value: widget.choice,
            options: headerFilterBooleanOptions(options.labels),
            onChange: (value) => {
              if (value === "" || value === "true" || value === "false")
                widget.write(value);
            },
          },
        };
      }
      case "range": {
        const widget = range.value;
        const model = headerFilterRangeModel(widget);
        return {
          kind: "range",
          ...common,
          // Two bounds are two fields, so each says which one it is.
          lower: {
            label: model.showUpper
              ? `${widget.label} ${options.labels.from}`
              : widget.label,
            type: widget.inputType,
            value: widget.a,
            onChange: model.writeLower,
          },
          upper: model.showUpper
            ? {
                label: `${widget.label} ${options.labels.to}`,
                type: widget.inputType,
                value: widget.b,
                onChange: model.writeUpper,
              }
            : undefined,
        };
      }
      case undefined:
        return undefined;
    }
  });
}

/** Structural compact filter content; interactive controls are required slots. */
export function FilterHeaderControlChrome(props: {
  readonly model: FilterHeaderControlModel | undefined;
  readonly controls: FilterHeaderSlots;
}): VNodeChild {
  for (const key of ["Search", "Select", "Range", "Multi"] as const)
    if (typeof props.controls[key] !== "function")
      throw new Error(
        `AdaptTable: FilterHeaderControlChrome requires the ${key} control slot.`
      );
  const model = props.model;
  let content: VNodeChild = null;
  if (model) {
    switch (model.kind) {
      case "text":
        content = props.controls.Search(model.props);
        break;
      case "select":
        content = props.controls.Select(model.props);
        break;
      case "multi":
        content = props.controls.Multi(model.props);
        break;
      case "custom":
        content = model.content;
        break;
      case "range":
        content = h(
          "span",
          {
            "data-adapttable-part": "filter-header-input",
            class: model.className,
          },
          [
            props.controls.Range(model.lower),
            model.upper ? props.controls.Range(model.upper) : null,
          ]
        );
        break;
    }
  }
  // One root, which the attributes of the kit's control fall through to.
  if (model && "errorText" in model && model.errorText !== undefined)
    content = h("span", { style: { display: "grid", minWidth: 0 } }, [
      content,
      optionsErrorLine(model.errorText, {}),
    ]);
  return content;
}

export type {
  FilterHeaderClassNames,
  FilterHeaderControlProps,
  FilterHeaderMultiProps,
  FilterHeaderOption,
  FilterHeaderRangeProps,
  FilterHeaderSearchProps,
  FilterHeaderSelectProps,
} from "@adapttable/core/binding";

/**
 * What a filter type's registered `render` draws for a field, through the
 * field's action owner so a retired field cannot write; `undefined` when the
 * type registered none.
 *
 * @public
 */
export function useRegisteredFilterRender<TRow>(
  input: MaybeRefOrGetter<
    Pick<
      FilterHeaderControlOptions<TRow>,
      "def" | "source" | "labels" | "registry" | "className"
    >
  >
): ComputedRef<VNodeChild | undefined> {
  const owner = useFilterActionOwner(
    () => toValue(input).def,
    () => toValue(input).source
  );
  return computed(() => {
    const options = toValue(input);
    const value = renderRegisteredFilter(
      options.def,
      owner.value.source,
      options.labels,
      options.registry ?? defaultFilterRegistry,
      options.className
    );
    return value === undefined ? undefined : renderDisplayValue(value);
  });
}
