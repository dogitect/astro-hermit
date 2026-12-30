---
title: Migration guide
description: Move an Alpha.1 source site to the Hermit package without changing its articles, settings or URLs.
---

Use this guide once if `astro.config.mjs` imports `./theme/config.mjs`. If it already imports the package, follow [Upgrade an existing site](/setup/installation/#upgrade-an-existing-site).

This guide targets `0.1.0-beta.1`. Until Beta.1 appears in [GitHub Releases](https://github.com/dogitect/astro-hermit/releases), use the [Alpha.3 migration guide](https://github.com/dogitect/astro-hermit/blob/v0.1.0-alpha.3/docs/setup/migration-guide.md). Keep your working site and deployment in place while you test.

## Save a baseline

Back up the entire project privately, including local files outside Git. Record your branch and commit. Review any outstanding changes before starting. Work on a separate branch from a clean revision or in an independent copy of the same project.

```sh
git status --short --untracked-files=all
git rev-parse HEAD
git ls-tree -r HEAD -- docs public _config.yaml
```

Save the output outside the site. The last command lists the paths and content hashes of tracked files. Include any custom public folder, style sheets and other site code in your comparison. Compare untracked files against the backup separately. If you have no Git history, skip the Git commands and compare your working copy with the untouched backup using a directory comparison tool.

Keep the original `package.json`, `bun.lock`, Astro configuration, content collection and `theme/`. With your existing versions, run the following commands and record the results.

```sh
bun install --frozen-lockfile
bun run check
bun run build
bun run preview
```

Save a private copy of `dist/` outside the project. Note a nested URL, a redirected bookmark with a section, a local image and a search result. Stop the server with `Ctrl+C`.

## Find custom changes

Compare `theme/` with the [original Alpha.1 source](https://github.com/dogitect/astro-hermit/tree/v0.1.0-alpha.1/theme), including new files. Use your editor’s directory comparison or `git diff --no-index` with the two folder paths. Check for code importing internal files under `theme/`.

A package import will bypass changes inside that folder. Keep the originals. Use [configuration settings](/setup/configuration/) for colours, fonts and logos where possible. For example, if the old site changed the link colour in `theme/styles/base.css`, preview the same colour under [`theme.accent`](/setup/configuration/#themeaccent). Make any agreed configuration change separately from the migration.

If your site relies on a modified component or Markdown transform, pause until you have a reviewed, tested replacement for that behaviour.

## Switch the imports

Check the target [release notes](/community/releases-and-licence/#version-notes). Beta.1 expects Node.js 22.23.4 or later, Astro `^7.5.3`, `@astrojs/react` at `^7.1.11` and both `react` and `react-dom` at `^19.3.1`. Alpha.1 already lists these dependencies. Check the versions in your lockfile before installing. Review any required Astro upgrade separately.

Install the exact version in your migration branch or copy. Keep the existing dependency overrides and any dependencies used by your own code.

```sh
bun add @dogitect/astro-hermit@0.1.0-beta.1 --exact
```

In `astro.config.mjs`, replace only the import from `./theme/config.mjs`.

```js title="astro.config.mjs"
import hermit, { readSite } from '@dogitect/astro-hermit';
```

In `src/content.config.ts`, replace only the import from `../theme/content.mjs`.

```ts title="src/content.config.ts"
import { docsSchema } from '@dogitect/astro-hermit/content';
```

Keep the collection loader, redirect page, site URL, base path and other Astro options. Leave the old `theme/` folder in place. Alpha.1’s `tsconfig.json` includes this folder, so retain its dependencies during migration. Review any later removal of unused dependencies separately. Your Markdown, frontmatter, assets and `_config.yaml` need no conversion.

### Preserve a custom style sheet

Skip this step for an unmodified theme. If you imported your own CSS from the old theme, keep those rules in a site-owned file such as `src/team.css`. For Beta.1, you can include it at build time through Astro’s `vite` option. Add this property inside `defineConfig`, alongside `integrations`. If you already have a `vite` block, merge the plugin into its list.

```text title="astro.config.mjs"
vite: {
  plugins: [
    {
      name: 'team-css',
      enforce: 'pre',
      transform(css, id) {
        if (id.endsWith('/@dogitect/astro-hermit/styles/reader.css')) {
          return "@import '/src/team.css';\n" + css;
        }
      },
    },
  ],
},
```

This example depends on the package’s internal file path. Recheck it on every upgrade. The import comes before the reader rules, so check which selectors take precedence on a real article in both development and the built preview.

## Compare before switching

Before committing the migration, run these checks against the clean revision you started from.

```sh
git diff --exit-code HEAD -- docs public _config.yaml
git status --short --untracked-files=all
git ls-files --stage -- docs public _config.yaml
bun install --frozen-lockfile
bun run check
bun run build
bun run preview
```

The first command should produce no diff. Check the file paths and hashes against the baseline. Review the full change list for unexpected files, upgraded dependencies or lost customisations. Compare the two builds.

- Match article routes, titles, headings and canonical links. Open the bookmarked section and follow the redirect.
- Compare `search.json` if search is enabled. Run the saved query and follow its result.
- Check links, images, downloads and custom styles on the actual base path. Generated asset filenames may change.
- Test the 404 link back to the handbook and check the browser console for errors.

Switch only after the preview passes. Keep the old source and backup until you can account for every custom change. Future [package upgrades](/setup/installation/#upgrade-safely) only need the dependency update and verification.

## Roll back

If installation stops, a version is incompatible or verification fails, leave the published site alone. Stop any preview and save the failed attempt separately. Return to the original clean revision or the untouched backup. Restore the matching `package.json` and `bun.lock` together, along with both original imports and any other site code you changed.

Run `bun install --frozen-lockfile`, then repeat the baseline checks. If downloads are unavailable, keep using the working copy until you can reinstall the locked dependencies. Verify the saved URLs and files again before resuming normal work.
