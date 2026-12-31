# Fieldwork

Career routes that take you from the basics to interviews, and a job guide for the applications themselves. Everything is in **English and Hinglish**, with a study plan and an application tracker. It is free, needs no account, and keeps your notes in your own browser.

**[Open Fieldwork](https://mohsinakh.github.io/fieldwork-learning-platform/)** · [Download the guide as a PDF](resources/files/job-ready-playbook.pdf)

![The Fieldwork home page](docs/overview.png)

## What is inside

- **The AI engineer route.** [22 topics](https://mohsinakh.github.io/fieldwork-learning-platform/#route/ai-engineer) from Python basics to running AI in production. Each one explains every idea twice, a short version and a full explanation you can open, and says how many hours to plan, how deep to go and what to build. Lessons with technical terms start with the words to know first, and you can tap any of [208 technical words](https://mohsinakh.github.io/fieldwork-learning-platform/#route/ai-engineer/words) to see what it means.
- **The system design route.** [47 lessons](https://mohsinakh.github.io/fieldwork-learning-platform/#route/system-design) for complete beginners and up. The first lesson explains in plain words what a server, a database, a cache and the other parts are. Then come networks, databases, services and security, always with why to add a part, what you gain and what it costs. After that there are 30 patterns to remember, designs for normal apps and AI systems, and case studies of a social feed, Netflix, Amazon and Uber. Every lesson has diagrams, and you can tap any of [189 technical words](https://mohsinakh.github.io/fieldwork-learning-platform/#route/system-design/words) to see what it means.
- **The DevOps route.** [37 lessons](https://mohsinakh.github.io/fieldwork-learning-platform/#route/devops) on how code reaches users and keeps running. It starts with what a server, a build and a pipeline are, then covers Linux, Git, pipelines, containers, Kubernetes, the cloud, monitoring, incidents and security, always with why to use a part, what you gain and what it costs. After that there are 18 patterns to remember, five designs to build step by step, case studies of Amazon, Google and Netflix, the lessons of four famous outages, and interview practice. You can tap any of [148 technical words](https://mohsinakh.github.io/fieldwork-learning-platform/#route/devops/words) to see what it means.
- **Interview rounds.** The AI engineer route ends with six lessons and 40 practice questions on projects, AI concepts, coding, system design, client cases and behavioural rounds. Suggested answers stay hidden until you open them.
- **The job guide.** Eleven chapters with checklists that remember what you have done. You can search the text and switch language at any time.
- **A chapter for freshers.** [Start here](https://mohsinakh.github.io/fieldwork-learning-platform/#booklet/fresher-actions) if you have no experience yet. It has introductions you can copy and a checklist for applying from your phone.
- **Templates.** An interview practice sheet, a resume checklist, a project case study, messages to recruiters and a phone application kit, each in the chapter where you need it.
- **A study plan.** Daily tasks, your own tasks and a 25-minute focus timer.
- **An application tracker.** Roles, notes and follow-up dates, with export to CSV.
- **Dark and light themes.**

![The AI engineer route](docs/reader.png)

![A lesson in the system design route](docs/system-design.png)

![A lesson in the DevOps route](docs/devops.png)

## Credits

The system design route used [System Design by Karan Pratap Singh](https://github.com/karanpratapsingh/system-design) to plan which topics to cover, and links to its chapters for further reading. The lessons and diagrams here are original. That course has its own licence, CC BY-NC-ND 4.0.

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
| `app.js` | Pages, job guide, tracker, timer and saved data |
| `routes.js` | Career route pages, built from the files in `resources/routes/` |
| `diagrams.js` | Draws the diagrams in lessons from a short description |
| `localization.js` | Interface text in both languages |
| `styles.css` | Both themes. The design is described in [DESIGN.md](DESIGN.md) |
| `resources/routes/` | One file for each career route, and `index.json`, which lists them |
| `resources/booklet.json` | The original job guide, also used for the PDF |
| `resources/languages.json` | The English and Hinglish text shown in the reader |
| `resources/manifest.json` | Which files belong to which chapters |
| `scripts/` | Preview server, checks and PDF generator |

## Add a career route

A new route, such as cloud engineer or Java developer, is one new file and one line in `resources/routes/index.json`. The steps are in [resources/README.md](resources/README.md).

## Change the job guide

1. Edit `resources/booklet.json`, and make the same change in `resources/languages.json`.
2. Keep chapter IDs and the order of checklist items, because readers' saved progress depends on them.
3. Run `npm run check`.
4. To update the PDF, run `python3 -m pip install reportlab`, then `npm run booklet`.

To attach a file to a chapter, follow [resources/README.md](resources/README.md).

---

[Mohsin Abbas](https://github.com/mohsinakh) · [Portfolio](https://mohsinkhan.online) · [LinkedIn](https://www.linkedin.com/in/mohsin-abbas-7252b126b)
