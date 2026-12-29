---
title: Introduction
description: Create a searchable handbook or technical reference from Markdown with Astro Hermit.
---

Astro Hermit is an open-source documentation theme for [Astro](https://astro.build/). [Create a handbook](/getting-started/quick-start/), write your guides in Markdown and choose a name and a colour in `_config.yaml`. Astro builds a static site you can preview before publishing.

## Start with one useful page

Think of a question that someone asked you this week. How do I preview a change? Where do I put a diagram? Write the answer as a short procedure. The first article lives in `docs/index.md`. It opens at the site’s home address.

```markdown title="docs/index.md"
---
title: Preview a change
---

Check your edits locally before you send them for review.

## Open the preview

Run `bun run dev` in the project folder.
Open the local address that Astro prints in the terminal.
```

Save the file. **Preview a change** becomes the page title and **Open the preview** appears in the outline. Add a second heading beginning with `##` to see the outline grow.

## Find your way around

Use the navigation on the left to move between guides. On a long page, **On this page** tracks the section you are reading. Select a heading to jump to it, then copy the address to share that section.

Press `/` to search. Use the arrow keys to choose a result and press `Enter` to open it. Press `Esc` to return to the article. The controls at the bottom left let you choose **Light**, **Dark** or **System**. Collapse the navigation to give the article more space. The button to reopen it stays in the corner.

## Choose your next step

| What you want to do                 | Where to start                                                   |
| ----------------------------------- | ---------------------------------------------------------------- |
| Name your site or try an accent     | [Configuration](/setup/configuration/)                           |
| Add a guide and its illustrations   | [Organising your files](/setup/organising-your-files/)           |
| Turn rough notes into instructions  | [Writing documentation](/getting-started/writing-documentation/) |
| Explain a decision with a flowchart | [Diagrams](/reference/diagrams/)                                 |
| Publish under a repository name     | [Deployment](/setup/deployment/)                                 |

If you are considering Hermit for a library, a team handbook or a support site, read [Why Hermit](/getting-started/why-hermit/).
