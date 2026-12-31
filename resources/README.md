# Career routes and guide files

## Add a career route

Each route is one JSON file. The site builds its navigation link, home card, topic pages, progress, search and interview questions from that file, so a new route needs no code change.

1. Copy `routes/ai-engineer.json` to `routes/<id>.json`, for example `routes/cloud-engineer.json`. Use lowercase words joined by hyphens.
2. Set `id` inside the file to the same value, then replace the stages, lessons and text.
3. Add the ID to `routes/index.json`. The order there is the order on the site.
4. Run `npm run check`. It reports missing text, hours, files or translations.

| Part of the file | What it holds |
|---|---|
| `stages` | Stage IDs in study order |
| `lessons` | Each lesson's `id`, `stage`, `type`, and study `links` or `files`. Lessons must follow the stage order |
| `text.en`, `text.hinglish` | Titles and all reading text, keyed by stage and lesson ID |
| `map` | Optional. A diagram of the whole route, with its caption and steps in each language's `map` |
| `links` | Optional. Study material for the whole route, with a `linksNote` in each language |
| `words` | Optional. The technical words of the route, see below |

A `topic` lesson needs `hours` and a `depth` of `deep`, `working` or `optional`. Its text has `title`, `summary`, `learn`, `enough`, `deeper`, `build` and `check`. To teach each point instead of only listing it, add `explain`: one entry for each `learn` item, in the same order, with a one or two sentence `brief` and a `full` list of paragraphs. Code examples are the same in both languages, so they go in the lesson's own `code` list, with an empty string where a point has none. An `interview` lesson needs `minutes`. Its text has `title`, `summary`, `sections`, `questions`, `example` and `check`. It can also have a `tool` with a `url` and an optional `source` link, and a `tool` title and text in each language, which adds a practice box above the questions. Keep interview questions in English in both languages, and translate the answers.

## Teach with diagrams, facts and examples

See `routes/system-design.json` for examples. Each part is optional.

| In the lesson | In each language's text | What the reader sees |
|---|---|---|
| `overview`, a diagram | `overview` with a `caption` and `steps` | "The whole picture" at the top of the lesson |
| `diagrams`, one for each `learn` item, or `null` | `figure` with a `caption` and `steps`, in the matching `explain` entry | A diagram inside that idea |
| | `facts` in an `explain` entry | Short labelled answers. Use `why`, `gain`, `cost` and `skip` for a component, or `signal`, `move`, `cost` and `remember` for a pattern |
| | `table` with `head` and `rows`, or `example`, in an `explain` entry | A comparison table, or a worked example |
| `patterns`, a list such as `[["pattern-read", 2]]` | | "Patterns in this design", with links to those ideas. Counting starts at 0 |
| `related`, a list such as `[{"route": "system-design", "lesson": "ai-rag"}]` | | "Related topics" |
| `help`, such as `{"route": "system-design"}` | `help` with a `title`, `text` and `button` | A box that sends the reader to another route or lesson |

Ideas that have a `signal` also appear in the "Test me on patterns" quiz on the route page.

A diagram is rows of one to three boxes, and arrows between them:

```json
{
  "rows": [["user"], ["app"], ["cache", "db"]],
  "nodes": {
    "user": { "label": "Riya", "kind": "user" },
    "app": { "label": "App server", "kind": "service" },
    "cache": { "label": "Cache", "kind": "cache" },
    "db": { "label": "Database", "kind": "data" }
  },
  "edges": [["user", "app", 1], ["app", "cache", 2], ["app", "db", 3, "later"]]
}
```

- `kind` is `user`, `service`, `data`, `cache`, `queue`, `ai` or `outside`. It sets the shape and colour.
- An edge is from, to, step number, and `"later"` for a dashed arrow. Use dashes for work in the background or only in some cases. Say in the caption or steps which one it is.
- Numbers start at 1. Write one sentence in `steps` for each number.
- Use `null` in a row to leave a place empty. `bands`, such as `[{"from": 0, "to": 1, "label": "Offline"}]`, shade a group of rows.
- Labels are the same in both languages, so keep them short.

## Explain technical words

A route can hold a list of `words`. Every other text on the route then shows these words with dots under them, and a tap opens a card with the meaning, the diagram and the full explanation, so the reader stays on the page. The route page gets a "Look up a word" button that opens the full list, and the search finds the words too.

```json
{ "id": "cache", "name": "Cache", "match": ["Caches?", "caching"], "not": ["login"], "lesson": "parts", "idea": 2 }
```

- The meaning is in `text.en.words.cache` and `text.hinglish.words.cache`. Write one or two short sentences, and do not use another unexplained word in them.
- `lesson` and `idea` say where the word is taught. The card shows the diagram and the full explanation of that idea, and the full list links to it. Counting starts at 0.
- `match` lists the spellings to look for, as regular expressions. A spelling in capital letters, such as `REST`, matches only in capitals. Leave `match` out for a word that is only in the list.
- `not` lists lessons where the same spelling means something else.
- A lesson can have its own `words`, a short list of word IDs, nine at most. They appear as "Words to know first" at the top of the lesson.

Each idea marks a word once, and never marks the word that it teaches itself.

`npm run check` reports a word without a meaning in one of the languages, a word that points to a missing idea, labels that do not fit, arrows that cross a box, missing steps and links to pages that do not exist.

## Before you publish a change

Do not rename a published lesson ID or reorder its `learn` and `check` items. If you add a point, put it at the end, with its `explain` entry. Readers' saved progress depends on them.

This site is public. Leave client names, employer details and private results out of every route.

# Files inside the job guide

Each file appears in the chapters named by its manifest entry. There is no separate resource library.

## Add a file

1. Put the file in `resources/files/`.
2. Add an entry to `resources/manifest.json` with a unique ID:

```json
{
  "id": "interview-notes",
  "title": "Interview notes",
  "description": "Questions and notes for interview practice.",
  "format": "PDF",
  "path": "resources/files/interview-notes.pdf",
  "chapters": ["routine"]
}
```

Paths are relative to `index.html`. Keep valid JSON, including commas between entries, then refresh the browser. A static frontend cannot list a folder automatically, so each file needs a manifest entry.

A file can belong to more than one chapter. The resume checklist, for example, appears in `fresher`, `experience`, and `apply`.

The chapter IDs are:

- `direction`
- `story`
- `fresher`
- `experience`
- `projects`
- `search`
- `apply`
- `outreach`
- `routine`
- `review`
- `fresher-actions`

## Change the guide

Edit `booklet.json`, then run `npm run booklet` to update the PDF. PDF generation needs Python with ReportLab. The frontend itself has no Python dependency.

Templates are static files shipped with the frontend. User checks and progress are saved separately in browser `localStorage`.
