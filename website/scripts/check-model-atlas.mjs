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
assert.equal(data.schemaVersion, 2);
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
  assert(['official', 'independent'].includes(source.kind));
  date(source.checkedAt);
}
for (const company of data.companies) {
  refs(company.sourceIds, sources, 'company source');
  const profile = company.profile;
  for (const field of ['type', 'intro', 'assessment']) assert(profile[field]?.trim(), `${company.id}: missing ${field}`);
  refs(profile.sourceIds, sources, 'profile source');
  date(profile.checkedAt);
  assert(profile.people.length > 0);
  for (const person of profile.people) assert(person.name?.trim() && person.role?.trim());
  for (const product of company.products) assert(product.name?.trim() && product.kind?.trim() && product.description?.trim());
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
console.log(`Model atlas validated: ${companies.size} companies, ${models.size} models, ${data.evaluations.length} evaluations.`);
