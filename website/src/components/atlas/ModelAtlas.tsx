import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, Bookmark, Check, ChevronDown, Code2, Compass, ExternalLink,
  Eye, GitCompareArrows, History, Info, Layers3, ListFilter, Network, Palette, Search, SearchX, Server,
  Telescope, TextCursorInput, X } from 'lucide-react';
import { atlas, companies, models, sources, evaluations, getEvaluation, matchesModel, weightsLabel,
  accessLabel, type Company, type Model, type Evaluation } from '../../lib/model-atlas';
import '../../styles/atlas.css';

type View = 'map' | 'models' | 'rankings' | 'scenarios';
type Modal = { kind: 'model'; id: string } | { kind: 'term'; id: string } | { kind: 'compare' } | { kind: 'updates' } | null;
const views = [{ id: 'map', label: '全景图谱', icon: Network }, { id: 'models', label: '模型目录', icon: Layers3 },
  { id: 'rankings', label: '评测对照', icon: ListFilter }, { id: 'scenarios', label: '按场景选', icon: Compass }] as const;
const scenarioIcons = { code: Code2, research: Telescope, writing: TextCursorInput, vision: Eye, creative: Palette, deploy: Server };
const metricLabels: Record<string, string> = { aa: 'AA 综合智能指数', arena: 'Agent Arena Index', cost: 'AA 单任务成本', time: 'AA 单任务耗时' };
const shortDate = (date: string) => date.replaceAll('-', '.');

function Brand({ company, small = false }: { company: Company; small?: boolean }) {
  return <span className={'atlas-brand-mark' + (small ? ' small' : '')} style={{ '--brand': company.color } as CSSProperties} aria-hidden="true">{company.mark}</span>;
}
function SourceLinks({ ids }: { ids: string[] }) {
  return <div className="atlas-sources">{[...new Set(ids)].map(id => {
    const source = sources.get(id)!;
    return <a key={id} href={source.url} target="_blank" rel="noreferrer"><ExternalLink size={13} />{source.label}<span>{source.kind === 'official' ? '官方' : '独立评测'}</span></a>;
  })}</div>;
}
function ModalFrame({ children, title, close, wide = false }: { children: ReactNode; title: string; close: () => void; wide?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; el.close(); };
  }, []);
  return <dialog className={'atlas-dialog' + (wide ? ' wide' : '')} ref={dialog} aria-label={title}
    onCancel={close} onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className="atlas-dialog-inner"><div className="atlas-dialog-top"><span>MODEL ATLAS / {title}</span>
      <button type="button" onClick={close} aria-label="关闭弹窗" className="atlas-icon-btn"><X size={20} /></button></div>{children}</div>
  </dialog>;
}
function Score({ model }: { model: Model }) {
  const evaluation = getEvaluation(model.id);
  return <span className="atlas-card-score">{evaluation ? <><b>{evaluation.score}</b><span>AA 指数</span></> : <span>独立分数未收录</span>}</span>;
}
function ModelCard({ model, selected, toggle, open }: { model: Model; selected: boolean; toggle: () => void; open: () => void }) {
  const company = companies.get(model.companyId)!;
  return <article className={'atlas-model-card' + (selected ? ' is-selected' : '')}>
    <div className="atlas-model-meta"><span><Brand company={company} small />{company.name}</span>
      <span className={'atlas-access ' + model.access}>{accessLabel[model.access]}</span></div>
    <button className="atlas-model-title" onClick={open}><h3>{model.name}</h3><ArrowUpRight size={18} /></button>
    <p className="atlas-model-tagline">{model.tagline}</p>
    <div className="atlas-tags">{model.scenarios.slice(0, 2).map(id => <span key={id}>{atlas.scenarios.find(s => s.id === id)!.name.split(' / ')[0]}</span>)}
      {model.weights === 'open' && <span className="open">开放权重</span>}</div>
    <div className="atlas-model-footer"><Score model={model} />
      <button className={'atlas-compare-add' + (selected ? ' selected' : '')} aria-pressed={selected} aria-label={(selected ? '移出对比：' : '加入对比：') + model.name} onClick={toggle}>
        {selected ? <Check size={14} /> : <GitCompareArrows size={14} />}{selected ? '已加入' : '对比'}</button></div>
  </article>;
}

