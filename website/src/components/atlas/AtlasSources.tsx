import { ArrowUpRight, ExternalLink } from 'lucide-react';
import type { CSSProperties } from 'react';
import { sources, type Company } from '../../lib/model-atlas';

export function Brand({company}:{company:Company}) {
 return <span className="atlas-brand" style={{'--brand':company.color} as CSSProperties} aria-hidden="true">{company.mark}</span>;
}
export function SourceLinks({ids}:{ids:string[]}) {
 return <ul className="atlas-source-list">{[...new Set(ids)].map(id=>{
  const s=sources.get(id)!;
  return <li key={id}><a href={s.url} target="_blank" rel="noreferrer"><ExternalLink size={14}/><span>{s.label}<small>{{official:'原始资料',independent:'独立评测',curation:'资讯与观察'}[s.kind]} · {s.checkedAt}</small></span><ArrowUpRight size={14}/></a></li>;
 })}</ul>;
}
export function Evidence({ids,date,label='依据与来源'}:{ids:string[];date:string;label?:string}) {
 return <details className="atlas-evidence"><summary>{label}<span>{date}</span></summary><SourceLinks ids={ids}/></details>;
}
export function OutsideView({view}:{view:{label:string;text:string;sourceIds:string[];checkedAt:string}}) {
 return <section className="atlas-outside-view"><div><h3>外界看法</h3><span>{view.label}</span></div><p>{view.text}</p><Evidence ids={view.sourceIds} date={view.checkedAt} label="观点与依据"/></section>;
}
export function RecentNote({item,label='近期动向'}:{item:{text:string;sourceIds:string[];checkedAt:string};label?:string}) {
 return <section className="atlas-recent-note"><h3>{label}</h3><p>{item.text}</p><Evidence ids={item.sourceIds} date={item.checkedAt} label="动态来源"/></section>;
}
