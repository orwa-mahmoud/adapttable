---
"@adapttable/angular": patch
---

A table with selection, expand, drag or action rails measures them when one appears, leaves or changes size, not on every render. The table gives the room back when a rail goes away, and follows a rail whose padding changes. The toolbar is watched for size changes only while it is sticky. A custom layout measures its items when its rows, width or mode change, not on every render.
