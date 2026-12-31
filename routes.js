'use strict';

// Career routes. Each route is one JSON file in resources/routes, listed in index.json.
// Nothing in this file names a specific route, so a new route needs no code change.
let careerRoutes = [];
const depthLabels = { deep: 'Learn in depth', working: 'Working knowledge', optional: 'Optional' };
const depthNotes = {
  deep: 'Know this well enough to teach it and defend your choices.',
  working: 'Know the main ideas and be able to use them with the docs open.',
  optional: 'Learn this if the jobs you want ask for it.'
};
const paceOptions = [4, 8, 12, 20];
const factLabels = { why: 'Why add it', gain: 'What you gain', cost: 'What it costs', skip: 'Skip it when', signal: 'When you see', move: 'Use', remember: 'Remember it as' };

async function loadCareerRoutes() {
  const read = async path => { const response = await fetch(path); if (!response.ok) throw new Error(`Could not load ${path}`); return response.json(); };
  const ids = await read('resources/routes/index.json');
  careerRoutes = await Promise.all(ids.map(id => read(`resources/routes/${id}.json`)));
}
const routeText = item => item.text[preferences.language] || item.text.en;
const lessonText = (item, lesson) => routeText(item).lessons[lesson.id];
const lessonURL = (item, lesson) => `#route/${item.id}/${lesson.id}`;
const ideaURL = (item, lessonId, index) => `#route/${item.id}/${lessonId}/${index + 1}`;
// Links between lessons and routes take their text from the page they open.
function linkedPage({ route: id, lesson: lessonId }) {
  const item = careerRoutes.find(entry => entry.id === id), lesson = item?.lessons.find(entry => entry.id === lessonId);
  return item && { href: lesson ? lessonURL(item, lesson) : `#route/${id}`, title: lesson ? lessonText(item, lesson).title : routeText(item).title, place: routeText(item).title };
}
function routeState(id) {
  const saved = state.routes[id];
  if (!saved || !Array.isArray(saved.done) || !Array.isArray(saved.checks)) state.routes[id] = { done: [], checks: [] };
  return state.routes[id];
}
function currentRoute() {
  const [page, id, lessonId] = location.hash.slice(1).split('/');
  const item = page === 'route' ? careerRoutes.find(entry => entry.id === id) : careerRoutes.length === 1 ? careerRoutes[0] : null;
  return { item, lesson: page === 'route' && item ? item.lessons.find(entry => entry.id === lessonId) : null, words: page === 'route' && lessonId === 'words' && Boolean(item?.words) };
}
function routeProgress(item) {
  const done = item.lessons.filter(lesson => routeState(item.id).done.includes(lesson.id));
  const left = item.lessons.filter(lesson => !done.includes(lesson));
  return { done: done.length, total: item.lessons.length, next: left.find(lesson => lesson.depth !== 'optional') || left[0], hours: left.reduce((sum, lesson) => sum + (lesson.depth === 'optional' ? 0 : lesson.hours || 0), 0) };
}
function progressBar(done, total, label) {
  return `<div class="progress" role="progressbar" aria-label="${esc(ui(label))}" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${total}"><span style="width:${total ? done / total * 100 : 0}%"></span></div>`;
}
const lessonLength = lesson => lesson.hours ? `${lesson.hours} hours` : `${lesson.minutes} min read`;

