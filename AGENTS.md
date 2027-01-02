# Astro Hermit

## Project Overview

Astro Hermit is a reading-first documentation theme and the Markdown site that demonstrates it. Serve the opening article at the root URL. Articles, navigation and outlines must work without JavaScript. Do not add a marketing homepage, a global footer or a separate site toolchain.

## Architecture

- The root site consumes `@dogitect/astro-hermit` from the `theme/` Bun workspace. The standalone `starter/` pins the published package. Both sites use the public package entry point and its `/content` export.
- Authors configure the site in `_config.yaml`. Keep defaults and validation together in `theme/lib/config.mjs`. The site's `astro.config.mjs` connects the integration to Astro, which owns routing, collections, development, builds and preview.
- `src/content.config.ts` loads articles from `docs/`. The theme renders them with Astro, TypeScript and Tailwind CSS. Use Astro markup and native TypeScript for interactive controls. Everything in `public/` ships with the site. Pages serves the static output from `dist/`. The compiled Markdown transforms belong in `theme/dist/`.

## Development & Verification

Use Node.js 22.23.4 or later and Bun 1.5.0 at the repository root. The offline release tests require Bash and `jq`.

- Install with `bun install --frozen-lockfile`. Run `bun run dev` locally. Root development, check, test and build scripts compile Markdown transforms first. Restart development after editing a transform.
- Run `bun run check`, `bun run test` and `bun run build`. Inspect the built site with `bun run preview`.
- For reader changes, run `bun run test:browser`. Check the entry page, nested links, assets and 404s at both root and project paths. Exercise responsive layouts, colour schemes, alternative accents, keyboard navigation and search.
- For package or starter changes, follow [Check the starter](docs/community/contributing.md#check-the-starter). Inspect `npm pack ./theme --dry-run`, then run `node tests/starter-browser.mjs` and `node tests/upgrade.mjs`. The upgrade test needs the original `v0.1.0-alpha.1` tag. Keep review archives outside the source tree and site output.

## Project-specific Constraints

**Content and reader**

- Use British English in the interface and documentation. Keep Getting started, Setup, Reference and Community in that order. Pair Reference examples with working Markdown. Preserve old links and section bookmarks when moving pages. Keep feedback and release links current.
- Keep raw HTML inert. Restrict includes to supported text files under `public/examples/` up to 64 KiB. Render maths and diagrams at build time and keep search queries local.
- Share brand tokens across states. Keep semantic colours and the reader's appearance choice independent of the accent. Preserve legibility, keyboard access, independent navigation scrolling and a stationary outline rule. Derive outline links from rendered headings.
- Use the article's `updated` value or reliable Git history for its last update. Omit unknown dates. Retain the MIT licence and third-party notices.

**Package and Pages delivery**

- Follow [Prepare a release](docs/community/contributing.md#prepare-a-release). Align the theme version, starter pin, lockfile, examples and version notes. Put the issue reference in the signed commit subject. Preview the [release notes](docs/community/contributing.md#write-the-release-notes) from its body with `node .github/release/notes.mjs --check`.
- Release pull requests require a fast-forward to their exact reviewed, signed head. Keep branch pushes tag-free. After verifying the merge on `main`, confirm that Leon’s explicit approval for the exact version, channel and full signed SHA covers npm, GitHub Packages, the GitHub Release and Pages. Confirm the affected tags in both registries. Before the first stable release, pre-releases advance their channel and `latest`. Afterwards, Alpha advances only `alpha`, Beta only `beta` and Stable only `latest`. Reserve GitHub Latest for stable releases. Only then sign the [PR-linked tag](docs/community/contributing.md#sign-and-push) and use [push-tag.sh](.github/release/push-tag.sh). Both signatures must match the pinned maintainer fingerprint.
- On `main`, a manual **Release Astro Hermit** run rehearses checks only. Manual **Publish documentation** requires explicit deployment approval and `confirm` set to `true`.
- Leave publication to [the release workflow](.github/workflows/release.yml). Verify npm provenance, identical archives and distribution tags in both registries, the public starter, the Release and the live Pages build. Check the [remote tag and main revision](.github/release/check-remote.sh) before publication. On an uncertain result, reconcile the run, both registries, the Release and Pages first. After diagnosing a transient failure, retry only authorised failed jobs on the original tag. Stop on conflicting content, target drift or a newer release.
