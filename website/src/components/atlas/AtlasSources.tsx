import { ArrowUpRight, ExternalLink } from 'lucide-react';
import type { CSSProperties } from 'react';
import { companies, sources, type Company } from '../../lib/model-atlas';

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
export function CompanyLink({id,onClick}:{id:string;onClick:(id:string)=>void}) {
 const c=companies.get(id)!;
 return <button className="atlas-company-action" onClick={()=>onClick(id)}><Brand company={c}/>{c.name}<ArrowUpRight size={13}/></button>;
}
