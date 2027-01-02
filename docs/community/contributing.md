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

Astro takes the site address, base path and redirects. The integration in `theme/config.mjs` registers the routes, Markdown processor and Tailwind CSS plugin. It also tells Astro to watch the YAML file during development. Keep defaults and validation together so the example site and the starter behave alike.

### Content and routes

The `glob` loader in `src/content.config.ts` reads Markdown under `docs/` into an [Astro content collection](https://docs.astro.build/en/guides/content-collections/). It imports `docsSchema` from `@dogitect/astro-hermit/content`. The schema in `theme/content.mjs` checks each article’s frontmatter. The title supplies the page heading, navigation label and search result.

`theme/lib/library.ts` matches the collection to `nav`. An explicit list selects the published articles and determines their order, including the previous and next links. If you omit it, Hermit groups the files by folder. The route in `theme/pages/[...slug].astro` uses `getStaticPaths` to supply one path per article. At the site root, `docs/reference/annotations.md` becomes `/reference/annotations/`.

### Markdown processing

The Markdown pipeline starts in `theme/lib/markdown.mjs`. Remark works on the Markdown structure. It recognises directives, definitions, emoji and maths. Rehype works on the resulting HTML structure. For example, `theme/lib/markdown/components.ts` pairs a `:ref[1]` marker with its annotation and emits a button and a native popover. Raw HTML in an article stays inert.

Shiki prepares code tokens for both colour schemes. When an article needs them, Mermaid draws diagrams as isolated images and KaTeX produces MathML. These renderers run during the build. If a note is missing, check the identifier in the Markdown and the generated HTML before debugging its position.

### Rendering and interaction

`Reader.astro` assembles the header, navigation, article and outline. The outline uses the heading IDs from Astro’s Markdown renderer. The browser can display the article and follow its links without JavaScript.

- **Astro components** provide the HTML for reader controls. Native TypeScript enables the controls once their event handlers are ready. Search uses a native `<dialog>` and downloads the index on first use. Opening the appearance menu loads its keyboard and pointer handlers.
- **Article examples** load the accent preview and symbol finder only on pages that include their Markdown placeholders. Their scripts insert the controls at those positions.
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

The root `bun.lock` covers the documentation site and the theme. The installation step prepares the package’s Markdown code and types in `theme/dist/`. The root development, check, test, browser test and build scripts compile these files before they start. If you edit a transform while Astro is running, restart with `bun run dev --force` to refresh the content cache. Run `bun run prepare` on its own when you only need the compiled package files. Keep the generated package files separate from the site’s `dist/`.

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

Stop the development server when you finish editing. Run the project checks from the repository root. The release tests use Bash and `jq`. They simulate Git, the GitHub CLI and signing offline.

```sh title="Terminal"
bun run check
bun run test
bun run build
```

For changes to the reader, also run `bun run test:browser` with Google Chrome installed. Check the affected path in both colour schemes. If you changed a link or asset, test a nested page under a project path as well as the root site.

### Compatibility checks

The starter requires Node.js 22.23.4 or later and uses Bun 1.5.0. Pull requests test these specific combinations. A passing build covers the rows exercised by that run.

| System  | Node.js | Checks                                                   |
| ------- | ------- | -------------------------------------------------------- |
| Ubuntu  | 22.23.4 | Install the packed theme, check the starter and build it |
| Ubuntu  | 24.24.0 | Full suite, Chrome, starter and upgrade with rollback    |
| Windows | 24.24.0 | Install the packed theme, check the starter and build it |
| macOS   | 26.15.1 | Install the packed theme, check the starter and build it |

The Chrome suite includes keyboard navigation, text enlarged to 200% and narrow screens. For release acceptance, record the revision, device, browser and assistive technology versions alongside each result. Keep untested combinations open.

1. In Firefox and Safari on desktop, follow a nested link, reload a section bookmark, search for text inside a collapsed notice and navigate back. Repeat on an iPhone or iPad with Safari, including a change of orientation.
2. Navigate with the keyboard alone. Open and dismiss search, switch tabs and follow a footnote back to the citation. Check focus after each step. Enlarge text to 200% and check that reading and navigation still work without clipping.
3. With VoiceOver on Safari and NVDA on Firefox, check the article heading, outline, search result count, selected tab and footnote descriptions. Confirm that the announced destination matches the visible one.

### Measure larger handbooks

Run `bun run benchmark` from the root of a full Git checkout with Google Chrome installed. This optional check builds 100, 500 and 1,000 short English articles under `.astro/`. It prints the environment and one JSON record per size, then removes each temporary site and browser profile. Repeat on the same machine under similar load when comparing revisions.

- Build time includes Node startup, a forced Astro build and Git tracing. Peak memory is the build process’s maximum resident set in MiB. It excludes child processes. The Git count covers `git log --follow` calls for the generated articles. They have no committed history, so the timings do not represent a long revision history.
- Each article contributes a title and two sections to the index. The benchmark reports raw index bytes and preparation time. For queries matching every article, one article and none, it reports median and 95th percentile search times in Node after ten warm-ups and 100 measured calls per query. These exclude network and rendering time.
- A fresh headless Chrome profile loads the opening page at 1440 × 960. Navigation and resource timings give the request count and transfer sizes over loopback once search is ready and fonts have loaded. The check counts navigation links, confirms the index loads only on demand and verifies the search result for the final article.

## Check the starter

From the root, inspect the package and exercise the two installation paths. Use an installed Google Chrome for the headless browser checks. Keep all review archives outside `public/` and the site’s `dist/`.

```sh title="Terminal"
npm pack ./theme --dry-run
node tests/starter-browser.mjs
node tests/upgrade.mjs
```

The package manifest in `theme/package.json` defines the two typed exports, runtime dependencies and files to include. Astro is the only peer dependency for the reader in this checkout. Keep the starter’s Astro pin within `^7.5.3`. The archive test replaces the published theme pin with the local package, so it exercises the reader under development. When testing an older release, follow that release’s dependency requirements.

Check the archive for the Markdown processor, layouts, routes, components, styles, icons, licences and notices. Exclude the example site, tests, starter and private configuration.

The starter test runs Astro’s official creator in an empty directory with a local archive. It checks the installed package, live editing, search, redirects and project paths. The upgrade test needs the original `v0.1.0-alpha.1` Git tag. It compares a customised site before and after migration, exercises package updates and restores the previous dependencies.

## Prepare a release

The release goes through a [reviewed pull request](#send-a-focused-pull-request). Pushing a branch, including `main`, publishes nothing. Once the signed release commit is on `main` and publication has separate approval, a maintainer pushes a single signed version tag. That push starts [Release Astro Hermit](https://github.com/dogitect/astro-hermit/actions/workflows/release.yml).

To rehearse the checks, run **Release Astro Hermit** manually on `main`. It has read-only permissions and skips the new release body. To deploy documentation separately, obtain explicit approval for the current `main` revision, then run **Publish documentation** on `main` with `confirm` set to `true`.

### Prepare the revision

Start with the issue for the release. Create a branch from the current `main` in the same repository. Group changes accepted for the same delivery. Check npm, GitHub Packages, Git tags and GitHub Releases for existing versions. Choose a higher unused version, continuing the current sequence for a pre-release. Use `x.y.z`, `x.y.z-alpha.n` or `x.y.z-beta.n`.

Update `theme/package.json`, the exact dependency in `starter/package.json`, the workspace lockfile, the starter commands and the [version notes](/community/releases-and-licence/#version-notes) together. Run the checks above, inspect the packed files and review dependencies, licences and the secret scan.

### Confirm the installation channels

Check both registries before requesting approval. Until the first stable release, Alpha and Beta advance their own channel and `latest`. The first stable release takes over `latest`. From then on, check the following changes in both registries.

| Release | Tag to advance | Tags to preserve     |
| ------- | -------------- | -------------------- |
| Alpha   | `alpha`        | `beta` and `latest`  |
| Beta    | `beta`         | `alpha` and `latest` |
| Stable  | `latest`       | `alpha` and `beta`   |

Set the theme’s `publishConfig.tag` to its own channel, or `latest` for Stable. If the registries disagree about the stable default or an unrelated tag, stop and reconcile them before retrying. A later pre-release still needs explicit approval to deploy its documentation to Pages.

### Write the release notes

Write the commit message in a temporary file outside the checkout. End the signed commit subject with the issue number in parentheses, as in `(#8)`. Keep the body for the release notes alone. Actions uses the exact tag as the GitHub Release title and reads the body from the verified commit. This example uses the retrospective issue records for Alpha.3.

```text
chore: prepare Astro Hermit v0.1.0-alpha.3 (#8)

You can now trace the npm package to the signed revision that produced it.

## New Features

- Publish the tested package with npm provenance by @dogitect in #8

## What's Changed

- Generate Astro types before checking a clean checkout by @dogitect in #9
- Update the starter and installation examples by @dogitect in #11
```

Open with one short sentence in British English. Keep it and each bullet on a single line. Use **New Features** for new capabilities or designs and **What's Changed** for fixes, improvements or upgrade steps. Include either section or both in that order. Omit empty sections.

- End each bullet with the contributor’s GitHub handle and the issue that records the change. For example, use `gh issue view 8 --repo dogitect/astro-hermit` to check the scope of the automation work. Two outcomes from the same task can share a number.
- Both the local preview and Actions use the GitHub CLI to verify each number. A missing issue, a pull request, a commit ID or a failed lookup stops the release. Resolve missing records with the maintainer before signing.
- Check the names and issue numbers against the actual changes. Only credit a first contribution after checking earlier commits and pull requests. Add `## New Contributors` after the changes with one `- @handle` line per person. The first entry credited to that handle supplies the link, so list their first contribution first.
- Use plain `@handle` for every credit, including repeated names and **New Contributors**. GitHub uses these mentions to show each person’s avatar once under **Contributors**. Leave out manual contributor lists, extra links, package and changelog footers and checksums. Actions checks the package and notes against their own SHA-256 digests internally.

### Sign and push

On the release branch, stage only the release changes. Set `message` to the path of the file you prepared. The `--cleanup=verbatim` option preserves the Markdown headings. Use an authenticated GitHub CLI with read access to the issues for the preview.

```sh
set -eu
branch=$(git branch --show-current)
git remote get-url --push --all origin
test -n "$branch"
test "$branch" != main
git diff --cached --check
git commit -S --cleanup=verbatim -F "$message"
sha=$(git rev-parse HEAD)
git verify-commit --raw "$sha"
node .github/release/notes.mjs --check
```

Read the preview and check the `VALIDSIG` fingerprint against the one pinned in [verify-tag.sh](https://github.com/dogitect/astro-hermit/blob/main/.github/release/verify-tag.sh). Confirm that `origin` has a single push destination for `dogitect/astro-hermit`. Keep the private key on the maintainer’s machine. Push the branch alone and open the pull request against `main`.

```sh
git push --no-follow-tags origin "${sha}:refs/heads/$branch"
```

Check the issue link, assignee and labels. After review and checks pass, obtain approval to fast-forward `main` to the exact signed head of the pull request. In a clean, up-to-date local `main` checkout, set `pr` to the pull request number and `sha` to that approved full commit ID. Run the following checks with Bash, the GitHub CLI and `jq`. Stop if the remote, branch, revision or signature differs from the reviewed one.

```bash
set -euo pipefail
test "$(git branch --show-current)" = main
changes=$(git status --porcelain)
test -z "$changes"
git fetch --no-tags origin main
test "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)"
gh pr view "$pr" --repo dogitect/astro-hermit --json state,isDraft,baseRefName,isCrossRepository,headRefOid |
  jq -e --arg sha "$sha" '.state == "OPEN" and .isDraft == false and .baseRefName == "main" and
    .isCrossRepository == false and .headRefOid == $sha'
git verify-commit --raw "$sha"
git merge --ff-only "$sha"
test "$(git rev-parse HEAD)" = "$sha"
git push --no-follow-tags origin "${sha}:refs/heads/main"
gh pr view "$pr" --repo dogitect/astro-hermit --json state,baseRefName,headRefOid,mergeCommit |
  jq -e --arg sha "$sha" '.state == "MERGED" and .baseRefName == "main" and
    .headRefOid == $sha and .mergeCommit.oid == $sha'
main=$(gh api repos/dogitect/astro-hermit/git/ref/heads/main --jq '.object.sha')
test "$main" = "$sha"
```

Once GitHub confirms the merge, obtain **separate approval** for the exact commit and version to publish to npm and GitHub Packages, create the GitHub Release and deploy to Pages. Set `tag` to the approved version including the `v` prefix. Only then sign one annotated tag from the same `main` checkout. Its message must be exactly one line in the form `Publish <tag> from PR #<number>`.

```sh
set -eu
test "$(git branch --show-current)" = main
test "$(git rev-parse HEAD)" = "$sha"
test "v$(jq -er .version theme/package.json)" = "$tag"
git tag -s "$tag" "$sha" -m "Publish $tag from PR #$pr"
bash .github/release/push-tag.sh "$tag" "$sha"
```

Keep the approved revision at the tip of `main` throughout publication. The script checks the signed tag, commit, merged pull request and remote branch before pushing. It then reads back the tag object and its target. If a check fails, inspect the remote state before taking any further action.

### Check publication

Follow the run for that tag and commit with `gh run view`. The [Alpha.3 run](https://github.com/dogitect/astro-hermit/actions/runs/52461494234) shows the original delivery through both registries, GitHub Releases and Pages.

1. **Check.** Actions verifies the tag and commit signatures, the merged pull request, the remote tag object and its target at the tip of `main`. It checks the issue references, runs the audits, tests, browser checks and builds, then scans the tested archive and notes before publication.
2. **Publish.** [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/) uses OIDC and records provenance. The trust must allow publishing and distribution tags for `dogitect/astro-hermit`, `release.yml` and the `npm-publish` environment. A short-lived GitHub token publishes the same archive to [GitHub Packages](https://github.com/dogitect/astro-hermit/pkgs/npm/astro-hermit). Both downloads must match the tested bytes and both sets of distribution tags must agree. Check npm provenance against the approved revision, including after a retry.
3. **Starter.** Actions creates a handbook from the public tag, verifies the installed version, audits the dependencies and builds the site.
4. **Release.** Actions creates the GitHub Release against the existing tag and reads back the title, body, commit and status. Use `gh release view "$tag"` to check the published notes and credits. GitHub reserves its Latest badge for stable releases. For a pre-release, verify its own registry channel and the expected default installation as described above.
5. **Pages.** Actions builds the tagged documentation, deploys it and compares the public home page with the build. Confirm the deployment revision, open the installation guide and test search on the live site.

If a job fails, inspect the first failure. After a transient failure, retry only the failed jobs on the original tag. A registry may already contain the package. The workflow reuses an identical archive and stops on different bytes, a newer version or conflicting unrelated tags. Never move a published tag or overwrite a package. A change to the signed revision needs a new version.

## Send a focused pull request

Search open and closed issues with `gh issue list --state all --search "your terms"` before starting work. Reuse the matching issue or open one that describes the goal, how to reproduce the behaviour and what would count as a fix.

[Check pull request](https://github.com/dogitect/astro-hermit/blob/main/.github/workflows/pull-request.yml) runs on pull requests to `main` with read-only repository access. It checks the frozen installation, formatting, types, offline release guards and static build, then tests the reader in Chrome, the packed starter and the upgrade and rollback paths. It cannot publish a package or deploy the site.

Every change to `main` goes through a reviewed pull request. Work on a branch, keep the diff focused and check for personal paths, credentials and generated output. Sign each commit locally and end its subject with `(#N)`, where `N` is the issue number. For example, use `docs: clarify the preview command (#N)`.

In the [pull request](https://github.com/dogitect/astro-hermit/pulls) description, use `Refs #N` with the same issue number. Describe the original behaviour, the change and the exact steps another person can use to verify it. Include the results and name checks you could not run so reviewers know what still needs attention.
