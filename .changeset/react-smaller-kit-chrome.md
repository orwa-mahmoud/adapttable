---
"@adapttable/react": patch
---

Every React kit's table is smaller. A plain table's first load drops by 0.5 to 0.9 KiB gzip (MUI 65,981 → 65,103 B, Unstyled 66,287 → 65,491 B) and a preset's by 1.4 to 2.2 KiB (MUI 78,749 → 76,603 B). A cell still reads its value only when its own row, column or position changes, so an edit or a live update shows at once and selecting a row reads no other row's cells.
