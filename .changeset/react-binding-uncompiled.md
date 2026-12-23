---
"@adapttable/react": patch
---

The React binding is about 4.3 KiB gzip smaller in every kit's plain table (MUI 65,103 → 60,780 B, Unstyled 65,491 → 61,157 B), about 8 KiB smaller with a preset (MUI 76,603 → 68,499 B), and 1.9 KiB smaller as a headless hook (22,077 → 20,116 B). Tables behave as before: rows and cards draw again only when their own data, selection or position changes.
