---
title: Installation
description: Start a handbook with Astro or upgrade the Hermit package in an existing site.
---

Use the tagged starter below for a new handbook. For a different version, open its tag in [GitHub Releases](https://github.com/dogitect/astro-hermit/releases) and follow the installation guide in that revision.

## New site

### Check the requirements

Install [Node.js](https://nodejs.org/en/download) 22.23.4 or later and [Bun](https://bun.sh/docs/installation) 1.5.0. Check both versions in a terminal. You need internet access to fetch the starter and its dependencies.

```sh
node --version
bun --version
```

### Create a site

Choose a folder with no existing `handbook/`. Use a trusted template, as installing dependencies can run scripts.

```sh
bun create astro@latest handbook --template dogitect/astro-hermit/starter#v0.1.0-beta.2 --yes --no-git --no-ai
cd handbook
bun run dev
```

The [Astro project creator](https://docs.astro.build/en/install-and-setup/) downloads the tagged starter and installs its dependencies. `@latest` selects the creator. The starter specifies the Astro and Hermit versions. The flags accept defaults and skip Git initialisation and AI setup.

### Start the preview

The last command starts the development server. Open the address Astro prints. Look for **Team handbook**. Change a sentence in `docs/index.md` and save it to refresh the article. Set `site_name` in [`_config.yaml`](/setup/configuration/) to change the name in the header.

### Return to the project

Keep [your site files](/setup/organising-your-files/) and `bun.lock` together in version control. On another computer, check out the site and run `bun install --frozen-lockfile` in its root. Start each editing session with `bun run dev`. You only need the creator once.

## Upgrade an existing site

If your site came from the Alpha.1 source template, start with the [migration guide](/setup/migration-guide/). For a site already using the package, keep working in the same project.

From Beta.2, Hermit uses native TypeScript for its controls and no longer registers React. If your own components use React, keep their dependencies, import `react` from `@astrojs/react` and include `react()` once in the `integrations` array in `astro.config.mjs`. If you only use the reader, no configuration change is needed.

### Upgrade safely

1. Save a clean revision including `package.json`, `bun.lock` and `_config.yaml`. Back up local files outside version control. Use a branch for the update.
2. Read the [release notes](/community/releases-and-licence/). Check the target version’s Node.js requirement, Astro and other peer dependencies, YAML settings and frontmatter. If a migration is required, agree on the changes before proceeding.
3. Replace `VERSION` below with the exact, published version you reviewed. Update Hermit independently of Astro. Check that the diff contains only the intended package and lockfile changes.

```sh
bun add @dogitect/astro-hermit@VERSION --exact
bun run check
bun run build
bun run preview
```

Follow a bookmarked section, search for a page and open an image under the deployment path. Verify any custom styles. Only merge after the checks pass. An ordinary update leaves your articles, assets, settings and site code in place.

If installation, verification or preview fails, stop the server and [restore the previous versions](/setup/migration-guide/#roll-back). Keep the current deployment until you have a verified replacement.
