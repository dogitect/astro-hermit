---
title: Writing documentation
description: Turn a reader’s question into a concise, testable guide with a clear outcome.
---

A reader arrives with a question and a limited amount of time. Give them a way to recognise the right page, do the work and tell whether it succeeded.

## Name the reader and the outcome

Write down who is reading and what they already know. A colleague who has never used the project needs to know where to run a command. Someone looking up a parameter needs its accepted values and default. If the two tasks need different starting points, give them separate pages and link them.

Finish the sentence “After reading this page, you can …”. Use the answer to choose a specific title, such as **Preview a guide locally**. Put prerequisites before the first action.

## Make the sentence do useful work

Use a direct verb and name the thing it acts on. Notice what a reviewer has to guess in the first draft.

```markdown title="Before"
Once the necessary modifications have been made, it is recommended
that verification of the relevant output is performed.
```

Once the necessary modifications have been made, it is recommended
that verification of the relevant output is performed.

The revision names the file, the place to look and the expected result.

```markdown title="After"
After you edit `docs/index.md`, open the local preview.
Check that the new heading appears in **On this page**.
```

After you edit `docs/index.md`, open the local preview.
Check that the new heading appears in **On this page**.

## Let the headings tell the story

Read the outline without the body. A procedure might move from **Check the requirements** to **Build the site** and **Verify the result**. A reference usually works better with the names of the fields. Use one page title, level-two sections and level-three subsections. Keep the levels in order.

Choose one term for each idea. If the interface calls something **Search documentation**, use that name when telling someone where to click. Explain unfamiliar abbreviations the first time they appear.

## Write a procedure someone can test

Use a numbered list for dependent actions. Put one main action in each step. Give the reader a checkpoint before an expensive or irreversible action. Say how to recover when the check fails.

```markdown title="Markdown"
1. Open the project folder in a terminal.
2. Run `bun run build`. Look for `dist/index.html`.
3. Run `bun run preview`. Open the address Astro prints.

If the build stops, correct the first reported file and build again.

[Check the published path](/setup/deployment/#configure-the-base-path)
```

1. Open the project folder in a terminal.
2. Run `bun run build`. Look for `dist/index.html`.
3. Run `bun run preview`. Open the address Astro prints.

If the build stops, correct the first reported file and build again.

[Check the published path](/setup/deployment/#configure-the-base-path)

## Make examples safe to copy

Use a small example that works from the stated starting point. Name the file or the working directory. Keep prompts and expected output outside the command block. Identify values the reader must replace. Test with a fresh directory and ordinary permissions.

Choose link text that names the destination. **Check the base path** is easier to find in a list of links than **click here**. Repeat an essential warning in words even if an icon or colour draws attention to it.

## Check access and understanding

Describe what an illustration teaches in its alternative text. Put important numbers in a table or sentence as well as a chart. Try the page with a keyboard, enlarged text and a narrow window. Make sure essential instructions remain visible without hovering.

Ask a colleague to follow the page without coaching. Note the first pause, revise that passage and repeat the test. Before publishing, read the headings aloud, verify links and run every copied command.

## Further reading

The [Google technical writing courses](https://developers.google.com/tech-writing/) offer practice in writing for a specific audience. The [Google developer documentation style guide](https://developers.google.com/style) is useful when deciding how to present procedures, links and examples. Keep the spelling and terminology consistent with your own project.
