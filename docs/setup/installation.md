---
title: Installation
description: Use the official Astro starter command to create a working handbook in a new folder.
---

Create a complete documentation site with Astro’s project creator. The starter contains the theme, a working configuration, an example article and a local illustration.

> [!NOTE] Alpha release
> The [tagged source](https://github.com/dogitect/astro-hermit/tree/v0.1.0-alpha.1) includes the theme and its dependencies’ lockfile. You can use it without installing a separate Hermit package.

## Check the requirements

Use [Node.js](https://nodejs.org/en/download) 22.23.4 or later and [Bun](https://bun.sh/docs/installation) 1.5.0. You need internet access to download the official project creator and any missing dependencies. Check both versions in a terminal.

```sh
node --version
bun --version
```

## Create a site

Choose a parent folder with no existing `handbook` directory. Run this command once. Use only a template you trust, because installing dependencies can run installation scripts.

```sh
bun create astro@latest handbook \
  --template dogitect/astro-hermit#v0.1.0-alpha.1 \
  --yes --no-git --no-ai
cd handbook
mv docs docs-example
cp -R tests/fixtures/starter/. .
```

Astro creates `handbook/` and Bun installs the dependencies. The command accepts the defaults and skips Git initialisation and AI setup. The last two commands save the example articles under `docs-example/` and copy the one-page handbook into `docs/` with a new `_config.yaml`. They use a POSIX shell and replace the example settings. Run them only when setting up a fresh project. To explore the full documentation instead, skip those two commands.

## Start the preview

```sh
bun run dev
```

The `dev` script runs `astro dev`. Open the address it prints. **Team handbook** should appear above an article and an illustration. If port 4321 is busy, Astro offers another address. Use the new address for your edits.

Change a sentence in `docs/index.md` and save it. The browser refreshes the article. Set `site_name` in [`_config.yaml`](/setup/configuration/) to change the name in the header.

## Return to the project

When checking out an existing site on another computer, run `bun install --frozen-lockfile` in its root, then `bun run dev`. Keep `bun.lock` with the project. You only need the starter when creating a new site or moving to a new theme version.

## Upgrade safely

The starter includes the theme source. Updating Astro alone leaves that source unchanged. Keep your working site under version control and record which starter you used.

1. Check [Releases & licence](/community/releases-and-licence/) for a published version and its migration notes.
2. Create the target version in a separate, empty folder using its installation command. Open the example before moving your content.
3. Replace the sample article with your `docs/`, bring over your own files from `public/` and apply your settings to the new `_config.yaml`. Compare any changed fields against that version’s reference.
4. Run `bun run build` and `bun run preview`. Check a saved link, a search and an image under the intended base path. Keep the original directory available until you have verified the replacement.

For a site made with the earlier integration example, transfer the site title to `site_name` and the accent to `theme.accent`. Put the origin in `site_url` and the path in `base`. Change navigation entries to file names relative to `docs/`. Keep the new starter’s internal files.
