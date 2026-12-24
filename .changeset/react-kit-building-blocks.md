---
"@adapttable/base-ui": patch
"@adapttable/chakra": patch
"@adapttable/radix": patch
"@adapttable/react": minor
---

For a kit of your own: `createDesktopTable` takes an optional `HeaderCaption` that draws the caption and tooltip of a column that cannot be sorted. `@adapttable/react/adapter` exports `pinnedSurfacePaint(surface)`, the body rail and pinned-cell paint of a kit whose pinned surfaces are one colour, with `selectedRowStyle(tint)` and `tintedSurface(surface)`, which show a selected row's tint on its pinned cells. Base UI, Chakra and Radix draw their pinned columns through it.

- `useHeaderFilterOverlay` takes `afterEscape`, which runs once Escape has closed the overlay.
- `@adapttable/react/adapter` has `useLatest` and `useEventCallback`, for a handler or an effect that reads the last committed render, and `useOpenForQuestion`, for a panel that opens when there is something to ask.
