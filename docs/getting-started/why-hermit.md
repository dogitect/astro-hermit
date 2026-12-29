---
title: Why Hermit
description: Decide whether a static, reading-first documentation site suits your project.
---

A good guide lets someone solve a problem and return to their work. Hermit gives a collection of Markdown files a consistent reading layout from the first page.

## Keep the reader oriented

Someone arriving from a search result may land halfway through a reference. The breadcrumb identifies the group, the left column shows the neighbouring pages and the outline marks the current section. The text stays within a comfortable measure on a large screen.

On a phone the article takes the full width. Readers can open the navigation or the outline when they need it. A wide table scrolls inside its own frame so the paragraph below it still fits the screen.

## Spend time on examples

A writer can show a command, highlight a line and explain an exception beside it. An engineer reviewing that change can see both the instruction and its example in the same Markdown diff. Try [code blocks](/reference/code-blocks/) and [annotations](/reference/annotations/) together.

For a small handbook, the folders can supply the navigation. As the collection grows, use [an explicit order](/setup/configuration/#nav) to lead a new reader through the prerequisites.

## Decide whether it fits

Hermit works well for a project manual, an API companion or an operations guide that can be rebuilt when the source changes. The generated files include the pages and the search index. Anyone who can fetch those files can read their contents.

Plan hosting and access controls separately if a guide contains private information. For a publishing service with individual reader accounts, comments or an editorial database, a static theme alone cannot provide those facilities.

## Keep Astro in charge

[Astro](https://docs.astro.build/en/getting-started/) supplies the development server, content collections and production build. Hermit supplies the reader and the settings that shape it. See [how Hermit turns Markdown into a page](/community/contributing/#architecture) in the contributor guide.
