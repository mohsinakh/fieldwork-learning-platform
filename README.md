# Fieldwork

A job preparation guide you can work through, not just read. It has seventeen short chapters on resumes, projects, applications, recruiters and technical interviews, in **English and Hinglish**, with a study plan and an application tracker beside them. It is free, needs no account, and keeps your notes in your own browser.

**[Open Fieldwork](https://mohsinakh.github.io/fieldwork-learning-platform/)** · [Download the guide as a PDF](resources/files/job-ready-playbook.pdf)

![The Fieldwork overview page](docs/overview.png)

## What is inside

- **The guide.** Seventeen chapters with checklists that remember what you have done. You can search the text and switch language at any time.
- **A chapter for freshers.** [Start here](https://mohsinakh.github.io/fieldwork-learning-platform/#booklet/fresher-actions) if you have no experience yet. It has introductions you can copy and a checklist for applying from your phone.
- **An interview track.** Six chapters with 40 practice questions on [projects](https://mohsinakh.github.io/fieldwork-learning-platform/#booklet/interview-projects), LLMs and RAG, coding, system design, client cases and behavioural rounds. Suggested answers stay hidden until you open them.
- **Templates.** An interview practice sheet, a resume checklist, a project case study, messages to recruiters and a phone application kit, each in the chapter where you need it.
- **A study plan.** Daily tasks, your own tasks and a 25-minute focus timer.
- **An application tracker.** Roles, notes and follow-up dates, with export to CSV.
- **Dark and light themes.**

![A chapter of the guide](docs/reader.png)

## Your data

Progress, tasks and applications are saved in your browser's `localStorage`. They are not sent to a server, and they do not follow you to another browser or device. **Clearing your browser data deletes them**, so export your applications if you want a backup.

The page loads Google Tag Manager, which can collect visit statistics. The app does not pass your tasks, notes or applications to it.

Fieldwork does not apply for jobs or send messages for you.

## Run it locally

You need Node.js 18 or later. There is nothing to install.

```bash
git clone https://github.com/mohsinakh/fieldwork-learning-platform.git
cd fieldwork-learning-platform
npm start          # http://localhost:4173
npm run check      # checks the scripts, chapters, translations and files
```

Use `PORT=4174 npm start` for a different port. Opening `index.html` directly does not work, because browsers block it from loading the guide.

## How it is built

Plain HTML, CSS and JavaScript, with no framework, build step or backend. GitHub Pages publishes the root of `main` on every push. Any other static host works too, as long as the folder structure stays the same.

| Path | What it holds |
|---|---|
| `app.js` | Pages, tracker, timer and saved data |
| `localization.js` | Interface text in both languages |
| `styles.css` | Both themes. The design is described in [DESIGN.md](DESIGN.md) |
| `resources/booklet.json` | The original guide, also used for the PDF |
| `resources/languages.json` | The English and Hinglish text shown in the reader |
| `resources/manifest.json` | Which files belong to which chapters |
| `scripts/` | Preview server, checks and PDF generator |

## Change the guide

1. Edit `resources/booklet.json`, and make the same change in `resources/languages.json`.
2. Keep chapter IDs and the order of checklist items, because readers' saved progress depends on them.
3. Run `npm run check`.
4. To update the PDF, run `python3 -m pip install reportlab`, then `npm run booklet`.

To attach a file to a chapter, follow [resources/README.md](resources/README.md).

---

[Mohsin Abbas](https://github.com/mohsinakh) · [Portfolio](https://mohsinkhan.online) · [LinkedIn](https://www.linkedin.com/in/mohsin-abbas-7252b126b)
