# Astro Hermit

Astro Hermit is a reading-first documentation theme for [Astro](https://astro.build/). Write articles in Markdown, place shared assets in `public/` and edit one file, [`_config.yaml`](_config.yaml). The first article opens at the site root. Astro generates static HTML, a local search index and an error page.

The reader has a collapsible navigation tree, a fixed page outline and light, dark and system appearances. React controls the search dialog and the other interactive parts of the reader. The appearance menu, colour preview and icon lookup use Base UI. The article remains usable as HTML. Mermaid diagrams, mathematical expressions and syntax highlighting are prepared at build time.

## Create a handbook

Use Node.js 22.23.4 or later and Bun 1.5.0. Start in an empty parent folder. Astro downloads the [alpha release](https://github.com/dogitect/astro-hermit/releases/tag/v0.1.0-alpha.1). The commands below keep the full documentation in `docs-example/` and start your site with a single article.

```sh
bun create astro@latest handbook \
  --template dogitect/astro-hermit#v0.1.0-alpha.1 \
  --yes --no-git --no-ai
cd handbook
mv docs docs-example
cp -R tests/fixtures/starter/. .
bun run dev
```

Open the address Astro prints. Check **Team handbook**, then change the first article in `docs/index.md` and the site name in `_config.yaml`. For example, the following settings enable the bundled mark and a green accent. Omit `nav` for automatic grouping.

```yaml title="_config.yaml"
site_name: Field notes
theme:
  logo: layers
  favicon: layers
  accent: evergreen
search: true
```

Use [Installation](docs/setup/installation.md) for requirements and upgrades. The starter includes the theme source. When a new version is available, verify it in a separate directory, then transfer the articles, public assets and settings. Keep the previous working copy until you have checked the new build.

## Run the documentation site

From a source checkout containing this version, install the locked dependencies and start Astro.

```sh
bun install --frozen-lockfile
bun run dev
```

The four groups contain 28 articles, including [Configuration](docs/setup/configuration.md), [Organising your files](docs/setup/organising-your-files.md), [Writing documentation](docs/getting-started/writing-documentation.md) and [15 content component guides](docs/reference/). Try the live accent samples and the examples in [Code blocks](docs/reference/code-blocks.md) and [Diagrams](docs/reference/diagrams.md).

The supplied [Astro configuration](astro.config.mjs) calls Hermit’s YAML reader. It passes the origin, path and redirects to Astro and registers the integration. [The content collection](src/content.config.ts) loads `docs/`. Ordinary site edits need no changes to these files.

## Build and preview

```sh
bun run build
bun run preview
```

The scripts use Astro’s native `dev`, `build --force` and `preview` commands with anonymous Astro telemetry disabled. Rebuilding the content layer picks up changes to referenced snippets and CSV files. Check the generated `dist/` over HTTP. Follow [Deployment](docs/setup/deployment.md) for GitHub Pages, including project paths, custom domains and a copyable workflow.

## Contribute

Read [Contributing](docs/community/contributing.md) for the [architecture](docs/community/contributing.md#architecture), development, testing and local starter preparation. Run `bun run check`, `bun run test`, `bun run build` and `bun run test:browser`. The browser suite requires an existing Google Chrome installation. It creates and removes isolated headless profiles. The separate [starter check](tests/starter-browser.mjs) runs the official project creator against the local fixture in a new directory.

Use [GitHub Issues](https://github.com/dogitect/astro-hermit/issues) for questions and [bug reports](docs/community/report-a-bug.md). Check [GitHub Releases](https://github.com/dogitect/astro-hermit/releases) for published versions.

## Licence

The theme is available under the [MIT licence](LICENSE). Retain [third-party notices](THIRD_PARTY_NOTICES.md) and the generated `third-party-notices.txt` with the relevant distributions. Authors decide the terms of their own content. See [Acknowledgements](docs/community/acknowledgements.md) for the projects that shaped the reader.
