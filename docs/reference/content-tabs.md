---
title: Content tabs
description: Group alternative examples inside an article, link to a panel and synchronise matching choices.
icon: panels-top-left
---

Use tabs for alternatives that answer the same question. Put steps the reader must follow in sequence in an ordinary list. These tabs belong to the article.

## Group code examples

Start the set with `:::tabs`. Give each panel a `::tab` label and finish the group with `:::`. Leave a blank line around fenced examples. Choose a tab with the pointer or use the left and right arrow keys, `Home` and `End`.

````markdown title="Markdown"
:::tabs{#greeting sync=language}
::tab[JavaScript]

```js
const greet = (name) => 'Hello, ' + name;
```

::tab[Python]

```py
def greet(name):
    return f"Hello, {name}"
```

:::
````

:::tabs{#greeting sync=language}
::tab[JavaScript]

```js
const greet = (name) => 'Hello, ' + name;
```

::tab[Python]

```py
def greet(name):
    return f"Hello, {name}"
```

:::

## Link a choice

Both examples on this page use `sync=language`. Choose **Python** above and check the active panel here. Named groups remember a matching label in the same browser tab, including on another page in the same site. A group without that label keeps its own choice. Omit `sync` for independent examples.

````markdown title="Markdown"
:::tabs{#call sync=language}
::tab[JavaScript]

```js
console.log(greet('Sam'));
```

::tab[Python]

```py
print(greet("Sam"))
```

:::
````

:::tabs{#call sync=language}
::tab[JavaScript]

```js
console.log(greet('Sam'));
```

::tab[Python]

```py
print(greet("Sam"))
```

:::

Use a short unique ID for the group. Hermit joins `tabs-`, the ID and the lower-case label, using hyphens for spaces. Open [the Python call](#tabs-call-python) to activate it directly. Copy the tab’s link to share it. A linked choice takes precedence over a saved preference.

## Include other Markdown

A tab can hold a paragraph, list, table, image or callout. Use a longer outer fence for nesting. This group contains a second, independent set inside the first panel.

```markdown title="Markdown"
::::tabs{#review}
::tab[Before sharing]

1. Open the preview.
2. Choose a check.

:::tabs{#check}
::tab[Links]
Follow a link to a nested article. :note[Try a saved address.]

::tab[Search]

> [!TIP]
> Search for a heading rather than the site name.

:::

::tab[After sharing]

| Task                   | Result                    |
| ---------------------- | ------------------------- |
| Open a deep link       | The article appears       |
| Request a missing page | A route home is available |

::::
```

::::tabs{#review}
::tab[Before sharing]

1. Open the preview.
2. Choose a check.

:::tabs{#check}
::tab[Links]
Follow a link to a nested article. :note[Try a saved address.]

::tab[Search]

> [!TIP]
> Search for a heading rather than the site name.

:::

::tab[After sharing]

| Task                   | Result                    |
| ---------------------- | ------------------------- |
| Open a deep link       | The article appears       |
| Request a missing page | A route home is available |

::::

Keep the labels short and distinct. Without JavaScript, each panel stays visible below its label. Groups without panels leave their content in the article.
