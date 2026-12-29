---
title: Quick start
description: Create a working handbook, change the title and write a first page.
---

Use Node.js 22.23.4 or later and Bun 1.5.0. The [alpha release](https://github.com/dogitect/astro-hermit/releases/tag/v0.1.0-alpha.1) includes both the full documentation and a one-page handbook.

## Create the handbook

In a folder that does not already contain `handbook/`, run the [Astro project creator](https://docs.astro.build/en/install-and-setup/).

```sh
bun create astro@latest handbook \
  --template dogitect/astro-hermit#v0.1.0-alpha.1 \
  --yes --no-git --no-ai
cd handbook
mv docs docs-example
cp -R tests/fixtures/starter/. .
bun run dev
```

The `mv` and `cp` commands keep the example articles in `docs-example/` and put the handbook and its settings in place. Run them only in the fresh project. Open the address Astro prints and look for **Team handbook** and **Make your first edit**.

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
