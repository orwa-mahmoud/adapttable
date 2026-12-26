/** The toolbar, laid out by the binding and drawn with antd's controls. */
import {
  createToolbar,
  type KitButtonProps,
  type KitRowsPerPageProps,
  type KitToolbarFrameProps,
  type KitToolbarProps,
  mergeRefs,
} from "@adapttable/react/adapter";
import { Button as AntButton, Flex, Select, Spin } from "antd";
import { createContext, forwardRef, useContext, useMemo } from "react";

/** Whether rows already shown are being refreshed, for the frame's spinner. */
const Refreshing = /* @__PURE__ */ createContext<{
  readonly busy: boolean;
  readonly label: string;
}>({ busy: false, label: "" });

function Frame({ start, search, controls }: Readonly<KitToolbarFrameProps>) {
  const refreshing = useContext(Refreshing);
  return (
    <Flex gap="small" wrap align="center" justify="space-between">
      {start}
      {search}
      <Flex gap="small" wrap align="center">
        {refreshing.busy && (
          <Spin
            size="small"
            aria-label={refreshing.label}
            data-adapttable-part="refresh-indicator"
          />
        )}
        {controls}
      </Flex>
    </Flex>
  );
}

/** The toolbar's buttons: add-row primary at antd's size, the rest small. */
export const Button = /* @__PURE__ */ forwardRef<
  HTMLButtonElement,
  KitButtonProps
>(function Button(
  {
    elementRef,
    variant,
    tone: _tone,
    fullWidth: _fullWidth,
    justify: _justify,
    busy,
    type: htmlType = "button",
    ...rest
  },
  ref
) {
  const primary = variant === "filled";
  return (
    <AntButton
      ref={mergeRefs(ref, elementRef)}
      htmlType={htmlType}
      size={primary ? undefined : "small"}
      type={primary ? "primary" : "default"}
      loading={busy}
      {...rest}
    />
  );
});

const ROWS_PER_PAGE = { minWidth: 110 } as const;

function RowsPerPage({
  label,
  value,
  options,
  onValueChange,
}: Readonly<KitRowsPerPageProps>) {
  return (
    <Select
      style={ROWS_PER_PAGE}
      aria-label={label}
      data-adapttable-part="rows-per-page"
      value={value}
      options={options.map((size) => ({ value: size, label: String(size) }))}
      onChange={(next: number) => onValueChange(next)}
    />
  );
}

const KitToolbar = /* @__PURE__ */ createToolbar({
  Frame,
  Button,
  RowsPerPage,
});

/** The props of antd's toolbar: the binding's, plus the refresh state. */
export interface ToolbarProps<TRow> extends KitToolbarProps<TRow> {
  /** Whether rows already shown are being refreshed. */
  readonly isRefreshing: boolean;
}

/** The toolbar, with a spinner among its controls while rows refresh. */
export function Toolbar<TRow>({
  isRefreshing,
  ...props
}: Readonly<ToolbarProps<TRow>>) {
  const label = props.table.labels.loading;
  const refreshing = useMemo(
    () => ({ busy: isRefreshing, label }),
    [isRefreshing, label]
  );
  return (
    <Refreshing.Provider value={refreshing}>
      <KitToolbar {...props} />
    </Refreshing.Provider>
  );
}
