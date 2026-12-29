---
title: Contributing
description: Trace a Markdown article through Astro Hermit, choose where to make a change and verify the result.
---

A corrected command, a clearer example or a test for a hard-to-find bug can save the next reader a great deal of time. Choose one task you can reproduce and show how your change helps someone complete it.

## Architecture

Follow one article through the site. Open [Annotations](/reference/annotations/), find **Explain a whole block** in the outline and select the first numbered marker. Astro builds the heading, the link to it and the note itself. The browser handles the click. That distinction helps you decide where to look when something goes wrong.

![Markdown files enter Astro and leave as static HTML.](/images/publishing.svg 'Astro turns the source files into a static site.')

### Site settings

The documentation site lives at the repository root. Its package is marked `private` to prevent accidental publication. The Bun workspace links `@dogitect/astro-hermit` to the integration in `theme/`. The one-page template in `starter/` pins a version of the same package and has no copy of the implementation.

Authors edit [`_config.yaml`](/setup/configuration/). Both sites import `hermit` and `readSite` from the package in `astro.config.mjs`. The `yaml` parser reads the document and Zod checks its fields in `theme/lib/config.mjs`. A validation error identifies the setting to correct.

Astro takes the site address, base path and redirects. The integration in `theme/config.mjs` registers the routes, Markdown processor, React integration and Tailwind CSS plugin. It also tells Astro to watch the YAML file during development. Keep defaults and validation together so the example site and the starter behave alike.

### Content and routes

