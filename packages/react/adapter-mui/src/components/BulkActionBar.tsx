/** The bulk action bar, decided by the binding and drawn with MUI. */
import {
  createBulkBar,
  isDangerColor,
  type KitBulkBarFrameProps,
  type KitBulkButtonProps,
  type KitBulkTextProps,
} from "@adapttable/react/adapter";
import { Button as MuiButton, Stack, Tooltip, Typography } from "@mui/material";

import { START_ICON } from "./startIcon";

const ROW = { alignItems: "center", flexWrap: "wrap" } as const;
const BAR = { ...ROW, justifyContent: "space-between" } as const;
const WRAP = { flexWrap: "wrap" } as const;

function Frame({
  count,
  scope,
  clear,
  actions,
  error,
  ...rest
}: Readonly<KitBulkBarFrameProps>) {
  return (
    <Stack direction="row" spacing={1} useFlexGap sx={BAR} {...rest}>
      <Stack
        direction="row"
        spacing={1}
        useFlexGap
        sx={ROW}
        {...scope?.attributes}
      >
        {count}
        {scope?.text}
        {scope?.button}
      </Stack>
      <Stack direction="row" spacing={1} useFlexGap sx={WRAP}>
        {clear}
        {actions}
        {error}
      </Stack>
    </Stack>
  );
}

const TEXT_COLOR = {
  count: undefined,
  scope: "text.secondary",
  error: "error",
} as const;

/** The count is a live `output`, announced as the selection changes. */
function Text({ kind, ...rest }: Readonly<KitBulkTextProps>) {
  return (
    <Typography
      component={kind === "count" ? "output" : "p"}
      variant="body2"
      color={TEXT_COLOR[kind]}
      {...rest}
    />
  );
}

function Button({
  kind,
  busy: _busy,
  icon,
  color,
  reason,
  ...rest
}: Readonly<KitBulkButtonProps>) {
  if (kind !== "action") {
    return <MuiButton size="small" variant="text" {...rest} />;
  }
  return (
    <Tooltip title={reason ?? ""}>
      <span>
        <MuiButton
          size="small"
          variant="contained"
          color={isDangerColor(color) ? "error" : (color as "primary")}
          startIcon={icon}
          sx={START_ICON}
          aria-description={reason}
          {...rest}
        />
      </span>
    </Tooltip>
  );
}

/** The bulk action bar, with MUI's text and buttons. */
export const BulkBar = /* @__PURE__ */ createBulkBar({ Frame, Text, Button });
