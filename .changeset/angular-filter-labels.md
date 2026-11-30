---
"@adapttable/angular": patch
---

An Angular table now words its filter chips with the `filterLabels` a host passes to `filters(defs, { filterLabels })`. The option was accepted but ignored, so chips always used the wording derived from the filter definitions; the host's labels now win over those, as they do in React.
