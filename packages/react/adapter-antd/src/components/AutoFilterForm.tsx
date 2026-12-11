import {
  filterOpLabel,
  useBooleanFilterWidget,
  useFilterOptions,
  useRangeFilterWidget,
  useTextFilterWidget,
} from "@adapttable/react";
import {
  defaultFilterRegistry,
  type FilterDef,
  filterLabel,
  type FilterTypeRegistry,
  type FilterValue,
  type FilterWidget,
  FilterWidgetField,
  joinRelativeToken,
  RELATIVE_PRESET_LABEL_KEYS,
  RELATIVE_PRESETS,
  splitRelativeToken,
  type TableLabels,
  type TableSource,
} from "@adapttable/react/adapter";
import { Flex, Input, InputNumber, Select, Space, Typography } from "antd";

import { ChecklistFilter } from "./ChecklistFilter";

/** Localized strings the operator-first widgets render. */
export type RangeFilterLabels = Required<TableLabels>;

/** Props for `AutoFilterForm`. */
export interface AutoFilterFormProps<TRow> {
  /** The merged, ordered filter definitions from the filter runtime. */
  defs: readonly FilterDef<TRow>[];
  /** The resolved source whose `extra` bag the controls read and write. */
  source: Pick<
    TableSource<TRow>,
    "extra" | "setExtra" | "setExtras" | "allFilteredRows" | "facets"
  >;
  /** Localized strings for the operator-first range widgets. */
  labels: RangeFilterLabels;
  /** Type registry; defaults to the built-ins. */
  registry?: FilterTypeRegistry;
  /** Hide per-field headings (single-field popovers name themselves). */
  hideLabel?: boolean;
}

/**
 * Header-filter overlays dismiss on a true outside press. Antd Select menus
 * default to `document.body`, which is outside — pin them to the overlay
 * when one is open. The Filters popover/drawer keep the body portal so a
 * scrolling panel cannot clip the list.
 */
function filterSelectPopupContainer(trigger: HTMLElement): HTMLElement {
  const overlay = trigger.closest(
    '[data-adapttable-part="filter-header-cell"]'
  );
  if (overlay instanceof HTMLElement) return overlay;
  // Fullscreen hides everything outside the promoted element, the body
  // included: the list opens inside it while it is up.
  return (document.fullscreenElement as HTMLElement | null) ?? document.body;
}

/** A scalar state value as input text (`""` when unset). */
function scalarValue(value: FilterValue): string {
  return typeof value === "string" ? value : "";
}

/** A multiSelect value as a string list — tolerates a scalar from the URL. */
function listValue(value: FilterValue): string[] {
  if (Array.isArray(value)) return value;
  if (value === undefined || value === "") return [];
  return [String(value)];
}

/** Preset select + optional N for last/next. Stores the token. */
function RelativeTokenField({
  labels,
  value,
  onValue,
}: Readonly<{
  labels: Required<TableLabels>;
  value: string;
  onValue: (next: string) => void;
}>) {
  "use no memo";
  const { preset, n } = splitRelativeToken(value);
  const counted = preset === "last" || preset === "next";
  return (
    <>
      <Select
        size="small"
        style={{ flex: "1 1 8.5rem", minWidth: "8.5rem" }}
        aria-label={labels.opRelative}
        value={preset}
        getPopupContainer={filterSelectPopupContainer}
        onChange={(next) => {
          const found = RELATIVE_PRESETS.find((p) => p === next);
          if (found) onValue(joinRelativeToken(found, n));
        }}
        options={RELATIVE_PRESETS.map((p) => ({
          value: p,
          label: labels[RELATIVE_PRESET_LABEL_KEYS[p]],
        }))}
      />
      {counted && (
        <InputNumber
          size="small"
          min={1}
          style={{ flex: "0 0 4.5rem", width: "4.5rem" }}
          aria-label={labels.value}
          value={n}
          onChange={(next) =>
            onValue(joinRelativeToken(preset, next == null ? 1 : Number(next)))
          }
        />
      )}
    </>
  );
}

/**
 * The operator-first range control shared by `numberRange` and `dateRange`.
 * The operator is persisted as `f_<key>Op`.
 */
