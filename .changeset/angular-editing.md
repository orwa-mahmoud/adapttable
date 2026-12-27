---
"@adapttable/angular": patch
---

- A column's own editor, `editor: { type: "custom", render }`, opens in the cell, the row form and the batch: `render` returns a component or a template.
- A row's form keeps the focus in the field being typed in, and the row keeps its height and column widths.
- A screen reader hears why a field was refused, on the field itself. A blank column name says what is wrong and lets the focus go on.
- A letter typed in an editor builds no row or card again.
- A cell and a row form open within the press that opens them, so fast typing after Enter, Tab or Edit loses no letter.
