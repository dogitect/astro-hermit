---
title: Tooltips
description: Explain a term, a link or an icon on hover and focus, and share definitions across pages.
icon: message-square-text
---

Keep the instruction complete without the tooltip. Use the hint for a brief expansion or a useful detail about the destination. Put a longer answer in an [annotation](/reference/annotations/).

## Describe a link

Give a Markdown link a quoted title. Pause over the text or move focus to it with `Tab`. Press `Esc` to dismiss the hint. Following the link still opens the destination.

```markdown title="Markdown"
See [Deployment](/setup/deployment/ 'Set the public URL and build a GitHub Pages site').

Read the [writing guide][style].

[style]: /getting-started/writing-documentation/ 'Plan a guide for a specific reader'
```

See [Deployment](/setup/deployment/ 'Set the public URL and build a GitHub Pages site').

Read the [writing guide][style].

[style]: /getting-started/writing-documentation/ 'Plan a guide for a specific reader'

## Explain a phrase or an icon

Use `:tip` for a phrase or supply a title on an [icon](/reference/icons-emojis/). On a touch screen, tap a term to read the hint and tap elsewhere to dismiss it. Keep the wording of a link clear without its hint, as a tap on a link can navigate immediately.

```markdown title="Markdown"
A :tip[deep link]{title="An address pointing to a specific article or section"} can be bookmarked.

:icon[circle-check]{title="Example checked" tone=success} The preview opens.
```

A :tip[deep link]{title="An address pointing to a specific article or section"} can be bookmarked.

:icon[circle-check]{title="Example checked" tone=success} The preview opens.

## Expand an abbreviation

An explicit `abbr` directive explains one occurrence. Use a definition in a separate paragraph to explain every matching term in ordinary text on this page. Matching is case-sensitive and skips links, headings and code.

```markdown title="Markdown"
An :abbr[ID]{title="Identifier"} distinguishes one heading from another.

Check the URL in the browser. Copy the URL to a new tab.

*[URL]: Uniform Resource Locator
```

An :abbr[ID]{title="Identifier"} distinguishes one heading from another.

Check the URL in the browser. Copy the URL to a new tab.

*[URL]: Uniform Resource Locator

## Share a glossary

Add a `glossary` mapping to the project configuration. The [configuration reference](/setup/configuration/#glossary) lists the rules for keys and values. A page definition takes precedence when a term has a more specific local meaning.

```yaml title="_config.yaml"
glossary:
  DNS: Domain Name System
  TOC: Table of contents
```

```markdown title="Markdown"
Check the DNS record. Use the TOC to find the next section.
```

Check the DNS record. Use the TOC to find the next section.

A tooltip is plain text. Use a visible definition list if the reader needs several explanations at once. A paragraph that depends on hovering is difficult to use on a phone.