function RangeField<TRow>({
  def,
  source,
  labels,
}: Readonly<{
  def: FilterDef<TRow>;
  source: AutoFilterFormProps<TRow>["source"];
  labels: RangeFilterLabels;
}>) {
  "use no memo";
  const { label, ops, opLabelKeys, inputType, arity, op, setOp, a, b, write } =
    useRangeFilterWidget(def, source);
  const input = (
    suffix: string,
    value: string,
    commit: (next: string) => void
  ) => {
    if (inputType === "number") {
      return (
        <InputNumber
          size="small"
          style={{ flex: "1 1 6rem", minWidth: "6rem", width: "auto" }}
          aria-label={`${label} ${suffix}`}
          placeholder={suffix}
          value={value === "" ? null : Number(value)}
          onChange={(next) => commit(next === null ? "" : String(next))}
        />
      );
    }
    return (
      <Input
        style={{ flex: "1 1 8.5rem", minWidth: "8.5rem" }}
        size="small"
        type={inputType === "date" ? "date" : "text"}
        aria-label={`${label} ${suffix}`}
        placeholder={suffix}
        value={value}
        onChange={(event) => commit(event.target.value)}
      />
    );
  };
  return (
    // Operator and value(s) share a row when they fit and wrap when they
    // don't (date inputs have a wide native minimum).
    <Flex gap={8} wrap style={{ position: "relative" }}>
      <Select
        size="small"
        allowClear
        style={{ flex: "0 0 8.5rem", width: "8.5rem" }}
        aria-label={`${label} ${labels.operator}`}
        data-adapttable-part="filter-operator"
        placeholder={labels.operator}
        value={op}
        getPopupContainer={filterSelectPopupContainer}
        onChange={(next) => {
          const found = ops.find((choice) => choice === next);
          setOp(found);
          write(found, a, b);
        }}
        options={ops.map((choice) => ({
          value: choice,
          label: filterOpLabel(
            labels,
            opLabelKeys[choice as keyof typeof opLabelKeys]
          ),
        }))}
      />
      {op === "relative" && (
        <RelativeTokenField
          labels={labels}
          value={a}
          onValue={(next) => write(op, next, "")}
        />
      )}
      {op !== undefined &&
        op !== "relative" &&
        arity !== "none" &&
        arity !== "two" &&
        input(labels.value, a, (next) => write(op, next, ""))}
      {arity === "two" && (
        <>
          {input(labels.from, a, (next) => write(op, next, b))}
          {input(labels.to, b, (next) => write(op, a, next))}
        </>
      )}
    </Flex>
  );
}

/** Operator-first text filter: comparison select, then the term (if needed). */
function TextFilterField<TRow>({
  def,
  source,
  labels,
}: Readonly<{
  def: FilterDef<TRow>;
  source: AutoFilterFormProps<TRow>["source"];
  labels: RangeFilterLabels;
}>) {
  "use no memo";
  const { ops, opLabelKeys, op, value, needsValue, write } =
    useTextFilterWidget(def, source);
  const label = filterLabel(def);
  return (
    <Flex gap={8} wrap style={{ position: "relative" }}>
      <Select
        size="small"
        style={{ flex: "0 0 8.5rem", width: "8.5rem" }}
        aria-label={`${label} ${labels.operator}`}
        data-adapttable-part="filter-operator"
        value={op}
        getPopupContainer={filterSelectPopupContainer}
        onChange={(next) => {
          const found = ops.find((choice) => choice === next);
          if (found) write(found, value);
        }}
        options={ops.map((choice) => ({
          value: choice,
          label: filterOpLabel(labels, opLabelKeys[choice]),
        }))}
      />
      {needsValue && (
        <Input
          size="small"
          aria-label={label}
          data-adapttable-part="filter-input"
          placeholder={def.placeholder}
          value={value}
          onChange={(event) => write(op, event.target.value)}
          style={{ flex: "1 1 7rem", minWidth: "7rem" }}
        />
      )}
    </Flex>
  );
}

function BooleanFilterField<TRow>({
  def,
  source,
  labels,
}: Readonly<ControlProps<TRow>>) {
  "use no memo";
  const { label, choice, write } = useBooleanFilterWidget(def, source);
  return (
    <Select
      size="small"
      style={{ width: "100%" }}
      aria-label={label}
      data-adapttable-part="filter-select"
      value={choice}
      getPopupContainer={filterSelectPopupContainer}
      onChange={(next) => {
        if (next === "" || next === "true" || next === "false") write(next);
      }}
      options={[
        { value: "", label: labels.boolAny },
        { value: "true", label: labels.boolTrue },
        { value: "false", label: labels.boolFalse },
      ]}
    />
  );
}

/** Props every antd filter widget takes. */
interface ControlProps<TRow> {
  def: FilterDef<TRow>;
  source: AutoFilterFormProps<TRow>["source"];
  labels: RangeFilterLabels;
}

/**
 * Select choices resolve through `useFilterOptions`, never by mapping
 * `def.options` directly — the source may be an async loader. While one is in
 * flight the select shows antd's loading state. Popup menus stay in the
 * header-filter overlay when one is open, and otherwise portal to the body.
 */
