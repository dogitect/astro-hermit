---
title: Math
description: Write inline expressions and displayed equations with LaTeX notation and semantic MathML.
icon: sigma
---

Use a short expression in a sentence and give a longer calculation a line of its own. Define the symbols in words so readers can follow the argument without relying on the typesetting.

## Write an inline expression

Put a single dollar sign on each side of the expression. In this example the number of pages grows in proportion to the number of chapters.

```markdown title="Markdown"
With $n$ chapters and $p$ pages per chapter, the book has $n \times p$ pages.
```

With $n$ chapters and $p$ pages per chapter, the book has $n \times p$ pages.

## Display an equation

Place double dollar signs on separate lines. Here $x_i$ is the number of minutes spent reviewing page $i$. The mean is the total review time divided by the number of pages.

```markdown title="Markdown"
$$
\bar{x} = \frac{1}{n} \sum_{i=1}^{n} x_i
$$
```

$$
\bar{x} = \frac{1}{n} \sum_{i=1}^{n} x_i
$$

You can align several steps in the same expression. A wide equation scrolls inside the article.

```markdown title="Markdown"
$$
\begin{aligned}
T &= 8 + 10 + 12 \\
  &= 30 \text{ minutes}
\end{aligned}
$$
```

$$
\begin{aligned}
T &= 8 + 10 + 12 \\
  &= 30 \text{ minutes}
\end{aligned}
$$

## Check the output

Hermit uses [KaTeX](https://katex.org/docs/supported) at build time to prepare native MathML. The browser supplies the mathematical fonts and exposes the structure to compatible assistive technology. No client-side maths engine or external font service is required. Check your examples with the readers’ browsers and assistive tools.

KaTeX supports a subset of LaTeX. Use backticks for literal commands. Malformed input keeps its source with a short explanation. The incomplete fraction below deliberately demonstrates that behaviour.

```markdown title="Markdown"
Check the denominator in $\frac{2}{$ before sharing the example.
```

Check the denominator in $\frac{2}{$ before sharing the example.

Use an ordinary Markdown link outside the equation. Commands that embed external content or trusted HTML are disabled. Split very long expressions into smaller steps if they exceed the size or expansion limits.
