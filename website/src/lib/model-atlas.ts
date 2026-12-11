import data from '../data/model-atlas.json';

export type Company = typeof data.companies[number];
export type Model = typeof data.models[number];
export type Evaluation = {
  modelId: string; metric: string; score: number; configuration: string;
  sourceId: string; checkedAt: string; cost?: number | null; minutes?: number | null;
  snapshotDate?: string; rank?: number;
};
export const atlas = data;
export const news = data.news.slice().sort((a,b)=>b.date.localeCompare(a.date));
export const companies = new Map(data.companies.map(company => [company.id, company]));
export const models = new Map(data.models.map(model => [model.id, model]));
export const sources = new Map(data.sources.map(source => [source.id, source]));
export const evaluations: Evaluation[] = data.evaluations;
export const weightsLabel: Record<string, string> = {
  closed: '未开放权重', open: '开放权重', planned: '计划开放权重', unverified: '权重状态待核对',
};
export const accessLabel: Record<string, string> = { available: '已提供', restricted: '受限访问', preview: '预览版' };
export function getEvaluation(id: string, metric = 'aa') {
  return evaluations.find(entry => entry.modelId === id && entry.metric === metric);
}
export function matchesModel(model: Model, query: string) {
  const company = companies.get(model.companyId)!;
  const text = [model.name, model.family, model.tagline, ...model.aliases, company.name, company.english,
    company.family, ...company.products.map(product => product.name)].join(' ').toLocaleLowerCase();
  return query.trim().toLocaleLowerCase().split(/\s+/).every(word => text.includes(word));
}
