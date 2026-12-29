---
title: Report a bug
description: Reduce a problem to a reproducible example and share it safely through GitHub Issues.
---

A useful bug report lets another person start at the same page, take the same actions and recognise the failure. [Search GitHub Issues](https://github.com/dogitect/astro-hermit/issues) for the exact message or a distinctive part of the behaviour first.

## Reduce the example

If you can reproduce the problem in the example site, start there. Otherwise, work on a local copy and remove unrelated content until only the smallest failing example remains. Keep the setting that changes the result.

For a broken image, for instance, include the image path in Markdown, its location under `public/` and the site’s base path. An image that loads at `/` but fails under `/handbook/` gives a maintainer a useful comparison.

## Collect the environment

Record the installed Hermit version from `bun.lock` (or the release tag for a source checkout), the operating system and the versions printed by these commands in the project root.

```sh title="Terminal"
node --version
bun --version
bun run astro --version
```

For a layout or keyboard problem, include the browser version, viewport dimensions and colour preference. Say whether you saw the problem in development, in a local production preview or on a published site.

## Write the report

Choose a specific title such as **The second heading link opens the first section on a narrow screen**. Copy this structure into the issue and fill in only the parts that help reproduce the problem.

```markdown
## Starting point

Which page, configuration and environment did you use?

## Steps

1. Open the page at the exact path.
2. Describe the action that triggers the problem.

## Expected result

What should the reader see or be able to do?

## Actual result

What happened instead? Include the first relevant error.

## Smallest example

Paste the relevant Markdown and configuration, with private details removed.
```

> [!WARNING] Public report
> Remove tokens, account details, private URLs and confidential text from examples, logs and screenshots before posting.

## Share the result

[Open a bug report](https://github.com/dogitect/astro-hermit/issues/new) or add new evidence to a matching issue. If a fix is proposed, repeat your original steps with that revision and post the result in the same thread.
