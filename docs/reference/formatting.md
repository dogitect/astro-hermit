---
title: Formatting
description: Distinguish emphasis, proposed edits, keyboard shortcuts and small scientific details in Markdown.
icon: type
---

Use formatting to tell the reader what kind of text they are looking at. A file name benefits from code styling. A short change of emphasis can make the key condition in a sentence easier to spot.

## Emphasise a condition

Use single asterisks for emphasis and double asterisks for importance. Keep interface labels consistent with the actual controls. Use two tildes on each side to strike through obsolete text.

```markdown title="Markdown"
Choose **System** to follow the device setting. This applies to _this browser_.

The output is in ~~`build/`~~ `dist/`.
```

Choose **System** to follow the device setting. This applies to _this browser_.

The output is in ~~`build/`~~ `dist/`.

## Review a change

Use CriticMarkup-style delimiters for a short editorial change. Mark a deletion, insertion, substitution, comment or passage that needs attention. These marks stay visible in the published page. Remove private comments before you publish.

```markdown title="Markdown"
- Remove {--very--} from the label.
- Add {++local++} to the heading.
- Change {~~directory~>folder~~} in the introduction.
- {>>Check this with a first-time reader.<<}
- {==Confirm the public URL.==}
```

- Remove {--very--} from the label.
- Add {++local++} to the heading.
- Change {~~directory~>folder~~} in the introduction.
- {>>Check this with a first-time reader.<<}
- {==Confirm the public URL.==}

For a change spanning paragraphs, use a container. `:::mark`, `:::ins` and `:::del` preserve the Markdown within the block.

```markdown title="Markdown"
:::mark
Check the **public** address.

Follow a link to a second page as well.

:::

:::ins
Include the name of the browser.

:::

:::del
Include every entry in the browser history.

:::
```

:::mark
Check the **public** address.

Follow a link to a second page as well.

:::

:::ins
Include the name of the browser.

:::

:::del
Include every entry in the browser history.

:::

## Highlight a phrase

Enclose a phrase in double equals signs to mark it or double carets to show an insertion. Keep the delimiters on a single line. Use backticks to show the punctuation literally.

```markdown title="Markdown"
The important file is ==the home page==. Choose ^^a short title^^.

The source contains `==the home page==`.
```

The important file is ==the home page==. Choose ^^a short title^^.

The source contains `==the home page==`.

## Write subscripts and superscripts

A single tilde creates a subscript. A single caret creates a superscript. Use a short token without spaces. For a fraction or a longer expression, use [Math](/reference/math/).

```markdown title="Markdown"
Water is H~2~O. A square metre is written m^2^.
```

Water is H~2~O. A square metre is written m^2^.

## Show a keyboard shortcut

Wrap a combination in double plus signs. Separate keys with one plus sign. Put a sequence in the order the reader presses it and give a pointer alternative.

```markdown title="Markdown"
Press ++ctrl+k++ or ++cmd+k++ to search. You can also select **Search documentation**.

Press ++esc++ to return to the page.
```

Press ++ctrl+k++ or ++cmd+k++ to search. You can also select **Search documentation**.

Press ++esc++ to return to the page.
