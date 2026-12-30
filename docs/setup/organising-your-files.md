---
title: Organising your files
description: Choose where to keep guides, images and attachments, and see how their paths become URLs.
---

Most edits touch three places. Write in `docs/`, keep public downloads in `public/` and change the reader in `_config.yaml`. The starter already connects these files to Astro.

## Find the right file

After installation and the first build, the main files in the project look like this. The `guides/` folder below is the one you will add in the next step.

```text title="handbook/"
handbook/
├── _config.yaml
├── docs/
│   ├── index.md
│   └── guides/
│       └── preview.md
├── public/
│   └── images/
│       └── publishing.svg
├── astro.config.mjs
├── src/
│   └── content.config.ts
├── package.json
├── bun.lock
├── tsconfig.json
├── README.md
├── .gitignore
├── node_modules/
├── .astro/
└── dist/
```

The starter connects the Astro configuration and content collection to the theme package. `package.json` holds the scripts and versions. Commit it with `bun.lock` so another checkout can use `bun install --frozen-lockfile`. Bun installs Hermit in `node_modules/`. Keep changes in your site files, as reinstalling dependencies can replace edits made inside a package. Astro regenerates `.astro/` and `dist/`.

## Add a page

Create `docs/guides/preview.md` with the following contents. Use short, lower-case names separated by hyphens to make URLs easy to read and type.

```markdown title="docs/guides/preview.md"
---
title: Preview a change
description: Check a guide locally before asking for a review.
icon: file-text
---

## Open the site

Run `bun run dev` from the project folder. Open the local address.

[Return to the handbook](/)
```

The article opens at `/guides/preview/`. Automatic navigation adds it to **Guides**. If you set [`nav`](/setup/configuration/#nav), include the file explicitly.

```yaml title="_config.yaml"
nav:
  - label: Getting started
    items:
      - index.md
  - label: Guides
    collapsed: true
    items:
      - guides/preview.md
```

## Describe an article

Frontmatter is the YAML between the two lines of `---` at the start of a file. Only `title` is required. Hermit renders this as the page heading. Start sections at `##` and use `###` for subsections.

| Field         | Value                                                          | If omitted                              |
| ------------- | -------------------------------------------------------------- | --------------------------------------- |
| `title`       | Non-empty text                                                 | Required for the heading and navigation |
| `description` | Non-empty text                                                 | Use the site description                |
| `icon`        | A [bundled icon](/reference/icons-emojis/#choose-an-icon) name | Display the title alone                 |
| `updated`     | A genuine date such as `'2026-09-18'`                          | Use a clean Git history if available    |
| `copyright`   | Text or `null`                                                 | Inherit the site notice                 |
| `licence`     | A label, optional URL, or `null`                               | Inherit the site statement              |

This example credits an illustration separately and suppresses the inherited copyright line for one article.

```yaml title="Article frontmatter"
---
title: Reading a deployment diagram
copyright: null
licence:
  label: Illustration by the Field notes team
---
```

## Map files to addresses

| Source                   | At the domain root | With `base: /handbook/`     |
| ------------------------ | ------------------ | --------------------------- |
| `docs/index.md`          | `/`                | `/handbook/`                |
| `docs/guides/index.md`   | `/guides/`         | `/handbook/guides/`         |
| `docs/guides/preview.md` | `/guides/preview/` | `/handbook/guides/preview/` |

Avoid pairs such as `docs/guides.md` and `docs/guides/index.md`. They describe the same route, so the build stops and names both files. Keep `404` for the missing-page template. The starter also reserves `3xx` for the redirect page. Avoid these names for root articles, directory indexes and redirect paths. A nested article such as `docs/guides/404.md` is fine. When you rename a guide, change links and navigation entries and add a [redirect](/setup/configuration/#redirects) for bookmarks.

## Store images and downloads

A file such as `public/images/publishing.svg` is copied as it stands. Refer to it from the site root, without `public` or the project prefix. Put downloadable attachments such as `public/files/review.txt` in the same public tree.

```markdown
![A guide passes from Markdown through Astro to HTML.](/images/publishing.svg)

[Download the review checklist](/files/review.txt)
```

Add the checklist file before linking to it. A local picture kept beside a guide can use a relative source such as `./sample.png`. Astro handles that asset. See [Images](/reference/images/) for dimensions, captions and alternatives for dark backgrounds.

> [!WARNING] Public files
> Anyone with the URL can fetch an item in `public/`. Check downloads, images and their metadata before you publish. Keep drafts, private credentials and confidential attachments elsewhere.
