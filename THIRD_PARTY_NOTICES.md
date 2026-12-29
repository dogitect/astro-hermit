# Third-party notices

Hermit uses interface icons from [Lucide](https://lucide.dev/license), including icons derived from Feather. Their ISC and MIT notices are in [theme/icons/LICENSE](theme/icons/LICENSE).

The additional article masks in this version use the outline geometry from [Lucide React 1.94.0](https://www.npmjs.com/package/lucide-react/v/1.94.0). We removed React keys and aliases, set a stroke width of 1.8 and saved only the selected SVG shapes. The `smile` mask uses the `face-slightly-smiling` alias. The installed Lucide notice matches the one in `theme/icons/LICENSE`.

The GitHub mark comes from [Simple Icons](https://github.com/simple-icons/simple-icons). GitHub owns its trademarks. The mark identifies a linked GitHub repository and is subject to the [GitHub brand guidelines](https://brand.github.com/foundations/logo).

[Inter](https://rsms.me/inter/) and [IBM Plex Mono](https://github.com/IBM/plex) are served locally using Fontsource. Both families are licensed under the SIL Open Font License 1.1. See the LICENSE files in the installed font packages.

When distributing the generated site, keep the accompanying `third-party-notices.txt`. Its contents include the applicable font and icon notices. Your documentation, logos, images and other site assets retain their own licences.

## Article rendering and examples

- Astro and the unified ecosystem process Markdown. The theme uses `@astrojs/markdown-remark`, `remark-directive`, `remark-definition-list`, `remark-gemoji`, `remark-math`, `mdast-util-find-and-replace`, `hast-util-from-html`, `hast-util-to-text` and `unist-util-visit` under MIT terms. Emoji short names resolve to Unicode with [gemoji](https://github.com/wooorm/gemoji). The operating system supplies the artwork.
- [Shiki](https://shiki.style/) and its GitHub Light and Dark themes provide syntax highlighting under MIT terms. Hermit adjusts contrast for small tokens on highlighted lines.
- [Mermaid](https://github.com/mermaid-js/mermaid) generates static illustrations and [KaTeX](https://katex.org/) generates MathML. Both are MIT-licensed. The site includes their licence texts and Mermaid’s additional notices. The source examples and the publishing and path illustrations in this project are original.
- [YAML](https://eemeli.org/yaml/) uses the ISC licence. Zod and CSV Parse use MIT licences. These packages run during development and the build.
- [Material for MkDocs](https://squidfunk.github.io/mkdocs-material/), [Nextra](https://nextra.site/), [Google Cloud documentation](https://docs.cloud.google.com/architecture/choose-agentic-ai-architecture-components) and [Google’s writing guidance](https://developers.google.com/tech-writing/) informed the product and the writing. Their documentation, brands and source code remain subject to their own terms. No theme code, article text, brand artwork or Google code examples were imported from those references.

## Interface components and runtime

The appearance menu adapts the [Base UI dropdown menu](https://ui.shadcn.com/docs/components/base/dropdown-menu) from shadcn/ui. The following MIT notice also applies to the listed runtime libraries.

MIT License

- Astro and @astrojs/react — Copyright (c) 2021 Fred K. Schott
- Tailwind CSS — Copyright (c) Tailwind Labs, Inc.
- shadcn/ui — Copyright (c) 2023 shadcn
- Base UI React and utilities — Copyright (c) 2019 Material-UI SAS
- Floating UI — Copyright (c) 2021-present Floating UI contributors
- React, React DOM, Scheduler and use-sync-external-store — Copyright (c) Meta Platforms, Inc. and affiliates.
- Babel runtime — Copyright (c) 2014-present Sebastian McKenzie and other contributors
- Reselect — Copyright (c) 2015-2018 Reselect Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
