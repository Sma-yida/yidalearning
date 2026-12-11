export type TrendEntry = {
 modelId:string; configuration:string; score:number; rank?:number|null;
 cost?:number|null; minutes?:number|null; lower?:number|null; upper?:number|null; sessions?:number|null;
};
export type Snapshot={date:string;totalEntries:number;entries:TrendEntry[]};
export type HistoryBoard={id:string;label:string;sourceId:string;sourceUrl:string;license:string|null;method:string;checkedAt:string;snapshots:Snapshot[]};
export type TrendMetric='aa'|'arena'|'cost'|'time';
export type TrendPoint={date:string;entry:TrendEntry};

export function measurement(entry:TrendEntry,metric:TrendMetric,axis:'rank'|'score'='score') {
 if(metric==='arena'&&axis==='rank')return entry.rank??null;
 return metric==='cost'?entry.cost??null:metric==='time'?entry.minutes??null:entry.score;
}
export function windowStart(end:string,days:number) {
 return new Date(Date.parse(end+'T00:00:00Z')-days*86400000).toISOString().slice(0,10);
}
export function comparableSeries(snapshots:Snapshot[],modelId:string,start:string,metric:TrendMetric):TrendPoint[] {
 const latest=snapshots.at(-1)?.entries.find(e=>e.modelId===modelId);
 if(!latest)return [];
 return snapshots.filter(s=>s.date>=start).flatMap(s=>{
  const entry=s.entries.find(e=>e.modelId===modelId&&e.configuration===latest.configuration);
  return entry&&measurement(entry,metric)!=null?[{date:s.date,entry}]:[];
 });
}
// A missing published observation breaks the path. Scores are never filled forward.
export function segments(points:TrendPoint[],dates:string[]) {
 const result:TrendPoint[][]=[];
 for(const point of points){
  const previous=result.at(-1)?.at(-1);
  if(!previous||dates.indexOf(point.date)!==dates.indexOf(previous.date)+1)result.push([]);
  result.at(-1)!.push(point);
 }
 return result;
}
export function rankChange(points:TrendPoint[]) {
 const first=points[0]?.entry.rank,last=points.at(-1)?.entry.rank;
 return points.length>1&&first!=null&&last!=null?first-last:null;
}
export function intervalOverlap(a:TrendEntry,b:TrendEntry) {
 return a.lower!=null&&a.upper!=null&&b.lower!=null&&b.upper!=null&&Math.max(a.lower,b.lower)<=Math.min(a.upper,b.upper);
}
export function axisDomain(values:number[],metric:TrendMetric,axis:'rank'|'score') {
 if(axis==='rank'){
  const max=Math.max(5,Math.ceil(Math.max(...values,1)/5)*5);
  const step=Math.max(5,Math.ceil(max/30)*5);
  const ticks=[1,...Array.from({length:Math.floor(max/step)},(_,i)=>(i+1)*step)];
  if(ticks.at(-1)!<max)ticks.push(max);
  return {min:1,max,ticks};
 }
 const lowest=Math.min(...values),highest=Math.max(...values);
 const zero=metric==='cost'||metric==='time';
 const padding=zero?Math.max(highest*.08,.001):Math.max((highest-lowest)*.1,1);
 const lower=zero?0:Math.max(0,lowest-padding),upper=highest+padding;
 const rough=(upper-lower)/5,magnitude=10**Math.floor(Math.log10(rough));
 const step=([1,2,2.5,5,10].find(n=>n>=rough/magnitude)??10)*magnitude;
 const min=Math.floor(lower/step)*step,max=Math.ceil(upper/step)*step;
 const ticks=Array.from({length:Math.round((max-min)/step)+1},(_,i)=>Number((min+i*step).toFixed(6)));
 return {min,max,ticks};
}
