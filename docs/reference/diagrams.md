---
title: Diagrams
description: Draw flows, messages, data models and timelines with Mermaid in a Markdown fence.
icon: workflow
---

Write a `mermaid` fence and give it a short title. Astro builds two static images, one for each colour scheme. Readers can open **View source** to copy the diagram text. They never need to download Mermaid or send the diagram to a rendering service.

## Flowchart

A decision sends a page back for revision or forwards to review. Start with the action on the left of each arrow. A top-to-bottom layout, `TD`, works well in a narrow column. Use `LR` for a short horizontal path. Wide diagrams scroll inside their frame. Focus the frame and use the arrow keys, or swipe across the picture.

````markdown title="Markdown"
```mermaid title="Choose what to check"
flowchart TD
  A[Edit a guide] --> B{Build passes?}
  B -->|Yes| C[Request a review]
  B -->|No| D[Correct the example]
  D --> A
```
````

```mermaid title="Choose what to check"
flowchart TD
  A[Edit a guide] --> B{Build passes?}
  B -->|Yes| C[Request a review]
  B -->|No| D[Correct the example]
  D --> A
```

## Sequence diagram

The reader requests an article. The static host sends the HTML before the reader asks for the search index.

```mermaid title="Open a guide"
sequenceDiagram
  participant R as Reader
  participant H as Static host
  R->>H: Request a guide
  H-->>R: Return HTML
  R->>H: Open search
  H-->>R: Return the index
```

## State diagram

A draft moves into review. A reviewer can return it for changes or approve it.

```mermaid title="Review stages"
stateDiagram-v2
  [*] --> Draft
  Draft --> Review
  Review --> Draft : Revise
  Review --> Approved
  Approved --> [*]
```

## Class diagram

One guide groups several sections. Each section has a heading and an anchor.

```mermaid title="A guide and its sections"
classDiagram
  class Guide {
    +String title
    +render()
  }
  class Section {
    +String heading
    +String anchor
  }
  Guide "1" *-- "1..*" Section : contains
```

## Entity relationship diagram

Each article has one author. An author can write several articles or have none yet.

```mermaid title="Authors and articles"
erDiagram
  AUTHOR ||--o{ ARTICLE : writes
  AUTHOR {
    int id PK
    string name
  }
  ARTICLE {
    int id PK
    int author_id FK
    string title
  }
```

## Other diagram types

The remaining examples use Mermaid’s own layouts. A timeline or a journey can be wider than the article. Focus its frame and scroll horizontally, or swipe inside the diagram.

### Pie chart

Six guides are ready and two are under review.

```mermaid title="Pages by status"
pie
  "Ready" : 6
  "In review" : 2
```

### Gantt chart

The review starts after two days of drafting.

```mermaid title="Publishing plan"
gantt
  dateFormat YYYY-MM-DD
  axisFormat %d %b
  section Guides
  Draft  :a, 2026-06-01, 2d
  Review :b, after a, 1d
```

### User journey

Finding a page is easier for this example reader than previewing a change.

```mermaid title="A first edit"
journey
  section First edit
    Find the guide: 5: Reader
    Edit a sentence: 4: Reader
    Preview the change: 3: Reader
```

### Git graph

A short-lived branch brings an edit back to the main line.

```mermaid title="Review a change"
gitGraph
  commit id: "Start"
  branch review
  checkout review
  commit id: "Edit"
  checkout main
  merge review
```

### Requirement diagram

A simple test verifies that the home page opens.

```mermaid title="Check the home page"
requirementDiagram
  requirement home {
    id: 1
    text: The home page opens
    risk: low
    verifymethod: test
  }
  element smoke {
    type: "test"
  }
  smoke - verifies -> home
```

## Explain the result

Give the key conclusion in a sentence beside each diagram. The fence title becomes the caption and alternative text. Without a title, Hermit uses `accTitle:` from the source when present. Pick a meaningful title even if the chart looks self-explanatory.

Use [Mermaid’s syntax reference](https://mermaid.js.org/intro/syntax-reference.html) for the underlying grammar. The illustrations above use the built-in neutral and dark palettes. The article controls follow your [site accent](/setup/configuration/#themeaccent).

## Recover from an error

If a shape is missing a closing bracket, the build leaves the source readable and shows an explanation in place of the picture. The following deliberately incomplete example lets you check the fallback. Close the label with `]` to repair it.

```mermaid title="Incomplete label"
flowchart LR
  A --> B[Review
```

Keep diagrams static. Click handlers, link directives, remote resources and configuration overrides are unsupported. Use an ordinary Markdown link alongside the picture. Split large diagrams into smaller ones before reaching 20,000 characters, 500 nodes or 500 edges.
