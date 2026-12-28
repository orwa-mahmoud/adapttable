/** Disclosure state for the toolbar surfaces. CDK owns portal placement. */
export {
  type MenuDisclosure as MenuPopover,
  menuDisclosure as menuPopover,
} from "@adapttable/angular/adapter";

/** Content sizing; the Material/CDK surface owns stacking and position. */
export const MENU_PANEL_STYLE: Readonly<Record<string, string>> = {
  margin: "0",
  "min-inline-size": "0",
  "overflow-y": "auto",
};
