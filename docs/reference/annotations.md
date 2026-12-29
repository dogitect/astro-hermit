---
title: Annotations
description: Attach keyboard-accessible notes to a phrase, a block or a line of code.
icon: circle-plus
---

A short note can explain a decision without interrupting a procedure. Select a marker or focus it and press `Enter` or `Space`. Press `Esc` to close the innermost note. Keep essential instructions in the article.

## Add an inline note

Put a brief explanation inside `:note[]`. Its contents can include emphasis, code or a link. Override the default icon when a different symbol clarifies the meaning.

```markdown title="Markdown"
Use a stable address :note[Keep the **same URL** when you edit a page.] for a published guide.

Check your source :note[Look in `docs/`.]{icon=search} before rebuilding.
```

Use a stable address :note[Keep the **same URL** when you edit a page.] for a published guide.

Check your source :note[Look in `docs/`.]{icon=search} before rebuilding.

## Explain a whole block

Give a longer note a short, unique ID. Place `:ref[]` beside the item it explains. Put the matching `annotation` definition on its own lines elsewhere in the article. Add `wide` for a bigger example.

```markdown title="Markdown"
1. Confirm the target folder. :ref[1]
2. Compare the published page. :ref[2]{icon=book-open-text}

:::annotation{#1 wide}
The first file should be `dist/index.html`.

- Check the spelling.
- Confirm that you built the correct project.

:::

:::annotation{#2}
Try the [verification checklist](/setup/deployment/#verify-the-deployment).

:::
```

1. Confirm the target folder. :ref[1]
2. Compare the published page. :ref[2]{icon=book-open-text}

:::annotation{#1 wide}
The first file should be `dist/index.html`.

- Check the spelling.
- Confirm that you built the correct project.

:::

:::annotation{#2}
Try the [verification checklist](/setup/deployment/#verify-the-deployment).

:::

## Nest an explanation

You can open a second note from within the first one. Keep each explanation short enough to read on a phone.

```markdown title="Markdown"
Find the generated page. :ref[3]

:::annotation{#3}
Open the output directory. :note[The default folder is `dist/`.]

A **preview** uses this copy of your guide.

:::
```

Find the generated page. :ref[3]

:::annotation{#3}
Open the output directory. :note[The default folder is `dist/`.]

A **preview** uses this copy of your guide.

:::

## Place notes in other components

A marker works in a list, a quotation, a callout, a tab or a table cell. Use different IDs for the definitions on each page.

```markdown title="Markdown"
::::tabs{#review}
::tab[Draft]

> [!NOTE] Local preview
> Read the draft. :note[Look for a **specific** expected result.]

::tab[Published]

| Check  | Outcome                                    |
| ------ | ------------------------------------------ |
| Search | Guide found :note[Try the complete title.] |

::::
```

::::tabs{#review}
::tab[Draft]

> [!NOTE] Local preview
> Read the draft. :note[Look for a **specific** expected result.]

::tab[Published]

| Check  | Outcome                                    |
| ------ | ------------------------------------------ |
| Search | Guide found :note[Try the complete title.] |

::::

## Annotate a line of code

Add `annotate` to the fence and use the note ID in parentheses. A trailing exclamation mark removes the comment prefix as well as the marker from copied code. Compare the two forms in [Code blocks](/reference/code-blocks/#annotate-code).

````markdown title="Markdown"
```js annotate
const path = '/guides/'; // (4)!
```

:::annotation{#4}
The slash at each end identifies a directory path.

:::
````

```js annotate
const path = '/guides/'; // (4)!
```

:::annotation{#4}
The slash at each end identifies a directory path.

:::

Use a short ID containing letters, digits, underscores or hyphens. A missing definition leaves a visible marker. This explicit pairing avoids treating an ordinary numbered list as a hidden set of notes.
