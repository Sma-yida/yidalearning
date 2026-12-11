import { ArrowRight, ArrowUpRight, ChevronDown, Radio, SearchX } from 'lucide-react';
import { atlas, companies, models, sources } from '../../lib/model-atlas';
import { Evidence } from './AtlasSources';
import { ReleaseNote } from './AtlasCompany';

const categories=[['all','全部'],['release','新模型'],['product','产品动态'],['research','研究与讨论']] as const;
export type NewsKind=typeof categories[number][0];
type News=typeof atlas.news[number];
type TrainingNote=typeof atlas.trainingNotes[number];
type Scope={company:string;q:string;region:string;scene:string;access:string};

export function NewsBrief({items,openNews}:{items:News[];openNews:(id?:string)=>void}) {
 if(!items.length)return null;
 return <section className="atlas-news-brief" aria-label="近期资讯"><button className="news-brief-label" onClick={()=>openNews()}><Radio size={15}/><span>近期关注</span><ArrowRight size={13}/></button><div>{items.slice(0,2).map(n=><button key={n.id} onClick={()=>openNews(n.id)}><time>{n.date.slice(5).replace('-','.')}</time><span>{n.title}</span><ArrowUpRight size={12}/></button>)}</div></section>;
}
export function matchNews(n:News,{company,q,region,scene,access}:Scope) {
 const c=companies.get(n.companyId)!;
 const linked=n.modelIds.map(id=>models.get(id)!);
 const text=[n.title,n.summary,n.takeaway,...n.explanation,c.name,c.english,...linked.map(m=>m.name)].join(' ').toLowerCase();
 return (company==='all'||n.companyId===company)&&(region==='all'||c.region===region)&&q.trim().toLowerCase().split(/\s+/).every(w=>text.includes(w))&&(scene==='all'||linked.some(m=>m.scenarios.includes(scene)))&&(access==='all'||linked.some(m=>access==='open'?m.weights==='open':m.access===access));
}
export function matchTrainingNote(n:TrainingNote,{company,q,region,scene,access}:Scope) {
 const c=n.companyId?companies.get(n.companyId):null;
 const text=[n.title,n.summary,n.finding,n.practice,n.author,n.stage,c?.name??''].join(' ').toLowerCase();
 return (company==='all'||n.companyId===company)&&(region==='all'||c?.region===region)&&(scene==='all'||n.scenarios.includes(scene))&&access==='all'&&q.trim().toLowerCase().split(/\s+/).every(w=>text.includes(w));
}
function ReadingSource({item}:{item:typeof atlas.readingDesk[number]}) {
 const s=sources.get(item.sourceId)!;
 return <a className="reading-source" href={s.url} target="_blank" rel="noreferrer"><span>{item.focus}<ArrowUpRight size={13}/></span><h3>{s.label.split(' · ')[0]}</h3><p>{item.note}</p></a>;
}
function TrainingNotes({notes,article,setArticle}:{notes:TrainingNote[];article:string;setArticle:(id:string)=>void}) {
 if(!notes.length)return null;
 return <section className="atlas-training-notes" aria-label="训练手记"><header><span className="atlas-eyebrow">THE PRACTICE</span><h2>训练手记<small>{notes.length} 篇精选</small></h2></header>
  {notes.map(n=>{const expanded=article===n.id;return <article className={'training-note '+(expanded?'expanded':'')} key={n.id}>
   <div className="training-meta"><span>{n.stage}</span><small>{n.author} · 原文 {n.date}</small></div>
   <button className="news-story-open" aria-expanded={expanded} aria-controls={'note-'+n.id} onClick={()=>setArticle(expanded?'':n.id)}><h3>{n.title}</h3><ChevronDown size={18}/></button><p>{n.summary}</p>
   {expanded&&<div id={'note-'+n.id} className="training-body"><section><h4>原文讲了什么</h4><p>{n.finding}</p></section><section className="training-practice"><h4>可以怎么做 <small>阅读提炼</small></h4><p>{n.practice}</p></section><p className="training-boundary"><span>适用范围</span>{n.boundary}</p><Evidence ids={n.sourceIds} date={n.checkedAt} label="阅读原文"/></div>}
  </article>;})}
 </section>;
}
export default function AtlasNews({items,notes,kind,setKind,article,setArticle,openCompany,openModel,reset}:{items:News[];notes:TrainingNote[];kind:NewsKind;setKind:(kind:NewsKind)=>void;article:string;setArticle:(id:string)=>void;openCompany:(id:string)=>void;openModel:(id:string)=>void;reset:()=>void}) {
 const visible=items.filter(n=>kind==='all'||n.kind===kind);
 const selectedNotes=kind==='all'||kind==='research'?notes:[];
 return <div className="atlas-news-layout"><section className="atlas-news-feed">
  <header className="news-feed-heading"><div><span className="atlas-eyebrow">THE WEEKLY EDIT</span><h2>本期关注<span>{atlas.checkedAt}</span></h2></div><span>{visible.length} 条资讯{selectedNotes.length>0&&` / ${selectedNotes.length} 篇选读`}</span></header>
  <div className="news-categories" aria-label="资讯分类">{categories.map(([id,label])=><button key={id} aria-pressed={kind===id} onClick={()=>setKind(id)}>{label}</button>)}</div>
  {visible.map((n,i)=>{const release=atlas.releases.find(r=>r.id===n.releaseId),expanded=n.id===article;return <article key={n.id} className={'news-story '+(expanded?'expanded':'')}>
   <div className="news-story-date"><time>{n.date.slice(5).replace('-','.')}</time><span>{n.date.slice(0,4)}</span></div>
   <div className="news-story-body"><div className="news-story-meta"><button onClick={()=>openCompany(n.companyId)}>{companies.get(n.companyId)!.name}<ArrowUpRight size={10}/></button><span>{categories.find(c=>c[0]===n.kind)?.[1]}</span>{i===0&&<i>最新收录</i>}</div>
    <button className="news-story-open" aria-expanded={expanded} aria-controls={'news-'+n.id} onClick={()=>setArticle(expanded?'':n.id)}><h3>{n.title}</h3><ChevronDown size={19}/></button><p>{n.summary}</p>
    {expanded&&<div id={'news-'+n.id} className="news-story-detail"><div className="news-explanation">{n.explanation.map(text=><p key={text}>{text}</p>)}</div>
     {release&&<ReleaseNote release={release} openModel={openModel} compact embedded/>}
     <div className="news-editor-note"><span>怎么看</span><p>{n.takeaway}</p></div>
     <Evidence ids={[...n.sourceIds,...(release?.sourceIds??[])]} date={n.checkedAt} label="原始报道与资料"/>
     {n.discussionSourceIds.length>0&&<div className="news-discussion"><span>延伸讨论</span>{n.discussionSourceIds.map(id=><a key={id} href={sources.get(id)!.url} target="_blank" rel="noreferrer">{sources.get(id)!.label}<ArrowUpRight size={12}/></a>)}</div>}
    </div>}
   </div>
  </article>;})}
  <TrainingNotes notes={selectedNotes} article={article} setArticle={setArticle}/>
  {!visible.length&&!selectedNotes.length&&<div className="atlas-empty"><SearchX size={26}/><h3>这个范围暂未收录资讯</h3><button onClick={reset}>查看全部资讯<ArrowRight size={14}/></button></div>}
 </section><aside className="atlas-reading-desk"><span className="atlas-eyebrow">READING DESK</span><h2>常看的信息源</h2>
  {atlas.readingDesk.slice(0,4).map(r=><ReadingSource key={r.sourceId} item={r}/>)}
  <details className="reading-more"><summary><span>训练与深读 <small>{atlas.readingDesk.length-4}</small></span><ChevronDown size={14}/></summary>{atlas.readingDesk.slice(4).map(r=><ReadingSource key={r.sourceId} item={r}/>)}</details>
  <p className="news-cadence">每周筛选 · 发布、实测与评论分开读</p>
 </aside></div>;
}
