---
title: Buttons
description: Use a labelled link for a clear next step and distinguish a primary action from an alternative.
icon: mouse-pointer-click
---

A button-shaped link works well at the end of a short task. Give it a verb and a destination. Use a normal text link when the destination is part of a sentence.

## Offer a next step

Use the `button` directive with an `href`. The default is a quiet outline. The result is a link, so readers can open it in a new tab or copy its address.

```markdown title="Markdown"
:button[Read the installation guide]{href="/setup/installation/"}

Read about [file names and routes](/setup/organising-your-files/) before moving a page.
```

:button[Read the installation guide]{href="/setup/installation/"}

Read about [file names and routes](/setup/organising-your-files/) before moving a page.

## Emphasise one action

Add `primary` to the main action. Use only one primary action in a group. Both styles use the configured accent. Try moving the pointer over each link, then use `Tab` and `Enter`.

```markdown title="Markdown"
:button[Start a handbook]{href="/getting-started/quick-start/" primary}
:button[Check requirements]{href="/setup/installation/#check-the-requirements"}
```

:button[Start a handbook]{href="/getting-started/quick-start/" primary}
:button[Check requirements]{href="/setup/installation/#check-the-requirements"}

## Include an icon

Choose a [local icon](/reference/icons-emojis/) and keep a complete text label. Icons are decorative here. The label identifies the destination to a screen reader.

```markdown title="Markdown"
:button[Browse the examples]{href="/reference/code-blocks/" icon=file-code}
:button[Search existing reports]{href="https://github.com/dogitect/astro-hermit/issues" icon=search}
```

:button[Browse the examples]{href="/reference/code-blocks/" icon=file-code}
:button[Search existing reports]{href="https://github.com/dogitect/astro-hermit/issues" icon=search}

## Show an unavailable action

The `disabled` flag removes the destination and keeps the label out of the tab order. Explain why the action is unavailable. A missing or unsafe destination also renders as an inactive label.

```markdown title="Markdown"
:button[Open the previous report]{disabled}

This example has no earlier report.
```

:button[Open the previous report]{disabled}

This example has no earlier report.

Use a site-root path for an internal link. Hermit adds the configured base path. External links use ordinary web addresses. No script or form is needed for navigation.
