---
title: Releases & licence
description: Find the MIT licence, check a released version and plan a reproducible upgrade.
---

Astro Hermit is distributed under the [MIT licence](https://github.com/dogitect/astro-hermit/blob/main/LICENSE). [GitHub Releases](https://github.com/dogitect/astro-hermit/releases) records published versions and the changes that matter when you upgrade.

## Keep the licence with the code

The project’s copyright notice is **Copyright (c) 2026 Leon Xia**. The MIT licence permits use, modification and redistribution. Include the copyright and permission notices in copies or substantial portions of the software. Keeping the original `LICENSE` file with a distributed copy preserves the full terms.

The notice shown at the end of an article describes that article. Set the [article credits](/setup/configuration/#article-credits) to match the content you publish. Check the licences of any fonts, images or examples you bring into the project separately. Keep the [third-party notices](/third-party-notices.txt) with your generated site and the matching licence files with any source distribution.

## Identify a version

Use the [release list](https://github.com/dogitect/astro-hermit/releases) to read the notes for a published version and [Git tags](https://github.com/dogitect/astro-hermit/tags) to find the corresponding source. This documentation describes [v0.1.0-alpha.1](https://github.com/dogitect/astro-hermit/releases/tag/v0.1.0-alpha.1). It is a pre-release. Keep the tag in your installation command if you need to reproduce this version.

In a local clone of the Hermit repository, these commands show the current commit and any tags that refer to it.

```sh title="Terminal"
git rev-parse HEAD
git tag --points-at HEAD
git status --short
```

If the second command prints nothing, use the commit identifier when [reporting a problem](/community/report-a-bug/). If the last command lists changes, mention the relevant local edits too. In a separate site repository, record the Hermit version you installed alongside your own site revision.

## Plan an upgrade

1. Record the working version and save your current configuration, Markdown and assets in version control.
2. Read the release notes between that version and your target. Check for changes to runtime requirements, configuration fields and paths.
3. Follow the [installation and upgrade instructions](/setup/installation/) in a working copy.
4. Build and preview the site. Open a bookmarked section, search for a known page and check a nested image under the published base path.

Keep the previous working revision available until those checks pass. If a new release changes a documented behaviour unexpectedly, share both versions and the smallest example that shows the difference.
