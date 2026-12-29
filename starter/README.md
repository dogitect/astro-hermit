# Team handbook

Run `bun run dev` and open the address Astro prints. Edit `docs/index.md` to change the first page.

- Add Markdown files with a frontmatter title under `docs/`.
- Set the site name, colours and navigation in `_config.yaml`.
- Put shared images and downloads in `public/`. Everything in this folder is published.

Use `bun run check`, then `bun run build` and `bun run preview`. Check a nested URL before publishing the contents of `dist/`.

Keep `package.json` and `bun.lock` together in version control. To restore a checkout, run `bun install --frozen-lockfile`. Review the [release notes](https://github.com/dogitect/astro-hermit/releases) and test upgrades in a separate branch.