function routeCard(item) {
  const text = routeText(item), progress = routeProgress(item);
  const target = progress.next ? lessonURL(item, progress.next) : `#route/${item.id}`;
  return `<section class="card start-card"><h2><a href="#route/${item.id}" data-guide-content>${esc(text.title)}</a></h2><p data-guide-content>${esc(text.summary)}</p>
    <div class="card-progress">${progressBar(progress.done, progress.total, 'Route progress')}<span>${progress.done} of ${progress.total} topics done</span></div>
    ${progress.next ? `<p class="next-up"><span>Next up</span> <strong data-guide-content>${esc(lessonText(item, progress.next).title)}</strong></p>` : ''}
    <div class="button-row"><a class="btn" href="${target}">${progress.done ? 'Continue' : 'Start route'}</a><a class="btn secondary" href="#route/${item.id}">See all topics</a></div></section>`;
}
function routesPage() {
  const { item, lesson, words } = currentRoute();
  if (item) return lesson ? lessonPage(item, lesson) : words ? wordsPage(item) : routePage(item);
  return `${heading('Career routes', 'Pick the job you want. Each route takes you from the basics to interviews.')}<div class="start-grid">${careerRoutes.map(routeCard).join('')}</div>`;
}
function routePage(item) {
  const text = routeText(item), progress = routeProgress(item), done = routeState(item.id).done;
  const pace = paceOptions.includes(state.pace) ? state.pace : 8, weeks = Math.ceil(progress.hours / pace);
  const hasQuestions = item.lessons.some(lesson => lessonText(item, lesson).questions);
  const openStage = progress.next?.stage, hasPatterns = patternCards(item).length;
  return `<div class="page-heading"><div><h1 data-guide-content>${esc(text.title)}</h1><p data-guide-content>${esc(text.summary)}</p></div></div>
    <section class="route-summary card">
      <div><strong class="figure">${progress.done} of ${progress.total} topics done</strong>${progressBar(progress.done, progress.total, 'Route progress')}
        <div class="button-row">${progress.next ? `<a class="btn" href="${lessonURL(item, progress.next)}">${progress.done ? 'Continue' : 'Start with the first topic'}</a>` : ''}${hasQuestions ? `<button class="btn secondary" data-random-question="${item.id}">Try an interview question</button>` : ''}${hasPatterns ? `<button class="btn secondary" data-random-pattern="${item.id}">Test me on patterns</button>` : ''}${item.words ? `<a class="btn secondary" href="#route/${item.id}/words">Look up a word</a>` : ''}</div></div>
      <div class="pace"><label for="pace">Time I can study each week</label><select class="input" id="pace">${paceOptions.map(hours => `<option value="${hours}" ${hours === pace ? 'selected' : ''}>${esc(ui(`${hours} hours`))}</option>`).join('')}</select><p>${weeks ? `<strong>About ${weeks} ${weeks === 1 ? 'week' : 'weeks'} to go</strong>` : '<strong>Study topics finished</strong>'}<small>This is an estimate. It leaves out optional topics and interview practice.</small></p></div>
    </section>
    ${item.map ? `<section class="route-map"><h2 data-guide-content>${esc(text.map.title)}</h2>${figureHTML(item.map, text.map)}</section>` : ''}
    <div class="stages">${item.stages.map(stage => {
      const lessons = item.lessons.filter(lesson => lesson.stage === stage.id), stageText = text.stages[stage.id];
      const finished = lessons.filter(lesson => done.includes(lesson.id)).length;
      return `<details class="stage" ${stage.id === openStage ? 'open' : ''}><summary><span class="stage-title"><span class="level" data-guide-content>${esc(stageText.level)}</span><strong data-guide-content>${esc(stageText.title)}</strong></span><span class="stage-count">${finished} of ${lessons.length} done</span></summary>
        <p class="stage-text" data-guide-content>${esc(stageText.text)}</p>
        <ul class="topic-list">${lessons.map(lesson => `<li><a href="${lessonURL(item, lesson)}"><span class="topic-state ${done.includes(lesson.id) ? 'done' : ''}">${done.includes(lesson.id) ? icon('check') : ''}</span><span class="topic-name"><strong data-guide-content>${esc(lessonText(item, lesson).title)}</strong><span class="topic-meta"><span>${lessonLength(lesson)}</span>${lesson.depth ? `<span>${depthLabels[lesson.depth]}</span>` : ''}${done.includes(lesson.id) ? '<span class="sr-only">Done</span>' : ''}</span></span>${icon('next')}</a></li>`).join('')}</ul></details>`;
    }).join('')}</div>
    ${item.links ? `<section class="route-links"><h2>Study material</h2>${text.linksNote ? `<p data-guide-content>${esc(text.linksNote)}</p>` : ''}${linkList(item.links)}</section>` : ''}`;
}
// Words with a plain meaning. A route file can hold a list of them, and every other text on the route can then
// be tapped for the meaning of a word. The list format is described in resources/README.md.
const isCaps = spelling => !/[a-z]/.test(spelling.replace(/\(\?:e\?s\)\?/g, ''));
function wordFinder(item) {
  if (item.finder || !item.words) return item.finder;
  const entries = item.words.filter(word => word.match).flatMap(word => word.match.map(spelling => ({ word, spelling, exact: new RegExp(`^(?:${spelling})$`, isCaps(spelling) ? '' : 'i') })));
  entries.sort((a, b) => b.spelling.length - a.spelling.length);
  return item.finder = { entries, all: new RegExp(`(^|[^\\w-])(${entries.map(entry => entry.spelling).join('|')})(?![\\w-])`, 'gi') };
}
const wordButton = (item, word, label) => `<button type="button" class="word" data-word="${word.id}" data-route="${item.id}">${esc(label)}</button>`;
// Escapes the text and turns each word into a button, once for each `seen` set.
function withWords(item, lesson, text, seen, index) {
  const finder = wordFinder(item);
  if (!finder) return esc(text);
  let html = '', from = 0;
  for (const found of text.matchAll(finder.all)) {
    const start = found.index + found[1].length, word = finder.entries.find(entry => entry.exact.test(found[2]))?.word;
    if (!word || word.not?.includes(lesson.id) || seen.has(word.id) || (word.lesson === lesson.id && word.idea === index)) continue;
    seen.add(word.id);
    html += esc(text.slice(from, start)) + wordButton(item, word, found[2]);
    from = start + found[2].length;
  }
  return html + esc(text.slice(from));
}
const findWord = (item, id) => item.words.find(word => word.id === id);
const wordURL = (item, word) => ideaURL(item, word.lesson, word.idea);
// A word in the full list links to its lesson. Inside a lesson it opens a card, so the reader stays on the page.
const wordLink = (item, word) => `<a href="${wordURL(item, word)}">${esc(word.name)}</a>`;
function wordList(item, words, nameHTML) {
  return `<dl class="word-list">${words.map(word => `<div data-find="${esc(`${word.name} ${(word.match || []).join(' ')}`.toLowerCase())}"><dt data-guide-content>${nameHTML(item, word, word.name)}</dt><dd data-guide-content>${esc(routeText(item).words[word.id])}</dd></div>`).join('')}</dl>`;
}
function wordsPage(item) {
  const words = [...item.words].sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
  return `<article class="lesson"><a class="back-link" href="#route/${item.id}">${icon('back')}<span>All topics</span></a>
    <header><h1>All words, A to Z</h1><p class="lead">Every technical word on this route in plain language. Open a word to read more about it.</p></header>
    <label class="form-field word-filter">Find a word<input class="input" id="word-filter" type="search" autocomplete="off"></label>
    ${wordList(item, words, wordLink)}<p class="hint" id="word-none" hidden>No word matches. Try fewer letters.</p></article>`;
}
function showWord(item, id) {
  const word = findWord(item, id), lesson = item.lessons.find(entry => entry.id === word.lesson), text = lessonText(item, lesson), idea = text.explain?.[word.idea];
  openModal(`<span data-guide-content>${esc(word.name)}</span>`, `<p class="word-meaning" data-guide-content>${esc(routeText(item).words[id])}</p>
    ${idea?.figure ? figureHTML(lesson.diagrams[word.idea], idea.figure) : ''}
    ${idea ? `<details class="idea-more"><summary>Full explanation</summary><div data-guide-content><p><strong>${esc(text.learn[word.idea])}</strong></p>${[idea.brief, ...idea.full].map(part => `<p>${esc(part)}</p>`).join('')}</div>${idea.example ? exampleHTML(esc(idea.example)) : ''}</details>` : ''}
    <div class="button-row"><button class="btn" data-action="close-modal">Close</button></div>`);
}
const linkList = links => `<ul class="link-list">${links.map(link => `<li><a href="${esc(safeURL(link.url))}" target="_blank" rel="noopener noreferrer"><span data-guide-content>${esc(link.title)}</span>${icon('up')}</a></li>`).join('')}</ul>`;
function figureHTML(spec, figure) {
  return `<figure class="diagram" data-guide-content>${diagramSVG(spec, figure.caption)}<figcaption><p>${esc(figure.caption)}</p>${figure.steps ? `<ol>${figure.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>` : ''}</figcaption></figure>`;
}
function factList(facts, mark = esc) {
  return `<dl class="facts">${Object.keys(factLabels).filter(key => facts[key]).map(key => `<div><dt>${factLabels[key]}</dt><dd data-guide-content>${mark(facts[key])}</dd></div>`).join('')}</dl>`;
}
function tableHTML({ head, rows }) {
  return `<div class="table-wrap" tabindex="0" data-guide-content><table><thead><tr>${head.map(cell => `<th scope="col">${esc(cell)}</th>`).join('')}</tr></thead><tbody>${rows.map(([first, ...cells]) => `<tr><th scope="row">${esc(first)}</th>${cells.map(cell => `<td>${esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function patternCards(item) {
  return item.lessons.flatMap(lesson => (lessonText(item, lesson).explain || []).map((idea, i) => ({ ...idea.facts, title: lessonText(item, lesson).learn[i], href: ideaURL(item, lesson.id, i) })).filter(card => card.signal));
}
function patternList(item, lesson) {
  return `<ul class="pattern-list">${lesson.patterns.map(([id, i]) => { const text = lessonText(item, item.lessons.find(entry => entry.id === id)); return `<li data-guide-content><a href="${ideaURL(item, id, i)}">${esc(text.learn[i])}</a><p>${esc(text.explain[i].facts.remember)}</p></li>`; }).join('')}</ul>`;
}
function checkList(item, lesson, entries, prefix) {
  const checks = routeState(item.id).checks;
  return `<ul class="check-list">${entries.map((entry, i) => { const key = `${lesson.id}:${prefix}${i}`; return `<li><label><input type="checkbox" data-route-check="${key}" data-route="${item.id}" ${checks.includes(key) ? 'checked' : ''}><span data-guide-content>${esc(entry)}</span></label></li>`; }).join('')}</ul>`;
}
const exampleHTML = html => `<div class="idea-example"><strong>Example</strong><p data-guide-content>${html}</p></div>`;
function explainList(item, lesson, text) {
  const checks = routeState(item.id).checks, basics = new Set();
  return `<ul class="idea-list">${text.learn.map((entry, i) => {
    const key = `${lesson.id}:l${i}`, idea = text.explain[i], code = lesson.code?.[i];
    // Words taught in the first lesson are marked once on a page, and all others once in each idea.
    const seen = new Set(basics), mark = value => withWords(item, lesson, value, seen, i);
    const html = `<li id="idea-${i + 1}"><label class="idea-title"><input type="checkbox" data-route-check="${key}" data-route="${item.id}" ${checks.includes(key) ? 'checked' : ''}><span data-guide-content>${esc(entry)}</span></label>
      <p class="idea-brief" data-guide-content>${mark(idea.brief)}</p>
      ${idea.facts ? factList(idea.facts, mark) : ''}${idea.figure ? figureHTML(lesson.diagrams[i], idea.figure) : ''}${idea.table ? tableHTML(idea.table) : ''}
      <details class="idea-more"><summary><span>Full explanation</span><span class="sr-only" data-guide-content>: ${esc(entry)}</span></summary><div data-guide-content>${idea.full.map(part => `<p>${mark(part)}</p>`).join('')}</div>${idea.example ? exampleHTML(mark(idea.example)) : ''}${code ? `<pre tabindex="0" data-guide-content><code>${esc(code)}</code></pre>` : ''}</details></li>`;
    for (const id of seen) if (findWord(item, id).lesson === item.lessons[0].id) basics.add(id);
    return html;
  }).join('')}</ul>`;
}
function questionList(item, lesson, questions) {
  return questions.map(entry => `<details class="question" data-guide-content><summary>${esc(entry.question)}</summary><p>${withWords(item, lesson, entry.answer, new Set())}</p></details>`).join('');
}
function lessonPage(item, lesson) {
  const text = lessonText(item, lesson), stage = routeText(item).stages[lesson.stage];
  const index = item.lessons.indexOf(lesson), previous = item.lessons[index - 1], next = item.lessons[index + 1];
  const done = routeState(item.id).done.includes(lesson.id);
  const block = (title, body) => `<section><h2>${title}</h2>${body}</section>`;
  const guide = value => `<p data-guide-content>${esc(value)}</p>`;
  const body = lesson.type === 'interview' ? `
      ${lesson.help ? `<aside class="callout"><h2 data-guide-content>${esc(text.help.title)}</h2><p data-guide-content>${esc(text.help.text)}</p><a class="btn" href="${linkedPage(lesson.help).href}" data-guide-content>${esc(text.help.button)}</a></aside>` : ''}
      ${text.sections.map(section => `<section data-guide-content><h2>${esc(section.title)}</h2><p>${esc(section.text)}</p></section>`).join('')}
      ${lesson.tool ? `<aside class="callout tool"><h2 data-guide-content>${esc(text.tool.title)}</h2><p data-guide-content>${esc(text.tool.text)}</p><div class="button-row"><a class="btn" href="${esc(safeURL(lesson.tool.url))}" target="_blank" rel="noopener noreferrer">Open the drawing board</a>${lesson.tool.source ? `<a class="btn quiet" href="${esc(safeURL(lesson.tool.source))}" target="_blank" rel="noopener noreferrer">See the code</a>` : ''}</div></aside>` : ''}
      ${block('Practice questions', `<p class="hint">Answer aloud first, then open the suggested approach.</p>${questionList(item, lesson, text.questions)}`)}
      <aside class="callout" data-guide-content><h2>${esc(text.example.label)}</h2><p>${esc(text.example.text)}</p></aside>
      ${block('Before you move on', checkList(item, lesson, text.check, 'c'))}` : `
      ${block('What to understand', text.explain ? `<p class="hint">Read the short version, then open the full explanation. Tick each one when you can explain it without notes.</p><button class="btn quiet" data-toggle-ideas aria-expanded="false">Open all explanations</button>${explainList(item, lesson, text)}` : `<p class="hint">Tick each one when you can explain it without notes.</p>${checkList(item, lesson, text.learn, 'l')}`)}
      ${lesson.patterns ? block('Patterns in this design', patternList(item, lesson)) : ''}
      <aside class="callout"><h2>How deep to go</h2><p><strong>${depthLabels[lesson.depth]}.</strong> <span>${depthNotes[lesson.depth]}</span></p>${guide(text.enough)}</aside>
      ${block('Build this', guide(text.build))}
      ${block('Test yourself', checkList(item, lesson, text.check, 'c'))}
      ${block('Study deeper later', guide(text.deeper))}`;
  return `<article class="lesson"><a class="back-link" href="#route/${item.id}">${icon('back')}<span>All topics</span></a>
    <header><p class="lesson-meta"><span data-guide-content>${esc(stage.level)}</span><span>${lessonLength(lesson)}</span><span>${index + 1} of ${item.lessons.length}</span></p><h1 data-guide-content>${esc(text.title)}</h1><p class="lead" data-guide-content>${esc(text.summary)}</p></header>
    ${lesson.words ? `<section class="words-first"><h2>Words to know first</h2>${wordList(item, lesson.words.map(id => findWord(item, id)), wordButton)}<p class="hint">Tap any word with dots under it to read more about it here.</p></section>` : ''}
    ${lesson.overview ? `<section><h2>The whole picture</h2>${figureHTML(lesson.overview, text.overview)}</section>` : ''}
    ${body}
    ${lesson.related ? `<section><h2>Related topics</h2><ul class="link-list">${lesson.related.map(linkedPage).filter(Boolean).map(page => `<li><a href="${page.href}"><span data-guide-content><strong>${esc(page.title)}</strong><small>${esc(page.place)}</small></span>${icon('next')}</a></li>`).join('')}</ul></section>` : ''}
    ${lesson.links?.length || lesson.files?.length ? `<section><h2>Study material</h2><ul class="link-list">${(lesson.links || []).map(link => `<li><a href="${esc(safeURL(link.url))}" target="_blank" rel="noopener noreferrer"><span data-guide-content>${esc(link.title)}</span>${icon('up')}</a></li>`).join('')}${(lesson.files || []).map(file => `<li><a href="${esc(file.path)}" download><span>${esc(file.title)}</span>${icon('download')}</a></li>`).join('')}</ul></section>` : ''}
    <div class="lesson-actions"><button class="btn" data-finish-lesson="${lesson.id}" data-route="${item.id}">${done ? next ? 'Next topic' : 'Back to the route' : next ? 'Mark done and continue' : 'Mark done'}</button>${done ? `<button class="btn secondary" data-reopen-lesson="${lesson.id}" data-route="${item.id}">Mark as not done</button>` : ''}${previous ? `<a class="btn quiet" href="${lessonURL(item, previous)}">Previous topic</a>` : ''}</div></article>`;
}
function askQuestion(id) {
  const item = careerRoutes.find(entry => entry.id === id);
  const all = item.lessons.flatMap(lesson => lessonText(item, lesson).questions || []);
  const shown = $('#modal').open ? $('#modal .asked')?.textContent : '';
  const pool = all.filter(entry => entry.question !== shown), pick = pool[Math.floor(Math.random() * pool.length)];
  openModal('Interview question', `<p class="asked" data-guide-content>${esc(pick.question)}</p><details class="question answer"><summary>Show the suggested approach</summary><p data-guide-content>${esc(pick.answer)}</p></details><div class="button-row"><button class="btn" data-random-question="${item.id}">Another question</button><button class="btn secondary" data-action="close-modal">Close</button></div>`);
}
function askPattern(id) {
  const item = careerRoutes.find(entry => entry.id === id), shown = $('#modal').open ? $('#modal .asked')?.textContent : '';
  const pool = patternCards(item).filter(card => card.signal !== shown), pick = pool[Math.floor(Math.random() * pool.length)];
  openModal('Which pattern fits?', `<p class="asked" data-guide-content>${esc(pick.signal)}</p><details class="question answer"><summary>Show the pattern</summary><div><p><strong data-guide-content>${esc(pick.title)}</strong></p>${factList({ move: pick.move, cost: pick.cost, remember: pick.remember })}<p><a href="${pick.href}">Read the full explanation</a></p></div></details><div class="button-row"><button class="btn" data-random-pattern="${item.id}">Another one</button><button class="btn secondary" data-action="close-modal">Close</button></div>`);
}
// A link such as #route/system-design/pattern-read/2 opens the second idea of that lesson.
function showLinkedIdea() {
  const [page, , , index] = location.hash.slice(1).split('/'), idea = page === 'route' && /^\d+$/.test(index) && document.getElementById(`idea-${index}`);
  if (idea) { $('.idea-more', idea).open = true; idea.scrollIntoView({ behavior: 'instant' }); }
}
function searchRoutes(needle) {
  const words = careerRoutes.flatMap(item => (item.words || []).filter(word => word.name.toLowerCase().includes(needle)).map(word => ({ href: wordURL(item, word), place: routeText(item).title, title: word.name, text: routeText(item).words[word.id] })));
  return words.concat(careerRoutes.flatMap(item => item.lessons.filter(lesson => JSON.stringify(lessonText(item, lesson)).toLowerCase().includes(needle)).map(lesson => ({ href: lessonURL(item, lesson), place: routeText(item).title, title: lessonText(item, lesson).title, text: lessonText(item, lesson).summary }))));
}
function handleRouteClick(el) {
  const { route: id, finishLesson, reopenLesson, randomQuestion, randomPattern, word } = el.dataset;
  if (word) { showWord(careerRoutes.find(entry => entry.id === id), word); return true; }
  if (el.hasAttribute('data-toggle-ideas')) {
    const open = el.getAttribute('aria-expanded') !== 'true';
    document.querySelectorAll('.idea-more').forEach(idea => { idea.open = open; });
    el.setAttribute('aria-expanded', open); el.textContent = ui(open ? 'Close all explanations' : 'Open all explanations');
    return true;
  }
  if (randomQuestion) { askQuestion(randomQuestion); return true; }
  if (randomPattern) { askPattern(randomPattern); return true; }
  if (reopenLesson) { const saved = routeState(id); saved.done = saved.done.filter(entry => entry !== reopenLesson); persist(); render(); return true; }
  if (finishLesson) {
    const item = careerRoutes.find(entry => entry.id === id), saved = routeState(id);
    const next = item.lessons[item.lessons.findIndex(lesson => lesson.id === finishLesson) + 1];
    if (!saved.done.includes(finishLesson)) { saved.done.push(finishLesson); persist(); notify(saved.done.length === item.lessons.length ? 'You finished the whole route.' : 'Topic done. Nice work.'); }
    location.hash = next ? lessonURL(item, next) : `#route/${id}`;
    return true;
  }
  return false;
}
function handleRouteChange(el) {
  if (el.id === 'pace') { state.pace = Number(el.value); persist(); render(); $('#pace').focus({ preventScroll: true }); }
  if (el.dataset.routeCheck) { const saved = routeState(el.dataset.route), key = el.dataset.routeCheck; saved.checks = saved.checks.filter(entry => entry !== key); if (el.checked) saved.checks.push(key); persist(); }
}
function handleRouteInput(el) {
  if (el.id !== 'word-filter') return;
  const needle = el.value.trim().toLowerCase(), entries = [...document.querySelectorAll('.word-list [data-find]')];
  entries.forEach(entry => { entry.hidden = !`${entry.dataset.find} ${entry.textContent.toLowerCase()}`.includes(needle); });
  $('#word-none').hidden = entries.some(entry => !entry.hidden);
}
