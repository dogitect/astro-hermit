# Astro Hermit

This repository contains an Astro documentation theme and the Markdown site that demonstrates it. Keep the document at the root route. There is no marketing homepage, global footer or independent toolchain.

## Before editing

- Inspect the branch, worktrees, working tree and current source. Preserve unrelated changes. Work in English.
- Keep routine work local. Only use an external tracker when explicitly requested for this repository and task. Confirm the target and visibility before any authorised write. Do not use Projects or Milestones.
- Coordinate ownership before parallel work. Review and verify the integrated result.

## Issue records

- Use `gh` for all supported GitHub operations, including `gh api` where needed. Use it exclusively for issues and work tracking. If blocked, report the gap without switching clients. Keep commits, tags, pushes and signature checks in local Git and GPG.
- For authorised work records, verify the account, repository and visibility. Search open and closed issues before creating one. Use `gh issue create` with `--assignee dogitect` by default, relevant existing labels via `--label` and the repository's native issue type via `--type`. Use `gh issue edit` to fill gaps while preserving unrelated fields. Read back assignees, labels, type and state after each write. Report unavailable fields.
- Record the goal, scope, reproduction steps and acceptance criteria. Add progress, decisions, actual checks, commits, release and deployment evidence as they become available. Mark historical reconstructions as retrospective. Close as completed only with authorisation and verified delivery.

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

## Release a version

- Group one accepted delivery under one unused version. Check both registries, Git tags and Releases first. Advance the current pre-release sequence for the next delivery. Leave ordinary commits, rehearsals and edits to historical notes untagged.
- Obtain explicit authorisation for both package registries, the GitHub Release and Pages before pushing a version tag. Follow [Prepare a release](docs/community/contributing.md#prepare-a-release). Align the theme version, starter pin, lockfile, examples and version notes. Sign the reviewed release commit locally with `git commit -S` and preview its body with `node .github/release/notes.mjs --check`.
- Create one annotated tag with `git tag -s`. Verify both signatures locally against the full fingerprint in `.github/release/verify-tag.sh`. Check that the tag resolves to the reviewed `main` commit. Push just `main` and that tag atomically. Compare the remote tag object and peeled commit with the local values. Never move a published tag.
- Leave delivery to `.github/workflows/release.yml`. It checks the revision and notes, tests and scans the package, publishes the same archive through npm Trusted Publishing and GitHub Packages, verifies both downloads and distribution tags, tests the public starter, creates the GitHub Release and deploys Pages. Never duplicate these steps manually. A manual run of **Release Astro Hermit** on `main` rehearses checks only. **Publish documentation** deploys the site.
- Verify the run for the exact commit, npm provenance, matching archive and tags, Release text and status, and the live Pages build. Both registries advance `latest` and, for a pre-release, its channel. GitHub pre-releases stay off Latest. Report each result separately. Diagnose a failure before retrying only the failed jobs on the original tag. Stop on conflicting content or a newer release.

## Release notes

Use the exact tag as the GitHub title, for example `v0.1.0-alpha.2`. Write the source in the signed release commit body using the [Contributing example](docs/community/contributing.md#write-the-release-notes). Open with one short British English paragraph describing the effect on users. Do not repeat the title.

1. `## New Features` covers new capabilities and designs only. Omit it when empty.
2. `## What's Changed` covers improvements, fixes and upgrade steps. In both sections write `- Description by @handle in #5` using the real issue number for the work in `dogitect/astro-hermit`. Confirm the scope with `gh`. A pull request number, commit ID or `HEAD` cannot substitute for an issue. If the record is missing, resolve tracking authority before proceeding.
3. `## New Contributors` is optional. Check earlier history and list each verified first-time contributor as `- @handle`. Put their first contribution first among their credited changes.
4. Use native `@handle` mentions for every credit, including repeat appearances and New Contributors. Check that GitHub lists each credited account once in the native Contributors panel below the notes. Omit manual lists, extra links, package footers, comparisons and digests. Retain the package and notes integrity checks in Actions.

For authorised historical edits, use each version’s own tag range. Save the original record, edit the existing body in place and read it back. Preserve the Release ID, tag, target, publication date, status and assets. Keep commit and archive evidence in the corresponding authorised issue.
