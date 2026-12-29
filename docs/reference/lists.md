---
title: Lists
description: Choose a sequence, a set of alternatives, a definition or a task checklist.
icon: list
---

Use a list when each item has the same relationship to the introduction. Start related items with the same kind of word. If two items hide several decisions, give them a section each.

## Group alternatives

A hyphen starts a bullet. Indent a child to align its marker with the first character of the parent’s text. Blank lines allow longer items to contain several paragraphs.

```markdown title="Markdown"
- A **guide** helps someone complete a task.
  - Start with the outcome.
  - Give a way to check it.
- A **reference** answers a precise question.
  - State the type and default.
  - Show a valid value.
```

- A **guide** helps someone complete a task.
  - Start with the outcome.
  - Give a way to check it.
- A **reference** answers a precise question.
  - State the type and default.
  - Show a valid value.

## Set out a sequence

Use numbers when order matters. Start at a different number to continue a procedure after a separate explanation. Indent a nested block to align with the parent text.

````markdown title="Markdown"
3. Open the guide.
4. Check the preview.

   Run the command from the project root.

   ```sh
   bun run preview
   ```

   - Inspect the first heading.
   - Follow a link.

5. Record the result.
````

3. Open the guide.
4. Check the preview.

   Run the command from the project root.

   ```sh
   bun run preview
   ```

   - Inspect the first heading.
   - Follow a link.

5. Record the result.

## Define a term

Put the term on its own line and begin the definition with a colon and a space. Indent another paragraph by four spaces. Use a second definition for a distinct meaning.

```markdown title="Markdown"
Origin
: The scheme, host and optional port of a web address.

    For example, `https://docs.example.org` is an origin.

Base path
: The part of the address before the route to an article.
: In an Astro project site this is often the repository name between slashes.
```

Origin
: The scheme, host and optional port of a web address.

    For example, `https://docs.example.org` is an origin.

Base path
: The part of the address before the route to an article.
: In an Astro project site this is often the repository name between slashes.

## Record progress

Write `[x]` for a completed task and `[ ]` for an open one. Checkboxes reflect the source at build time and cannot be changed by a reader. Use a named checklist so the state makes sense out of context.

```markdown title="Markdown"
- [x] Build the handbook.
- [ ] Review the published paths.
  - [x] Open the home page.
  - [ ] Refresh a nested article.
```

- [x] Build the handbook.
- [ ] Review the published paths.
  - [x] Open the home page.
  - [ ] Refresh a nested article.

If text that belongs to an item appears below the whole list, check the indentation in the source. For values that readers need to compare across several columns, use a [data table](/reference/data-tables/).
