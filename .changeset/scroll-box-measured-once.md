---
"@adapttable/react": patch
"@adapttable/base-ui": patch
"@adapttable/radix": patch
---

A desktop table measures its scroll box when it mounts or resizes, not each time it renders. Typing in the search box, selecting a row or scrolling a windowed table no longer builds a new `ResizeObserver` and forces a layout on every render in the Mantine, MUI, Chakra, Radix, Base UI, shadcn and Unstyled kits. Mantine, Radix and Base UI now follow the table's own width as well, so a column that grows turns horizontal scrolling on without waiting for the next render.
