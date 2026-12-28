/** Disclosure state for the toolbar surfaces. CDK owns portal placement. */
export {
  type MenuDisclosure as MenuPopover,
  menuDisclosure as menuPopover,
} from "@adapttable/angular/adapter";

/** The fixed panel's own style; the look stays with the host's CSS. */
export const MENU_PANEL_STYLE: Readonly<Record<string, string>> = {
  margin: "0",
  "min-inline-size": "0",
  "overflow-y": "auto",
};
