/**
 * The z-index of what a kit floats over the page when its library's own layer
 * is lower: one ladder, so what opens from inside another surface is always
 * drawn over it.
 *
 * - `panel`: a card or menu that holds controls, such as the filters card, the
 *   Columns menu and the saved views. Above a page's own sticky header.
 * - `list`: the choices a field in such a panel opens.
 * - `modal`: the command palette, which a shortcut opens from any of them.
 *
 * @public
 */
export const OVERLAY_LAYER = {
  panel: 10050,
  list: 10051,
  modal: 10060,
} as const;
