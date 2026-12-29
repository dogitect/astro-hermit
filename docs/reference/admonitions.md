---
title: Admonitions
description: Choose a callout by purpose, add a title or let readers expand a longer explanation.
icon: triangle-alert
---

Use a callout when missing one detail would change the reader’s decision. Keep routine instructions in the main flow. Place a warning before the action it concerns.

## Start with a quotation marker

Put the type in square brackets on the first quoted line. Add a title after the marker, or leave it out to use the type name. Keep quoting each line of the body.

```markdown title="Markdown"
> [!TIP] Check the **published** path
> Open a nested guide, then refresh it.
>
> - Check the image.
> - Follow the [deployment steps](/setup/deployment/).
```

> [!TIP] Check the **published** path
> Open a nested guide, then refresh it.
>
> - Check the image.
> - Follow the [deployment steps](/setup/deployment/).

## Choose a type

The following examples show all twelve types. Note and information callouts follow the site accent. The remaining tones distinguish advice, outcomes, questions, risks, examples and quotations. Each type also has a text label and an icon.

```markdown title="Twelve callout types"
> [!NOTE]
> The preview uses the last successful build.

> [!ABSTRACT]
> This check covers the home page and one nested guide.

> [!INFO]
> The search index is a static file.

> [!TIP]
> Keep a bookmark to a page deep in the navigation.

> [!SUCCESS]
> The guide now appears in search.

> [!QUESTION]
> Can a new reader reach the example from the home page?

> [!WARNING]
> A file in the public folder is available to anyone with its URL.

> [!FAILURE]
> The site could not find the requested article.

> [!DANGER]
> Replacing the only working copy will lose the original.

> [!BUG]
> A repeated page title can disguise a broken link.

> [!EXAMPLE]
> Try the procedure with a one-page handbook.

> [!QUOTE]
> I found the command as soon as the heading named the task.
```

> [!NOTE]
> The preview uses the last successful build.

> [!ABSTRACT]
> This check covers the home page and one nested guide.

> [!INFO]
> The search index is a static file.

> [!TIP]
> Keep a bookmark to a page deep in the navigation.

> [!SUCCESS]
> The guide now appears in search.

> [!QUESTION]
> Can a new reader reach the example from the home page?

> [!WARNING]
> A file in the public folder is available to anyone with its URL.

> [!FAILURE]
> The site could not find the requested article.

> [!DANGER]
> Replacing the only working copy will lose the original.

> [!BUG]
> A repeated page title can disguise a broken link.

> [!EXAMPLE]
> Try the procedure with a one-page handbook.

> [!QUOTE]
> I found the command as soon as the heading named the task.

## Control the title and icon

Use `""` to remove a heading from a short, non-collapsible note. For a custom category, use the `notice` directive. A new type takes the site accent. Choose an [icon](/reference/icons-emojis/) by name and add `classic` for a thin leading rule.

```markdown title="Markdown"
> [!NOTE] ""
> All paths in this guide start at the project root.

:::notice[Review checkpoint]{type=review icon=book-open-text classic}
Ask someone to follow the steps without your help.

:::
```

> [!NOTE] ""
> All paths in this guide start at the project root.

:::notice[Review checkpoint]{type=review icon=book-open-text classic}
Ask someone to follow the steps without your help.

:::

## Expand supporting detail

Add `-` for an initially closed disclosure or `+` for an open one. Select the heading or focus it and press `Space`. A disclosure keeps an accessible title even if you omit the custom text.

```markdown title="Markdown"
> [!QUESTION]- Why did the image disappear?
> Check that `public/images/` contains the file.

> [!EXAMPLE]+ Verify the result
> Open the article at its full address.
>
> > [!SUCCESS]
> > The picture and its caption are visible.
```

> [!QUESTION]- Why did the image disappear?
> Check that `public/images/` contains the file.

> [!EXAMPLE]+ Verify the result
> Open the article at its full address.
>
> > [!SUCCESS]
> > The picture and its caption are visible.

## Nest Markdown

Directive bodies accept ordinary Markdown. Use more colons on the outer pair when nesting directives. `collapse=open` and `collapse=closed` correspond to the two quoted forms above.

```markdown title="Markdown"
::::notice[Before you share]{type=abstract collapse=open}

1. Check the generated files.
2. Ask for a second reading.

:::notice[Keep a copy]{type=warning}
Save the previous version before replacing it.

:::
::::
```

::::notice[Before you share]{type=abstract collapse=open}

1. Check the generated files.
2. Ask for a second reading.

:::notice[Keep a copy]{type=warning}
Save the previous version before replacing it.

:::
::::

## Set a note beside the text

Use `align=start` or `align=end` to place a short note at the beginning or end of a line. Put the note before the paragraph. On narrow screens it returns to the reading order.

```markdown title="Markdown"
:::notice[Local only]{type=info align=end}
A preview address belongs to your computer.

:::

Open the preview and read the first paragraph in context. When you ask someone else to review the page, share a link they can reach or send them the source through the project’s usual review process.
```

:::notice[Local only]{type=info align=end}
A preview address belongs to your computer.

:::

Open the preview and read the first paragraph in context. When you ask someone else to review the page, share a link they can reach or send them the source through the project’s usual review process.

Hermit accepts GitHub-style alerts and typed Markdown directives in place of the `!!!` and `???` extensions used by Material. Unknown quotation markers remain quotations. Reserve custom labels for a distinction your readers need.
