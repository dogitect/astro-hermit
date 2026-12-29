---
title: Grids
description: Arrange related links, cards and mixed examples in a responsive grid.
icon: grid-2x2
---

A grid helps readers choose between independent destinations. Keep the list short and put the most common task first. On a narrow screen the cells stack in source order.

## Start with a list

Wrap an unordered list in `:::cards`. Each item becomes a card. Give the link a descriptive name and follow it with enough detail for someone to choose. When a card contains a single link and no other controls, the whole card opens that link.

```markdown title="Markdown"
:::cards

- **[Start a site](/setup/installation/)**

  Create a handbook in a new folder.

- **[Choose a colour](/setup/configuration/#themeaccent)**

  Try an accent in both appearances.

:::
```

:::cards

- **[Start a site](/setup/installation/)**

  Create a handbook in a new folder.

- **[Choose a colour](/setup/configuration/#themeaccent)**

  Try an accent in both appearances.

:::

## Give each card a title

Use `:::card` when a card needs a title and several paragraphs or controls. Use a longer fence for the outer group. Readers can tab directly to each real link.

```markdown title="Markdown"
::::cards
:::card[Write a guide]
:icon[book-open-text]{tone=accent} Begin with one question from a reader.

:button[Plan the page]{href="/getting-started/writing-documentation/"}

:::

:::card[Check the result]
:icon[circle-check]{tone=success} Review links at the published path.

:button[Verify a build]{href="/setup/deployment/#verify-the-deployment"}

:::
::::
```

::::cards
:::card[Write a guide]
:icon[book-open-text]{tone=accent} Begin with one question from a reader.

:button[Plan the page]{href="/getting-started/writing-documentation/"}

:::

:::card[Check the result]
:icon[circle-check]{tone=success} Review links at the published path.

:button[Verify a build]{href="/setup/deployment/#verify-the-deployment"}

:::
::::

## Arrange different kinds of content

Each block inside `:::grid` occupies one cell. Put related blocks in a single card if they need to stay together. Try narrowing the window to check that the content is still in the right order.

````markdown title="Markdown"
:::grid

> [!NOTE] First pass
> Check the article in a wide window.

> [!TIP] Second pass
> Repeat the check on a phone.

```sh
bun run build
```

```sh
bun run preview
```

:::
````

:::grid

> [!NOTE] First pass
> Check the article in a wide window.

> [!TIP] Second pass
> Repeat the check on a phone.

```sh
bun run build
```

```sh
bun run preview
```

:::

If the sequence matters or the cells need shared headings, use [a list](/reference/lists/) or [a table](/reference/data-tables/) instead.
