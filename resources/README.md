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

A `topic` lesson needs `hours` and a `depth` of `deep`, `working` or `optional`. Its text has `title`, `summary`, `learn`, `enough`, `deeper`, `build` and `check`. To teach each point instead of only listing it, add `explain`: one entry for each `learn` item, in the same order, with a one or two sentence `brief` and a `full` list of paragraphs. Code examples are the same in both languages, so they go in the lesson's own `code` list, with an empty string where a point has none. An `interview` lesson needs `minutes`. Its text has `title`, `summary`, `sections`, `questions`, `example` and `check`. It can also have a `tool` with a `url` and an optional `source` link, and a `tool` title and text in each language, which adds a practice box above the questions. Keep interview questions in English in both languages, and translate the answers.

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