function SelectFilterField<TRow>({
  def,
  source,
  labels,
}: Readonly<ControlProps<TRow>>) {
  "use no memo";
  const { options, loading } = useFilterOptions(def);
  return (
    <Select
      size="small"
      style={{ width: "100%" }}
      aria-label={filterLabel(def)}
      data-adapttable-part="filter-select"
      value={scalarValue(source.extra[def.key])}
      loading={loading}
      getPopupContainer={filterSelectPopupContainer}
      onChange={(next) => source.setExtra(def.key, next)}
      options={[
        { value: "", label: labels.filterAll },
        ...options.map((option) => ({
          value: option.value,
          label: option.label,
        })),
      ]}
    />
  );
}

function MultiSelectFilterField<TRow>({
  def,
  source,
}: Readonly<ControlProps<TRow>>) {
  "use no memo";
  const label = filterLabel(def);
  const { options, loading } = useFilterOptions(def);
  return (
    <Select
      mode="multiple"
      showSearch={{ optionFilterProp: "label" }}
      allowClear
      listHeight={240}
      aria-label={label}
      placeholder={label}
      loading={loading}
      style={{ width: "100%" }}
      getPopupContainer={filterSelectPopupContainer}
      options={options.map((option) => ({
        label: option.label,
        value: option.value,
      }))}
      value={listValue(source.extra[def.key])}
      onChange={(values) => source.setExtra(def.key, values.map(String))}
    />
  );
}

/** The antd text filter: its operator and its value. @public */
export const textFilterWidget: FilterWidget = {
  kinds: ["text"],
  render: TextFilterField,
};
/** The antd yes/no filter. @public */
export const booleanFilterWidget: FilterWidget = {
  kinds: ["boolean"],
  render: BooleanFilterField,
};
/** The antd single-choice filter. @public */
export const selectFilterWidget: FilterWidget = {
  kinds: ["select"],
  render: SelectFilterField,
};
/** The antd multiple-choice filter. @public */
export const multiSelectFilterWidget: FilterWidget = {
  kinds: ["multiSelect"],
  render: MultiSelectFilterField,
};
/** The antd searchable checklist filter. @public */
export const checklistFilterWidget: FilterWidget = {
  kinds: ["checklist"],
  render: ChecklistFilter,
};
/** The antd operator-first number and date range filter. @public */
export const rangeFilterWidget: FilterWidget = {
  kinds: ["dateRange", "numberRange"],
  render: RangeField,
};

/** Every built-in widget: what the automatic filters form draws. */
export const FILTER_WIDGETS: readonly FilterWidget[] = [
  textFilterWidget,
  booleanFilterWidget,
  selectFilterWidget,
  multiSelectFilterWidget,
  checklistFilterWidget,
  rangeFilterWidget,
];

/** Props for `FilterFields`. */
export interface FilterFieldsProps {
  /** The merged, ordered filter definitions from the filter runtime. */
  readonly defs: readonly FilterDef<unknown>[];
  /** The source whose `extra` bag the controls read and write. */
  readonly source: AutoFilterFormProps<unknown>["source"];
  /** Localized strings for every control. */
  readonly labels: RangeFilterLabels;
  /** Type registry that names each definition's widget. */
  readonly registry: FilterTypeRegistry;
  /** The widgets the fields are drawn with. */
  readonly widgets: readonly FilterWidget[];
  /** Hide the per-field heading (single-field popovers name themselves). */
  readonly hideLabel?: boolean;
}

/** One labelled field per definition, drawn with the given widgets. */
export function FilterFields({
  defs,
  source,
  labels,
  registry,
  widgets,
  hideLabel,
}: Readonly<FilterFieldsProps>) {
  // Every field reads the live source, so a cache would miss on each change.
  "use no memo";
  return (
    <Space orientation="vertical" size="large" style={{ width: "100%" }}>
      {defs.map((def) => (
        <Space
          key={def.key}
          data-adapttable-part="filter-field"
          orientation="vertical"
          size={16}
          style={{ width: "100%" }}
        >
          {hideLabel ? null : (
            <Typography.Text strong style={{ fontSize: 12 }}>
              {filterLabel(def)}
            </Typography.Text>
          )}
          <FilterWidgetField
            field={{ def, source, labels }}
            registry={registry}
            widgets={widgets}
          />
        </Space>
      ))}
    </Space>
  );
}

/**
 * The auto-built filter form for the declarative `filters` array: one
 * labelled antd control per definition, all bound straight to the source's
 * extra-filter bag (so the URL, chips, and — on frontend data — the row
 * predicate react immediately).
 */
export function AutoFilterForm<TRow>({
  defs,
  source,
  labels,
  registry = defaultFilterRegistry,
  hideLabel,
}: Readonly<AutoFilterFormProps<TRow>>) {
  "use no memo";
  return (
    <FilterFields
      defs={defs}
      source={source}
      labels={labels}
      registry={registry}
      widgets={FILTER_WIDGETS}
      hideLabel={hideLabel}
    />
  );
}