export default function ModelAtlas() {
  const [view, setView] = useState<View>('map');
  const [query, setQuery] = useState('');
  const [companyId, setCompanyId] = useState('all');
  const [region, setRegion] = useState('all');
  const [access, setAccess] = useState('all');
  const [scenario, setScenario] = useState('coding');
  const [metric, setMetric] = useState('aa');
  const [sort, setSort] = useState('curated');
  const [allCompanies, setAllCompanies] = useState(false);
  const [selection, setSelection] = useState<string[]>([]);
  const [modal, setModal] = useState<Modal>(null);
  const [notice, setNotice] = useState('');
  const [ready, setReady] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const requestedView = params.get('view');
    if (views.some(v => v.id === requestedView)) setView(requestedView as View);
    const company = params.get('company');
    if (company && companies.has(company)) setCompanyId(company);
    const task = params.get('scene');
    if (atlas.scenarios.some(s => s.id === task)) setScenario(task!);
    setQuery(params.get('q') || '');
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const url = new URL(location.href);
    for (const [key, value, fallback] of [['view', view, 'map'], ['company', companyId, 'all'], ['scene', scenario, 'coding'], ['q', query, '']]) {
      if (value === fallback) url.searchParams.delete(key); else url.searchParams.set(key, value);
    }
    history.replaceState(history.state, '', url);
  }, [view, companyId, scenario, query, ready]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 4000); return () => clearTimeout(timer); }, [notice]);

  const stale = ready && Date.now() - Date.parse(atlas.checkedAt + 'T00:00:00+08:00') > 8 * 86400000;
  const filtered = atlas.models.filter(model => matchesModel(model, query)
    && (companyId === 'all' || model.companyId === companyId)
    && (region === 'all' || companies.get(model.companyId)!.region === region)
    && (access === 'all' || (access === 'open' ? model.weights === 'open' : model.access === access)));
  const shownModels = (view === 'scenarios' ? filtered.filter(m => m.scenarios.includes(scenario)) : filtered).slice().sort((a, b) => {
    if (sort === 'score') return (getEvaluation(b.id)?.score ?? -1) - (getEvaluation(a.id)?.score ?? -1);
    if (sort === 'name') return a.name.localeCompare(b.name);
    return 0;
  });
  const shownCompanies = atlas.companies.filter(c => filtered.some(m => m.companyId === c.id));
  const activeCompany = companies.get(companyId);
  const activeScenario = atlas.scenarios.find(s => s.id === scenario)!;
  function toggle(id: string) {
    if (selection.includes(id)) setSelection(selection.filter(item => item !== id));
    else if (selection.length >= 3) setNotice('一次最多对比 3 个模型，请先移出一个。');
    else setSelection([...selection, id]);
  }
  function chooseCompany(id: string) { setCompanyId(id); setView('models'); }
  function reset() { setQuery(''); setCompanyId('all'); setRegion('all'); setAccess('all'); }
  const openModel = (id: string) => setModal({ kind: 'model', id });
  const card = (model: Model) => <ModelCard key={model.id} model={model} selected={selection.includes(model.id)} toggle={() => toggle(model.id)} open={() => openModel(model.id)} />;
  const empty = <div className="atlas-empty"><SearchX size={32} /><h3>这组条件下还没有模型</h3><p>试试公司中文名、英文名，或放宽筛选条件。</p><button onClick={reset}>清除筛选 <ArrowRight size={15} /></button></div>;
  const selectedModel = modal?.kind === 'model' ? models.get(modal.id)! : null;
  const selectedTerm = modal?.kind === 'term' ? atlas.glossary.find(term => term.id === modal.id)! : null;
  const rankingMetric = metric === 'arena' ? 'arena' : 'aa';
  const ranking = evaluations.filter(e => e.metric === rankingMetric && filtered.some(m => m.id === e.modelId)
    && (metric !== 'cost' || e.cost != null) && (metric !== 'time' || e.minutes != null))
    .sort((a, b) => metric === 'cost' ? a.cost! - b.cost! : metric === 'time' ? a.minutes! - b.minutes! : b.score - a.score);
  const metricValue = (entry: Evaluation) => metric === 'cost' ? entry.cost! : metric === 'time' ? entry.minutes! : entry.score;
  const biggest = Math.max(...ranking.map(metricValue), 1);

  return <div className="atlas-page" aria-busy={!ready} inert={!ready}>
    <header className="atlas-hero"><div className="atlas-hero-copy"><div className="atlas-eyebrow"><span className="atlas-live-dot" /> YIDA FIELD NOTES <span>/</span> VOL. {atlas.edition}</div>
      <h1>模型图鉴<span>看懂名字背后的关系。</span></h1>
      <p>谁研发了它，擅长做什么，又该怎么看它的成绩。<br className="atlas-desktop-break" />把不断变化的 AI 世界，整理成一张随时可查的地图。</p>
      <div className="atlas-hero-stats"><span><b>{atlas.companies.length}</b> 家机构</span><span><b>{atlas.models.length}</b> 个代表型号</span><button onClick={() => setModal({ kind: 'updates' })}><History size={14} />{shortDate(atlas.checkedAt)} 核对<ArrowUpRight size={12} /></button></div>
    </div><div className="atlas-memory"><div className="atlas-memory-top"><Network size={18} /><span>先记住这一条关系</span><small>RELATION 01</small></div>
      <div className="atlas-memory-path"><button onClick={() => chooseCompany('moonshot')}><small>研发公司</small><strong>月之暗面</strong><span>Moonshot AI</span></button><ArrowRight size={18} />
        <button onClick={() => setModal({ kind: 'term', id: 'kimi' })}><small>模型品牌</small><strong>Kimi</strong><span>也是产品名</span></button><ArrowRight size={18} />
        <button onClick={() => openModel('kimi-k31')}><small>具体型号</small><strong>K3.1 Pro</strong><span>这一代的版本</span></button></div>
      <div className="atlas-memory-bottom"><span>把名字放回它的位置，就容易记住。</span><button onClick={() => setModal({ kind: 'term', id: 'kimi' })} aria-label="了解 Kimi 的公司与模型关系"><ArrowUpRight size={17} /></button></div>
    </div></header>
    {stale && <p className="atlas-stale" role="status"><Info size={16} />当前快照已超过一周，模型状态和榜单请结合原始来源确认。</p>}

    <div className="atlas-nav" aria-label="图鉴视图"><div className="atlas-tabs" role="tablist" aria-label="浏览方式">{views.map(({ id, label, icon: Icon }) =>
      <button key={id} role="tab" id={'atlas-tab-' + id} aria-controls="atlas-results" aria-selected={view === id} tabIndex={view === id ? 0 : -1}
        onKeyDown={event => { if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); const next = views[(views.findIndex(v => v.id === id) + (event.key === 'ArrowRight' ? 1 : -1) + views.length) % views.length]; setView(next.id); document.getElementById('atlas-tab-' + next.id)?.focus(); } }}
        onClick={() => setView(id)}><Icon size={16} />{label}</button>)}</div>
      <label className="atlas-search"><Search size={17} /><input type="search" aria-label="搜索公司、模型或别名" value={query} onChange={event => setQuery(event.target.value)} placeholder="搜名字，如 Kimi、Fable…" />{query && <button onClick={() => setQuery('')} aria-label="清除搜索"><X size={14} /></button>}</label>
    </div>

    <div className="atlas-filterbar"><div className="atlas-region" role="group" aria-label="机构范围">{[['all', '全部机构'], ['china', '中国团队'], ['global', '海外团队']].map(([id, name]) =>
      <button key={id} aria-pressed={region === id} onClick={() => setRegion(id)}>{name}</button>)}</div>
      <div className="atlas-selects"><label><span className="atlas-sr">按公司筛选</span><select aria-label="按公司筛选" value={companyId} onChange={event => setCompanyId(event.target.value)}><option value="all">全部公司</option>{atlas.companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select><ChevronDown size={13} /></label>
        <label><span className="atlas-sr">按开放状态筛选</span><select aria-label="按开放状态筛选" value={access} onChange={event => setAccess(event.target.value)}><option value="all">全部开放状态</option><option value="open">开放权重</option><option value="available">已提供服务</option><option value="restricted">受限访问</option><option value="preview">预览版</option></select><ChevronDown size={13} /></label></div>
    </div>
    {(companyId !== 'all' || query || region !== 'all' || access !== 'all') && <div className="atlas-active-filter"><span>当前范围：{activeCompany?.name || '全部公司'}{query ? ' · “' + query + '”' : ''} · {filtered.length} 个型号</span><button onClick={reset}>清除筛选 <X size={13} /></button></div>}

    <div id="atlas-results" role="tabpanel" aria-labelledby={'atlas-tab-' + view} ref={resultsRef}>
    {view === 'map' && <div className="atlas-overview"><section className="atlas-companies-section"><div className="atlas-section-heading"><div><span className="atlas-kicker">THE LANDSCAPE</span><h2>从公司开始认识</h2></div><span>{shownCompanies.length} 家机构 <span aria-hidden="true">↘</span></span></div>
      {shownCompanies.length ? <><div className="atlas-company-grid">{shownCompanies.slice(0, allCompanies || query || companyId !== 'all' || region !== 'all' || access !== 'all' ? undefined : 6).map(company => {
        const companyModels = filtered.filter(m => m.companyId === company.id);
        return <article className="atlas-company-card" key={company.id} style={{ '--brand': company.color } as CSSProperties}>
          <button className="atlas-company-head" onClick={() => chooseCompany(company.id)}><Brand company={company} /><span><h3>{company.name}</h3><small>{company.english}</small></span><ArrowUpRight size={17} /></button>
          <div className="atlas-family-line"><span />{company.family}<small>模型家族</small></div><p>{company.mnemonic}</p>
          <div className="atlas-company-models">{companyModels.slice(0, 2).map(model => <button onClick={() => openModel(model.id)} key={model.id}>{model.name.replace('Claude ', '').replace('GPT-', '').replace('Gemini ', '')}<ArrowUpRight size={11} /></button>)}</div>
          <button className="atlas-company-more" onClick={() => chooseCompany(company.id)}>查看 {companyModels.length} 个型号<span><ArrowRight size={14} /></span></button>
        </article>;
      })}</div>{!query && companyId === 'all' && region === 'all' && access === 'all' && <button className="atlas-show-all" onClick={() => setAllCompanies(!allCompanies)}>{allCompanies ? '收起更多机构' : '展开全部 ' + atlas.companies.length + ' 家机构'}<ChevronDown size={15} style={{ transform: allCompanies ? 'rotate(180deg)' : undefined }} /></button>}</> : empty}
    </section><aside className="atlas-side-notes"><section className="atlas-decoder"><div className="atlas-section-heading"><h2><Bookmark size={17} />名字解码</h2><small>把容易混的记清楚</small></div>
      {atlas.glossary.map((term, i) => <button key={term.id} onClick={() => setModal({ kind: 'term', id: term.id })}><span className="atlas-note-number">0{i + 1}</span><span><strong>{term.term}</strong><small>{term.short}</small></span><ArrowUpRight size={14} /></button>)}</section>
      <section className="atlas-recent"><div className="atlas-section-heading"><h2>近期观察</h2><button onClick={() => setModal({ kind: 'updates' })} aria-label="查看更新记录"><History size={16} /></button></div>
        {atlas.changes.slice(0, 3).map(item => <button key={item.title} onClick={() => openModel(item.modelIds[0])}><time>{item.date.slice(5).replace('-', '.')}</time><strong>{item.title}</strong><span>{item.text}</span></button>)}</section>
      <div className="atlas-editor-note"><span>阅读这张地图</span><p>模型名称记住关系，模型能力看具体任务。<br />先看依据，再形成自己的判断。</p><button onClick={() => setView('rankings')}>看看评测怎么读 <ArrowRight size={14} /></button></div>
    </aside></div>}

    {view === 'models' && <section><div className="atlas-section-heading atlas-models-heading"><div><span className="atlas-kicker">MODEL DIRECTORY</span><h2>{activeCompany ? activeCompany.name + ' 的模型' : '找到你想了解的型号'}<small>{shownModels.length}</small></h2></div>
      <select aria-label="模型排序" value={sort} onChange={event => setSort(event.target.value)}><option value="curated">按公司归拢</option><option value="score">按 AA 指数</option><option value="name">按名称</option></select></div>
      {activeCompany && <div className="atlas-company-intro"><Brand company={activeCompany} /><p>{activeCompany.mnemonic}<small>产品入口：{activeCompany.products.join(' / ')}</small></p></div>}
      {shownModels.length ? <div className="atlas-model-grid">{shownModels.map(card)}</div> : empty}</section>}

    {view === 'rankings' && <section><div className="atlas-section-heading atlas-models-heading"><div><span className="atlas-kicker">EVIDENCE, NOT A SINGLE WINNER</span><h2>把成绩和代价放在一起看</h2></div></div>
      <div className="atlas-metric-picker" role="group" aria-label="评测指标">{Object.entries(metricLabels).map(([id, label]) => <button key={id} aria-pressed={metric === id} onClick={() => setMetric(id)}>{label}</button>)}</div>
      <div className="atlas-ranking-note"><Info size={17} /><p>{metric === 'arena' ? 'Arena 的真实任务信号指数，与 AA 综合智能指数采用不同方法，分数不能互相换算。' : metric === 'aa' ? 'AA 综合智能指数是评测套件的汇总，不是百分制，也不是“总体智能”的完整度量。' : '这里是 AA 评测任务的成本 / 耗时，不是 API 每百万 token 价格，也不是日常聊天延迟。'}<span>仅对本期收录的配置排序；同分不强行分出高下。缺失数据不记作 0。</span></p></div>
      {ranking.length ? <div className="atlas-table-wrap"><table className="atlas-ranking-table"><thead><tr><th scope="col">序</th><th scope="col">模型 / 测试配置</th><th scope="col">{metricLabels[metric]} {metric === 'cost' || metric === 'time' ? '↓' : '↑'}</th><th scope="col">核对日期</th><th scope="col"><span className="atlas-sr">对比</span></th></tr></thead><tbody>{ranking.map((entry, i) => {
        const model = models.get(entry.modelId)!; const value = metricValue(entry);
        return <tr key={entry.modelId}><td className="atlas-rank-number">{String(i + 1).padStart(2, '0')}</td><td><button className="atlas-ranked-model" onClick={() => openModel(model.id)}><Brand company={companies.get(model.companyId)!} small /><span><strong>{model.name}</strong><small>{entry.configuration}</small></span></button></td>
          <td><div className="atlas-score-bar"><span style={{ width: (value / biggest * 100) + '%' }} /><strong>{metric === 'cost' ? '$' + value.toFixed(2) : metric === 'time' ? value.toFixed(1) + ' min' : value}</strong></div></td><td className="atlas-cell-date">{entry.checkedAt.slice(5).replace('-', '.')}</td>
          <td><button className="atlas-icon-btn" aria-label={(selection.includes(model.id) ? '移出对比：' : '加入对比：') + model.name} aria-pressed={selection.includes(model.id)} onClick={() => toggle(model.id)}>{selection.includes(model.id) ? <Check size={16} /> : <GitCompareArrows size={16} />}</button></td></tr>;
      })}</tbody></table></div> : empty}
      <div className="atlas-ranking-foot"><span>{ranking.length} 个配置 · 快照 {atlas.checkedAt} · 原站可能已更新</span><a href={sources.get(rankingMetric === 'arena' ? 'arena' : 'aa')!.url} target="_blank" rel="noreferrer">查看原始榜单 <ExternalLink size={13} /></a></div>
    </section>}

    {view === 'scenarios' && <section className="atlas-scenarios"><div className="atlas-section-heading"><div><span className="atlas-kicker">START WITH YOUR TASK</span><h2>今天，你想用 AI 做什么？</h2></div></div>
      <div className="atlas-scenario-layout"><div className="atlas-scenario-menu" role="group" aria-label="使用场景">{atlas.scenarios.map(item => {
        const Icon = scenarioIcons[item.icon as keyof typeof scenarioIcons];
        return <button key={item.id} aria-pressed={scenario === item.id} onClick={() => setScenario(item.id)}><Icon size={18} /><span>{item.name}</span><ArrowUpRight size={14} /></button>;
      })}</div><div className="atlas-scenario-content"><div className="atlas-scenario-brief"><span>先用一个真实任务来判断</span><h3>{activeScenario.question}</h3><p>{activeScenario.guide}</p><div><Code2 size={16} />试一试：{activeScenario.example}</div></div>
        <div className="atlas-candidate-note"><span>{shownModels.length} 个候选型号</span><small>按已核对的定位归类，属于选用建议</small></div>
        {shownModels.length ? <div className="atlas-model-grid scenario-grid">{shownModels.map(card)}</div> : empty}</div></div>
    </section>}
    </div>
    <footer className="atlas-page-footer"><span>YIDA / MODEL ATLAS</span><p>{atlas.scope}</p><button onClick={() => setModal({ kind: 'updates' })}>更新记录 <ArrowUpRight size={13} /></button></footer>
    <div className="atlas-toast" role="status" aria-live="polite">{notice}</div>

    {selection.length > 0 && <div className="atlas-compare-tray"><div><GitCompareArrows size={18} /><strong>并排看一看</strong><small>{selection.length} / 3</small></div><div className="atlas-compare-chips">{selection.map(id => <button key={id} onClick={() => toggle(id)} aria-label={'移出对比：' + models.get(id)!.name}>{models.get(id)!.name}<X size={12} /></button>)}</div>
      <button className="atlas-primary" disabled={selection.length < 2} onClick={() => setModal({ kind: 'compare' })}>开始对比 <ArrowRight size={15} /></button><button className="atlas-icon-btn" aria-label="清空对比" onClick={() => setSelection([])}><X size={17} /></button></div>}

    {selectedModel && <ModalFrame key={selectedModel.id} title="模型档案" close={() => setModal(null)}><div className="atlas-detail-heading"><Brand company={companies.get(selectedModel.companyId)!} /><span>{companies.get(selectedModel.companyId)!.name}<small>{selectedModel.family} 家族</small></span></div>
      <h2>{selectedModel.name}</h2><p className="atlas-detail-tagline">{selectedModel.tagline}</p><div className="atlas-detail-labels"><span>{accessLabel[selectedModel.access]}</span><span>{weightsLabel[selectedModel.weights]}</span>{selectedModel.context && <span>{selectedModel.context} 上下文</span>}</div>
      <div className="atlas-detail-section"><h3>官方定位</h3><p>{selectedModel.summary}</p></div><div className="atlas-detail-section"><h3>我的选用建议 <small>基于定位与已收录证据</small></h3><p>{selectedModel.assessment}</p></div>
      <div className="atlas-detail-caution"><Info size={17} /><p>{selectedModel.caution}</p></div>
      <div className="atlas-detail-section"><h3>独立评测快照</h3><div className="atlas-detail-scores">{['aa', 'arena'].map(key => {
        const entry = getEvaluation(selectedModel.id, key);
        return <div key={key}><span>{metricLabels[key]}</span><strong>{entry ? entry.score : '—'}</strong><small>{entry ? entry.configuration : '本期未收录，不代表能力为零'}</small></div>;
      })}</div></div>
      <SourceLinks ids={[...selectedModel.sourceIds, ...evaluations.filter(e => e.modelId === selectedModel.id).map(e => e.sourceId)]} />
      <div className="atlas-detail-foot"><small>核对：{selectedModel.checkedAt}{selectedModel.releaseDate ? ' · 发布：' + selectedModel.releaseDate : ''}</small><button className="atlas-primary" onClick={() => toggle(selectedModel.id)}>{selection.includes(selectedModel.id) ? <Check size={15} /> : <GitCompareArrows size={15} />}{selection.includes(selectedModel.id) ? '移出对比' : '加入对比'}</button></div>
    </ModalFrame>}
    {selectedTerm && <ModalFrame title="名字解码" close={() => setModal(null)}><span className="atlas-kicker">A NAME, IN CONTEXT</span><h2>{selectedTerm.term}</h2><p className="atlas-detail-tagline">{selectedTerm.short}</p><div className="atlas-term-chain"><Brand company={companies.get(selectedTerm.companyId)!} /><strong>{companies.get(selectedTerm.companyId)!.name}</strong><ArrowRight size={18} /><span>{companies.get(selectedTerm.companyId)!.family}</span></div><p className="atlas-term-explanation">{selectedTerm.explanation}</p>
      <div className="atlas-term-models">{selectedTerm.modelIds.map(id => <button key={id} onClick={() => openModel(id)}>{models.get(id)!.name}<ArrowUpRight size={16} /></button>)}</div><SourceLinks ids={selectedTerm.sourceIds} /></ModalFrame>}
    {modal?.kind === 'compare' && <ModalFrame title="模型对比" close={() => setModal(null)} wide><h2>同一张桌上，看清差别。</h2><p className="atlas-detail-tagline">先看用途和可用性，再比较相同口径的成绩。</p><div className="atlas-comparison-grid" style={{ '--columns': selection.length } as CSSProperties}>{selection.map(id => {
      const model = models.get(id)!; const company = companies.get(model.companyId)!;
      return <article key={id}><Brand company={company} /><h3>{model.name}</h3><small>{company.name}</small><dl><dt>适合关注</dt><dd>{model.tagline}</dd><dt>选用建议</dt><dd>{model.assessment}</dd><dt>可用与部署</dt><dd>{accessLabel[model.access]} · {weightsLabel[model.weights]}</dd><dt>AA 综合智能指数</dt><dd className="atlas-compare-score">{getEvaluation(id)?.score ?? '未收录'}<small>{getEvaluation(id)?.configuration}</small></dd><dt>Agent Arena Index</dt><dd className="atlas-compare-score">{getEvaluation(id, 'arena')?.score ?? '未收录'}<small>{getEvaluation(id, 'arena')?.configuration}</small></dd><dt>使用前记住</dt><dd>{model.caution}</dd></dl><SourceLinks ids={model.sourceIds.slice(0, 1)} /></article>;
    })}</div><p className="atlas-compare-disclaimer">两项指数分别来自独立榜单；不同推理档位与测试配置影响结果。所有数值核对于 {atlas.checkedAt}。<a href={sources.get('aa')!.url} target="_blank" rel="noreferrer">AA 来源 ↗</a> <a href={sources.get('arena')!.url} target="_blank" rel="noreferrer">Arena 来源 ↗</a></p></ModalFrame>}
    {modal?.kind === 'updates' && <ModalFrame title="更新与收录" close={() => setModal(null)}><h2>让这张地图保持新鲜。</h2><p className="atlas-detail-tagline">每周核对型号、开放状态与独立评测，保留变化的依据。</p><div className="atlas-update-scope"><b>{atlas.companies.length} 家机构 / {atlas.models.length} 个型号 / {atlas.sources.length} 个来源</b><p>{atlas.scope}</p></div>
      <div className="atlas-update-log">{atlas.updateLog.map(item => <div key={item.date + item.title}><time>{item.date}</time><h3>{item.title}</h3><p>{item.details}</p></div>)}</div>
      <div className="atlas-detail-section"><h3>更新时看什么</h3><p>官方资料核实名称、归属与可用性；独立榜单记录分数与测试配置；选用建议单独标注。未核实的内容保留为空，超过一周的快照会提示时效。</p></div><SourceLinks ids={['aa', 'arena']} /></ModalFrame>}
  </div>;
}
