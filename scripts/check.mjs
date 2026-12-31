import { readFile, access } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import diagrams from '../diagrams.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const book = JSON.parse(await readFile(resolve(root, 'resources/booklet.json')));
const languages = JSON.parse(await readFile(resolve(root, 'resources/languages.json')));
const resources = JSON.parse(await readFile(resolve(root, 'resources/manifest.json')));
assert.ok(book.chapters.length > 0);
assert.equal(new Set(book.chapters.map(c => c.id)).size, book.chapters.length);
assert.equal(new Set(resources.map(r => r.id)).size, resources.length);
const sourceIds = new Set(book.sources.map(s => s.id));
for (const chapter of book.chapters) {
  for (const key of ['id', 'title', 'label', 'intro']) assert.ok(chapter[key], `Missing ${key}`);
  assert.ok(chapter.sections.length && chapter.checklist.length && chapter.minutes > 0);
  if(chapter.copyBlocks) { assert.equal(new Set(chapter.copyBlocks.map(block=>block.id)).size,chapter.copyBlocks.length); for(const block of chapter.copyBlocks)assert.ok(block.id && block.label && block.text); }
  for (const match of JSON.stringify(chapter).matchAll(/\[(S\d+)\]/g)) assert.ok(sourceIds.has(match[1]), `Missing source ${match[1]}`);
}
for (const language of ['en', 'hinglish']) {
  const translations = languages[language];
  assert.ok(translations && translations.chapters);
  for (const chapter of book.chapters) {
    const translated = translations.chapters[chapter.id];
    if (language === 'en' && chapter.id !== 'fresher-actions') continue;
    assert.ok(translated, `Missing ${language} chapter ${chapter.id}`);
    for (const field of ['title', 'label', 'intro']) assert.ok(typeof translated[field] === 'string' && translated[field]);
    assert.equal(translated.sections.length, chapter.sections.length, `${language} section count for ${chapter.id}`);
    assert.equal(translated.checklist.length, chapter.checklist.length, `${language} checklist order must preserve saved state`);
    for (let i = 0; i < chapter.sections.length; i++) {
      assert.ok(translated.sections[i].title && translated.sections[i].text);
      assert.deepEqual(translated.sections[i].text.match(/\[S\d+\]/g), chapter.sections[i].text.match(/\[S\d+\]/g), 'Source references must survive translation');
    }
    assert.ok(translated.checklist.every(item => typeof item === 'string' && item));
    if (chapter.example) assert.ok(translated.example?.label && translated.example?.text);
    if (chapter.copyBlocks) assert.deepEqual(translated.copyBlocks.map(block => [block.id, block.text]), chapter.copyBlocks.map(block => [block.id, block.text]), 'Application templates stay in professional English');
    assert.ok(!Object.hasOwn(translated, 'id') && !Object.hasOwn(translated, 'minutes'), 'Translation cannot change chapter identity');
  }
  assert.ok(Object.keys(translations.chapters).every(id => book.chapters.some(chapter => chapter.id === id)));
  if (translations.sourceNotes) assert.equal(translations.sourceNotes.length, book.sources.length);
}
for (const resource of resources) {
  assert.ok(resource.path.startsWith('resources/files/') && !resource.path.includes('..'));
  assert.ok(resource.chapters.length && resource.chapters.every(id => book.chapters.some(chapter => chapter.id === id)), `Unattached file ${resource.id}`);
  await access(resolve(root, resource.path));
}
await access(resolve(root, 'resources/files/job-ready-playbook.pdf'));
const routeIds = JSON.parse(await readFile(resolve(root, 'resources/routes/index.json')));
assert.ok(routeIds.length && new Set(routeIds).size === routeIds.length, 'Route list must have unique ids');
const routes = [];
let lessonCount = 0, diagramCount = 0;
// A diagram needs a clean layout, a caption in both languages, and one written step for each number on its arrows.
function checkDiagram(spec, figures, at) {
  assert.deepEqual(diagrams.layoutDiagram(spec).problems, [], `Diagram problems in ${at}`);
  const steps = [...new Set(spec.edges.map(edge => edge[2]).filter(Boolean))].sort((a, b) => a - b);
  for (const figure of figures) assert.ok(figure?.caption && steps.every((step, i) => step === i + 1) && (figure.steps || []).length === steps.length && (figure.steps || []).every(Boolean), `Diagram caption or steps incomplete in ${at}`);
  diagramCount++;
}
for (const id of routeIds) {
  assert.match(id, /^[a-z0-9-]+$/, `Route id ${id} must be lowercase words joined by hyphens`);
  const route = JSON.parse(await readFile(resolve(root, `resources/routes/${id}.json`)));
  const at = lesson => `${id}/${lesson.id}`;
  assert.equal(route.id, id, `${id}.json must have the same id as its file name`);
  const stages = route.stages.map(stage => stage.id), lessons = route.lessons.map(lesson => lesson.id);
  assert.equal(new Set(stages).size, stages.length); assert.equal(new Set(lessons).size, lessons.length);
  const order = route.lessons.map(lesson => stages.indexOf(lesson.stage));
  assert.ok(order.every((stage, i) => stage >= 0 && stage >= (order[i - 1] ?? 0)), `${id}: lessons must follow the stage order`);
  for (const stage of stages) assert.ok(order.includes(stages.indexOf(stage)), `${id}: stage ${stage} has no lessons`);
  if (route.map) checkDiagram(route.map, [route.text.en.map, route.text.hinglish.map], `${id} map`);
  for (const link of route.links || []) assert.ok(link.title && link.url.startsWith('https://'), `Bad link in ${id}`);
  for (const lesson of route.lessons) {
    const both = ['en', 'hinglish'].map(language => route.text[language].lessons[lesson.id]);
    if (lesson.overview) checkDiagram(lesson.overview, both.map(own => own.overview), at(lesson));
    if (lesson.help) assert.ok(both.every(own => own.help?.title && own.help.text && own.help.button), `Help text incomplete in ${at(lesson)}`);
    if (lesson.diagrams) { assert.equal(lesson.diagrams.length, both[0].learn.length, `Diagram list does not match learn in ${at(lesson)}`); lesson.diagrams.forEach((spec, i) => { if (spec) checkDiagram(spec, both.map(own => own.explain[i].figure), `${at(lesson)} idea ${i + 1}`); }); }
    if (lesson.type === 'topic') both[0].explain?.forEach((idea, i) => {
      const other = both[1].explain[i], where = `${at(lesson)} idea ${i + 1}`;
      assert.equal(Boolean(idea.figure), Boolean(lesson.diagrams?.[i]), `Diagram and figure text must come together in ${where}`);
      assert.deepEqual(Object.keys(idea.facts || {}), Object.keys(other.facts || {}), `Facts differ between languages in ${where}`);
      assert.ok([...Object.values(idea.facts || {}), ...Object.values(other.facts || {})].every(Boolean) && Boolean(idea.example) === Boolean(other.example), `Facts or example incomplete in ${where}`);
      assert.deepEqual((idea.table ? [idea.table.head, ...idea.table.rows] : []).map(row => row.length), (other.table ? [other.table.head, ...other.table.rows] : []).map(row => row.length), `Tables differ between languages in ${where}`);
    });
    assert.ok(['topic', 'interview'].includes(lesson.type), `Unknown lesson type in ${at(lesson)}`);
    if (lesson.type === 'topic') assert.ok(lesson.hours > 0 && ['deep', 'working', 'optional'].includes(lesson.depth), `Hours or depth missing in ${at(lesson)}`);
    else assert.ok(lesson.minutes > 0, `Minutes missing in ${at(lesson)}`);
    for (const link of lesson.links || []) assert.ok(link.title && link.url.startsWith('https://'), `Bad link in ${at(lesson)}`);
    if (lesson.tool) assert.ok([lesson.tool.url, lesson.tool.source || lesson.tool.url].every(url => url.startsWith('https://')) && ['en', 'hinglish'].every(language => route.text[language].lessons[lesson.id].tool?.title && route.text[language].lessons[lesson.id].tool.text), `Tool incomplete in ${at(lesson)}`);
    for (const file of lesson.files || []) { assert.ok(file.path.startsWith('resources/files/') && !file.path.includes('..')); await access(resolve(root, file.path)); }
  }
  for (const language of ['en', 'hinglish']) {
    const text = route.text[language];
    assert.ok(text?.title && text.summary, `${id}: missing ${language} title or summary`);
    assert.deepEqual(Object.keys(text.stages).sort(), [...stages].sort(), `${id}: ${language} stages do not match`);
    assert.deepEqual(Object.keys(text.lessons).sort(), [...lessons].sort(), `${id}: ${language} lessons do not match`);
    for (const stage of Object.values(text.stages)) assert.ok(stage.level && stage.title && stage.text);
    for (const lesson of route.lessons) {
      const own = text.lessons[lesson.id], original = route.text.en.lessons[lesson.id];
      assert.ok(own.title && own.summary && own.check.length && own.check.length === original.check.length, `${language} text incomplete in ${at(lesson)}`);
      if (lesson.type === 'topic') assert.ok(own.enough && own.deeper && own.build && own.learn.length && own.learn.length === original.learn.length, `${language} text incomplete in ${at(lesson)}`);
      if (lesson.type === 'topic' && (own.explain || original.explain)) {
        assert.ok(own.explain?.length === original.learn.length && original.explain?.length === original.learn.length, `${language} needs one explanation for each learn item in ${at(lesson)}`);
        own.explain.forEach((idea, i) => assert.ok(idea.brief && idea.full.length === original.explain[i].full.length && idea.full.every(Boolean), `${language} explanation ${i + 1} incomplete in ${at(lesson)}`));
        if (lesson.code) assert.equal(lesson.code.length, original.learn.length, `Code list does not match learn in ${at(lesson)}`);
      }
      if (lesson.type === 'interview') {
        assert.ok(own.sections.length === original.sections.length && own.example.label && own.example.text && own.questions.length && own.questions.every(item => item.answer), `${language} text incomplete in ${at(lesson)}`);
        assert.deepEqual(own.questions.map(item => item.question), original.questions.map(item => item.question), 'Interview questions stay in English');
      }
    }
  }
  lessonCount += lessons.length; routes.push(route);
}
// Each word needs a meaning in both languages, a working pattern and an idea that explains it.
let wordCount = 0;
for (const route of routes) {
  const ids = new Set((route.words || []).map(word => word.id));
  assert.equal(ids.size, (route.words || []).length, `Duplicate word in ${route.id}`);
  for (const word of route.words || []) {
    assert.ok(word.name && route.text.en.words[word.id] && route.text.hinglish.words[word.id], `Word ${word.id} needs a name and a meaning in both languages`);
    assert.ok(route.text.en.lessons[word.lesson]?.learn?.[word.idea], `Word ${word.id} points to a missing idea`);
    for (const spelling of word.match || []) new RegExp(`^(?:${spelling})$`);
    wordCount++;
  }
  for (const lesson of route.lessons) for (const id of lesson.words || []) assert.ok(ids.has(id), `${route.id}/${lesson.id} uses the unknown word ${id}`);
}
// Links between routes and lessons must open a page that exists.
for (const route of routes) for (const lesson of route.lessons) {
  for (const link of [lesson.help, ...(lesson.related || [])].filter(Boolean)) { const target = routes.find(entry => entry.id === link.route); assert.ok(target && (!link.lesson || target.lessons.some(entry => entry.id === link.lesson)), `${route.id}/${lesson.id} links to a missing page`); }
  for (const [id, i] of lesson.patterns || []) assert.ok(route.text.en.lessons[id]?.explain?.[i]?.facts?.remember, `${route.id}/${lesson.id} names a missing pattern`);
}
// Study links on GitHub that are meant to be public. Any other profile or repository link fails the check. GitHub's own documentation at docs.github.com is fine.
const studyLinks = ['https://github.com/mohsinakh/sketchspace', 'https://github.com/karanpratapsingh/system-design', 'https://gist.github.com/jboner/2841832'];
const publicContent = studyLinks.reduce((text, link) => text.replaceAll(link, ''), JSON.stringify({book,resources,languages,routes}).replaceAll('\\n', ' ')) + await readFile(resolve(root,'index.html'),'utf8');
assert.ok(!/linkedin\.com\/in\/|(?<!docs\.)github\.com\/|mailto:|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(publicContent), 'Personal profile or email found in public content');
await access(resolve(root, 'assets/favicon.svg'));
console.log(`Checked ${routeIds.length} career ${routeIds.length === 1 ? 'route' : 'routes'} with ${lessonCount} topics, ${diagramCount} diagrams and ${wordCount} explained words, ${book.chapters.length} chapters, ${book.sources.length} source references, ${resources.length} resource files, both reading languages, and public content privacy.`);
