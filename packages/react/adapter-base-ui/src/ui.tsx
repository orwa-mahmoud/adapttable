import { Button as BaseButton } from "@base-ui/react/button";
import { Input as BaseInput } from "@base-ui/react/input";
import {
  type ComponentPropsWithoutRef,
  createElement,
  type CSSProperties,
  forwardRef,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";

/** Join class tokens, dropping falsy values. @internal */
export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

type Size = "1" | "2" | "3";
type Variant = "solid" | "soft" | "ghost" | "outline";

const JUSTIFY: Readonly<Record<string, CSSProperties["justifyContent"]>> = {
  between: "space-between",
  end: "flex-end",
  start: "flex-start",
};
const ALIGN: Readonly<Record<string, CSSProperties["alignItems"]>> = {
  center: "center",
  start: "flex-start",
};

/** Convert a Themes-style space token (`"2"` / `2`) to rem. */
function space(value: string | number | undefined): string | undefined {
  if (value == null) return undefined;
  const n = typeof value === "number" ? value : Number(value);
  if (Number.isFinite(n)) return `${n * 0.25}rem`;
  return String(value);
}

/** Layout flex box mirroring the spacing surface used by other adapters. */
export const Flex = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  Readonly<
    {
      asChild?: boolean;
      direction?: "row" | "column";
      gap?: string | number;
      wrap?: "wrap" | "nowrap";
      // csstype admits any string here, so the shorthand aliases below
      // (`between`, `end`, `start`, `center`) are already assignable; JUSTIFY
      // and ALIGN translate them to their flexbox values.
      justify?: NonNullable<CSSProperties["justifyContent"]>;
      align?: NonNullable<CSSProperties["alignItems"]>;
      py?: string | number;
      mt?: string | number;
      className?: string;
      style?: CSSProperties;
      children?: ReactNode;
    } & HTMLAttributes<HTMLElement>
  >
>(function Flex(
  {
    asChild,
    direction = "row",
    gap,
    wrap,
    justify,
    align,
    py,
    mt,
    className,
    style,
    ...rest
  },
  ref
) {
  const merged: CSSProperties = {
    flexDirection: direction,
    gap: space(gap),
    justifyContent: justify == null ? undefined : (JUSTIFY[justify] ?? justify),
    alignItems: align == null ? undefined : (ALIGN[align] ?? align),
    paddingBlock: space(py),
    marginTop: space(mt),
    ...style,
  };
  if (asChild) {
    return <>{rest.children}</>;
  }
  return (
    <div
      ref={ref}
      className={cx("adapttable-flex", className)}
      data-wrap={wrap === "wrap" ? "true" : undefined}
      style={merged}
      {...rest}
    />
  );
});

/** Generic box / div wrapper with common spacing tokens. */
export const Box = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  Readonly<
    {
      className?: string;
      style?: CSSProperties;
      p?: string | number;
      pt?: string | number;
      mb?: string | number;
      mt?: string | number;
      children?: ReactNode;
    } & HTMLAttributes<HTMLDivElement>
  >
>(function Box({ style, p, pt, mb, mt, ...rest }, ref) {
  return (
    <div
      ref={ref}
      style={{
        padding: space(p),
        paddingTop: space(pt),
        marginBottom: space(mb),
        marginTop: space(mt),
        ...style,
      }}
      {...rest}
    />
  );
});

/** Props for {@link Text}. */
export interface TextProps {
  /** Element or component to render as. */
  as?: "span" | "div" | "label" | "p";
  /** The kit's size token for the table. */
  size?: Size;
  /** Font weight token. */
  weight?: "bold" | "regular";
  /** Text colour token. */
  color?: string;
  /** Text alignment. */
  align?: "center" | "start" | "end";
  /** Inline-start margin token. */
  ml?: string | number;
  /** Class for the element. */
  className?: string;
  /** Inline style for the element. */
  style?: CSSProperties;
  /** Content rendered inside. */
  children?: ReactNode;
  /** Element id. */
  id?: string;
  /** ARIA role for the element. */
  role?: string;
  "aria-hidden"?: boolean | "true" | "false";
  "data-sort-index"?: number;
}

/** Text span/paragraph helper. */
export function Text({
  as = "span",
  size,
  weight,
  color,
  align,
  ml,
  className,
  style,
  ...rest
}: Readonly<TextProps>): React.ReactElement {
  return createElement(as, {
    className: cx("adapttable-text", className),
    "data-size": size,
    "data-weight": weight,
    "data-color": color,
    "data-muted": color === "gray" ? "true" : undefined,
    "data-align": align,
    style: { marginInlineStart: space(ml), ...style },
    ...rest,
  });
}

/** Primary / ghost / outline button. */
export const Button = /* @__PURE__ */ forwardRef<
  HTMLButtonElement,
  Readonly<
    {
      size?: Size;
      variant?: Variant;
      color?: string;
      loading?: boolean;
      className?: string;
      style?: CSSProperties;
      children?: ReactNode;
    } & ComponentPropsWithoutRef<typeof BaseButton>
  >
>(function Button(
  {
    size = "2",
    variant = "outline",
    color,
    loading,
    className,
    children,
    disabled,
    ...rest
  },
  ref
) {
  return (
    <BaseButton
      ref={ref}
      className={cx("adapttable-btn", className)}
      data-size={size}
      data-variant={variant}
      data-color={color}
      disabled={disabled === true || loading === true}
      {...rest}
    >
      {loading ? "…" : null}
      {children}
    </BaseButton>
  );
});

/** Icon-only button. */
export const IconButton = /* @__PURE__ */ forwardRef<
  HTMLButtonElement,
  Readonly<
    {
      size?: Size;
      variant?: Variant;
      color?: string;
      radius?: string;
      className?: string;
      children?: ReactNode;
    } & ComponentPropsWithoutRef<typeof BaseButton>
  >
>(function IconButton(
  { size = "2", variant = "ghost", color, radius: _radius, className, ...rest },
  ref
) {
  return (
    <BaseButton
      ref={ref}
      className={cx("adapttable-icon-btn", className)}
      data-size={size}
      data-variant={variant}
      data-color={color}
      {...rest}
    />
  );
});

/** Badge / chip. */
export function Badge({
  size: _size,
  radius: _radius,
  color,
  variant: _variant,
  className,
  ...rest
}: Readonly<
  {
    size?: Size;
    radius?: string;
    color?: string;
    variant?: string;
    className?: string;
    children?: ReactNode;
  } & HTMLAttributes<HTMLSpanElement>
>) {
  return (
    <span
      className={cx("adapttable-badge", className)}
      data-color={color}
      {...rest}
    />
  );
}

type TextFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "size" | "color"
> & {
  size?: Size;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

/** Text field root with optional left slot (search icon). */
export const TextFieldRoot = /* @__PURE__ */ forwardRef<
  HTMLInputElement,
  Readonly<TextFieldProps>
>(function TextFieldRoot(
  { size = "2", className, style, children, ...rest },
  ref
) {
  if (children != null) {
    return (
      <div className={cx("adapttable-input-wrap", className)} style={style}>
        {children}
        <BaseInput
          ref={ref}
          className="adapttable-input"
          data-size={size}
          {...rest}
        />
      </div>
    );
  }
  return (
    <BaseInput
      ref={ref}
      className={cx("adapttable-input", className)}
      data-size={size}
      style={style}
      {...rest}
    />
  );
});

/** Left/right adornment for {@link TextFieldRoot}. */
export function TextFieldSlot({
  side: _side,
  ...rest
}: Readonly<HTMLAttributes<HTMLSpanElement> & { side?: "left" | "right" }>) {
  return <span aria-hidden="true" {...rest} />;
}

export const TextField = {
  Root: TextFieldRoot,
  Slot: TextFieldSlot,
};

/** Card surface for mobile rows. */
export const Card = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  Readonly<
    {
      className?: string;
      size?: Size;
      children?: ReactNode;
    } & HTMLAttributes<HTMLDivElement>
  >
>(function Card({ className, size: _size, ...rest }, ref) {
  return (
    <div ref={ref} className={cx("adapttable-card", className)} {...rest} />
  );
});

/** Horizontal rule. */
export function Separator({
  my: _my,
  size: _size,
  className,
  ...rest
}: Readonly<
  {
    my?: string;
    size?: string;
  } & HTMLAttributes<HTMLHRElement>
>) {
  return <hr className={cx("adapttable-separator", className)} {...rest} />;
}

/** Loading skeleton bar. */
export function Skeleton({
  height,
  width,
  className,
}: Readonly<{ height?: string; width?: string | number; className?: string }>) {
  return (
    <span
      className={cx("adapttable-skeleton", className)}
      style={{ height, width }}
    />
  );
}

/** Indeterminate (or determinate) progress bar. */
export function Progress({
  size: _size,
  duration: _duration,
  value,
  className,
  ...rest
}: Readonly<
  {
    size?: Size;
    duration?: string;
    value?: number;
    className?: string;
  } & Omit<HTMLAttributes<HTMLProgressElement>, "value">
>) {
  return (
    <progress
      className={cx("adapttable-progress", className)}
      value={value}
      max={100}
      {...rest}
    />
  );
}

/**
 * Small spinner. The name is the caller's to supply — a hardcoded English
 * string here would announce "Loading" to an Arabic reader whose whole table
 * is otherwise localized.
 */
export function Spinner({
  size: _size,
  className,
  label,
}: Readonly<{ size?: Size; className?: string; label?: string }>) {
  return (
    <output
      className={cx("adapttable-spinner", className)}
      aria-label={label}
    />
  );
}

/** Screen-reader-only text. */
export function VisuallyHidden({
  children,
}: Readonly<{ children?: ReactNode }>) {
  return <span className="adapttable-visually-hidden">{children}</span>;
}

/** Error callout surface. */
export const Callout = {
  Root({
    color: _color,
    className,
    ...rest
  }: Readonly<HTMLAttributes<HTMLDivElement> & { color?: string }>) {
    return <div className={cx("adapttable-callout", className)} {...rest} />;
  },
  Text({ children }: Readonly<{ children?: ReactNode }>) {
    return <div>{children}</div>;
  },
};

type Justify = "start" | "center" | "end";

const TableRoot = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  Readonly<
    {
      size?: Size;
      variant?: string;
      className?: string;
      children?: ReactNode;
      /** Style for the inner `<table>` — the element a fitted layout needs. */
      tableStyle?: CSSProperties;
      "data-adapttable-part"?: string;
    } & HTMLAttributes<HTMLDivElement>
  >
>(function TableRoot(
  {
    size = "2",
    variant: _variant,
    className,
    children,
    tableStyle,
    // The grid semantics belong to the <table>, not to the scroll wrapper this
    // component owns: a role-less div carrying `aria-rowcount` states the
    // dataset size to nothing, and the same div carrying `aria-label` names
    // nothing. Both are pulled out of the rest spread and applied below.
    role,
    "aria-rowcount": ariaRowCount,
    "aria-colcount": ariaColCount,
    "aria-label": ariaLabel,
    "data-adapttable-part": part,
    ...rest
  },
  ref
) {
  // The part `table` is on the <table> below, and on that element alone.
  const wrapperPart = part === "table" ? undefined : part;
  return (
    <div
      ref={ref}
      className={cx("adapttable-table-root", className)}
      data-size={size}
      {...rest}
      data-adapttable-part={role === "grid" ? "grid" : wrapperPart}
    >
      <table
        data-adapttable-part="table"
        style={tableStyle}
        role={role}
        aria-rowcount={ariaRowCount}
        aria-colcount={ariaColCount}
        aria-label={ariaLabel}
      >
        {children}
      </table>
    </div>
  );
});

const TableRow = /* @__PURE__ */ forwardRef<
  HTMLTableRowElement,
  Readonly<
    {
      children?: ReactNode;
      className?: string;
      style?: CSSProperties;
    } & HTMLAttributes<HTMLTableRowElement>
  >
>(function TableRow(props, ref) {
  return <tr ref={ref} {...props} />;
});

/** Semantic HTML table namespace matching other adapters' Table usage. */
export const Table = {
  Root: TableRoot,
  Header({ children }: Readonly<{ children?: ReactNode }>) {
    return <thead>{children}</thead>;
  },
  Body({ children }: Readonly<{ children?: ReactNode }>) {
    return <tbody>{children}</tbody>;
  },
  Row: TableRow,
  Cell({
    justify,
    ...rest
  }: Readonly<
    {
      children?: ReactNode;
      justify?: Justify;
      colSpan?: number;
      rowSpan?: number;
      style?: CSSProperties;
      className?: string;
    } & HTMLAttributes<HTMLTableCellElement>
  >) {
    return <td data-justify={justify} {...rest} />;
  },
  ColumnHeaderCell({
    justify,
    ...rest
  }: Readonly<
    {
      children?: ReactNode;
      justify?: Justify;
      colSpan?: number;
      rowSpan?: number;
      style?: CSSProperties;
      className?: string;
    } & HTMLAttributes<HTMLTableCellElement>
  >) {
    return <th data-justify={justify} scope="col" {...rest} />;
  },
};
