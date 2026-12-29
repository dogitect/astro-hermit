---
title: Quick start
description: Create a working handbook, change the title and write a first page.
---

> [!NOTE] Alpha.2 preview
> The package and template tag below are unpublished. For the current release, use the [Alpha.1 installation guide](https://github.com/dogitect/astro-hermit/blob/v0.1.0-alpha.1/docs/setup/installation.md).

Install [Node.js](https://nodejs.org/en/download) 22.23.4 or later and [Bun](https://bun.sh/docs/installation) 1.5.0.

## Create the handbook

Once Alpha.2 is available, choose a folder with no existing `handbook/` and run the [Astro project creator](https://docs.astro.build/en/install-and-setup/).

```sh
bun create astro@latest handbook --template dogitect/astro-hermit/starter#v0.1.0-alpha.2 --yes --no-git --no-ai
cd handbook
bun run dev
```

Open the address Astro prints. Look for **Team handbook** and its first article. Keep the development server running while you edit.

## Make it yours

Set the first line of `_config.yaml` to `site_name: Field notes`. Save it. The name at the top left changes. Then replace `docs/index.md` with this page.

```markdown title="docs/index.md"
---
title: Review a guide
---

## Check the first instruction

Ask a colleague to follow it from a clean project.
Record the first point where they need help.
```

Check the new heading in the browser. You now have a working home page. [Add a second guide](/setup/organising-your-files/#add-a-page) or [try a different colour](/setup/configuration/#themeaccent).

## Preview the build

Stop the development server with `Ctrl+C`, then check the site as readers will see it.

```sh
bun run check
bun run build
bun run preview
```

Open the preview address and search for **Review a guide**. The files in `dist/` are ready for [static hosting](/setup/deployment/).
