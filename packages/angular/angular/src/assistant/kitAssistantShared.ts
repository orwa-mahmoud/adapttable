/** Shared class logic for kit-specific assistant templates. */
import type { TableAssistantProps } from "@adapttable/angular";

/** Inline layout for the floating launcher control. @internal */
export const TABLE_ASSISTANT_LAUNCHER_BUTTON_STYLE = {
  inlineSize: "56px",
  blockSize: "56px",
  borderRadius: "50%",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 0,
} as const;

/** Style bound on assistant buttons when the part is the launcher. @public */
export function tableAssistantButtonInlineStyle(
  part: string
): Record<string, string | number> {
  return part === "assistant-launcher"
    ? { ...TABLE_ASSISTANT_LAUNCHER_BUTTON_STYLE }
    : {};
}

/** Accent token every kit assistant chrome expects. @public */
export function accentTableAssistantProps(
  props: TableAssistantProps
): TableAssistantProps {
  return { accent: "AccentColor", ...props };
}

/** Read a controlled textarea value from a native input event. @public */
export function assistantTextareaValue(event: Event): string {
  return (event.target as HTMLTextAreaElement).value;
}

/** Read a controlled select value from a native change event. @public */
export function assistantSelectValue(event: Event): string {
  return (event.target as HTMLSelectElement).value;
}

/** Select an examples entry when the menu is enabled. @public */
export function assistantExamplesSelect(
  disabled: boolean | undefined,
  onSelect: (id: string) => void,
  id: string
): void {
  if (!disabled) onSelect(id);
}

/** Close a modal overlay on Escape when nothing else consumed the key. @public */
export function closeDialogOnEscape(
  event: KeyboardEvent,
  onClose: () => void
): void {
  if (event.key !== "Escape" || event.defaultPrevented) return;
  event.preventDefault();
  event.stopPropagation();
  onClose();
}
