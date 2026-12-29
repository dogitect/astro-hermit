---
title: Code blocks
description: Highlight code in both colour schemes, copy a range, annotate a line or include a local source file.
icon: file-code
---

Choose the language after the opening backticks. Add the name of the file if the reader will edit it. Keep the smallest complete example in view and move explanations outside the code.

## Name the language and file

Astro uses Shiki with GitHub Light and GitHub Dark. Switch the reader’s appearance to compare keywords, strings, numbers and comments. Hermit keeps the toolbar, spacing and focus treatment consistent with the rest of the article.

````markdown title="Markdown"
```ts title="heading.ts"
export function heading(text: string, depth = 2) {
  // Keep the title on one line.
  return '#'.repeat(depth) + ' ' + text.trim();
}
```
````

```ts title="heading.ts"
export function heading(text: string, depth = 2) {
  // Keep the title on one line.
  return '#'.repeat(depth) + ' ' + text.trim();
}
```

Use `sh` for a command and `text` for literal output. The language label is a useful check before copying. If the language is unknown, the source remains readable as plain text.

````markdown title="Markdown"
```sh
bun run build
```

```text title="Expected file"
dist/index.html
```
````

```sh
bun run build
```

```text title="Expected file"
dist/index.html
```

## Copy or select lines

Copying is on by default. Add `no-copy` to hide the control for an illustrative fragment. The explicit `copy` option leaves it on. Copy needs browser clipboard access on a secure origin or localhost. When a browser refuses it, select the code manually.

````markdown title="Markdown"
```text title="Illustrative output" no-copy
A preview is ready on your local port.
```
````

```text title="Illustrative output" no-copy
A preview is ready on your local port.
```

Use `select` for a range. Choose **Select lines**, then the first and last line numbers. Choose **Copy** to copy the range, or share the address in your browser to highlight the same lines for someone else. Use **Clear selection** or `Esc` inside the block to reset it. With selection off, each line number links to that line. Use `no-select` to suppress the range control.

````markdown title="Markdown"
```yaml title="_config.yaml" linenums="1" select copy
site_name: Review notes
theme:
  accent: evergreen
search: true
```
````

```yaml title="_config.yaml" linenums="1" select copy
site_name: Review notes
theme:
  accent: evergreen
search: true
```

## Point to a change

`linenums` sets the first visible number. `hl_lines` counts from the first row of the example, starting at 1, even when the displayed numbers start elsewhere. Use spaces or commas for separate rows and a hyphen for an inclusive range. `mark` highlights a literal fragment without changing the copied text.

````markdown title="Markdown"
```js title="paths.js" linenums="17" hl_lines="2 4-5" mark="base"
export function address(path) {
  const base = '/handbook/';
  const route = path.replace(/^\/+/, '');
  const result = base + route;
  return result;
}
```
````

```js title="paths.js" linenums="17" hl_lines="2 4-5" mark="base"
export function address(path) {
  const base = '/handbook/';
  const route = path.replace(/^\/+/, '');
  const result = base + route;
  return result;
}
```

Try the number beside the return statement. Its fragment includes the position of this fence in the article. Check saved links after inserting earlier examples.

## Annotate code

Add `annotate` to opt in. A matched `(1)` becomes a marker and leaves the comment prefix in place. `(2)!` removes a nearby `//`, `#`, `--` or paired `/* */` comment as well. The marker itself never appears in copied code. Use [annotation definitions](/reference/annotations/) to explain each choice.

````markdown title="Markdown"
```js title="review.js" annotate
const guide = 'review'; // (1)
const path = '/' + guide + '/'; // (2)!
```

:::annotation{#1}
Keep the identifier stable when you edit the title.

:::

:::annotation{#2 wide}
The final slash lets you link to a directory.

For a project site, the public path also includes the configured base.

:::
````

```js title="review.js" annotate
const guide = 'review'; // (1)
const path = '/' + guide + '/'; // (2)!
```

:::annotation{#1}
Keep the identifier stable when you edit the title.

:::

:::annotation{#2 wide}
The final slash lets you link to a directory.

For a project site, the public path also includes the configured base.

:::

### Use a marker outside a comment

Hermit looks for explicit matching IDs in a fence marked `annotate`. This also works in languages without comments. Choose an ID that cannot be confused with a function argument. No syntax-theme selector is needed.

````markdown title="Markdown"
```json annotate
{ "state": "ready(3)" }
```

:::annotation{#3}
The copied value is exactly `ready`.

:::
````

```json annotate
{ "state": "ready(3)" }
```

:::annotation{#3}
The copied value is exactly `ready`.

:::

## Highlight a short expression

Start an inline code span with `#!` and the language. Leave a space before the expression. Plain backticks are enough for a file name.

```markdown title="Markdown"
The call `#!js Math.max(1, count)` always returns at least one for a finite number.
```

The call `#!js Math.max(1, count)` always returns at least one for a finite number.

## Include a source file

Put a short example in `public/examples/` and leave the fence empty. The build reads the file. A non-empty fence always keeps its own text. Here the [original file](/examples/slug.js) is available beside the rendered example.

````markdown title="Markdown"
```js title="slug.js" file="/examples/slug.js"

```
````

```js title="slug.js" file="/examples/slug.js"

```

Files must be regular text files no larger than 64 KiB under that public directory. Use letters, digits, hyphens and underscores for names. Supported endings include `.js`, `.ts`, `.mjs`, `.cjs`, `.mts`, `.cts`, `.html`, `.css`, `.json`, `.csv`, `.yaml`, `.yml`, `.md`, `.txt`, `.sh` and `.py`. Rebuild after changing the file. An inaccessible example displays a message. Private paths and network imports are excluded.

## Keep long lines intact

Code scrolls inside its frame. Focus the code area and use the arrow keys to inspect a long line. The article keeps its normal width.

````markdown title="Markdown"
```text title="One uninterrupted address"
https://docs.example.org/handbook/guides/review/check-the-build/?section=publishing&view=full#verify-a-link-to-an-article
```
````

```text title="One uninterrupted address"
https://docs.example.org/handbook/guides/review/check-the-build/?section=publishing&view=full#verify-a-link-to-an-article
```

The two syntax palettes are part of the theme. The [accent setting](/setup/configuration/#themeaccent) controls selections and links independently. This keeps the code legible when the site colour changes.