The `glob` loader in `src/content.config.ts` reads Markdown under `docs/` into an [Astro content collection](https://docs.astro.build/en/guides/content-collections/). It imports `docsSchema` from `@dogitect/astro-hermit/content`. The schema in `theme/content.mjs` checks each article’s frontmatter. The title supplies the page heading, navigation label and search result.

`theme/lib/library.ts` matches the collection to `nav`. An explicit list selects the published articles and determines their order, including the previous and next links. If you omit it, Hermit groups the files by folder. The route in `theme/pages/[...slug].astro` uses `getStaticPaths` to supply one path per article. At the site root, `docs/reference/annotations.md` becomes `/reference/annotations/`.

### Markdown processing

The Markdown pipeline starts in `theme/lib/markdown.mjs`. Remark works on the Markdown structure. It recognises directives, definitions, emoji and maths. Rehype works on the resulting HTML structure. For example, `theme/lib/markdown/components.ts` pairs a `:ref[1]` marker with its annotation and emits a button and a native popover. Raw HTML in an article stays inert.

Shiki prepares code tokens for both colour schemes. When an article needs them, Mermaid draws diagrams as isolated images and KaTeX produces MathML. These renderers run during the build. If a note is missing, check the identifier in the Markdown and the generated HTML before debugging its position.

### Rendering and interaction

`Reader.astro` assembles the header, navigation, article and outline. The outline uses the heading IDs from Astro’s Markdown renderer. The browser can display the article and follow its links before any React code runs.

- **React and TypeScript** power the interactive parts of the reader. Astro hydrates the appearance menu and, when enabled, search. The accent preview and symbol finder load only on pages that include them.
- **Base UI** supplies the menu, radio controls and symbol search input through `@base-ui/react`. The local menu in `theme/components/ui/dropdown-menu.tsx` adapts [shadcn/ui’s Base UI dropdown](https://ui.shadcn.com/docs/components/base/dropdown-menu). Site search uses a native `<dialog>` controlled by React.
- **Tailwind CSS** runs through `@tailwindcss/vite`. Utilities in the components share the colour variables in `theme/styles/base.css` with the reader and article styles. `theme/lib/palette.mjs` derives the light and dark accent colours from one setting.
- **Browser scripts** in `theme/scripts/` track the current heading, position notes and handle actions such as copying code. For a note that opens in the wrong place, check `hints.ts` and the annotation rules in `theme/styles/content.css`.

### Static output

Run `bun run build` and inspect `dist/reference/annotations/index.html`. You can find the numbered marker and its note in the file. With search enabled, `theme/lib/indexer.ts` also turns each published article and its sections into entries in `dist/search.json`. The browser fetches that file when a reader first opens search and matches queries locally.

A project base such as `/handbook/` changes the public URLs. The home page still lives at `dist/index.html`. [GitHub Pages](/setup/deployment/) serves the contents of `dist/` without a Node.js server. Everything in `public/` is copied into the site, even if no article links to it.

When you move an article, add its previous address to [redirects](/setup/configuration/#redirects). Hermit supplies `theme/pages/3xx.astro` through Astro’s route API unless a site already has `src/pages/3xx.astro`. A short script carries the section ID to the new address so existing bookmarks still reach the same heading.

## Run the example site

Use a working source checkout of [Astro Hermit](https://github.com/dogitect/astro-hermit) with the example site and tests. Check the [installation requirements](/setup/installation/). From the repository root, install the versions recorded in the lockfile and start Astro.

```sh title="Terminal"
bun install --frozen-lockfile
bun run dev
```

The root `bun.lock` covers the documentation site and the theme. The installation step prepares the package’s Markdown code and types in `theme/dist/`. After editing these sources, run `bun run prepare` before testing the result. Keep the generated package files separate from the site’s `dist/`.

The Bun overrides keep SVGO’s selector dependencies and the Markdown maths renderer on patched versions. When updating them, run `bun audit` in the project and in a fresh starter. Check the SVG and maths tests, including the resolved KaTeX installation. Remove the overrides when the upstream dependency ranges allow the patched versions.

Open the address Astro prints and follow the path a reader would take. For a broken link, begin on the page that contains it. For a navigation problem, note which group is open and which page is selected.

## Choose the right file

| Change                   | Where to work                         | What to check                                            |
| ------------------------ | ------------------------------------- | -------------------------------------------------------- |
| Correct an explanation   | The relevant Markdown file in `docs/` | Follow the instructions from a clean starting point.     |
| Change a site setting    | `_config.yaml`                        | Check the default and an alternative value.              |
| Update the reader        | Components and styles in `theme/`     | Check the result with a keyboard and on a narrow screen. |
| Fix repeatable behaviour | The affected code and `tests/`        | Show that a focused check detects the original failure.  |

Keep the change small enough to explain in a few sentences. Reuse the shared theme colours and preserve native links. If a configuration field changes, update its [reference](/setup/configuration/) and an example in the same change.

## Development and build

The site and starter use Astro’s own commands. The repository’s check script also verifies formatting with Prettier.

| Script            | Astro command         | Purpose                                     |
| ----------------- | --------------------- | ------------------------------------------- |
| `bun run dev`     | `astro dev`           | Watch articles and restart on YAML changes. |
| `bun run check`   | `astro check`         | Check the site and its types.               |
| `bun run build`   | `astro build --force` | Write the static site to `dist/`.           |
| `bun run preview` | `astro preview`       | Serve the previous build locally.           |

To choose another port, run `bun run dev --host 127.0.0.1 --port 4480`. Open the printed path again after changing `base`. Stop a foreground server with `Ctrl+C`. For a background server, use `bun run astro dev stop` or `bun run astro preview stop` in the project that started it. See the [Astro CLI reference](https://docs.astro.build/en/reference/cli-reference/) for details.

The build script uses Astro’s native `--force` flag to refresh the content cache. A CSV or code sample can change without a change to the Markdown that includes it. During development, run `bun run dev --force` after changing such a file, or save an edit in the article that includes it.

A build contains `dist/index.html`, `dist/404.html`, generated article directories, public assets and `dist/_astro/`. With search enabled it also contains `dist/search.json`. Use the preview server to check deep links and error pages. Rebuild after changing a source file.

## Check the result

Stop the development server when you finish editing. Run the project checks from the repository root.

```sh title="Terminal"
bun run check
bun run test
bun run build
```

For changes to the reader, also run `bun run test:browser` with Google Chrome installed. Check the affected path in both colour schemes. If you changed a link or asset, test a nested page under a project path as well as the root site.

## Check the starter

From the root, inspect the package and exercise the two installation paths. Use an installed Google Chrome for the headless browser checks. Keep all review archives outside `public/` and the site’s `dist/`.

```sh title="Terminal"
npm pack ./theme --dry-run
node tests/starter-browser.mjs
node tests/upgrade.mjs
```

The package manifest in `theme/package.json` defines the two typed exports, runtime dependencies and files to include. The starter installs the peers directly so the site can resolve the renderer even with isolated dependencies. Keep its pins within the declared ranges for Astro (`^7.5.3`), `@astrojs/react` (`^7.1.11`), `react` and `react-dom` (both `^19.3.1`).

Check the archive for the Markdown processor, layouts, routes, components, styles, icons, licences and notices. Exclude the example site, tests, starter and private configuration.

The starter test runs Astro’s official creator in an empty directory with a local archive. It checks the installed package, live editing, search, redirects and project paths. The upgrade test needs the original `v0.1.0-alpha.1` Git tag. It compares a customised site before and after migration, exercises package updates and restores the previous dependencies.

## Prepare a release

A maintainer signs the release commit and its annotated tag locally, then pushes them together. [Release Astro Hermit](https://github.com/dogitect/astro-hermit/actions/workflows/release.yml) takes over from that push. The [Alpha.3 run](https://github.com/dogitect/astro-hermit/actions/runs/52461494234) shows the first complete delivery through both registries, GitHub Releases and Pages.

Only push a new version tag when publication and deployment are authorised. An ordinary push to `main` starts neither. To rehearse the checks, run **Release Astro Hermit** manually on `main`. It has read-only permissions and skips the new release body. The separate **Publish documentation** workflow deploys the site.

### Prepare the revision

Group changes accepted for the same delivery. Check the published versions in both registries, Git tags and GitHub Releases. Choose a higher unused version, continuing the current sequence for a pre-release. Use `x.y.z` or append `-alpha.n`, `-beta.n` or `-rc.n`.

Update `theme/package.json`, the exact dependency in `starter/package.json`, the workspace lockfile, the starter commands and the [version notes](/community/releases-and-licence/#version-notes) together. Run the checks above, inspect the packed files and review dependencies, licences and the secret scan.

### Write the release notes

Write the commit subject and body in a temporary file outside the checkout. The subject stays in Git. Actions uses the exact tag as the GitHub title, such as `v0.1.0-alpha.2`, and reads the body from the verified commit. This example uses the retrospective issue records for Alpha.3.

```text
chore: prepare Astro Hermit v0.1.0-alpha.3

You can now trace the npm package to the signed revision that produced it.

## New Features

- Publish the tested package with npm provenance by @dogitect in #8

## What's Changed

- Generate Astro types before checking a clean checkout by @dogitect in #9
- Update the starter and installation examples by @dogitect in #11
```

Write one short opening paragraph in British English. Keep the paragraph and each bullet on a single line. Omit **New Features** when there are no new capabilities or designs. Include **What's Changed** with the fixes, improvements or upgrade steps that matter to users.

- End each bullet with the contributor’s GitHub handle and the issue that records the change. For example, use `gh issue view 8 --repo dogitect/astro-hermit` to check the scope of the automation work. Two outcomes from the same task can share a number.
- Both the local preview and Actions use the GitHub CLI to verify each number. A missing issue, a pull request, a commit ID or a failed lookup stops the release. Resolve missing records with the maintainer before signing.
- If someone contributed for the first time, confirm that against earlier history. Add `## New Contributors` after the changes with one `- @handle` line per person. The first entry credited to that handle supplies the link, so list their first contribution first.
- Use plain `@handle` for every credit, including repeated names and **New Contributors**. GitHub uses these mentions to show each person’s avatar once under **Contributors**. Leave out manual contributor lists, extra links, package and changelog footers and checksums. Actions checks the package and notes against their own SHA-256 digests internally.

### Sign and push

From the reviewed `main` branch, stage only the release changes. Set `message` to the path of the file you prepared. The `--cleanup=verbatim` option preserves the Markdown headings. Use an authenticated GitHub CLI with read access to the issues for the preview.

```sh
set -e
test "$(git branch --show-current)" = main
git diff --cached --check
git commit -S --cleanup=verbatim -F "$message"
git verify-commit --raw HEAD
node .github/release/notes.mjs --check
```

Read the preview and check the `VALIDSIG` fingerprint against the one pinned in [verify-tag.sh](https://github.com/dogitect/astro-hermit/blob/main/.github/release/verify-tag.sh). Keep the private key on the maintainer’s machine. Create the signed tag on the same revision.

```sh
tag="v$(node -p "require('./theme/package.json').version")"
git tag -s "$tag" -m "Astro Hermit $tag" HEAD
git verify-tag --raw "$tag"
test "$(git rev-parse "$tag^{commit}")" = "$(git rev-parse HEAD)"
```

Confirm the tag has the same valid signing fingerprint and points to the approved commit. Stop if any check fails. The following push starts the release.

```sh
git push --atomic origin main "refs/tags/$tag"
```

### Check publication

Compare the remote tag object and its target with the local values. Follow the run for that exact tag and commit. No separate publish, Release creation or Pages command is needed.

```sh
git rev-parse "$tag" "$tag^{commit}"
git ls-remote origin "refs/tags/$tag" "refs/tags/$tag^{}"
```

1. **Check.** Actions verifies the tag and commit signatures, the remote tag object and its target on `main`. It runs the audits, tests, browser checks and builds. Only this job has `issues: read` to check the references with `gh api`. It scans the tested archive and notes before publication.
2. **Publish.** [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/) uses OIDC and records provenance. The trust must allow publishing and distribution tags for `dogitect/astro-hermit`, `release.yml` and the `npm-publish` environment. A short-lived GitHub token publishes the same archive to [GitHub Packages](https://github.com/dogitect/astro-hermit/pkgs/npm/astro-hermit). Both downloads must match the tested bytes and both sets of distribution tags must agree.
3. **Starter.** Actions creates a handbook from the public tag, verifies the installed version, audits the dependencies and builds the site.
4. **Release.** Actions creates the GitHub Release against the existing tag and reads back the title, body, commit and status. Open the release page and check that the **Contributors** panel below the notes shows each credited account once. A pre-release advances both `latest` and its channel, such as `alpha`, in both package registries. GitHub marks it as a pre-release and reserves its Latest badge for stable releases.
5. **Pages.** Actions builds the tagged documentation, deploys it and compares the public home page with the build. Confirm the deployment revision, open the installation guide and test search on the live site.

If a job fails, inspect the first failure. After a transient failure, retry only the failed jobs on the original tag. A registry may already contain the package. The workflow reuses an identical archive and stops on different bytes, a newer version or conflicting unrelated tags. Never move a published tag or overwrite a package. A change to the signed revision needs a new version.

## Send a focused pull request

Maintainers use the GitHub CLI for all issue operations. Before creating an authorised work record, search open and closed issues for the same task. Use `gh issue create` with `--assignee dogitect` by default. Select existing labels with `--label` and set the native issue type separately with `--type`. Use `gh issue edit` to fill missing fields. Verify each change with `gh issue view` and report any unavailable fields.

Describe the goal, how to reproduce the behaviour and what would count as a fix. Add verification results and links to the relevant commits and release. Mark retrospective records explicitly.

Review your diff for unrelated changes, personal paths, credentials and generated output. Use a short English commit subject such as `docs: clarify the preview command`. Read the signing and verification instructions in `AGENTS.md` at the root of your checkout.

In the [pull request](https://github.com/dogitect/astro-hermit/pulls), describe the original behaviour, the change and the exact steps another person can use to verify it. Link any relevant report. Name checks you could not run so reviewers know what still needs attention.
