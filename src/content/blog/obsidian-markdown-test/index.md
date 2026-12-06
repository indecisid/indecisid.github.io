---
description: Every Obsidian markdown feature, to check how each one renders.
tags: [test, markdown]
title: Obsidian Markdown Test
date: 2026-12-06
draft: true
---
Intro paragraph. The date above should be parsed from the header line and removed.

%% This Obsidian comment must not be published. %%

## Headings

### Heading 3
#### Heading 4
##### Heading 5
###### Heading 6

## Inline formatting

**bold**, *italic*, ***bold italic***, ~~strikethrough~~, `inline code`, ==highlight==, and an inline %%hidden%% comment.

Escaped \*not italic\* and a line with a hard break  
right here.

## Links

- External markdown link: [Astro](https://astro.build)
- Bare URL: https://example.com
- Wikilink to a missing note: [[Some Other Note]]
- Wikilink to a real post: [[Second Post]]
- Aliased wikilink: [[Some Other Note|an alias]]
- Heading wikilink: [[Some Other Note#A Heading]]

## Lists

- Bullet one
- Bullet two
  - Nested bullet
    - Deeper nested

1. First
2. Second
   1. Nested numbered

- [ ] Open task
- [x] Done task

## Quotes and callouts

> A plain blockquote.
> Second line of it.

> [!note] A note callout
> Callout body text.

> [!warning]- A folded warning callout
> Hidden by default in Obsidian.

## Code

```js
function hello(name) {
  return `hi ${name}`
}
```

```
plain code block, no language
```

## Table

| Left | Center | Right |
| :--- | :----: | ----: |
| a    |   b    |     c |
| long cell text | x | 1.0 |

## Footnotes

A claim with a footnote.[^1] And an inline footnote.^[Inline footnote text.]

[^1]: The footnote text.

## Math

Inline math $e^{i\pi} + 1 = 0$ and a block:

$$
\int_0^1 x^2\,dx = \frac{1}{3}
$$

## Images

Wiki embed with alt text:

![[test-photo.jpg|A gradient test photo]]

Wiki embed with width only:

![[small.png|200]]

Markdown embed:

![Markdown alt](small.png)

External image:

![Remote](https://astro.build/assets/press/astro-icon-dark.png)

## Misc

Horizontal rule below:

---

A #hashtag in the body and a block reference. ^block-id

Mermaid:

```mermaid
graph LR
  A --> B
```

Emoji: 🎉 and HTML entity &amp; and <kbd>Ctrl</kbd> raw HTML.
