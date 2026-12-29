---
title: Footnotes
description: Add numbered sources and longer notes, preview them inline and return to the precise reference.
icon: arrow-down-to-line
---

Use a footnote for evidence or context that a reader might want to follow later. The main sentence should still make sense on its own.

## Cite a source

Put a short identifier between `[^` and `]`. Start the matching definition with the same identifier and a colon. The number in the article follows the order of first use. The identifier remains in your source.

```markdown title="Markdown"
Check the base path before sharing a link.[^path]

[^path]: A project site can live below the account’s domain root.
```

Check the base path before sharing a link.[^path]

[^path]: A project site can live below the account’s domain root.

## Return to each reference

The same footnote can support more than one statement. Move the pointer over a number or focus it to read a short preview. Follow the link to open the full note. On a touch screen, tap the reference. Use a return arrow beside the note to go back to the corresponding sentence.

```markdown title="Markdown"
Use a short label for the action.[^labels]

Keep the wording consistent in the procedure.[^labels]

[^labels]: A reader can then match the step to the control.
```

Use a short label for the action.[^labels]

Keep the wording consistent in the procedure.[^labels]

[^labels]: A reader can then match the step to the control.

## Include several paragraphs

Indent continuation lines and the next paragraph by four spaces. You can include ordinary Markdown in the full note. The inline preview uses the text alone.

```markdown title="Markdown"
Use a reproducible example in the report.[^example]

[^example]: Start with a single file and the command you ran.

    Include the **observed result**. See [Report a bug](/community/report-a-bug/).
```

Use a reproducible example in the report.[^example]

[^example]: Start with a single file and the command you ran.

    Include the **observed result**. See [Report a bug](/community/report-a-bug/).

Put each definition in the same article as its references. A missing definition leaves the marker in the text. Unused definitions do not appear. The numbered list for all three examples follows.
