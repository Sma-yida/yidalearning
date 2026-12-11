import { ArrowUpRight, Check, GitCompareArrows } from 'lucide-react';
import { sources, companies, getEvaluation, accessLabel, weightsLabel, type Model } from '../../lib/model-atlas';
import { Brand } from './AtlasSources';
export const metrics = {aa:'AA 智能指数',arena:'Agent Arena',cost:'AA 任务成本',time:'AA 任务耗时'};
export type Metric = keyof typeof metrics;
export function value(model:Model,metric:Metric){const e=getEvaluation(model.id,metric==='arena'?'arena':'aa');return metric==='cost'?e?.cost:metric==='time'?e?.minutes:e?.score;}
export default function AtlasTable({items,ranked,metric,selection,toggle,openModel,openCompany}:{items:Model[];ranked:boolean;metric:Metric;selection:string[];toggle:(id:string)=>void;openModel:(id:string)=>void;openCompany:(id:string)=>void}){
 const biggest=Math.max(...items.map(m=>value(m,metric)??0),1);
 return <div className="atlas-table-scroll"><table className={'atlas-data-table '+(ranked?'is-ranked':'')}><thead><tr>{ranked&&<th scope="col">#</th>}<th scope="col">型号</th><th scope="col">{ranked?'测试配置':'定位'}</th><th scope="col">{ranked?metrics[metric]:'AA 指数'}{ranked&&(metric==='cost'||metric==='time'?' ↓':' ↑')}</th><th scope="col">{ranked?metric==='arena'?'快照日期':'核对日期':'可用方式'}</th><th scope="col"><span className="atlas-sr">加入对比</span></th></tr></thead><tbody>{items.map((m,i)=>{const c=companies.get(m.companyId)!;const e=getEvaluation(m.id,metric==='arena'?'arena':'aa');const v=value(m,metric);return <tr key={m.id} className={selection.includes(m.id)?'selected':''}>
 {ranked&&<td className="atlas-rank">{metric==='arena'?e?.rank??'—':i>0&&v===value(items[i-1],metric)?'=':String(i+1).padStart(2,'0')}</td>}
 <td><div className="atlas-row-model"><Brand company={c}/><div><button className="atlas-model-link" onClick={()=>openModel(m.id)}>{m.name}<ArrowUpRight size={13}/></button><button className="atlas-company-link" onClick={()=>openCompany(c.id)}>{c.name}<span> / {m.family}</span></button></div></div></td>
 <td className="atlas-row-description">{ranked?<span className="atlas-config">{e?.configuration}</span>:<><span>{m.tagline}</span><small>{m.scenarios.slice(0,2).map(s=>({coding:'代码',research:'研究',writing:'写作',vision:'视觉',creative:'创作',deploy:'自部署'})[s]).join(' · ')}</small></>}</td>
 <td>{ranked?<div className="atlas-score-bar"><i style={{width:`${(v??0)/biggest*100}%`}}/><b>{metric==='cost'?'$'+v?.toFixed(2):metric==='time'?v?.toFixed(1)+' min':v}</b></div>:<span className="atlas-directory-score">{getEvaluation(m.id)?.score??'—'}</span>}</td>
 <td className="atlas-row-access">{ranked?<time>{e?.snapshotDate??e?.checkedAt}</time>:<><span className={'atlas-status '+m.access}>{accessLabel[m.access]}</span>{m.downloads.length?<a className="atlas-weight-link" href={sources.get(m.downloads[0].sourceId)!.url} target="_blank" rel="noreferrer">官方权重<ArrowUpRight size={10}/></a>:<small>{weightsLabel[m.weights]}</small>}</>}</td>
 <td><button className="atlas-icon-btn" aria-label={(selection.includes(m.id)?'移出对比：':'加入对比：')+m.name} aria-pressed={selection.includes(m.id)} onClick={()=>toggle(m.id)}>{selection.includes(m.id)?<Check size={16}/>:<GitCompareArrows size={16}/>}</button></td>
 </tr>;})}</tbody></table></div>;
}
