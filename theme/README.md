# Astro Hermit

A reading-first documentation theme for Astro. This package supplies the reader, Markdown processing, local search, static routes and the schema for the `docs` collection.

Start with the [installation guide](https://github.com/dogitect/astro-hermit/blob/main/docs/setup/installation.md) for the release you are using. A new site needs the matching Astro starter. The integration alone cannot choose how to merge routes or collections into an existing site.

- `@dogitect/astro-hermit` exports the default Astro integration, `readSite(url)` and the `HermitOptions` type.
- `@dogitect/astro-hermit/content` exports `docsSchema` for Astro’s content collection.

Keep your Markdown, public assets, settings and lockfile in your own project. Review [release notes](https://github.com/dogitect/astro-hermit/releases) before upgrading.

[MIT licence](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)
