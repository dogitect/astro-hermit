---
title: Configuration
description: Look up each setting in _config.yaml, preview a colour and control the order of your pages.
---

Edit `_config.yaml` at the top of the project, beside `package.json`. The starter’s `astro.config.mjs` reads this file through the Hermit integration and passes the site address, base path and redirects to Astro. Save the YAML file to refresh the development site. Keep it with your articles when you [upgrade the theme](/setup/installation/#upgrade-an-existing-site).

## A working starting point

This is the complete file in the small starter. Every top-level field is optional. Keep the file in place even if you use the defaults. Use spaces for indentation and write booleans as `true` or `false` without quotes.

```yaml title="_config.yaml"
site_name: Team handbook
site_description: A place to share our working practices.
theme:
  logo: layers
  favicon: layers
  accent: blue
search: true
```

Copy the fields you need into this file. Merge settings that belong to the same group under one key. A second `theme` block, an unknown field or a value of the wrong type stops the build. For example, an unsupported font is reported at `theme.font.text`.

## Site identity

### site_name

A non-empty string. The default is `Documentation`. The name links to the first page from the top left and appears after the article title in the browser tab. Keep it short so readers can recognise it on a small screen.

```yaml title="_config.yaml"
site_name: Field notes
```

### site_description

A non-empty string, omitted by default. This supplies the HTML meta description when an article has no `description` of its own. Summarise the tasks the site helps a reader complete.

```yaml title="_config.yaml"
site_description: Review, test and publish our field guides.
```

### site_author

A non-empty string, omitted by default. Hermit writes it to the page’s author metadata. Use a public name. This field does not grant permission to reuse an article.

```yaml title="_config.yaml"
site_author: Field notes team
```

## Public address

### site_url

An optional string containing the HTTP or HTTPS origin, without credentials, a project path, query or fragment. The default is unset. When supplied, it becomes Astro’s `site` and articles receive canonical links. Use the final published origin, even when testing on a local port.

```yaml title="_config.yaml"
site_url: https://example.github.io
```

### base

A string, default `/`. A project path starts and ends with `/`. Use letters, numbers, hyphens and underscores within each segment. Astro applies the prefix to its assets. Hermit uses it for navigation, search, site-root Markdown links and images.

```yaml title="_config.yaml"
site_url: https://example.github.io
base: /handbook/
```

An article at `/guides/review/` now opens at `https://example.github.io/handbook/guides/review/`. Keep the project prefix out of your Markdown. If a directory shares the project name, use its full site path. For example, link to `docs/handbook/intro.md` as `/handbook/intro/`. With this base, the published URL ends in `/handbook/handbook/intro/`. The same rule applies to files in `public/`. See [Deployment](/setup/deployment/) for a custom domain.

## Article credits

### copyright

A non-empty string, absent by default. This line appears below the article navigation. Write the complete notice, including any year and name. The line **Powered by Astro Hermit** appears just below it. Omitting the copyright hides both lines. The theme’s software licence stays separate from your writing.

```yaml title="_config.yaml"
copyright: © 2026 Field notes team
```

### licence

An optional mapping with no default. `licence.label` is a required non-empty string when you provide the mapping. `licence.url` is an optional HTTP or HTTPS address without credentials. With a URL the label becomes a link. Without it the statement is plain text. You can display this line independently of `copyright`.

```yaml title="_config.yaml"
licence:
  label: Read the terms for reusing these guides
  url: https://example.org/terms/
```

Use a page’s [frontmatter](/setup/organising-your-files/#describe-an-article) to replace either value or hide it with `null`. Check the rights to each asset separately.

### last_updated

A boolean, default `true`. Hermit displays a page’s explicit `updated` date first. Otherwise it uses the last commit date for that file in a clean, complete Git history. A new or modified file, a shallow clone and a source archive can lack a reliable date. With no evidence, the date stays hidden.

```yaml title="_config.yaml"
last_updated: false
```

## Theme

### theme.logo

An optional string. Omit it to show the name alone. Use `layers` for the bundled mark or a site-root path to an existing image in `public/`. A custom image uses a 24-pixel square. Choose one that works on both light and dark backgrounds.

```yaml title="_config.yaml"
theme:
  logo: layers
```

### theme.favicon

An optional string, unset by default. Use `layers` for the built-in browser icon or a path such as `/images/mark.svg` after adding `public/images/mark.svg`. The logo and favicon can differ. Hermit checks both paths before building.

```yaml title="_config.yaml"
theme:
  favicon: layers
```

### theme.language

A language tag string, default `en-GB`. The value sets the document’s `lang` attribute so assistive technology can choose a pronunciation. It describes your content. It does not translate the interface, switch articles or create additional routes.

```yaml title="_config.yaml"
theme:
  language: en-GB
```

### theme.font

An optional mapping. `theme.font.text` accepts `Inter` (default), `system` or `serif`. The serif choice changes the article text and keeps the controls in a sans serif face. `theme.font.code` accepts `IBM Plex Mono` (default) or `system`. The bundled fonts are served from your site.

```yaml title="_config.yaml"
theme:
  font:
    text: serif
    code: system
```

### theme.accent

A string, default `blue`. Choose `blue`, `crimson` or `evergreen`, or quote a six-digit hexadecimal colour such as `'#5145CD'`. YAML treats an unquoted `#` after a space as the start of a comment.

Choose a sample to preview the current link, the outline rule, the highlighted heading and the controls. The preview follows you in this tab. Reset it below or close the tab to discard it. Copy the snippet into your own file to keep the colour.

:::accent-preview

```yaml title="_config.yaml"
theme:
  accent: blue
```

:::

Hermit derives readable link and selection colours for both appearances. A very pale seed can produce a darker link on white. Warnings, errors and successes keep their meaning. Readers choose **Light**, **Dark** or **System** from the lower left. That preference belongs to the reader.

## nav

An optional ordered list of groups. By default Hermit includes all Markdown pages, puts `index.md` first and groups the rest by their first folder. Top-level files appear under **Guides**. Add `nav` to choose the published pages and their order.

```yaml title="_config.yaml"
nav:
  - label: Getting started
    items:
      - index.md
```

| Field             | Type and default                   | Effect                                                                            |
| ----------------- | ---------------------------------- | --------------------------------------------------------------------------------- |
| `nav[].label`     | Required non-empty string          | Names the collapsible group.                                                      |
| `nav[].collapsed` | Boolean, `false`                   | Closes the group initially unless it contains the current page.                   |
| `nav[].items`     | Required non-empty list of strings | Lists files relative to `docs/`, including `.md`. The title comes from each file. |

List `index.md` exactly once. Use each path once and check its case. A missing file stops the build. A page omitted from an explicit list has no generated route or search entry. Keep private material outside the site altogether.

## check_links

Set `check_links: true` in `_config.yaml` to check links at the end of a static build. The check is off by default. Run `bun run build` and look for the source page and target in each error. For example, `/guide/ → /setup/#install` means the link in the guide needs attention. Check that navigation includes the target article and that the heading still exists.

Hermit reads the generated files locally. It checks article links, HTML fragments and image sources within the site base, including links through configured redirects. It skips other origins and paths outside the site base. It makes no network requests.

```yaml title="_config.yaml"
check_links: true
```

## search

A boolean, default `true`. Search uses a local index of the published articles. Open it with `/` or the search button. The browser loads `search.json` on demand and keeps queries local. Following a match inside a tab or a collapsed notice reveals the matching panel or notice, even if the passage has no heading of its own. Set this to `false` to omit the control and the index.

```yaml title="_config.yaml"
search: false
```

## repo_url

An optional string in the form `https://github.com/owner/repository`. The starter omits it. Supply your own public repository to display the link. The build or development server uses the repository name to request stars, forks and the latest stable release from GitHub. A public repository with only pre-releases shows the counts without a release tag. The tag describes the linked repository. Check `bun.lock` for the installed theme version. If a request fails, a dash marks the unavailable value and the repository link still works.

```yaml title="_config.yaml"
repo_url: https://github.com/dogitect/astro-hermit
```

## glossary

An optional mapping from case-sensitive terms to short, non-empty explanations. Keys start with an English letter and contain up to 40 letters, digits or hyphens. An empty or omitted mapping adds no [tooltips](/reference/tooltips/). A page can supply its own definition.

```yaml title="_config.yaml"
glossary:
  DNS: Domain Name System
  TOC: Table of contents
```

## redirects

An optional mapping of old route strings to current article paths. The default is empty. Use the same path format as `base`, without the deployment prefix. The source must be unused and the target must exist. Send each old address straight to its destination.

```yaml title="_config.yaml"
redirects:
  /old-home/: /
```

Astro generates an HTML page that directs the browser to the new address. With JavaScript enabled, an old bookmark keeps its section fragment, such as `#content-and-routes`. Keep the heading ID stable and update links you control so readers can go straight to the new page.
