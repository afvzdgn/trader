const sum=a=>a.reduce((s,x)=>s+x,0)
const avg=a=>a.length?sum(a)/a.length:null
const sma=(a,n)=>a.length>=n?avg(a.slice(-n)):null
function ema(a,n){
 let m=avg(a.slice(0,n)),s=[m]
 for(const x of a.slice(n))s.push(m+=(x-m)*2/(1+n))
 return s
}
export function analysis(rows){
 const c=rows.map(r=>r[4]),p=c.at(-1),prev=c.at(-2),d=c.slice(1).map((x,i)=>x-c[i])
 let gain=0,loss=0,rsi=null,macd=null,signal=null
 if(d.length>=14){
 for(let i=0;i<d.length;i++){
  let up=Math.max(0,d[i]),dn=Math.max(0,-d[i])
  gain=i<14?gain+up/14:(13*gain+up)/14;loss=i<14?loss+dn/14:(13*loss+dn)/14
 }
 rsi=gain+loss?100*gain/(gain+loss):50
 }
 if(c.length>=34){
  const fast=ema(c,12).slice(14),m=ema(c,26).map((x,i)=>fast[i]-x)
  macd=m.at(-1);signal=ema(m,9).at(-1)
 }
 const ma=sma(c,20),ma50=sma(c,50),ma200=sma(c,200),vols=rows.slice(-21,-1).map(x=>x[5]),v=rows.at(-1)[5]
 const volume=vols.length===20&&vols.every(x=>x>0)&&v>0?v/avg(vols):null
 const atr=avg(rows.slice(1).map((r,i)=>Math.max(r[2],c[i])-Math.min(r[3],c[i])).slice(-14))
 const width=Math.max(p*.004,atr*.4),history=rows.slice(-121,-1),peaks=[]
 for(let i=2;i<history.length-2;i++){
  let window=history.slice(i-2,i+3)
  for(let k of [2,3]){
   let x=history[i][k]
   if(window.every(y=>k===2?y[k]<=x:y[k]>=x))peaks.push([x,i])
  }
 }
 if(history.length>=10)peaks.push([Math.max(...history.map(r=>r[2])),history.length-1],[Math.min(...history.map(r=>r[3])),history.length-1])
 let groups=[]
 for(let [x,i] of peaks.sort((a,b)=>a[0]-b[0])){
  let g=groups.at(-1)
  if(!g||x-g.x>width)groups.push({x,values:[x],days:[i]})
  else {g.values.push(x);g.x=avg(g.values);g.days.push(i)}
 }
 let levels=groups.map(g=>({price:g.x,touches:new Set(g.days).size}))
 const support=levels.filter(l=>l.price<p-.001).reverse(),resist=levels.filter(l=>l.price>p+.001)
 let trend=ma50==null?'Veri yetersiz':p>ma&&ma>ma50?'Yükseliş':p<ma&&ma<ma50?'Düşüş':'Yatay'
 return {p,prev,change:100*(p/prev-1),trend,rsi,macd,signal,ma,ma50,ma200,volume,support,resist,atr,v,day:rows.at(-1)[0]}
}
