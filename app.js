'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const icon = (name, extra = '') => `<svg class="icon ${extra}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const uid = () => crypto.randomUUID();
const storageKey = 'fieldwork.v1';
const preferences = { theme: document.documentElement.dataset.theme || 'dark', language: document.documentElement.dataset.language || 'en' };
function savePreferences() {
  try { localStorage.setItem('fieldwork.preferences.v1', JSON.stringify(preferences)); }
  catch { notify('Browser storage is unavailable. Changes will last for this session.'); }
}
function syncPreferences() {
  document.documentElement.dataset.theme = preferences.theme;
  document.documentElement.dataset.language = preferences.language;
  document.documentElement.lang = preferences.language === 'hinglish' ? 'hi-Latn' : 'en';
  $('#language-toggle').setAttribute('aria-checked', String(preferences.language === 'hinglish'));
  $('#language-toggle').setAttribute('aria-label', ui('Read in Hinglish'));
  $('#theme-toggle').setAttribute('aria-checked', String(preferences.theme === 'dark'));
  $('#theme-toggle').setAttribute('aria-label', ui('Dark mode'));
  $('#theme-label').textContent = ui(preferences.theme === 'dark' ? 'Dark' : 'Light');
  document.querySelector('meta[name="theme-color"]').content = preferences.theme === 'dark' ? '#14161c' : '#ffffff';
}
function selectBookLanguage() {
  const translation = languages[preferences.language] || {};
  book = { ...originalBook, title: translation.title || originalBook.title,
    chapters: originalBook.chapters.map(chapter => ({ ...chapter, ...translation.chapters?.[chapter.id] })),
    sources: originalBook.sources.map((source, i) => ({ ...source, note: translation.sourceNotes?.[i] || source.note })) };
}
$('#theme-toggle').addEventListener('click', () => {
  preferences.theme = preferences.theme === 'dark' ? 'light' : 'dark';
  syncPreferences(); savePreferences();
});
$('#language-toggle').addEventListener('click', () => {
  preferences.language = preferences.language === 'en' ? 'hinglish' : 'en';
  syncPreferences(); savePreferences();
  if (originalBook) {
    const draft = $('#add-task input')?.value;
    selectBookLanguage(); render();
    if (draft !== undefined && $('#add-task input')) $('#add-task input').value = draft;
  }
  localizeUI(document.body);
});
syncPreferences();
localizeUI(document.body);
const pages = { overview: 'Home', booklet: 'Job guide', routes: 'Career routes', planner: 'Study plan', applications: 'Applications' };
const defaultTasks = [
  { id: 'learn', title: 'Study a concept', detail: 'Read the explanation, then try an exercise.', duration: '45 min' },
  { id: 'proof', title: 'Improve your work', detail: 'Update a project or strengthen a resume bullet.', duration: '45 min' },
  { id: 'apply', title: 'Review a relevant opening', detail: 'Read the requirements and tailor your application.', duration: '30 min' }
];
let state = { saved: [], completed: [], chapterChecks: [], reading: 0, days: {}, customTasks: [], applications: [], focusTimer: null, routes: {}, pace: 8 };
try {
  const stored = JSON.parse(localStorage.getItem(storageKey));
  if (stored && typeof stored === 'object') {
    for (const key of ['saved', 'completed', 'chapterChecks']) if (Array.isArray(stored[key])) state[key] = stored[key].filter(v => typeof v === 'string');
    for (const key of ['customTasks', 'applications']) if (Array.isArray(stored[key])) state[key] = stored[key].filter(v => v && typeof v.id === 'string');
    if (stored.routes && typeof stored.routes === 'object' && !Array.isArray(stored.routes)) state.routes = stored.routes;
    if (Number.isInteger(stored.pace)) state.pace = stored.pace;
    if (stored.focusTimer && typeof stored.focusTimer === 'object') state.focusTimer = stored.focusTimer;
    if (Number.isInteger(stored.reading)) state.reading = Math.max(0, stored.reading);
    if (stored.days && typeof stored.days === 'object' && !Array.isArray(stored.days)) state.days = stored.days;
  }
} catch { /* The platform also works for the current session without browser storage. */ }
let book, originalBook, languages = {}, resources = [], toastTimeout;
let selectedDate = todayKey(), firstRender = true;
let timer = { end: Number.isFinite(state.focusTimer?.end) ? state.focusTimer.end : null, remaining: Number.isFinite(state.focusTimer?.remaining) ? Math.max(0, Math.min(1500, state.focusTimer.remaining)) : 1500, interval: null };

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function dateLabel(date = new Date()) { return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }); }
function dateText(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return '—';
  return new Date(`${value}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
function route() { const path=location.hash.slice(1).split('/')[0];return path==='resources'?'booklet':path==='route'?'routes':Object.hasOwn(pages,path)?path:'overview'; }
function notify(message) {
  const el = $('#toast'); el.textContent = ui(message); el.classList.add('visible');
  clearTimeout(toastTimeout); toastTimeout = setTimeout(() => el.classList.remove('visible'), 3500);
}
function persist() {
  state.focusTimer = { end: timer.end, remaining: timer.remaining };
  try { localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch { notify('Browser storage is unavailable. Changes will last for this session.'); }
}
function doneFor(date = selectedDate) { return Array.isArray(state.days[date]) ? state.days[date] : []; }
function tasksFor(date = selectedDate) { return [...defaultTasks, ...state.customTasks.filter(t => t.date === date)]; }
function completedToday() { return tasksFor(todayKey()).filter(t => doneFor(todayKey()).includes(t.id)).length; }
function heading(title, subtitle, aside = '') {
  return `<div class="page-heading"><div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div>${aside}</div>`;
}
function taskList(date = selectedDate) {
  return `<ul class="task-list">${tasksFor(date).map(t => {
    const done = doneFor(date).includes(t.id);
    return `<li class="${done ? 'done' : ''}"><label ${t.date ? 'data-user-content' : ''}><input type="checkbox" data-task="${esc(t.id)}" data-date="${date}" ${done ? 'checked' : ''}><span><strong>${esc(t.title)}</strong>${t.detail ? `<small>${esc(t.detail)}</small>` : ''}</span></label>${t.duration ? `<span class="duration">${esc(t.duration)}</span>` : ''}${t.date ? `<button class="icon-button" data-delete-task="${esc(t.id)}" data-user-content aria-label="${esc(ui('Delete task: ') + t.title)}">${icon('trash')}</button>` : ''}</li>`;
  }).join('')}</ul>`;
}

function overview() {
  const nextChapter = book.chapters.findIndex(chapter => !state.completed.includes(chapter.id));
  const due = state.applications.filter(a => a.followup && a.followup <= todayKey() && a.status !== 'Closed').length;
  const total = tasksFor(todayKey()).length;
  return `${heading('What do you want to work on?', 'Learn the skills for a role, or get your resume and applications ready.')}
    <div class="start-grid">${careerRoutes.map(routeCard).join('')}
      <section class="card start-card"><h2><a href="#booklet">Job guide</a></h2><p>Resume, profiles, applications, and recruiters. Useful for any role, with templates you can copy.</p>
        <div class="card-progress">${progressBar(state.completed.length, book.chapters.length, 'Guide progress')}<span>${state.completed.length} of ${book.chapters.length} chapters finished</span></div>
        ${nextChapter >= 0 ? `<p class="next-up"><span>Next up</span> <strong data-guide-content>${esc(book.chapters[nextChapter].title)}</strong></p>` : ''}
        <div class="button-row"><button class="btn" data-chapter="${Math.max(0, nextChapter)}">${state.completed.length ? 'Continue' : 'Start guide'}</button><button class="btn secondary" data-chapter="${book.chapters.findIndex(chapter => chapter.id === 'fresher-actions')}">I have no experience yet</button></div></section></div>
    <div class="home-lower"><section><div class="section-heading"><h2>Today</h2><span>${completedToday()} of ${total} done</span></div>${taskList(todayKey())}<a class="text-link" href="#planner">Open study plan</a></section>
      <section><div class="section-heading"><h2>Applications</h2></div><p>${state.applications.length ? `${state.applications.length} ${state.applications.length === 1 ? 'role' : 'roles'} saved` : 'Save the roles you apply for and see when to follow up.'}</p>${due ? `<p class="due"><strong>${due} to follow up today</strong></p>` : ''}<a class="text-link" href="#applications">Open applications</a></section></div>`;
}
function prose(text) { return esc(text).replace(/\[S(\d+)\]/g, (_, n) => `<a href="#source-S${n}" data-source="S${n}" aria-label="Source ${n}">[${n}]</a>`); }
function reader() {
  const c = book.chapters[state.reading], done = state.completed.includes(c.id), last = state.reading === book.chapters.length - 1;
  const files = resources.filter(r => r.chapters.includes(c.id));
  const checked = c.checklist.filter((_, i) => state.chapterChecks.includes(`${c.id}:${i}`)).length;
  return `<div class="reader"><nav class="contents" aria-label="Guide chapters"><h2>Job guide</h2><p>${state.completed.length} of ${book.chapters.length} chapters finished</p>${progressBar(state.completed.length, book.chapters.length, 'Guide progress')}
      <ul>${book.chapters.map((ch, i) => `<li><button data-chapter="${i}" ${i === state.reading ? 'aria-current="step"' : ''}><span class="topic-state ${state.completed.includes(ch.id) ? 'done' : ''}">${state.completed.includes(ch.id) ? icon('check') : ''}</span><span data-guide-content>${esc(ch.title)}</span></button></li>`).join('')}</ul>
      <a class="text-link" href="resources/files/job-ready-playbook.pdf" download>Download PDF</a><button class="text-link" data-action="view-sources">Sources</button></nav>
    <article class="lesson"><label class="chapter-picker"><span>Choose a chapter</span><select class="input" id="chapter-picker" data-guide-content>${book.chapters.map((ch, i) => `<option value="${i}" ${i === state.reading ? 'selected' : ''}>${i + 1}. ${esc(ch.title)}</option>`).join('')}</select></label>
      <header><p class="lesson-meta"><span data-guide-content>${esc(c.label)}</span><span>${c.minutes} min read</span><span>${state.reading + 1} of ${book.chapters.length}</span></p><h1 data-guide-content>${esc(c.title)}</h1><p class="lead" data-guide-content>${esc(c.intro)}</p></header>
      ${c.sections.map(section => `<section data-guide-content><h2>${esc(section.title)}</h2><p>${prose(section.text)}</p></section>`).join('')}
      ${c.example ? `<aside class="callout" data-guide-content><h2>${esc(c.example.label)}</h2><p>${esc(c.example.text)}</p></aside>` : ''}
      ${c.copyBlocks ? `<section><h2>Templates to save on your phone</h2><p data-guide-content>${esc(c.copyNote)}</p>${c.copyBlocks.map(block => `<div class="callout"><h3 data-guide-content>${esc(block.label)}</h3><p class="template" data-guide-content>${esc(block.text)}</p><button class="btn secondary" data-copy-block="${esc(block.id)}">Copy template</button></div>`).join('')}</section>` : ''}
      <section><div class="section-heading"><h2>Things to do</h2><span>${checked} of ${c.checklist.length} checked</span></div><ul class="check-list">${c.checklist.map((text, i) => { const key = `${c.id}:${i}`; return `<li><label><input type="checkbox" data-chapter-check="${key}" ${state.chapterChecks.includes(key) ? 'checked' : ''}><span data-guide-content>${esc(text)}</span></label></li>`; }).join('')}</ul></section>
      ${files.length ? `<section><h2>Files for this chapter</h2><ul class="link-list">${files.map(file => `<li><a href="${esc(file.path)}" download><span><strong>${esc(file.title)}</strong><small>${esc(file.description)}</small></span>${icon('download')}</a></li>`).join('')}</ul></section>` : ''}
      ${last ? `<section>${sourcesHTML()}</section>` : ''}
      <div class="lesson-actions"><button class="btn" data-action="complete-chapter">${done ? last ? 'Back to home' : 'Next chapter' : last ? 'Finish guide' : 'Mark done and continue'}</button>${done ? '<button class="btn secondary" data-action="uncomplete">Mark as not done</button>' : ''}${state.reading ? `<button class="btn quiet" data-chapter="${state.reading - 1}">Previous chapter</button>` : ''}</div></article></div>`;
}
function sourcesHTML(includeTitle = true) {
  return `${includeTitle?'<h2>Sources</h2>':''}<p>These pages were checked on 15 November 2026. Job sites can change their filters. Follow the instructions in the listing you are applying to. The study routine and application targets in this guide are suggestions you can adjust.</p>${book.sources.map(source=>`<div class="source-item" id="source-${source.id}"><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">[${source.id.slice(1)}] ${esc(source.title)} ${icon('up')}</a><p data-guide-content>${esc(source.note)}</p></div>`).join('')}`;
}
function searchGuide(query) {
  if (!query) { focusSearch(); return; }
  const needle = query.toLowerCase();
  const chapters = book.chapters.filter(chapter => [chapter.title, chapter.intro, ...chapter.sections.flatMap(section => [section.title, section.text]), ...chapter.checklist, chapter.example?.text || '', ...(chapter.copyBlocks || []).flatMap(block => [block.label, block.text])].join(' ').toLowerCase().includes(needle))
    .map(chapter => ({ href: `#booklet/${chapter.id}`, place: ui('Job guide'), title: chapter.title, text: chapter.intro }));
  const matches = [...searchRoutes(needle), ...chapters];
  openModal('Search results', `<p>${matches.length} ${matches.length === 1 ? 'result' : 'results'} for “${esc(query)}”</p>${matches.length ? `<ul class="search-results" data-guide-content>${matches.map(match => `<li><a href="${match.href}"><small>${esc(match.place)}</small><strong>${esc(match.title)}</strong><span>${esc(match.text)}</span></a></li>`).join('')}</ul>` : '<p>Try a word such as resume, RAG, or interviews.</p>'}`);
}
function planner() {
  const tasks = tasksFor(), done = tasks.filter(t => doneFor().includes(t.id)).length;
  return `${heading('Study plan', 'Check off what you finish. You can add tasks for any date.')}
    <div class="planner-grid"><section><div class="section-heading"><h2>Daily tasks</h2><input class="input" id="plan-date" aria-label="Choose study plan date" type="date" value="${selectedDate}"></div><div class="card-progress">${progressBar(done, tasks.length, 'Daily tasks')}<span>${done} of ${tasks.length} done</span></div>${taskList()}<form class="inline-form" id="add-task"><input class="input" name="title" aria-label="New study task" placeholder="Add a study task" required maxlength="120"><button class="btn">Add</button></form><p class="hint">The three daily prompts repeat each day. Extra tasks belong to the date you choose.</p></section>
    <section class="card timer"><h2>Focus timer</h2><p>Set aside 25 minutes for one task. Pause the timer if you need a break.</p><div class="timer-number" id="timer-display" role="timer" aria-label="Focus time remaining">${timerText()}</div><div class="button-row"><button class="btn" data-action="timer-toggle" id="timer-toggle">${timer.end ? 'Pause session' : timer.remaining === 1500 ? 'Start a session' : 'Resume session'}</button><button class="btn secondary" data-action="timer-reset">Reset</button></div><p class="hint" id="timer-status" aria-live="polite">${timer.end ? 'Your focus session is running.' : ''}</p></section></div>`;
}
function safeURL(value) { try { const u = new URL(value); return ['http:', 'https:'].includes(u.protocol) ? u.href : ''; } catch { return ''; } }
function applications() {
  const apps = state.applications;
  return `${heading('Applications', 'Record the roles you apply for and when you want to follow up.', apps.length ? '<button class="btn" data-action="add-job">Add application</button>' : '')}
    ${apps.length ? `<ul class="job-list" data-user-content>${apps.map(a => `<li class="card"><div class="job-main"><h2>${safeURL(a.url) ? `<a href="${esc(safeURL(a.url))}" target="_blank" rel="noopener noreferrer">${esc(a.role)}</a>` : esc(a.role)}</h2><p>${esc(a.company)}</p>${a.notes ? `<p class="job-notes">${esc(a.notes)}</p>` : ''}</div>
      <dl><div><dt>${esc(ui('Added'))}</dt><dd>${dateText(a.date)}</dd></div><div><dt>${esc(ui('Follow up'))}</dt><dd>${dateText(a.followup)}</dd></div></dl>
      <div class="job-actions"><select class="input" aria-label="${esc(ui(`Status for ${a.role} at ${a.company}`))}" data-status="${esc(a.id)}">${['Saved', 'Applied', 'Interview', 'Offer', 'Closed'].map(s => `<option value="${s}" ${a.status === s ? 'selected' : ''}>${esc(ui(s))}</option>`).join('')}</select><button class="btn secondary" data-edit-job="${esc(a.id)}" aria-label="${esc(ui('Edit ') + a.role)}">${esc(ui('Edit'))}</button><button class="icon-button" data-remove-job="${esc(a.id)}" aria-label="${esc(ui('Remove ') + a.role)}">${icon('trash')}</button></div></li>`).join('')}</ul><button class="btn secondary" data-action="export-jobs">Export CSV</button>` : `<div class="empty-state"><h2>No applications yet.</h2><p>Save an opening here, then update its status as you hear back.</p><button class="btn" data-action="add-job">Add an application</button></div>`}
    <p class="hint">Adding a role here does not apply for the job. Your records stay in this browser; export a copy if you want a backup.</p>`;
}
function render(focus = false) {
  if (!book) return;
  const current = route(), { item, lesson } = current === 'routes' ? currentRoute() : {};
  const title = item ? routeText(item).title : ui(pages[current]);
  document.title = `${lesson ? `${lessonText(item, lesson).title} · ` : ''}${title} · Fieldwork`;
  $('#route-links').innerHTML = careerRoutes.map(entry => `<a href="#route/${entry.id}" data-guide-content ${entry === item ? 'aria-current="page"' : ''}>${esc(routeText(entry).title)}</a>`).join('');
  document.querySelectorAll('[data-nav]').forEach(el => { if (el.dataset.nav === current) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current'); });
  $('#main').innerHTML = ({ overview, booklet: reader, routes: routesPage, planner, applications })[current]();
  localizeUI(document.body);
  if (focus) { $('#main').focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'instant' }); }
  if (focus || firstRender) { showLinkedIdea(); firstRender = false; }
}
function showChapter(index) {
  if (!Number.isInteger(index) || index < 0 || index >= book.chapters.length) return;
  if($('#modal').open)$('#modal').close();
  state.reading = index; persist();
  const hash=`#booklet/${book.chapters[index].id}`;
  if(location.hash!==hash)location.hash=hash;else render(true);
}
function openModal(title, body) {
  const modal = $('#modal');
  modal.innerHTML = `<div class="modal-header"><h2 id="modal-title">${title}</h2><button class="icon-button" data-action="close-modal" aria-label="Close dialog">${icon('close')}</button></div>${body}`;
  localizeUI(modal);
  modal.showModal();
}

function jobModal(id) {
  const a = state.applications.find(a=>a.id===id) || {};
  openModal(id?'Edit application':'Add application', `<p class="modal-desc">Add the role and any details you want to keep.</p><form id="job-form" data-id="${esc(id || '')}"><label class="form-field">Job title<input class="input" name="role" value="${esc(a.role || '')}" placeholder="e.g. Software Engineer" required maxlength="100"></label><label class="form-field">Company<input class="input" name="company" value="${esc(a.company || '')}" placeholder="Company name" required maxlength="100"></label><label class="form-field">Job posting URL <small>Optional · an http or https link</small><input class="input" name="url" type="url" value="${esc(a.url || '')}" placeholder="https://…" maxlength="2000"></label><div class="form-row"><label class="form-field">Status<select class="input" name="status">${['Saved','Applied','Interview','Offer','Closed'].map(s=>`<option value="${s}" ${(a.status||'Saved')===s?'selected':''}>${esc(ui(s))}</option>`).join('')}</select></label><label class="form-field">Follow-up date<input class="input" name="followup" type="date" value="${esc(a.followup || '')}"></label></div><label class="form-field">Notes / resume version<textarea class="input" name="notes" rows="2" maxlength="500" placeholder="Resume version, contact details, or the next step">${esc(a.notes || '')}</textarea></label><p class="form-error" id="job-error" role="alert"></p><div class="form-actions"><button class="btn secondary" type="button" data-action="close-modal">Cancel</button><button class="btn" type="submit">Save application</button></div></form>`);
}


function download(blob,name) {
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href=url; link.download=name; document.body.appendChild(link); link.click(); link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
}

function saveJob(form) {
  const d = new FormData(form), id = form.dataset.id, existing = state.applications.find(a=>a.id===id);
  const role = d.get('role').trim(), company = d.get('company').trim(), url = d.get('url').trim();
  if (!role || !company) { $('#job-error').textContent=ui('Add both the job title and company.'); return; }
  if (url && !safeURL(url)) { $('#job-error').textContent=ui('Use a complete http or https job posting URL.'); return; }
  const job = {id:existing?.id || uid(),date:existing?.date || todayKey(),role,company,url,status:d.get('status'),followup:d.get('followup'),notes:d.get('notes').trim()};
  if(existing)state.applications=state.applications.map(a=>a.id===id?job:a);else state.applications.unshift(job);
  persist(); $('#modal').close(); render(); notify(existing?'Application updated.':'Application saved.');
}
function timerRemaining() { return timer.end ? Math.max(0,Math.ceil((timer.end-Date.now())/1000)) : timer.remaining; }
function timerText() { const t=timerRemaining(); return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`; }
function tick() {
  if ($('#timer-display')) $('#timer-display').textContent=timerText();
  if (timer.end && timerRemaining()===0) {
    clearInterval(timer.interval);timer.end=null;timer.remaining=0;persist();
    notify('Focus session complete. Take a break when you are ready.');
    if(route()==='planner'){render();$('#timer-status').textContent=ui('Session complete. Take a break, then reset when you are ready.');}
  }
}
function toggleTimer() {
  if(timer.end){timer.remaining=timerRemaining();timer.end=null;clearInterval(timer.interval);}
  else {if(timer.remaining===0)timer.remaining=1500;timer.end=Date.now()+timer.remaining*1000;timer.interval=setInterval(tick,1000);}
  persist();render();
}
function exportJobs() {
  // Neutralise spreadsheet formulas in user-entered cells before CSV export.
  const cell = value => {let s=String(value||'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return `"${s.replace(/"/g,'""')}"`;};
  const rows = [['Company','Role','URL','Added','Status','Follow-up','Notes'],...state.applications.map(a=>[a.company,a.role,a.url,a.date,a.status,a.followup,a.notes])];
  download(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),'fieldwork-applications.csv');
}

