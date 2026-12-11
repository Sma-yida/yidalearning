import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight, Check, ChevronDown, TrendingUp } from 'lucide-react';
import history from '../../data/model-atlas-history.json';
import { models, type Model } from '../../lib/model-atlas';
import { axisDomain, comparableSeries, intervalOverlap, measurement, rankChange, segments, windowStart, type HistoryBoard, type TrendPoint } from '../../lib/atlas-trends';
import type { Metric } from './AtlasTable';

const palette=['#3f6d57','#b77653','#7088b0','#aa9656','#977ba4'];
const shortDate=(date:string)=>date.slice(5).replace('-','.');
const number=(value:number,metric:Metric)=>metric==='cost'?'$'+value.toFixed(2):metric==='time'?value.toFixed(1)+' min':Number.isInteger(value)?String(value):value.toFixed(1);
type Series={id:string;name:string;color:string;points:TrendPoint[]};

function Insights({series,board,metric,start}:{series:Series[];board:HistoryBoard;metric:Metric;start:string}) {
 const ranked=metric==='arena',low=metric==='cost'||metric==='time';
 const available=series.filter(s=>s.points.length);
 const sorted=available.slice().sort((a,b)=>(low?1:-1)*(measurement(a.points.at(-1)!.entry,metric)!-measurement(b.points.at(-1)!.entry,metric)!));
 const leader=sorted[0];
 if(!leader)return null;
 const points=leader.points,last=points.at(-1)!;
 const moves=available.map(s=>({...s,change:rankChange(s.points)})).filter(s=>s.change!=null).sort((a,b)=>Math.abs(b.change!)-Math.abs(a.change!));
 const mover=moves[0];
 const overlap=sorted.flatMap((s,i)=>sorted.slice(i+1).filter(t=>intervalOverlap(s.points.at(-1)!.entry,t.points.at(-1)!.entry)).map(t=>[s,t])).sort((a,b)=>Math.abs(a[0].points.at(-1)!.entry.score-a[1].points.at(-1)!.entry.score)-Math.abs(b[0].points.at(-1)!.entry.score-b[1].points.at(-1)!.entry.score))[0];
 const short=board.snapshots[0].date>start;
 return <div className="trend-insights" aria-label="走势分析">
  <section><span>01 / 当前位置</span><p><strong>{leader.name}</strong>{ranked?` 最新全榜第 ${last.entry.rank}。`:low?` 在当前展示型号中${metric==='cost'?'任务费用最低':'耗时最短'}。`:' 在当前展示型号中分数最高。'}{points.length>1&&ranked&&rankChange(points)===0?'首尾名次相同，期间分数仍有波动。':''}</p></section>
  <section><span>02 / {ranked?'期间变化':'记录范围'}</span><p>{ranked&&mover&&mover.change!==0?<><strong>{mover.name}</strong> 从 {shortDate(mover.points[0].date)} 的第 {mover.points[0].entry.rank} 到第 {mover.points.at(-1)!.entry.rank}，{mover.change!>0?'上升':'下降'} {Math.abs(mover.change!)} 位。<small>按同配置首尾快照比较；不把新入榜算作上涨。</small></>:ranked?'所显示型号的可比首尾名次未变；分数和样本量仍可能变化。':<>AA 自 {shortDate(board.snapshots[0].date)} 起留档。{short?'记录尚不足完整时段，暂不下整周或整月的趋势结论。':'看分数变化时，也要检查对应档位与任务成本。'}</>}</p></section>
  <section><span>03 / 怎么理解</span><p>{ranked&&overlap?<><strong>{overlap[0].name} / {overlap[1].name}</strong> 的分数置信区间重叠。名次先后不足以证明能力有确定差距。</>:ranked?'排名会受到样本、新参赛配置和统计估计影响。曲线变化不等同模型权重升级。':'这些是统一评测里的观察值；费用和耗时变化，还受输出长度与运行条件影响。'}</p></section>
 </div>;
}

