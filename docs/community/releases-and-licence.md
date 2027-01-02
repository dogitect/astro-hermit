---
title: Releases & licence
description: Find the MIT licence, check a released version and plan a reproducible upgrade.
---

Astro Hermit is distributed under the [MIT licence](https://github.com/dogitect/astro-hermit/blob/main/LICENSE). [GitHub Releases](https://github.com/dogitect/astro-hermit/releases) records published versions and the changes that matter when you upgrade.

## Keep the licence with the code

The project’s copyright notice is **Copyright (c) 2026 Leon Xia**. The MIT licence permits use, modification and redistribution. Include the copyright and permission notices in copies or substantial portions of the software. Keeping the original `LICENSE` file with a distributed copy preserves the full terms.

The notice shown at the end of an article describes that article. Set the [article credits](/setup/configuration/#article-credits) to match the content you publish. Check the licences of any fonts, images or examples you bring into the project separately. Keep the [third-party notices](/third-party-notices.txt) with your generated site and the matching licence files with any source distribution.

## Identify a version

Check the [release list](https://github.com/dogitect/astro-hermit/releases) for published versions and [Git tags](https://github.com/dogitect/astro-hermit/tags) for the corresponding source. A starter tag identifies the files you began with. For a package-based site, check `@dogitect/astro-hermit` in `bun.lock` for the version you actually build with.

In a local clone of the Hermit repository, these commands show the current commit and any tags that refer to it.

```sh title="Terminal"
git rev-parse HEAD
git tag --points-at HEAD
git status --short
```

If the second command prints nothing, use the commit identifier when [reporting a problem](/community/report-a-bug/). If the last command lists changes, mention the relevant local edits too. In a separate site repository, record the Hermit version you installed alongside your own site revision.

## Version notes

### 0.1.0-beta.2 · lighter reader

The reader now loads less JavaScript. Search opens the relevant tab or collapsed notice, and reloading an article keeps your reading position. Set [`check_links: true`](/setup/configuration/#check_links) to check local links, images and section bookmarks at the end of a static build.

You can [upgrade in place](/setup/installation/#upgrade-an-existing-site). If your site has its own React components, register `@astrojs/react` in your Astro configuration. Hermit no longer registers it for you.

### 0.1.0-beta.1 · first beta

Search now finds text at the end of long sections and takes you to the right tab. The article outline stays accessible at tablet widths. If scripts fail to load, you can still follow the navigation and section links.

Sites using Alpha.3 can [upgrade in place](/setup/installation/#upgrade-an-existing-site) to [Beta.1](https://github.com/dogitect/astro-hermit/releases/tag/v0.1.0-beta.1) and keep their Markdown, configuration and URLs. If your own CSS targets a layout ID such as `#hermit-main`, use `.reader-main` instead. When a heading shares that ID, the heading keeps its bookmark and the layout element gets a different ID.

### 0.1.0-alpha.3 · published pre-release

[Alpha.3](https://github.com/dogitect/astro-hermit/releases/tag/v0.1.0-alpha.3) adds npm provenance so you can trace the package to its signed source revision. The release workflow checks that npm and GitHub Packages serve the same archive with matching distribution tags. If you use Alpha.2, [update the dependency in place](/setup/installation/#upgrade-an-existing-site). Your Markdown, configuration and URLs stay the same.

### 0.1.0-alpha.2 · published pre-release

The [Alpha.2](https://github.com/dogitect/astro-hermit/releases/tag/v0.1.0-alpha.2) starter contains one page and the files that connect it to Astro. Bun installs the theme as a versioned integration. You can change the theme version without recreating the project. The Markdown folder, YAML keys, frontmatter and public paths carry over from Alpha.1. Existing source sites need a [one-off migration](/setup/migration-guide/).

### 0.1.0-alpha.1 · published pre-release

The [first alpha](https://github.com/dogitect/astro-hermit/releases/tag/v0.1.0-alpha.1) ships the theme source and example site together. Its [original instructions](https://github.com/dogitect/astro-hermit/blob/v0.1.0-alpha.1/docs/setup/installation.md) still apply to that tag.

## Plan an upgrade

1. Record the working version and save your manifest, lockfile, configuration, Markdown and assets in version control.
2. Read the release notes between that version and your target. Check for changes to runtime requirements, configuration fields and paths.
3. Follow the [upgrade instructions](/setup/installation/#upgrade-an-existing-site) in a working copy.
4. Build and preview the site. Open a bookmarked section, search for a known page and check a nested image under the published base path.

Keep the previous working revision available until those checks pass. If a new release changes a documented behaviour unexpectedly, share both versions and the smallest example that shows the difference.
