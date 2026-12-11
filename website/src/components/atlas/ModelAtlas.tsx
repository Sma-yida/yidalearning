import { lazy, Suspense, useCallback, useDeferredValue, useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, ChevronDown, GitCompareArrows, History, List, Network, Newspaper, Search, SearchX, SlidersHorizontal, Trophy, X } from 'lucide-react';
import { atlas, news, companies, models, sources, getEvaluation, matchesModel, type Model } from '../../lib/model-atlas';
import AtlasMap from './AtlasMap';
import AtlasTable, {metrics,value,type Metric} from './AtlasTable';
import AtlasDetails, {type Detail} from './AtlasDetails';
import { Brand } from './AtlasSources';
import AtlasCompany, {companySections,type CompanySection} from './AtlasCompany';
import AtlasNews, {NewsBrief,matchNews,matchTrainingNote,type NewsKind} from './AtlasNews';
import '../../styles/atlas.css';

const AtlasTrend=lazy(()=>import('./AtlasTrend'));

type View='map'|'models'|'rankings'|'news';
type Filters={view:View;q:string;company:string;region:string;scene:string;access:string;metric:Metric;sort:string;section:CompanySection;kind:NewsKind;article:string;period:'7'|'30';axis:'rank'|'score';tracked:string};
const defaults:Filters={view:'map',q:'',company:'all',region:'all',scene:'all',access:'all',metric:'arena',sort:'company',section:'lineage',kind:'all',article:'',period:'7',axis:'rank',tracked:''};
const views=[{id:'map',label:'全景',icon:Network},{id:'models',label:'型号',icon:List},{id:'rankings',label:'评测',icon:Trophy},{id:'news',label:'资讯',icon:Newspaper}] as const;
const scenarioNames:Record<string,string>={coding:'编程',research:'研究推理',writing:'写作办公',vision:'视觉理解',creative:'图像与视频',deploy:'自主部署'};
function fromURL():Filters{
 const p=new URLSearchParams(location.search), next={...defaults};
 for(const k of Object.keys(next) as (keyof Filters)[])if(p.has(k))Object.assign(next,{[k]:p.get(k)});
 if(p.get('q')===null&&p.get('query'))next.q=p.get('query')!;
 if((next.view as string)==='scenarios')next.view='models';
 if(!views.some(v=>v.id===next.view))next.view='map';
 if(next.company!=='all'&&!companies.has(next.company))next.company='all';
 if(!['all','china','global'].includes(next.region))next.region='all';
 if(next.scene!=='all'&&!atlas.scenarios.some(s=>s.id===next.scene))next.scene='all';
 if(!['all','open','available','restricted','preview'].includes(next.access))next.access='all';
 if(!Object.hasOwn(metrics,next.metric))next.metric='arena';
 if(!['7','30'].includes(next.period))next.period='7';
 if(!['rank','score'].includes(next.axis))next.axis='rank';
 next.tracked=[...new Set(next.tracked.split(','))].filter(id=>models.has(id)).slice(0,5).join(',');
 if(!['company','name','score'].includes(next.sort))next.sort='company';
 if(!companySections.some(([id])=>id===next.section))next.section='lineage';
 if(!['all','release','product','research'].includes(next.kind))next.kind='all';
 if(![...atlas.news,...atlas.trainingNotes].some(n=>n.id===next.article))next.article='';
 if(next.article&&!p.has('view'))next.view='news';
 if(next.company!=='all'&&next.region!=='all'&&companies.get(next.company)?.region!==next.region)next.company='all';
 return next;
}
export default function ModelAtlas(){
 const [filters,setFilters]=useState<Filters>(defaults),[ready,setReady]=useState(false),[detail,setDetail]=useState<Detail>(null);
 const [selection,setSelection]=useState<string[]>([]),[notice,setNotice]=useState('');
 const current=useRef(filters);
 const advanced=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{const read=()=>{const next=fromURL();current.current=next;setFilters(next);setReady(true);};read();window.addEventListener('popstate',read);return()=>window.removeEventListener('popstate',read);},[]);
 useEffect(()=>{if(!notice)return;const t=setTimeout(()=>setNotice(''),4000);return()=>clearTimeout(t);},[notice]);
 useEffect(()=>{const close=(e:PointerEvent)=>{if(advanced.current&&!advanced.current.contains(e.target as Node))advanced.current.open=false;};document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close);},[]);
 const update=useCallback((patch:Partial<Filters>,push=false)=>{const next={...current.current,...patch};if(patch.region&&next.company!=='all'&&next.region!=='all'&&companies.get(next.company)?.region!==next.region)next.company='all';current.current=next;setFilters(next);const url=new URL(location.href);for(const k of Object.keys(defaults) as (keyof Filters)[]){if(next[k]===defaults[k])url.searchParams.delete(k);else url.searchParams.set(k,next[k]);}url.searchParams.delete('query');history[push?'pushState':'replaceState'](history.state,'',url);},[]);
 const choose=useCallback((id:string)=>update({company:id,section:'lineage'},true),[update]);
 const openModel=useCallback((id:string)=>setDetail({kind:'model',id}),[]);
 const openCompany=useCallback((id:string)=>{setDetail(null);update({company:id,view:'map',section:'overview'},true);},[update]);
 const openNews=(id='')=>update({view:'news',company:'all',section:'lineage',kind:'all',article:id,q:'',scene:'all',access:'all',region:'all'},true);
 const deferredQuery=useDeferredValue(filters.q);
 const matching=atlas.models.filter(m=>matchesModel(m,deferredQuery)&&(filters.company==='all'||m.companyId===filters.company)&&(filters.region==='all'||companies.get(m.companyId)!.region===filters.region)&&(filters.scene==='all'||m.scenarios.includes(filters.scene))&&(filters.access==='all'||(filters.access==='open'?m.weights==='open':m.access===filters.access)));
 const ranked=filters.view==='rankings';
 const items:Model[]=(ranked?matching.filter(m=>value(m,filters.metric)!=null):matching).slice().sort((a,b)=>ranked?filters.metric==='arena'?(getEvaluation(a.id,'arena')?.rank??Infinity)-(getEvaluation(b.id,'arena')?.rank??Infinity):(filters.metric==='cost'||filters.metric==='time'?1:-1)*((value(a,filters.metric)??0)-(value(b,filters.metric)??0)):filters.sort==='score'?(value(b,'aa')??-1)-(value(a,'aa')??-1):filters.sort==='name'?a.name.localeCompare(b.name):0);
 const activeCompany=companies.get(filters.company);
 const newsItems=news.filter(n=>matchNews(n,{...filters,q:deferredQuery}));
 const trainingNotes=atlas.trainingNotes.filter(n=>matchTrainingNote(n,{...filters,q:deferredQuery}));
 const reset=()=>update({q:'',company:'all',region:'all',scene:'all',access:'all',section:'lineage',kind:'all',article:''});
 function toggle(id:string){setSelection(previous=>{if(previous.includes(id))return previous.filter(s=>s!==id);if(previous.length>=3)return previous;return [...previous,id];});if(!selection.includes(id)&&selection.length>=3)setNotice('最多对比 3 个型号，请先移出一个。');}
 const stale=ready&&Date.now()-Date.parse(atlas.checkedAt+'T00:00:00+08:00')>8*86400000;
 return <div className="atlas-page" aria-busy={!ready} inert={!ready}>
  <header className="atlas-heading"><div><span className="atlas-eyebrow">MODEL ATLAS</span><h1>模型图鉴<span>{atlas.companies.length} 家机构 / {atlas.models.length} 个型号</span></h1></div><button onClick={()=>setDetail({kind:'updates'})}><span className={'atlas-fresh-dot '+(stale?'stale':'')}/>{atlas.checkedAt}<History size={14}/></button></header>
  {stale&&<p className="atlas-stale">本期资料已超过一周，最新状态请核对原始来源。</p>}
  <div className="atlas-workspace-bar">
   <div className="atlas-toolbar"><div className="atlas-view-switch" role="tablist" aria-label="浏览方式">{views.map(({id,label,icon:Icon},i)=><button key={id} role="tab" id={'atlas-tab-'+id} aria-controls="atlas-results" aria-selected={filters.view===id} tabIndex={filters.view===id?0:-1} onClick={()=>update({view:id},true)} onKeyDown={e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();const next=views[(i+(e.key==='ArrowRight'?1:-1)+views.length)%views.length].id;update({view:next},true);document.getElementById('atlas-tab-'+next)?.focus();}}}><Icon size={15}/>{label}</button>)}</div>
    <label className="atlas-search"><Search size={16}/><input type="search" value={filters.q} onChange={e=>update({q:e.target.value})} placeholder={filters.view==='news'?'搜索公司、资讯…':'公司、型号、产品…'} aria-label="搜索公司、型号或产品"/>{filters.q&&<button onClick={()=>update({q:''})} aria-label="清除搜索"><X size={14}/></button>}</label>
    <label className="atlas-select"><select value={filters.company} onChange={e=>choose(e.target.value)} aria-label="按公司筛选"><option value="all">全部公司</option>{atlas.companies.filter(c=>filters.region==='all'||c.region===filters.region).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><ChevronDown size={12}/></label>
    <label className="atlas-select scenario"><select value={filters.scene} onChange={e=>update({scene:e.target.value})} aria-label="按场景筛选"><option value="all">全部场景</option>{atlas.scenarios.map(s=><option key={s.id} value={s.id}>{scenarioNames[s.id]}</option>)}</select><ChevronDown size={12}/></label>
    <details className="atlas-advanced" ref={advanced}><summary><SlidersHorizontal size={15}/>筛选{(filters.region!=='all'||filters.access!=='all')&&<i/>}</summary><div className="atlas-filter-popover"><div className="filter-popover-heading"><h3>筛选条件</h3><button onClick={reset}>清空条件</button></div><label>机构范围<select value={filters.region} onChange={e=>update({region:e.target.value})} aria-label="按机构范围筛选"><option value="all">全部机构</option><option value="china">中国团队</option><option value="global">海外机构</option></select></label><label>可用方式<select value={filters.access} onChange={e=>update({access:e.target.value})} aria-label="按开放状态筛选"><option value="all">不限</option><option value="open">开放权重</option><option value="available">已提供服务</option><option value="restricted">受限访问</option><option value="preview">预览版</option></select></label><button className="atlas-primary" onClick={()=>{if(advanced.current)advanced.current.open=false;}}>完成<Check size={14}/></button></div></details>
   </div>
  </div>
  <div id="atlas-results" role="tabpanel" aria-labelledby={'atlas-tab-'+filters.view} aria-busy={filters.q!==deferredQuery}>
   {filters.view==='map'?<>{activeCompany?<AtlasCompany key={activeCompany.id} company={activeCompany} section={filters.section} setSection={section=>update({section},true)} back={()=>choose('all')} openModel={openModel}><AtlasMap companyId={filters.company} matching={matching} choose={choose} openModel={openModel}/></AtlasCompany>:<><NewsBrief items={newsItems} openNews={openNews}/><AtlasMap companyId={filters.company} matching={matching} choose={choose} openModel={openModel}/></>}{matching.length===0&&<div className="atlas-map-empty"><SearchX size={17}/>没有匹配的型号<button onClick={reset}>重置筛选</button></div>}</>:filters.view==='news'?<AtlasNews items={newsItems} notes={trainingNotes} kind={filters.kind} setKind={kind=>update({kind,article:''})} article={filters.article} setArticle={article=>update({article})} openCompany={openCompany} openModel={openModel} reset={reset}/>:<>
    {activeCompany&&<div className="atlas-company-context"><Brand company={activeCompany}/><div><strong>{activeCompany.name}</strong><span>{activeCompany.profile.type}</span></div><button onClick={()=>openCompany(activeCompany.id)}>公司档案<ArrowUpRight size={14}/></button></div>}
    <div className="atlas-results-heading"><div><h2>{ranked?'评测对照':'型号目录'}</h2><span>{items.length} {ranked?'个收录配置':'个型号'}</span>{ranked&&matching.length>items.length&&<small>{matching.length-items.length} 个未收录本项成绩</small>}</div>{ranked?<label className="atlas-metric-select"><select aria-label="评测指标" value={filters.metric} onChange={e=>update({metric:e.target.value as Metric})}>{Object.entries(metrics).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select><ChevronDown size={13}/></label>:<select aria-label="型号排序" value={filters.sort} onChange={e=>update({sort:e.target.value})}><option value="company">按公司</option><option value="score">按 AA 指数</option><option value="name">按名称</option></select>}</div>
    {ranked&&items.length>0&&<Suspense fallback={<div className="trend-loading">读取历史快照…</div>}><AtlasTrend key={filters.metric} items={items} metric={filters.metric} period={filters.period} axis={filters.axis} tracked={filters.tracked} setPeriod={period=>update({period})} setAxis={axis=>update({axis})} setTracked={tracked=>update({tracked})} openModel={openModel}/></Suspense>}
    {items.length?<AtlasTable items={items} ranked={ranked} metric={filters.metric} selection={selection} toggle={toggle} openModel={openModel} openCompany={openCompany}/>:<div className="atlas-empty"><SearchX size={28}/><h3>{ranked?'当前范围没有评测记录':'没有匹配的型号'}</h3><button onClick={reset}>重置筛选<ArrowRight size={14}/></button></div>}
    {ranked&&<div className="atlas-ranking-footer"><details><summary>指标说明</summary><p>{filters.metric==='arena'?'Agent Arena 与 AA 采用不同方法，分数不能直接换算。表内名次保留完整榜单位置，筛选不会重新编号。':filters.metric==='aa'?'AA 智能指数汇总多个评测任务，不是百分制；结果受所列推理配置影响。':'这里是 AA 评测的单任务成本 / 耗时，不是 API token 单价或聊天响应时间。'} 缺失成绩不记为 0；同分不表示能力有差别。</p></details><a href={sources.get(filters.metric==='arena'?'arena':'aa')!.url} target="_blank" rel="noreferrer">原始榜单<ArrowUpRight size={13}/></a></div>}
   </>}
  </div>
  <footer className="atlas-footer"><span>{atlas.checkedAt} 快照 · 代表型号</span><button onClick={()=>setDetail({kind:'updates'})}>更新记录<ArrowUpRight size={12}/></button></footer>
  {selection.length>0&&<div className="atlas-compare-tray"><span><GitCompareArrows size={17}/>{selection.length} / 3</span><div>{selection.map(id=><button key={id} onClick={()=>toggle(id)} aria-label={'移出对比：'+models.get(id)!.name}>{models.get(id)!.name}<X size={12}/></button>)}</div><button className="atlas-primary" disabled={selection.length<2} onClick={()=>setDetail({kind:'compare'})}>对比<ArrowRight size={14}/></button><button className="atlas-icon-btn" onClick={()=>setSelection([])} aria-label="清空对比"><X size={16}/></button></div>}
  <div className="atlas-toast" role="status" aria-live="polite">{notice}</div>
  {detail&&<AtlasDetails key={detail.kind+('id'in detail?detail.id:'')} detail={detail} close={()=>setDetail(null)} open={setDetail} selection={selection} toggle={toggle} chooseCompany={openCompany}/>}
 </div>;
}
