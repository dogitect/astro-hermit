---
title: Icons, emojis
description: Use a small local set of icons, Unicode emoji and meaningful text alternatives.
icon: smile
---

Choose a symbol that reinforces the words next to it. If removing the icon would change the instruction, include that meaning in the text as well.

## Use an emoji

Type the Unicode character directly or use a GitHub-style short name. The reader’s system supplies the glyph, so its appearance can vary. Put examples in backticks to prevent conversion.

```markdown title="Markdown"
:wave: Welcome to the guide. The review is complete :white_check_mark:.

You can also type a character directly, such as 📚.
```

:wave: Welcome to the guide. The review is complete :white_check_mark:.

You can also type a character directly, such as 📚.

## Add a local icon

Use the `icon` directive with a name from the list below. A decorative icon is hidden from assistive technology. A short `title` gives a meaningful icon an accessible name and a keyboard-readable hint.

```markdown title="Markdown"
:icon[search] Search the handbook.

:icon[circle-check]{tone=success title="Checks passed"} The site builds.
```

:icon[search] Search the handbook.

:icon[circle-check]{tone=success title="Checks passed"} The site builds.

## Choose an icon

Look for `file-code`, `wave` or another name. Select a result to copy its Markdown. The search runs in your browser and includes emoji short names. If you use a keyboard, press Tab to reach a result and Enter to copy it.

::symbol-search

These symbols use [Lucide](https://lucide.dev/) artwork served locally. If you type an unknown name, the name stays visible in the article.

| Icon and name                                      | Icon and name                              |
| -------------------------------------------------- | ------------------------------------------ |
| :icon[arrow-down-to-line] `arrow-down-to-line`     | :icon[arrow-left] `arrow-left`             |
| :icon[arrow-right] `arrow-right`                   | :icon[book-open-text] `book-open-text`     |
| :icon[bug] `bug`                                   | :icon[check] `check`                       |
| :icon[chevron-down] `chevron-down`                 | :icon[chevron-right] `chevron-right`       |
| :icon[circle-check] `circle-check`                 | :icon[circle-plus] `circle-plus`           |
| :icon[circle-question-mark] `circle-question-mark` | :icon[copy] `copy`                         |
| :icon[corner-down-left] `corner-down-left`         | :icon[file-code] `file-code`               |
| :icon[file-text] `file-text`                       | :icon[git-fork] `git-fork`                 |
| :icon[grid-2x2] `grid-2x2`                         | :icon[image] `image`                       |
| :icon[info] `info`                                 | :icon[layers] `layers`                     |
| :icon[lightbulb] `lightbulb`                       | :icon[list] `list`                         |
| :icon[message-square-text] `message-square-text`   | :icon[moon] `moon`                         |
| :icon[mouse-pointer-click] `mouse-pointer-click`   | :icon[panel-left-close] `panel-left-close` |
| :icon[panel-left-open] `panel-left-open`           | :icon[panels-top-left] `panels-top-left`   |
| :icon[quote] `quote`                               | :icon[search] `search`                     |
| :icon[sigma] `sigma`                               | :icon[smile] `smile`                       |
| :icon[star] `star`                                 | :icon[sun] `sun`                           |
| :icon[table] `table`                               | :icon[tag] `tag`                           |
| :icon[terminal] `terminal`                         | :icon[triangle-alert] `triangle-alert`     |
| :icon[type] `type`                                 | :icon[workflow] `workflow`                 |
| :icon[x] `x`                                       |                                            |

## Use colour and motion sparingly

The `tone` attribute accepts `accent`, `success`, `warning` or `danger`. Omit it to inherit the surrounding colour. An optional `pulse` draws attention briefly and respects reduced motion. Always include a text label for a warning or result.

```markdown title="Markdown"
:icon[star]{tone=accent pulse} Suggested reading

:icon[triangle-alert]{tone=warning} Review the list before continuing.

:icon[x]{tone=danger} The file is missing.
```

:icon[star]{tone=accent pulse} Suggested reading

:icon[triangle-alert]{tone=warning} Review the list before continuing.

:icon[x]{tone=danger} The file is missing.

## Identify a page in the sidebar

Add an `icon` name to the article frontmatter. This page uses `smile`. The sidebar keeps a small, fixed icon size. Use a Unicode character in a page title if it belongs in the title itself. Shortcodes are processed in the body only.

```markdown title="docs/guides/review.md"
---
title: Review a guide
icon: book-open-text
---

Read the first instruction aloud.
```

Astro components and Markdown share the same local masks. Hermit deliberately uses a finite set in place of a remote icon catalogue or arbitrary SVG in an article. For an illustration outside that set, add a licensed local [image](/reference/images/) with alternative text. See the [third-party notices](/third-party-notices.txt) for the icon licences.
