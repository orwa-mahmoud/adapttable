---
"@adapttable/core": patch
---

Excel files follow the format's order of sheet parts. A text longer than one
Excel cell holds is cut at 32,767 characters, a date before March 1900 is written
as readable text, and a sheet name no longer starts or ends with an apostrophe.
