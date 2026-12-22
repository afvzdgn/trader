export const dateTR=(ms=Date.now())=>new Date(ms+10800000).toISOString().slice(0,10)
export function quotes(raw,code,now=Date.now()){
 const a=raw.chart.result[0],q=a.indicators.quote[0],out=new Map(),today=dateTR(now),hour=new Date(now+10800000).getUTCHours()
 if(a.meta.symbol!==code+'.IS'||a.meta.currency!=='TRY')throw Error('Sembol eşleşmedi')
 a.timestamp.forEach((ts,i)=>{
  const day=dateTR(ts*1000)
  if(day>today||day===today&&hour<19)return
  let r=['open','high','low','close','volume'].map(k=>q[k]?.[i])
  if(!r.slice(0,4).every(x=>Number.isFinite(x)&&x>0)||r[1]<Math.max(r[0],r[3])-.001||r[2]>Math.min(r[0],r[3])+.001)return
  out.set(day,[day,...r.map(x=>Number.isFinite(x)?+x.toFixed(4):null)])
 })
 if(out.size<2)throw Error('Veri yetersiz')
 return [...out.values()].sort((a,b)=>a[0].localeCompare(b[0]))
}
