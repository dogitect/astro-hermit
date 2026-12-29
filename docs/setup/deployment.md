---
title: Deployment
description: Publish a static Astro site on GitHub Pages at the domain root, under a project path or on your own domain.
updated: '2026-12-29'
---

Publish a static site from your existing repository with **GitHub Pages**. You need permission to change the Pages settings. Commit your articles, public assets, settings, Astro files, `package.json` and `bun.lock`. The build installs the locked theme package. Readers only need the generated site.

## Configure the base path

For a project repository called `handbook` owned by `example`, the usual address is `https://example.github.io/handbook/`. Edit these two fields in your existing configuration. Replace the account and repository names with your own.

```yaml title="_config.yaml"
site_url: https://example.github.io
base: /handbook/
```

### Root site

A user or organisation site lives in a repository named `example.github.io` and opens at the domain root. Use the account name in the origin and leave the path at `/`.

```yaml title="_config.yaml"
site_url: https://example.github.io
base: /
```

### Custom domain

For a domain assigned directly to this repository, such as `docs.example.org`, use that origin and a root path. A project that inherits an account’s custom domain may still be served under `/handbook/`. Check the address in **Settings → Pages** and match the path you see.

```yaml title="_config.yaml"
site_url: https://docs.example.org
base: /
```

## Build the site

Run these commands from the project root. The scripts run Astro’s native build and preview commands.

```sh
bun install --frozen-lockfile
bun run check
bun run build
bun run preview
```

Open the address that Astro prints, including the project path if you set one. Check a nested article, a search result and a local image. The upload directory is `dist/` in all three cases. Pages mounts it at the published address, so the home file stays at `dist/index.html`.

## Create a workflow

The starter leaves deployment to you. Hermit’s [Pages workflow](https://github.com/dogitect/astro-hermit/blob/main/.github/workflows/pages.yml) deploys this documentation site after a release. A separate manual deployment from `main` requires explicit approval and `confirm` set to `true`. The example below uses your site’s `_config.yaml` and publishes on pushes to `main` or a manual run.

Check that you can publish the articles and everything in `public/`. In your repository, open **Settings → Pages**. Under **Build and deployment**, select **GitHub Actions** as the source. Add the workflow below to `.github/workflows/deploy.yml`. Replace `main` if your publishing branch has another name.

```yaml title=".github/workflows/deploy.yml"
name: Publish documentation

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    env:
      ASTRO_TELEMETRY_DISABLED: 1
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
          persist-credentials: false
      - uses: withastro/action@v6
        with:
          node-version: 24
          package-manager: bun@1.5.0

  deploy:
    needs: build
    runs-on: ubuntu-latest
    permissions:
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v5
```

### Upload the artefact

[Astro’s official action](https://github.com/withastro/action) installs dependencies, runs the project’s build script and uploads `dist/`. Its `path` input refers to the project directory. Leave it unset when `package.json` is at the repository root. A full checkout lets Hermit find accurate article dates.

### Deploy the site

Only the deploy job can write to Pages and request an identity token. Restrict the `github-pages` environment to your publishing branch. When you are ready to publish, push the site and workflow to that branch. Open **Actions** and wait for both jobs to finish. Use the URL shown in the deployment result.

## Connect a custom domain

Skip this section if you use the default GitHub address. For a subdomain such as `docs.example.org`, use the following order.

1. [Verify ownership](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages) in the user or organisation account. Add the requested DNS TXT record and keep it after verification.
2. In the repository’s **Settings → Pages**, enter `docs.example.org` under **Custom domain** and save it.
3. At the DNS provider, add a CNAME record for `docs` pointing to `example.github.io`. Replace `example` with the account name. Omit the scheme, repository name and trailing slash.
4. Wait for GitHub’s DNS check and certificate issuance. Select **Enforce HTTPS** when available. Check the final HTTPS address and rebuild if you changed `site_url` or `base`.

For an apex domain such as `example.org`, use an ALIAS or ANAME where supported, or the current address records in [GitHub’s domain guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). Avoid wildcard records. A DNS CNAME is separate from a file named `CNAME`. GitHub ignores that file with the custom Actions workflow used here.

## Verify the deployment

1. Open the home page and refresh a deep link in a separate tab.
2. Open a search result and check that its image and style sheets use the correct path.
3. Visit a missing article. Follow **Back to documentation** from the 404 page.
4. Check the canonical URL in the HTML and confirm the certificate is valid.

Keep the last working revision and its lockfile. If a release breaks the site, revert the problematic change through your usual review process and run the workflow again. A DNS change may also require restoring the previous domain settings.

## Troubleshooting

| Symptom                   | What to check                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------ |
| The home page returns 404 | Confirm Pages uses Actions and `index.html` is at the root of the uploaded artefact. |
| Styles or search fail     | Compare the failed URL with `base`. Avoid repeating the repository name.             |
| No update date appears    | Fetch the complete history or set an accurate `updated` date.                        |
| The deploy job waits      | Check the build result and any required environment approval.                        |

See [Astro’s GitHub Pages guide](https://docs.astro.build/en/guides/deploy/github/) and [GitHub’s custom workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) for the platform requirements. Keep credentials out of public content and configuration.
