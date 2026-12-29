# Astro Hermit

Astro Hermit is a reading-first documentation theme for [Astro](https://astro.build/). Write articles in Markdown, put shared assets in `public/` and edit [`_config.yaml`](docs/setup/configuration.md). Astro builds a static site with local search, an outline for each article, light and dark appearances, code examples, diagrams and maths.

## Create a handbook

> **Alpha.2 preview.** The package and starter tag below are unpublished. To start today, follow the [released Alpha.1 guide](https://github.com/dogitect/astro-hermit/blob/v0.1.0-alpha.1/docs/setup/installation.md).

The planned starter needs [Node.js](https://nodejs.org/en/download) 22.23.4 or later and [Bun](https://bun.sh/docs/installation) 1.5.0. Once the release is available, run these commands from a folder with no existing `handbook/`.

```sh
bun create astro@latest handbook --template dogitect/astro-hermit/starter#v0.1.0-alpha.2 --yes --no-git --no-ai
cd handbook
bun run dev
```

Open the address Astro prints. Edit `docs/index.md` and save it to see the page refresh. Change the name and colour in `_config.yaml`.

```yaml title="_config.yaml"
site_name: Field notes
theme:
  logo: layers
  favicon: layers
  accent: evergreen
search: true
```

[Add a page](docs/setup/organising-your-files.md#add-a-page) or try the [Markdown examples](docs/reference/). See [Installation](docs/setup/installation.md) to update a package-based site in place. For an existing Alpha.1 site, follow the [one-off migration guide](docs/setup/migration-guide.md).

## Build and preview

```sh
bun run check
bun run build
bun run preview
```

Check a nested page, a search result and an image. Publish the contents of `dist/`. [Deployment](docs/setup/deployment.md) covers GitHub Pages, project paths and custom domains.

## Run the documentation site

To try the candidate now, run these commands at the root of this checkout. Bun connects the documentation site to the local theme package.

```sh
bun install --frozen-lockfile
bun run dev
```

## Contribute

Read [Contributing](docs/community/contributing.md) for the architecture, package checks and tests. Use [GitHub Issues](https://github.com/dogitect/astro-hermit/issues) for questions and [bug reports](docs/community/report-a-bug.md). Check [GitHub Releases](https://github.com/dogitect/astro-hermit/releases) for published versions.

## Licence

The theme is available under the [MIT licence](LICENSE). Retain [third-party notices](theme/THIRD_PARTY_NOTICES.md) and the generated `third-party-notices.txt` with the relevant distributions. Authors decide the terms of their own content. See [Acknowledgements](docs/community/acknowledgements.md) for the projects that shaped the reader.