export default function AtlasTrend({items,metric,period,axis,tracked,setPeriod,setAxis,setTracked,openModel}:{items:Model[];metric:Metric;period:'7'|'30';axis:'rank'|'score';tracked:string;setPeriod:(p:'7'|'30')=>void;setAxis:(a:'rank'|'score')=>void;setTracked:(ids:string)=>void;openModel:(id:string)=>void}) {
 const board=history.boards.find(b=>b.id===(metric==='arena'?'arena':'aa')) as HistoryBoard;
 const latest=board.snapshots.at(-1)!;
 const start=windowStart(latest.date,Number(period));
 const snapshots=board.snapshots.filter(s=>s.date>=start),dates=snapshots.map(s=>s.date);
 const eligible=items.filter(m=>latest.entries.some(e=>e.modelId===m.id&&measurement(e,metric)!=null));
 const chosen=tracked.split(',').filter(id=>eligible.some(m=>m.id===id)).slice(0,5);
 const ids=chosen.length?chosen:eligible.slice(0,5).map(m=>m.id);
 const series:Series[]=ids.map((id,i)=>({id,name:models.get(id)!.name,color:palette[i],points:comparableSeries(board.snapshots,id,start,metric)}));
 const mode=metric==='arena'?axis:'score';
 const [date,setDate]=useState(''),[focus,setFocus]=useState(''),[width,setWidth]=useState(640);
 const graph=useRef<HTMLDivElement>(null),picker=useRef<HTMLDetailsElement>(null);
 const activeDate=dates.includes(date)?date:latest.date;
 const activeFocus=ids.includes(focus)?focus:'';
 useEffect(()=>{
  if(!graph.current)return;
  const observer=new ResizeObserver(([entry])=>setWidth(Math.max(260,Math.round(entry.contentRect.width))));
  observer.observe(graph.current);return()=>observer.disconnect();
 },[eligible.length]);
 useEffect(()=>{const close=(e:PointerEvent)=>{if(picker.current&&!picker.current.contains(e.target as Node))picker.current.open=false;};document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close);},[]);
 const left=mode==='rank'?36:metric==='cost'?47:40,right=19,top=26,height=264,bottom=35;
 const values=series.flatMap(s=>s.points.map(p=>measurement(p.entry,metric,mode)!));
 const {min,max,ticks}=axisDomain(values.length?values:[0],metric,mode);
 const x=(d:string)=>left+(Date.parse(d)-Date.parse(start))/(Date.parse(latest.date)-Date.parse(start))*(width-left-right);
 const y=(v:number)=>top+(mode==='rank'?(v-min)/(max-min):1-(v-min)/(max-min))*(height-top-bottom);
 const labels=[start,...dates.filter((_,i)=>i===Math.floor(dates.length/2)),latest.date].filter((d,i,a)=>a.indexOf(d)===i);
 function toggle(id:string){const next=ids.includes(id)?ids.filter(x=>x!==id):ids.length<5?[...ids,id]:ids;if(next.length)setTracked(next.join(','));}
 if(!eligible.length)return <div className="trend-unavailable">当前范围暂无可比历史记录。</div>;
 return <section className="atlas-trend" aria-label="榜单走势">
  <header className="trend-heading"><div><span className="atlas-eyebrow"><TrendingUp size={12}/> THE RECORD</span><h3>榜单走势<small>{metric==='arena'?'Agent Arena Index':metric==='aa'?'AA 智能指数':metric==='cost'?'AA 任务成本':'AA 任务耗时'}</small></h3></div><div className="trend-controls"><div className="trend-segment" aria-label="走势时段">{(['7','30'] as const).map(p=><button key={p} aria-pressed={period===p} onClick={()=>setPeriod(p)}>{p==='7'?'近一周':'近一月'}</button>)}</div>{metric==='arena'&&<div className="trend-segment axis" aria-label="走势指标">{(['rank','score'] as const).map(a=><button key={a} aria-pressed={axis===a} onClick={()=>setAxis(a)}>{a==='rank'?'名次':'分数'}</button>)}</div>}</div></header>
  <div className="trend-topline"><div className="trend-legend">{series.map(s=><button key={s.id} style={{'--line':s.color} as CSSProperties} aria-pressed={focus===s.id} onClick={()=>setFocus(focus===s.id?'':s.id)}><i/>{s.name}</button>)}</div><details ref={picker} className="trend-picker"><summary>选型号<ChevronDown size={12}/></summary><div><p>最多显示 5 个型号</p>{eligible.map(m=><label key={m.id}><input type="checkbox" checked={ids.includes(m.id)} disabled={!ids.includes(m.id)&&ids.length>=5||ids.includes(m.id)&&ids.length===1} onChange={()=>toggle(m.id)}/><span>{m.name}</span></label>)}<button onClick={()=>{setTracked('');setFocus('');if(picker.current)picker.current.open=false;}}>显示当前前五<Check size={12}/></button></div></details></div>
  <div className="trend-plot-layout"><div className="trend-chart-column"><div className="trend-graph" ref={graph}>
   <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${period==='7'?'近一周':'近一月'}${mode==='rank'?'全榜名次':'评测值'}走势，使用下方时间滑块查看精确值`} onPointerMove={e=>{const box=e.currentTarget.getBoundingClientRect(),px=(e.clientX-box.left)/box.width*width;setDate(dates.reduce((a,b)=>Math.abs(x(a)-px)<Math.abs(x(b)-px)?a:b));}}>
    <title>{board.label} · {start} 至 {latest.date}</title>
    {snapshots[0].date>start&&<g><rect x={left} y={top} width={Math.max(0,x(snapshots[0].date)-left)} height={height-top-bottom} fill="#eff1eb"/>{x(snapshots[0].date)-left>65&&<text x={(left+x(snapshots[0].date))/2} y={height-bottom-15} textAnchor="middle" className="trend-axis-label">无可比记录</text>}</g>}
    {ticks.map(t=><g key={t}><line x1={left} x2={width-right} y1={y(t)} y2={y(t)} stroke="#e3e8dc" strokeDasharray="3 5"/><text x={left-9} y={y(t)+4} textAnchor="end" className="trend-axis-label">{mode==='rank'?'#'+t:metric==='cost'?'$'+Number(t.toFixed(2)):Number.isInteger(t)?t:t.toFixed(1)}</text></g>)}
    {labels.map((d,i)=><text key={d} x={x(d)} y={height-9} textAnchor={i===0?'start':i===labels.length-1?'end':'middle'} className="trend-axis-label">{shortDate(d)}</text>)}
    <line x1={x(activeDate)} x2={x(activeDate)} y1={top-9} y2={height-bottom+4} stroke="#80957a" strokeDasharray="3 4" opacity=".6"/>
    {series.map(s=><g key={s.id} opacity={!activeFocus||activeFocus===s.id?1:.14}>{segments(s.points,dates).map((points,i)=><polyline key={i} points={points.map(p=>`${x(p.date).toFixed(1)},${y(measurement(p.entry,metric,mode)!).toFixed(1)}`).join(' ')} fill="none" stroke={s.color} strokeWidth={activeFocus===s.id?2.8:2} strokeLinejoin="round"/>)}{s.points.map(p=><circle key={p.date} cx={x(p.date)} cy={y(measurement(p.entry,metric,mode)!)} r={p.date===activeDate?4.7:2.8} fill={p.date===activeDate?s.color:'#fbfcf8'} stroke={s.color} strokeWidth="1.6"><title>{p.date} · {s.name} · {p.entry.configuration} · {mode==='rank'?'第 '+p.entry.rank+' 名':number(measurement(p.entry,metric)!,metric)}</title></circle>)}</g>)}
   </svg>
  </div><div className="trend-scrubber"><span>{shortDate(dates[0])}</span><input aria-label="查看历史快照" type="range" min="0" max={dates.length-1} value={dates.indexOf(activeDate)} aria-valuetext={activeDate} onChange={e=>setDate(dates[Number(e.target.value)])}/><time>{shortDate(latest.date)}</time></div><p className="trend-chart-caption">{metric==='arena'?'名次按完整榜单保留；点击图例可突出一条曲线。':'AA 只显示实际留档值，不回填更早数据。'}</p></div>
   <aside className="trend-inspector" aria-label="所选日期成绩"><div><time>{activeDate}</time><span>发布快照</span></div>{series.map(s=>{const p=s.points.find(p=>p.date===activeDate);return <button key={s.id} onClick={()=>openModel(s.id)} style={{'--line':s.color} as CSSProperties}><i/><span><strong>{s.name}<ArrowUpRight size={10}/></strong><small>{p?.entry.configuration??'此配置暂无记录'}</small>{p?.entry.lower!=null&&<em>95% 区间 {p.entry.lower.toFixed(0)}–{p.entry.upper?.toFixed(0)}</em>}</span><b>{p?mode==='rank'?'#'+p.entry.rank:number(measurement(p.entry,metric)!,metric):'—'}{p&&mode==='rank'&&<small>{p.entry.score.toFixed(1)}</small>}</b></button>;})}<p>{metric==='arena'?'数字为名次 / 指数分数；每个点都是已发布记录。':'同一型号仅连接相同配置，未测日期留空。'}</p></aside>
  </div>
  <Insights series={series} board={board} metric={metric} start={start}/>
  <footer className="trend-foot"><span>{snapshots.length} 个实际快照 · {shortDate(snapshots[0].date)}—{shortDate(latest.date)}{snapshots[0].date>start?' · 前段无可比记录':''}</span><a href={board.sourceUrl} target="_blank" rel="noreferrer">{board.id==='arena'?'Arena 开放数据 · CC BY 4.0':'Artificial Analysis'}<ArrowUpRight size={12}/></a><details><summary>数据口径</summary><p>{board.method}。连线只连接已记录快照，不代表每天都有观测。不同模型、推理档位与不同指标的值不拼接。缺失观测不记零。数据核对 {board.checkedAt}。</p></details></footer>
 </section>;
}
