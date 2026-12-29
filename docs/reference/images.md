---
title: Images
description: Keep images local, choose useful alternatives and control size, captions, alignment and enlargement.
icon: image
---

Describe the information someone needs from the picture. Keep a command or a setting in text so it can be copied. Use an empty alternative only for an image that adds no information.

## Include a shared file

Put reusable images in `public/images/`. Write the URL from the site root. A title on an image in its own paragraph becomes a caption. Use the description inside the brackets for the alternative text.

```markdown title="Markdown"
![Astro turns Markdown into static HTML.](/images/publishing.svg 'From a source file to a page')
```

![Astro turns Markdown into static HTML.](/images/publishing.svg 'From a source file to a page')

Hermit adds the deployment prefix. Public images keep their original bytes. Optimise them before publication and check that you have permission to share them.

## Use a nearby file

A relative source is resolved from the current Markdown file. Place `path.svg` next to the article before copying the example. Astro handles the asset and its output address. To follow along, save the picture below as `path.svg` beside your Markdown file.

```markdown title="Markdown"
![The project path precedes the page path.](./path.svg){width=464 height=120}
```

![The project path precedes the page path.](./path.svg){width=464 height=120}

Specify a positive whole number of pixels up to 8192 for `width` and `height`. Match the aspect ratio of the original. The image shrinks to fit a narrower reading column. Images use lazy loading by default. Use `loading=eager` for an important image near the start of a page.

## Make an image a link

Wrap the image in a normal link. In this example the alternative describes what the link opens. Include a text link near it if the destination might be unclear.

```markdown title="Markdown"
[![Read how the project path works.](/images/publishing.svg)](/setup/deployment/#configure-the-base-path)
```

[![Read how the project path works.](/images/publishing.svg)](/setup/deployment/#configure-the-base-path)

## Align a small illustration

An image in its own paragraph is centred by default. Choose `align=left` or `align=right` to wrap text around it on a wide screen. Give it a separate paragraph before the text. On a phone the picture returns to its place in the column.

```markdown title="Markdown"
![A source file passes through Astro.](/images/publishing.svg){align=right width=280}

Keep the original image with the project. Before sharing a draft, check that the illustration still describes the steps in the current instructions.
```

![A source file passes through Astro.](/images/publishing.svg){align=right width=280}

Keep the original image with the project. Before sharing a draft, check that the illustration still describes the steps in the current instructions.

## Enlarge a picture

Add `zoom` to an unlinked picture. Select it or focus it and press `Enter`. Use `Esc`, the close button or the enlarged image to return. A linked picture keeps its normal destination.

```markdown title="Markdown"
![The project path joins the route.](./path.svg 'Select the picture to enlarge it.'){width=360 loading=lazy zoom}
```

![The project path joins the route.](./path.svg 'Select the picture to enlarge it.'){width=360 loading=lazy zoom}

## Supply a light and dark version

Save the dark version below as `path-dark.svg`. Use `#only-light` and `#only-dark` on separate image URLs. Provide the same information in each version. Switch the reader appearance to compare the result.

```markdown title="Markdown"
![The page opens at /handbook/guides/.](./path.svg#only-light){loading=eager}

![The page opens at /handbook/guides/.](./path-dark.svg#only-dark){loading=eager}
```

![The page opens at /handbook/guides/.](./path.svg#only-light){loading=eager}

![The page opens at /handbook/guides/.](./path-dark.svg#only-dark){loading=eager}

Use local PNG, JPEG, WebP, AVIF, GIF or SVG files. Remote image embeds and arbitrary inline HTML are excluded. Obtain a permitted local copy before using a third-party image and check SVG files from unfamiliar sources.
