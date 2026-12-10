import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, Clock3, Minus, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { atlas, models, sources, type Company } from '../../lib/model-atlas';
import { Brand, Evidence, SourceLinks } from './AtlasSources';

export const companySections=[['lineage','谱系'],['overview','评价与概况'],['products','产品与命名'],['people','人物'],['updates','版本动态']] as const;
export type CompanySection=typeof companySections[number][0];
type Release=typeof atlas.releases[number];
export function ReleaseNote({release,openModel,compact=false,embedded=false}:{release:Release;openModel:(id:string)=>void;compact?:boolean;embedded?:boolean}) {
 return <article className={'atlas-release '+(compact?'compact':'')}>
  {!embedded&&<div className="release-title"><time>{release.date}</time><h3>{release.title}</h3></div>}
  <p className="release-from">{release.previous}<ArrowRight size={13}/><span>本版变化</span><small>官方报告</small></p>
  <ul>{release.improvements.map(item=><li key={item}>{item}</li>)}</ul>
  {!embedded&&<p className="release-reading"><span>怎么看</span>{release.takeaway}</p>}
  {!compact&&<div className="atlas-file-links">{release.modelIds.map(id=><button key={id} onClick={()=>openModel(id)}>{models.get(id)!.name}<ArrowUpRight size={13}/></button>)}</div>}
  {!embedded&&<Evidence ids={release.sourceIds} date={release.checkedAt}/>}
 </article>;
}
export function NamingStories({companyId,family}:{companyId:string;family?:string}) {
 const stories=atlas.nameStories.filter(s=>s.companyId===companyId&&(!family||s.seriesNames.includes(family)));
 if(!stories.length)return null;
 return <div className="atlas-name-stories">{stories.map(s=><article key={s.id}><span className="atlas-eyebrow">名字的来历</span><h3>{s.title}</h3><p>{s.body}</p><a href={sources.get(s.sourceIds[0])!.url} target="_blank" rel="noreferrer">官方讲述<ArrowUpRight size={13}/></a></article>)}</div>;
}
function Overview({company}:{company:Company}) {
 const p=company.profile;
 return <div className="company-overview-grid">
  <section className="company-verdict"><span className="atlas-eyebrow">当前评价 · 编辑判断</span><h2>{p.review.standing}</h2><div className="atlas-pro-con"><section><h3><Plus size={14}/>突出在哪</h3><p>{p.review.strength}</p></section><section><h3><Minus size={14}/>选它的代价</h3><p>{p.review.tradeoff}</p></section></div><Evidence ids={p.review.sourceIds} date={p.review.checkedAt}/></section>
  <aside className="company-facts"><span className="atlas-eyebrow">官方概况</span><p>{p.intro}</p><dl><div><dt>模型系列</dt><dd>{p.series.map(s=>s.name).join(' / ')}</dd></div><div><dt>主要入口</dt><dd>{company.products.map(s=>s.name).join(' · ')}</dd></div></dl><Evidence ids={p.sourceIds} date={p.checkedAt} label="公司资料"/></aside>
 </div>;
}
function Products({company,openModel}:{company:Company;openModel:(id:string)=>void}) {
 return <div className="company-products-layout"><section><div className="atlas-section-heading"><h2>模型系列</h2><span>{company.profile.series.length} 个系列</span></div><div className="company-series">{company.profile.series.map((f,i)=><article key={f.name}><span className="series-index">{String(i+1).padStart(2,'0')}</span><div><div className="series-heading"><h3>{f.name}</h3><span>{f.role}</span></div><p>{f.naming}</p><div className="atlas-file-links">{f.modelIds.map(id=><button key={id} onClick={()=>openModel(id)}>{models.get(id)!.name}<ArrowUpRight size={12}/></button>)}</div></div></article>)}</div><NamingStories companyId={company.id}/></section>
  <section className="company-product-column"><div className="atlas-section-heading"><h2>产品与工具</h2><span>{company.products.length} 个入口</span></div><div className="company-product-list">{company.products.map(p=><details key={p.name}><summary><span><strong>{p.name}</strong><small>{p.kind} · {p.description}</small></span><ChevronDown size={15}/></summary><div><p>{p.assessment}</p><p className="product-tradeoff">{p.tradeoff}</p><Evidence ids={p.sourceIds} date={p.checkedAt} label="评价依据"/></div></details>)}</div></section>
 </div>;
}
function People({company}:{company:Company}) {
 return <section className="company-people"><div className="atlas-section-heading"><h2>代表人物与研发团队</h2></div>{company.profile.people.map((p,i)=><article key={p.name}><span className="person-index">{String(i+1).padStart(2,'0')}</span><div className="person-name"><h3>{p.name}</h3><span>{p.role}</span>{p.x?<a href={p.x} target="_blank" rel="noreferrer" aria-label={p.name+' 的 X 账号'}>𝕏 @{p.x.split('/').at(-1)}<ArrowUpRight size={12}/></a>:<small>暂未核实公开 X 账号</small>}</div><div className="person-bio"><p>{p.bio}</p><Evidence ids={p.sourceIds} date={p.checkedAt} label="人物资料"/></div></article>)}</section>;
}
function Updates({company,openModel}:{company:Company;openModel:(id:string)=>void}) {
 const p=company.profile, releases=atlas.releases.filter(r=>r.companyId===company.id).sort((a,b)=>b.date.localeCompare(a.date));
 const otherEvents=p.events.filter(e=>!releases.some(r=>r.date===e.date&&r.modelIds.some(id=>e.title.includes(models.get(id)!.name))));
 return <div className="company-updates-layout"><section><div className="atlas-section-heading"><h2>版本变化</h2><span>{releases.length?'与前版对照':'近期记录'}</span></div>{releases.length?releases.map(r=><ReleaseNote key={r.id} release={r} openModel={openModel}/>):<p className="atlas-quiet-empty">本期尚未收录可核实的逐项代际对比。下方保留已确认的公开动作。</p>}
  {otherEvents.length>0&&<details className="company-history" open={!releases.length}><summary>其他公开动态<ChevronDown size={14}/></summary><ol className="atlas-timeline">{otherEvents.map(e=><li key={e.date+e.title}><time>{e.date}</time><a href={sources.get(e.sourceIds[0])!.url} target="_blank" rel="noreferrer">{e.title}<ArrowUpRight size={12}/></a></li>)}</ol></details>}
  </section><aside className="company-next"><span className="atlas-eyebrow"><Clock3 size={13}/>接下来</span><h2>下一版本</h2><span className={'roadmap-status '+p.roadmap.status}>{p.roadmap.status==='announced'?'官方已公布':'暂无官方时间表'}</span>{p.roadmap.name&&<h3>{p.roadmap.name}</h3>}{p.roadmap.window&&<strong>{p.roadmap.window}</strong>}<p>{p.roadmap.note}</p><Evidence ids={p.roadmap.sourceIds} date={p.roadmap.checkedAt} label="本期核对范围"/>{p.milestones.map(m=><section key={m.title}><span className="atlas-eyebrow">已公布的后续动作</span><h3>{m.title}</h3><strong>{m.window}</strong><p>{m.note}</p><SourceLinks ids={m.sourceIds}/></section>)}</aside>
 </div>;
}
export default function AtlasCompany({company,section,setSection,back,openModel,children}:{company:Company;section:CompanySection;setSection:(s:CompanySection)=>void;back:()=>void;openModel:(id:string)=>void;children:ReactNode}) {
 return <section className="atlas-company-workspace" aria-label={company.name+' 公司资料'}>
  <header className="company-workspace-heading"><button className="company-back" onClick={back}><ArrowLeft size={14}/>全部机构</button><div className="company-workspace-title"><Brand company={company}/><h2>{company.name}<span>{company.profile.type}</span></h2><small>{company.english}</small></div><p>{company.profile.assessment}</p></header>
  <div className="company-section-tabs" role="tablist" aria-label="公司内容">{companySections.map(([id,label],i)=><button key={id} id={'company-tab-'+id} role="tab" aria-selected={section===id} aria-controls="company-panel" tabIndex={section===id?0:-1} onClick={()=>setSection(id)} onKeyDown={e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();const next=companySections[(i+(e.key==='ArrowRight'?1:-1)+companySections.length)%companySections.length][0];setSection(next);document.getElementById('company-tab-'+next)?.focus();}}}>{label}</button>)}</div>
  <div id="company-panel" role="tabpanel" aria-labelledby={'company-tab-'+section} className={'company-section-panel '+section}>
   {section==='lineage'?children:section==='overview'?<Overview company={company}/>:section==='products'?<Products company={company} openModel={openModel}/>:section==='people'?<People company={company}/>:<Updates company={company} openModel={openModel}/>}
  </div>
 </section>;
}
