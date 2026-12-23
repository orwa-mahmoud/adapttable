/** The saved-views management panel, in Ant Design. */
import {
  SavedViewsPanelChrome,
  type SavedViewsPanelChromeProps,
  type SavedViewsPanelEmptyProps,
  type SavedViewsPanelInputProps,
  type SavedViewsPanelRowProps,
  type SavedViewsPanelSlots,
  type SavedViewsPanelSurfaceProps,
} from "@adapttable/react/adapter";
import {
  Button,
  Card,
  Flex,
  Input,
  Tag,
  theme,
  Tooltip,
  Typography,
} from "antd";

/** antd's card around the list, its small type on antd's own scale. */
function Surface({
  children,
  className,
  title,
  footer,
  ...rest
}: SavedViewsPanelSurfaceProps) {
  const { token } = theme.useToken();
  return (
    <Card
      size="small"
      title={
        <span data-adapttable-part="saved-views-title">
          <Typography.Text
            type="secondary"
            style={{ fontSize: token.fontSizeSM }}
            strong
          >
            {title.toUpperCase()}
          </Typography.Text>
        </span>
      }
      className={className}
      {...rest}
    >
      <Flex vertical gap={token.marginXXS}>
        {children}
      </Flex>
      {footer && (
        <Typography.Text
          type="secondary"
          style={{
            display: "block",
            marginBlockStart: token.marginSM,
            fontSize: token.fontSizeSM,
          }}
          data-adapttable-part="saved-views-footer"
        >
          {footer}
        </Typography.Text>
      )}
    </Card>
  );
}

const slots: SavedViewsPanelSlots = {
  Surface,
  Empty: ({ message }: SavedViewsPanelEmptyProps) => (
    <Typography.Text type="secondary">{message}</Typography.Text>
  ),
  Input: ({
    label,
    ref,
    value,
    onChange,
    onCommit,
    onCancel,
  }: SavedViewsPanelInputProps) => (
    <Input
      size="small"
      value={value}
      ref={(instance) => {
        ref(instance?.input ?? null);
      }}
      aria-label={label}
      onChange={(event) => {
        onChange(event.target.value);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") onCommit();
        if (event.key === "Escape") onCancel();
      }}
    />
  ),
  Row: ({
    name,
    viewName,
    isEditing,
    isDefault,
    readOnly,
    defaultLabel,
    readOnlyLabel,
    onApply,
    applyLabel,
    controls,
    layout,
    ...rest
  }: SavedViewsPanelRowProps) => (
    <div style={layout.row} {...rest}>
      <div style={layout.caption} data-adapttable-part="saved-view-caption">
        {isEditing ? (
          name
        ) : (
          <Tooltip title={applyLabel}>
            <Button
              type="text"
              size="small"
              style={{
                flex: "1 1 auto",
                minWidth: 0,
                justifyContent: "flex-start",
                fontWeight: isDefault ? 600 : 400,
              }}
              onClick={onApply}
            >
              {viewName}
            </Button>
          </Tooltip>
        )}
        {readOnly && (
          <Tag
            data-adapttable-part="saved-view-readonly"
            style={{ marginInlineEnd: 0 }}
          >
            {readOnlyLabel}
          </Tag>
        )}
        {isDefault && (
          <Tag
            data-adapttable-part="saved-view-default"
            style={{ marginInlineEnd: 0 }}
          >
            {defaultLabel}
          </Tag>
        )}
      </div>
      <div style={layout.controls} data-adapttable-part="saved-view-controls">
        {controls.map((control) => (
          <Tooltip key={control.key} title={control.label}>
            <Button
              type="text"
              size="small"
              danger={control.danger}
              style={layout.control}
              aria-label={control.label}
              aria-pressed={control.pressed}
              icon={control.icon}
              disabled={!control.onPress}
              onClick={control.onPress}
            />
          </Tooltip>
        ))}
      </div>
    </div>
  ),
};

/**
 * Manage saved views: apply, rename, reorder, default, delete.
 *
 * @public
 */
export function SavedViewsPanel(
  props: Readonly<Omit<SavedViewsPanelChromeProps, "slots">>
) {
  return <SavedViewsPanelChrome {...props} slots={slots} />;
}
