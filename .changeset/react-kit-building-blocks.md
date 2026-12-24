---
"@adapttable/base-ui": patch
"@adapttable/chakra": patch
"@adapttable/radix": patch
"@adapttable/react": minor
---

For a kit of your own: `createDesktopTable` takes an optional `HeaderCaption` that draws the caption and tooltip of a column that cannot be sorted. `@adapttable/react/adapter` exports `pinnedSurfacePaint(surface)`, the body rail and pinned-cell paint of a kit whose pinned surfaces are one colour, with `selectedRowStyle(tint)` and `tintedSurface(surface)`, which show a selected row's tint on its pinned cells. Base UI, Chakra and Radix draw their pinned columns through it.

- `OVERLAY_LAYER`, on `@adapttable/react/adapter`, holds the z-index of a kit's panels, their lists and the command palette. `PortalContainerProvider` and `usePortalContainer` tell your overlays where to open while the table is fullscreen.
- `loadingLineWidth(column)`, on `@adapttable/react/adapter`, is the width of a placeholder line, and `LoadingStatus` tells a screen reader that rows are loading. `VERTICAL_DOTS` places the dots of a "more" glyph, and `POINTER_TARGET` is the 24 px style of a small button.
- `createRowActionIcons` and `createRowEditIcons`, on `@adapttable/react/adapter`, pick a row control's glyph: the host's own first, then your kit's. `pathGlyph` draws a glyph of paths in your kit's own SVG frame, and `dotsGlyph` one of dots.
- `createPivotField(Row, Button)`, on `@adapttable/react/adapter`, builds the pivot panel's field from your kit's row and compact button.
- `filtersFormOf(Tree, Fields, widgets)`, on `@adapttable/react/adapter`, builds the body of a filters panel from your kit's condition builder and fields.
- `KitTable.loadingLine` draws one placeholder line of your kit, for the rows a table shows under a header that stays while a filter's rows load. A kit whose library draws an empty table itself sets `emptyInTable`, and its skeleton is told `inTable`.
- `tableRenderModel` accepts any `table` that has `columns`, `labels` and `selection`.
- `useHeaderFilterOverlay` takes `afterEscape`, which runs once Escape has closed the overlay.
- `@adapttable/react/adapter` has `useLatest` and `useEventCallback`, for a handler or an effect that reads the last committed render, and `useOpenForQuestion`, for a panel that opens when there is something to ask.
- `PressArea`, on `@adapttable/react/adapter`, goes around the glyph of a small button and gives it a press area of 24 px without a style on the button.
- `createMobileCards` with `splitTitle` hands your card frame the row's title as `title`, apart from the other fields.
- `createMobileCards` hands your summary card its `totals` laid out as a card's fields are, in the style of `KitCardsLook.total`. Your card can still draw the `fields` itself.
- `KitTable.windowsItself` says that your library windows long lists, and `KitTable.loadsItself` that its scroller loads the next rows.
- `createGroupHeader` puts a card's checkbox in a 44 px label. Set `touchCheckbox` when your checkbox is that large by itself.
- `isComposingKey(event)`, on `@adapttable/react/adapter`, tells a key that belongs to an input method, in Safari too.
- `KitTable` and `DataTableShellView` take `windowsLongLists`, for a kit whose table draws a window of the rows: a long plain list then windows without `virtualize()`. A kit that leaves it out is handed every row, as before.
- `isFromPopup(element, target)`, on `@adapttable/react/adapter`, tells an event of a dialog, menu or list that a cell, row or header opened, so a handler of your own on that element can leave it alone. React passes a portal's events on to where it was rendered.
