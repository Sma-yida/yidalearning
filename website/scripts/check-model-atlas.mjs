import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { axisDomain, comparableSeries, segments, rankChange, windowStart } from '../src/lib/atlas-trends.ts';

const data = JSON.parse(readFileSync(new URL('../src/data/model-atlas.json', import.meta.url), 'utf8'));
function unique(items, label) {
  const ids = new Set();
  for (const item of items) {
    assert.match(item.id, /^[a-z0-9-]+$/, `${label}: invalid stable ID`);
    assert(!ids.has(item.id), `${label}: duplicate ${item.id}`);
    ids.add(item.id);
  }
  return ids;
}
function date(value) {
  assert.match(value, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(new Date(value).toISOString().slice(0, 10), value, `Invalid date ${value}`);
  const today = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  assert(value <= today, `Future verification date: ${value}`);
}
assert.equal(data.schemaVersion, 4);
date(data.checkedAt);
const companies = unique(data.companies, 'companies');
const models = unique(data.models, 'models');
const sources = unique(data.sources, 'sources');
const scenarios = unique(data.scenarios, 'scenarios');
function refs(ids, valid, label) {
  assert(ids.length > 0, `Missing ${label}`);
  for (const id of ids) assert(valid.has(id), `Unknown ${label}: ${id}`);
}
function perspective(view) {
  assert(view.label?.trim() && view.text?.trim());
  refs(view.sourceIds, sources, 'opinion source'); date(view.checkedAt);
}
function recent(item) {
  assert(item.text?.trim()); refs(item.sourceIds, sources, 'recent action source'); date(item.checkedAt);
}
for (const source of data.sources) {
  assert.equal(new URL(source.url).protocol, 'https:');
  assert(['official', 'independent', 'curation'].includes(source.kind));
  date(source.checkedAt);
}
for (const company of data.companies) {
  refs(company.sourceIds, sources, 'company source');
  const profile = company.profile;
  for (const field of ['type', 'intro', 'assessment']) assert(profile[field]?.trim(), `${company.id}: missing ${field}`);
  refs(profile.sourceIds, sources, 'profile source');
  date(profile.checkedAt);
  perspective(profile.outsideView); recent(profile.recent);
  assert(profile.people.length > 0);
  for (const person of profile.people) {
    assert(person.name?.trim() && person.role?.trim() && person.bio?.trim());
    refs(person.sourceIds, sources, 'person source'); date(person.checkedAt);
    if (person.x !== null) assert.match(person.x, /^https:\/\/x\.com\/[a-zA-Z0-9_]+$/);
  }
  for (const product of company.products) {
    for (const field of ['name','kind','description','assessment','tradeoff']) assert(product[field]?.trim());
    refs(product.sourceIds, sources, 'product review source'); date(product.checkedAt);
  }
  for (const field of ['standing','strength','tradeoff']) assert(profile.review[field]?.trim());
  refs(profile.review.sourceIds, sources, 'company review source'); date(profile.review.checkedAt);
  const roadmap = profile.roadmap;
  assert(['unannounced','announced'].includes(roadmap.status));
  assert(roadmap.note?.trim()); refs(roadmap.sourceIds, sources, 'roadmap source'); date(roadmap.checkedAt);
  if (roadmap.status === 'unannounced') {
    assert.equal(roadmap.name, null, 'Do not invent an unannounced model');
    assert.equal(roadmap.window, null, 'Unknown release windows must remain null');
  } else assert(roadmap.name?.trim() && roadmap.window?.trim());
  for (const item of profile.milestones) {
    assert(item.title?.trim() && item.window?.trim() && item.note?.trim());
    refs(item.sourceIds, sources, 'announced milestone source');
  }
  const covered = new Set();
  for (const series of profile.series) {
    assert(series.name?.trim() && series.role?.trim() && series.naming?.trim());
    refs(series.modelIds, models, 'series model');
    for (const id of series.modelIds) {
      assert.equal(data.models.find(model => model.id === id).companyId, company.id);
      assert(!covered.has(id), `Model occurs in multiple series: ${id}`);
      covered.add(id);
    }
  }
  for (const model of data.models.filter(model => model.companyId === company.id)) assert(covered.has(model.id), `Missing series for ${model.id}`);
  for (const event of profile.events) { date(event.date); refs(event.sourceIds, sources, 'company event source'); }

  assert(data.models.some(model => model.companyId === company.id), `Empty company: ${company.id}`);
}
for (const model of data.models) {
  assert(companies.has(model.companyId), `Unknown company for ${model.id}`);
  refs(model.scenarios, scenarios, 'scenario');
  refs(model.sourceIds, sources, 'model source');
  for (const field of ['name', 'family', 'tagline', 'summary', 'assessment', 'caution']) assert(model[field]?.trim(), `${model.id}: missing ${field}`);
  assert(['available', 'preview', 'restricted'].includes(model.access));
  assert(['open', 'closed', 'planned', 'unverified'].includes(model.weights));
  assert(model.naming?.length > 0);
  for (const part of model.naming) assert(part.token?.trim() && part.meaning?.trim());
  date(model.checkedAt);
  date(model.reviewedAt); refs(model.reviewSourceIds, sources, 'model review source');
  perspective(model.outsideView);
  if (model.recent) recent(model.recent);
  assert(Array.isArray(model.downloads));
  assert.equal(model.downloads.length > 0, model.weights === 'open', `A published weight needs a verified repository: ${model.id}`);
  for (const item of model.downloads) {
    refs([item.sourceId], sources, 'official weights'); date(item.checkedAt);
    assert(item.license?.trim() && item.label?.trim() && item.note?.trim());
    assert.equal(data.sources.find(s=>s.id===item.sourceId).kind, 'official');
  }
  if (model.releaseDate) date(model.releaseDate);
}
const evaluationKeys = new Set();
for (const entry of data.evaluations) {
  assert(models.has(entry.modelId), `Unknown evaluated model ${entry.modelId}`);
  assert(['aa', 'arena'].includes(entry.metric));
  assert.equal(entry.sourceId, entry.metric, 'Do not mix score providers');
  assert(Number.isFinite(entry.score) && entry.score >= 0);
  assert(entry.configuration?.trim(), 'A score needs its test configuration');
  date(entry.checkedAt);
  if (entry.snapshotDate) { date(entry.snapshotDate); assert(entry.snapshotDate <= entry.checkedAt); }
  if (entry.rank != null) assert(Number.isInteger(entry.rank) && entry.rank > 0);
  assert(sources.has(entry.sourceId));
  const key = entry.modelId + ':' + entry.metric;
  assert(!evaluationKeys.has(key), `Multiple configurations need an explicit selector: ${key}`);
  evaluationKeys.add(key);
  for (const key of ['cost', 'minutes']) if (entry[key] != null) assert(Number.isFinite(entry[key]) && entry[key] >= 0);
}
for (const entry of data.changes) {
  refs(entry.modelIds, models, 'related model');
  refs(entry.sourceIds, sources, 'source');
}
for (const entry of data.updateLog) date(entry.date);
const releases = unique(data.releases, 'release comparisons');
for (const release of data.releases) {
  assert(companies.has(release.companyId)); date(release.date); date(release.checkedAt);
  assert(release.date <= release.checkedAt, 'A comparison cannot predate its release');
  assert(release.title?.trim() && release.previous?.trim() && release.takeaway?.trim());
  assert(release.improvements.length > 0 && release.improvements.every(item => item.trim()));
  refs(release.sourceIds, sources, 'release source'); refs(release.modelIds, models, 'release model');
  for (const id of release.modelIds) assert.equal(data.models.find(m=>m.id===id).companyId, release.companyId);
}
unique(data.news, 'news');
for (const item of data.news) {
  assert(companies.has(item.companyId)); date(item.date); date(item.checkedAt);
  assert(item.date <= item.checkedAt); assert(['release','product','research'].includes(item.kind));
  assert(item.title?.trim() && item.summary?.trim() && item.takeaway?.trim());
  assert(item.explanation.length > 0 && item.explanation.every(p=>p.trim()));
  refs(item.sourceIds, sources, 'news source');
  if (item.modelIds.length) refs(item.modelIds, models, 'news model');
  for (const id of item.modelIds) assert.equal(data.models.find(m=>m.id===id).companyId, item.companyId);
  if (item.discussionSourceIds.length) refs(item.discussionSourceIds, sources, 'discussion source');
  if (item.releaseId !== null) {
    assert(releases.has(item.releaseId));
    assert.equal(data.releases.find(r=>r.id===item.releaseId).companyId, item.companyId);
  }
}
unique(data.nameStories, 'naming stories');
for (const story of data.nameStories) {
  assert(companies.has(story.companyId)); date(story.checkedAt);
  assert(story.title?.trim() && story.body?.trim()); refs(story.sourceIds, sources, 'name origin source');
  for (const name of story.seriesNames) assert(data.companies.find(c=>c.id===story.companyId).profile.series.some(s=>s.name===name));
}
for (const reading of data.readingDesk) assert(sources.has(reading.sourceId));
unique(data.trainingNotes, 'training notes');
for (const note of data.trainingNotes) {
  assert(!data.news.some(n=>n.id===note.id), 'News and reading IDs share one URL namespace');
  if (note.companyId !== null) assert(companies.has(note.companyId));
  for (const key of ['author','stage','title','summary','finding','practice','boundary']) assert(note[key]?.trim());
  date(note.date); date(note.checkedAt); assert(note.date <= note.checkedAt);
  refs(note.sourceIds, sources, 'training original'); refs(note.scenarios, scenarios, 'training scenario');
}
const history = JSON.parse(readFileSync(new URL('../src/data/model-atlas-history.json', import.meta.url), 'utf8'));
assert.equal(history.schemaVersion, 1); unique(history.boards, 'history boards');
for (const board of history.boards) {
  refs([board.sourceId], sources, 'history source'); date(board.checkedAt);
  assert(board.snapshots.length > 0);
  let previous = '';
  for (const snapshot of board.snapshots) {
    date(snapshot.date); assert(snapshot.date > previous, 'History dates must be unique and ordered'); previous=snapshot.date;
    assert(snapshot.date <= board.checkedAt);
    assert(Number.isInteger(snapshot.totalEntries) && snapshot.totalEntries >= snapshot.entries.length);
    const present=new Set();
    for (const entry of snapshot.entries) {
      assert(models.has(entry.modelId)); assert(!present.has(entry.modelId)); present.add(entry.modelId);
      assert(entry.configuration?.trim() && Number.isFinite(entry.score));
      if (board.id==='arena') {
        assert(snapshot.date>='2026-11-18', 'Do not join the old Agent score to the new index');
        assert(Number.isInteger(entry.rank) && entry.rank>=1 && entry.rank<=snapshot.totalEntries);
        assert(entry.lower<=entry.score && entry.score<=entry.upper);
      } else assert.equal(entry.rank, null, 'The tracked AA subset cannot supply global ranks');
    }
  }
  const latest=board.snapshots.at(-1);
  for (const entry of data.evaluations.filter(e=>e.metric===board.id)) {
    const point=latest.entries.find(e=>e.modelId===entry.modelId);
    assert(point, `Current score lacks latest history: ${entry.modelId}`);
    assert(Math.abs(point.score-entry.score)<0.051, 'Current and chart scores diverge');
    assert.equal(point.configuration, entry.configuration, 'Current and chart configurations diverge');
    if (board.id==='arena') assert.equal(point.rank,entry.rank);
  }
}
// Guard against believable-looking but fabricated trends: effort switches,
// missing observations, filtered ranks, and short histories.
const fixture=[
  {date:'2026-11-18',totalEntries:30,entries:[{modelId:'x',configuration:'High',score:40,rank:3}]},
  {date:'2026-11-22',totalEntries:30,entries:[{modelId:'x',configuration:'Max',score:45,rank:6}]},
  {date:'2026-12-02',totalEntries:32,entries:[]},
  {date:'2026-12-03',totalEntries:32,entries:[{modelId:'x',configuration:'Max',score:46,rank:8}]},
];
const comparable=comparableSeries(fixture,'x','2026-11-01','arena');
assert.deepEqual(comparable.map(p=>p.date),['2026-11-22','2026-12-03']);
assert.equal(rankChange(comparable),-2);
assert.equal(segments(comparable,fixture.map(s=>s.date)).length,2);
assert.equal(comparable.at(-1).entry.rank,8,'Filtering must not renumber the source rank');
assert.equal(comparableSeries(fixture,'x','2026-12-03','arena').length,1);
assert.equal(rankChange(comparableSeries(fixture,'x','2026-12-03','arena')),null);
assert.equal(windowStart('2026-12-10',7),'2026-12-03');
const cents=axisDomain([.15,.26,.41,.60,.96],'cost','score');
assert.equal(cents.min,0); assert(cents.max>=.96 && cents.max<2, 'Sub-dollar series must have a useful decimal scale');
assert(cents.ticks.some(t=>t>0&&t<1));
console.log(`Model atlas validated: ${companies.size} companies, ${models.size} models, ${data.evaluations.length} evaluations.`);
