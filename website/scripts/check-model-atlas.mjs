import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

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
  assert(value <= new Date().toISOString().slice(0, 10), `Future verification date: ${value}`);
}
assert.equal(data.schemaVersion, 3);
date(data.checkedAt);
const companies = unique(data.companies, 'companies');
const models = unique(data.models, 'models');
const sources = unique(data.sources, 'sources');
const scenarios = unique(data.scenarios, 'scenarios');
function refs(ids, valid, label) {
  assert(ids.length > 0, `Missing ${label}`);
  for (const id of ids) assert(valid.has(id), `Unknown ${label}: ${id}`);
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
console.log(`Model atlas validated: ${companies.size} companies, ${models.size} models, ${data.evaluations.length} evaluations.`);
