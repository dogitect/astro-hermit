---
title: Data tables
description: Align Markdown columns, inspect wide data and add a sortable table from a local CSV file.
icon: table
---

Use a table when readers need to compare values across the same set of fields. Keep the column names specific and state the unit in the heading.

## Align the columns

The second row sets the alignment. A colon on the left aligns text to the start, one on the right aligns numbers to the end and a pair centres the column. Escape a literal pipe with a backslash.

```markdown title="Markdown"
| Guide                | Stage  | Pages |
| :------------------- | :----: | ----: |
| Installation         | Ready  |     3 |
| Roles \| permissions | Draft  |    12 |
| Troubleshooting      | Review |     7 |
```

| Guide                | Stage  | Pages |
| :------------------- | :----: | ----: |
| Installation         | Ready  |     3 |
| Roles \| permissions | Draft  |    12 |
| Troubleshooting      | Review |     7 |

## Sort a comparison

Wrap a table in `:::table` with `sort`. Activate a column heading once to sort in ascending order, again for descending order and a third time to restore the written order. Use `Tab` and `Enter` for keyboard access. Numeric cells sort as numbers. Text uses British English collation with numeric ordering.

```markdown title="Markdown"
:::table[Review queue]{sort}

| Guide      | Open comments | Reviewer |
| ---------- | ------------: | -------- |
| Search     |            10 | Alex     |
| Images     |             2 | Sam      |
| Navigation |             4 | Jo       |

:::
```

:::table[Review queue]{sort}

| Guide      | Open comments | Reviewer |
| ---------- | ------------: | -------- |
| Search     |            10 | Alex     |
| Images     |             2 | Sam      |
| Navigation |             4 | Jo       |

:::

Keep a heading free of links and other controls if you want it to act as a sort button. Without scripting the first row remains a normal header.

## Import a CSV file

Place a UTF-8 file at `public/examples/checks.csv`. The first row supplies the column headings. The remaining rows must have the same number of fields. For commas within a field, enclose the field in double quotes.

```csv title="public/examples/checks.csv"
Page,Links,Status
Installation,12,Ready
Configuration,8,In review
Deployment,21,Ready
```

```markdown title="Markdown"
::table[Pre-publication checks]{src="/examples/checks.csv" sort}
```

::table[Pre-publication checks]{src="/examples/checks.csv" sort}

[Download the example CSV](/examples/checks.csv). The reader treats its cells as text. Files must stay in `public/examples/` and fit within 64 KiB, 30 columns and 500 data rows. Rebuild after changing the CSV. A malformed file displays an explanation in place of the table.

## Read a wide table

The frame below scrolls sideways. Focus the frame and use the arrow keys, or swipe across it on a phone. If readers routinely need to scroll to compare two fields, move those columns closer together.

```markdown title="Markdown"
| Page        | Editor | Reviewer | Links | Images | Headings | Examples | State |
| ----------- | ------ | -------- | ----: | -----: | -------: | -------: | ----- |
| Quick start | Jo     | Alex     |     6 |      1 |        3 |        2 | Ready |
| Reference   | Noor   | Sam      |    15 |      4 |        9 |        8 | Draft |
```

| Page        | Editor | Reviewer | Links | Images | Headings | Examples | State |
| ----------- | ------ | -------- | ----: | -----: | -------: | -------: | ----- |
| Quick start | Jo     | Alex     |     6 |      1 |        3 |        2 | Ready |
| Reference   | Noor   | Sam      |    15 |      4 |        9 |        8 | Draft |
