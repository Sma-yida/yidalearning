import { ArrowRight, ArrowUpRight, ChevronDown, Radio, SearchX } from 'lucide-react';
import { atlas, companies, models, sources } from '../../lib/model-atlas';
import { CompanyLink, Evidence } from './AtlasSources';
import { ReleaseNote } from './AtlasCompany';

const categories=[['all','全部'],['release','新模型'],['product','产品动态'],['research','研究与讨论']] as const;
export type NewsKind=typeof categories[number][0];
type News=typeof atlas.news[number];
export function NewsBrief({items,openNews}:{items:News[];openNews:(id?:string)=>void}) {
 if(!items.length)return null;
 return <section className="atlas-news-brief" aria-label="近期资讯"><button className="news-brief-label" onClick={()=>openNews()}><Radio size={15}/><span>近期关注</span><ArrowRight size={13}/></button><div>{items.slice(0,2).map(n=><button key={n.id} onClick={()=>openNews(n.id)}><time>{n.date.slice(5).replace('-','.')}</time><span>{n.title}</span><ArrowUpRight size={12}/></button>)}</div></section>;
}
export function matchNews(n:News,{company,q,region,scene,access}:{company:string;q:string;region:string;scene:string;access:string}) {
 const c=companies.get(n.companyId)!;
 const linked=n.modelIds.map(id=>models.get(id)!);
 const text=[n.title,n.summary,n.takeaway,c.name,c.english,...linked.map(m=>m.name)].join(' ').toLowerCase();
 return (company==='all'||n.companyId===company)&&(region==='all'||c.region===region)&&q.trim().toLowerCase().split(/\s+/).every(w=>text.includes(w))&&(scene==='all'||linked.some(m=>m.scenarios.includes(scene)))&&(access==='all'||linked.some(m=>access==='open'?m.weights==='open':m.access===access));
}
export default function AtlasNews({items,kind,setKind,article,setArticle,openCompany,openModel,reset}:{items:News[];kind:NewsKind;setKind:(kind:NewsKind)=>void;article:string;setArticle:(id:string)=>void;openCompany:(id:string)=>void;openModel:(id:string)=>void;reset:()=>void}) {
 const visible=items.filter(n=>kind==='all'||n.kind===kind);
 return <div className="atlas-news-layout"><section className="atlas-news-feed"><header className="news-feed-heading"><div><span className="atlas-eyebrow">THE WEEKLY EDIT</span><h2>本期关注<span>{atlas.checkedAt}</span></h2></div><span>{visible.length} 条</span></header><div className="news-categories" aria-label="资讯分类">{categories.map(([id,label])=><button key={id} aria-pressed={kind===id} onClick={()=>setKind(id)}>{label}</button>)}</div>
  {visible.length?visible.map((n,i)=>{const release=atlas.releases.find(r=>r.id===n.releaseId),expanded=n.id===article;return <article key={n.id} className={'news-story '+(expanded?'expanded':'')}><div className="news-story-date"><time>{n.date.slice(5).replace('-','.')}</time><span>{n.date.slice(0,4)}</span></div><div className="news-story-body"><div className="news-story-meta"><button onClick={()=>openCompany(n.companyId)}>{companies.get(n.companyId)!.name}</button><span>{categories.find(c=>c[0]===n.kind)?.[1]}</span>{i===0&&<i>最新收录</i>}</div><button className="news-story-open" aria-expanded={expanded} aria-controls={'news-'+n.id} onClick={()=>setArticle(expanded?'':n.id)}><h3>{n.title}</h3><ChevronDown size={19}/></button><p>{n.summary}</p>{expanded&&<div id={'news-'+n.id} className="news-story-detail"><div className="news-editor-note"><span>编辑观察</span><p>{n.takeaway}</p></div>{release&&<ReleaseNote release={release} openModel={openModel} compact embedded/>}<div className="atlas-file-links">{n.modelIds.map(id=><button key={id} onClick={()=>openModel(id)}>{models.get(id)!.name}<ArrowUpRight size={12}/></button>)}</div><Evidence ids={[...n.sourceIds,...(release?.sourceIds??[])]} date={n.checkedAt} label="新闻来源"/>{n.discussionSourceIds.length>0&&<div className="news-discussion">讨论线索{n.discussionSourceIds.map(id=><a key={id} href={sources.get(id)!.url} target="_blank" rel="noreferrer">{sources.get(id)!.label}<ArrowUpRight size={12}/></a>)}</div>}<CompanyLink id={n.companyId} onClick={openCompany}/></div>}</div></article>;}):<div className="atlas-empty"><SearchX size={26}/><h3>这个范围暂未收录资讯</h3><button onClick={reset}>查看全部资讯<ArrowRight size={14}/></button></div>}
 </section><aside className="atlas-reading-desk"><span className="atlas-eyebrow">READING DESK</span><h2>常看的信息源</h2>{atlas.readingDesk.map(r=>{const s=sources.get(r.sourceId)!;return <a key={r.sourceId} href={s.url} target="_blank" rel="noreferrer"><span>{r.focus}<ArrowUpRight size={13}/></span><h3>{s.label.split(' · ')[0]}</h3><p>{r.note}</p></a>;})}<p className="news-cadence">每周整理 · 保留原始发布与核对日期</p></aside></div>;
}