document.addEventListener('click',async event=>{
  const el = event.target.closest('button, a'); if(!el)return;
  if(el.classList.contains('skip-link')){event.preventDefault();$('#main').focus();$('#main').scrollIntoView();return;}
  if(handleRouteClick(el))return;
  if(el.dataset.copyBlock){const block=book.chapters[state.reading].copyBlocks?.find(item=>item.id===el.dataset.copyBlock);if(block){try{await navigator.clipboard.writeText(block.text);notify('Template copied. Replace the brackets with your details.');}catch{openModal('Copy template',`<label class="form-field">Select and copy this text<textarea class="input" rows="7" readonly>${esc(block.text)}</textarea></label><div class="form-actions"><button class="btn secondary" data-action="close-modal">Close</button></div>`);}}return;}
  if(el.dataset.chapter!==undefined){showChapter(Number(el.dataset.chapter));return;}
  if(el.dataset.editJob){jobModal(el.dataset.editJob);return;}
  if(el.dataset.removeJob){
    const id=el.dataset.removeJob;
    openModal('Remove this application?',`<p class="modal-desc">This removes the entry from your personal tracker. It does not withdraw an application submitted to an employer.</p><div class="form-actions"><button class="btn secondary" data-action="close-modal">Keep it</button><button class="btn" data-confirm-remove-job="${esc(id)}">Remove entry</button></div>`);return;
  }
  if(el.dataset.confirmRemoveJob){state.applications=state.applications.filter(a=>a.id!==el.dataset.confirmRemoveJob);persist();$('#modal').close();render();notify('Tracker entry removed.');return;}
  if(el.dataset.deleteTask){state.customTasks=state.customTasks.filter(t=>t.id!==el.dataset.deleteTask);persist();render();return;}
  if(el.dataset.source){event.preventDefault();openModal('Sources',`<div class="source-list">${sourcesHTML(false)}</div><div class="form-actions"><button class="btn" data-action="close-modal">Close</button></div>`);setTimeout(()=>$(`#source-${el.dataset.source}`,$('#modal'))?.scrollIntoView({block:'nearest'}),0);return;}
  switch(el.dataset.action){
    case 'close-modal':$('#modal').close();break;
    case 'complete-chapter':{
      const c=book.chapters[state.reading];if(!state.completed.includes(c.id))state.completed.push(c.id);persist();
      if(state.reading<book.chapters.length-1)showChapter(state.reading+1);else{location.hash='overview';notify(state.completed.length===book.chapters.length?`You have finished all ${book.chapters.length} chapters.`:'Chapter marked as finished.');}break;
    }
    case 'uncomplete':state.completed=state.completed.filter(id=>id!==book.chapters[state.reading].id);persist();render();break;
    case 'view-sources':openModal('Sources',`<div class="source-list">${sourcesHTML(false)}</div><div class="form-actions"><button class="btn" data-action="close-modal">Close</button></div>`);break;
    case 'add-job':jobModal();break;
    case 'export-jobs':exportJobs();break;
    case 'timer-toggle':toggleTimer();break;
    case 'timer-reset':clearInterval(timer.interval);timer={end:null,remaining:1500,interval:null};persist();render();break;
  }
});
document.addEventListener('change',event=>{
  const el=event.target;
  handleRouteChange(el);
  if(el.dataset.chapterCheck){const key=el.dataset.chapterCheck;state.chapterChecks=el.checked?[...new Set([...state.chapterChecks,key])]:state.chapterChecks.filter(value=>value!==key);persist();render();$(`[data-chapter-check="${CSS.escape(key)}"]`)?.focus({preventScroll:true});}
  if(el.dataset.task){const date=el.dataset.date,done=doneFor(date);state.days[date]=el.checked?[...new Set([...done,el.dataset.task])]:done.filter(id=>id!==el.dataset.task);persist();render();$(`[data-task="${CSS.escape(el.dataset.task)}"]`)?.focus({preventScroll:true});}
  if(el.dataset.status){state.applications=state.applications.map(a=>a.id===el.dataset.status?{...a,status:el.value}:a);persist();notify('Application status updated.');}
  if(el.id==='chapter-picker')showChapter(Number(el.value));
  if(el.id==='plan-date' && el.value){selectedDate=el.value;render();}

});
document.addEventListener('input',event=>handleRouteInput(event.target));
document.addEventListener('submit',event=>{
  if(event.target.id==='global-search'){event.preventDefault();searchGuide(new FormData(event.target).get('q').trim());}
  if(event.target.id==='job-form'){event.preventDefault();saveJob(event.target);}
  if(event.target.id==='add-task'){event.preventDefault();const title=new FormData(event.target).get('title').trim();if(!title)return;state.customTasks.push({id:uid(),title,date:selectedDate});persist();render();$('input[name="title"]')?.focus();}
});
function focusSearch(){ $('#global-search').classList.add('expanded'); $('#global-search input').focus(); }
$('.search-trigger').addEventListener('click',()=>{const form=$('#global-search');if(form.q.value.trim())searchGuide(form.q.value.trim());else focusSearch();});
document.addEventListener('keydown',event=>{
  if(event.key==='/' && !['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName) && !$('#modal').open){event.preventDefault();focusSearch();}
  if(event.key==='Escape')$('#global-search').classList.remove('expanded');
});
function chapterFromHash(){if(!book||route()!=='booklet')return;const id=location.hash.slice(1).split('/')[1],index=book.chapters.findIndex(chapter=>chapter.id===id);if(index>=0){state.reading=index;persist();}}
window.addEventListener('hashchange',()=>{chapterFromHash();$('#global-search').classList.remove('expanded');if($('#modal').open)$('#modal').close();render(true);});
document.addEventListener('visibilitychange',()=>{if(!document.hidden && timer.end)tick();});

async function init(){
  try {
    const responses=await Promise.all([fetch('resources/booklet.json'),fetch('resources/manifest.json'),fetch('resources/languages.json')]);
    if(responses.some(response=>!response.ok))throw new Error('Guide files could not be loaded');
    [originalBook,resources,languages]=await Promise.all(responses.map(response=>response.json()));
    await loadCareerRoutes();
    selectBookLanguage();
    state.reading=Math.min(state.reading,book.chapters.length-1);
    chapterFromHash();
    state.completed=state.completed.filter(id=>book.chapters.some(chapter=>chapter.id===id));
    state.chapterChecks=state.chapterChecks.filter(key=>book.chapters.some(chapter=>chapter.checklist.some((_,i)=>key===`${chapter.id}:${i}`)));
    if(location.hash==='#resources')history.replaceState(null,'','#booklet');
    render();
    if(timer.end){tick();if(timer.end)timer.interval=setInterval(tick,1000);}
  } catch(error) {
    $('#main').innerHTML=`<div class="empty-state"><h2>The guide could not be loaded</h2><p>To preview the files locally, run <code>npm start</code> in the project folder and open <code>http://localhost:4173</code>.</p><a class="btn secondary" href="resources/files/job-ready-playbook.pdf">Open the PDF</a></div>`;
    localizeUI(document.body);
    console.error('Could not load the guide:',error);
  }
}
init();
