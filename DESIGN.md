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

## Storage

User state uses browser `localStorage`. Career routes keep their progress under their own ID, separate from the job guide. The site reads its content from static JSON files and makes no requests to an application backend.
