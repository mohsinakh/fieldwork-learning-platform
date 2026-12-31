# Fieldwork design

The site is for reading and studying, often on a phone. Content comes first, and each page has one obvious next step.

## Rules

- Body text is 18 px. Supporting text is 16 px. Only the phone navigation labels are smaller, at 13 px.
- Write phone styles first, then add wider layouts at 700 px and 1000 px.
- Buttons and form fields are at least 44 px high.
- Keep the reading column under about 70 characters.
- Use sentence case. Avoid decorative numbers, labels above headings, and counters that do not help someone decide what to do.
- Filled buttons are for the next step. Everything else is outlined or a link.

## Layout

Phones have a bottom navigation bar. From 1000 px it becomes a sidebar that also lists each career route. Home shows one card per route and one for the job guide, then today's tasks. A route page opens the stage you are working on and keeps the others closed.

## Tokens

Colours are variables at the top of `styles.css`.

| Role | Dark | Light |
| --- | --- | --- |
| Page | `#14161c` | `#ffffff` |
| Card | `#1d2029` | `#f4f6fb` |
| Text | `#f2f3f7` | `#191b22` |
| Supporting text | `#b0b6c5` | `#565d6e` |
| Links | `#a3bbff` | `#002fa7` |
| Buttons | `#3d63d2` | `#002fa7` |
| Finished work | `#7bd3a4` | `#17754a` |

Type is Atkinson Hyperlegible Next, which was designed to keep similar letters easy to tell apart. The font file and its licence are in `assets/fonts/`. The PDF keeps its own Helvetica layout.

## Diagrams

`diagrams.js` draws every diagram as SVG in the page, so it follows the theme and stays sharp. A diagram is at most 352 px wide, so it is fully readable on a phone without zooming. The text inside it is 14 px, because larger labels do not fit three boxes across a phone.

- Shape and colour both show what a box is, so nobody has to rely on colour. People are pills, services are boxes, stored data is a cylinder, caches have a double border, queues are lying cylinders, AI models have cut corners, and other companies or failed parts have a dashed border.
- Numbers on the arrows match the sentences under the diagram. A reader can follow the sentences alone, which also helps screen reader users.
- Dashed arrows are for work that happens later or only sometimes.

| Role | Dark | Light |
| --- | --- | --- |
| Cache | `#f0bd66` | `#8a5200` |
| Queue | `#d9a8ea` | `#7b2f97` |
| AI model | `#6fd0dc` | `#00687a` |

Services use the link colour, and stored data uses the colour for finished work.

## Technical words

A word that has a meaning in the route's list is a button inside the text. It keeps the size and weight of the sentence and has a dotted line under it, so a page stays calm to read and links, which have a solid line, look different. Each idea marks a word only once. A tap opens a card over the page, in the same dialog as everything else, with the meaning, the diagram and the full explanation. The reader never leaves the lesson, and closing the card returns to the word. Only the full list of words links to other lessons.

"Words to know first" at the top of a lesson uses a list with the word on the left and the meaning on the right. On a phone the meaning goes below the word.

## Storage

User state uses browser `localStorage`. Career routes keep their progress under their own ID, separate from the job guide. The site reads its content from static JSON files and makes no requests to an application backend.
