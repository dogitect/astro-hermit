# Astro Hermit

This repository contains an Astro documentation theme and the Markdown site that demonstrates it. Keep the document at the root route. There is no marketing homepage, global footer or independent toolchain.

## Before editing

- Inspect the branch, worktrees, working tree and current source. Preserve unrelated changes. Work in English.
- Keep routine work local. Only use an external tracker when explicitly requested for this repository and task. Confirm the target and visibility before any authorised write. Do not use Projects or Milestones.
- Coordinate ownership before parallel work. Review and verify the integrated result.

## Structure

- Keep the author-facing settings in `_config.yaml`. The validation and defaults live in `theme/lib/config.mjs`. The supplied `astro.config.mjs` connects them to Astro. Preserve Astro’s ownership of routing, collections, development, building and preview. Keep the Markdown collection in `src/content.config.ts`, articles in `docs/`, shared assets in `public/` and the theme in `theme/`.
- Use British English in the interface and documentation. Keep the four navigation groups in order. Pair each Reference example with real Markdown and preserve old links when moving pages.
- Keep raw HTML inert. Restrict file includes to public examples, render equations and diagrams at build time and keep search queries local. Preserve the reader’s choice of appearance independently of the site accent.
- Use TypeScript, Astro components, Tailwind CSS and static HTML first. Limit React to interactive islands. Use the shared theme tokens for all brand states. Keep semantic colours independent.
- Preserve keyboard access, readable text, independent navigation scrolling and a stationary outline rule. Derive outline links from the rendered headings. Never use a build or checkout timestamp for the last update.
- Keep examples executable. Document supported fields and constraints when changing a contract. Use actual feedback and release links. Preserve the MIT licence and third-party notices.

## Checks and delivery

- Use this checkout's Bun lockfile. Run `bun install --frozen-lockfile`, `bun run check`, `bun run test` and `bun run build`. Use `bun run dev` and `bun run preview` for local checks. Run `bun run test:browser` for reader changes.
- The root site consumes the `theme/` workspace. Run `bun run prepare` after editing its Node-side Markdown transforms. The separate `starter/` template pins the package version. Keep both Astro entry points on the public exports.
- For packaging or starter changes, follow [Contributing](docs/community/contributing.md#check-the-starter). Inspect `npm pack ./theme --dry-run`, then run `node tests/starter-browser.mjs` and `node tests/upgrade.mjs`. The tests use temporary copies, the official Astro creator and the original Alpha.1 tag. Keep review archives out of the source tree and production output.
- Verify the real entry route, nested URLs, assets and 404 for both root and project builds. Check responsive layouts, colour modes, alternate accents, keyboard navigation and search in installed Google Chrome using a fresh headless Playwright persistent profile. Never download a browser or touch a personal profile.
- Check dependency advisories and licences, inspect the staged diff and scan for secrets. Use only local Git and the configured GPG identity to sign commits and annotated version tags. Verify signatures and the exact revision locally before pushing. Never bypass protections or use server-generated commits. Stop if signing needs the maintainer.
- Verify the remote tag object and peeled commit before creating the matching GitHub Release with `gh release create --verify-tag`. Report local verification, release and deployment separately. Publishing to npm and deploying a site require explicit authorisation. Pushing a signed version tag starts the complete release and Pages workflow. Use the manual release check on `main` for a read-only rehearsal. See [Prepare a release](docs/community/contributing.md#prepare-a-release).
