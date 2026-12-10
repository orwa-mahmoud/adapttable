---
"@adapttable/core": patch
---

Write dates as the day and time the reader sees. CSV export, print, PDF, find-in-table and the screen-reader cell text no longer move a local-midnight date to the previous day east of UTC or an evening to the next day west of it, and print, PDF and XLSX show times in local time instead of UTC. A date built at UTC midnight keeps exporting as that UTC day.
