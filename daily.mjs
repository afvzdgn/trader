// Run in Actions on trading days. Only sealed data is written to disk.
import fs from 'node:fs'
import {quotes} from './data.mjs'
import {seal} from './vault.mjs'
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const names=read('symbols.json'),group=read('access.json')
const input=process.argv[2],out=process.argv[3]||'market.json'
const saved=fs.existsSync(out)?read(out):{revision:'',rows:{}}
if(input==='download'){
 try{
  const previous=await fetch('https://afvzdgn.github.io/trader/market.json',{signal:AbortSignal.timeout(20000)})
  if(!previous.ok)throw Error()
  const last=await previous.json()
  if(last.key===group.seal){
   for(const [symbol,pair] of Object.entries(last.rows))if(names[symbol]&&(!saved.rows[symbol]||pair[0]>saved.rows[symbol][0]))saved.rows[symbol]=pair
  }
 }catch{console.warn('Önceki yayın okunamadı. Başlangıç verisi kullanılacak.')}
}
saved.key=group.seal
const codes=[...new Set(['XU100','THYAO','ASELS','BIMAS','TUPRS','EREGL','GARAN',...Object.keys(names)])]
let count=0,blocked=false,attempted=0,received=0
async function update(c){
 let raw
 if(input&&input!=='download'){
  if(!fs.existsSync(input+'/'+c))return
  raw=read(input+'/'+c)
 }else{
  const result=await fetch('https://query1.finance.yahoo.com/v8/finance/chart/'+c+'.IS?interval=1d&range=1y',{headers:{'User-Agent':'Mozilla/5.0 (compatible; BorsaPusulasi/1.0)'},signal:AbortSignal.timeout(14000)})
  if(result.status===429){blocked=true;return}
  if(!result.ok)return
  raw=await result.json()
 }
 const values=quotes(raw,c),day=values.at(-1)[0]
 received++;if(saved.rows[c]?.[0]>=day)return
 saved.rows[c]=[day,await seal(values,group.seal)]
 count++
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
await Promise.all(Array.from({length:4},async(_,i)=>{
 if(input==='download')await sleep(i*450)
 while(!blocked&&codes.length){
  const c=codes.shift()
  attempted++
  try{await update(c)}catch{}
  if(input==='download')await sleep(1800)
  if(input==='download'&&attempted>=24&&!received)break
 }
}))
console.log('İşlenen',attempted,'Yeni',count,'Toplam',Object.keys(saved.rows).length)
if(!saved.rows.XU100||!saved.rows.THYAO)throw Error('Eksik başlangıç serisi')
saved.revision=crypto.randomUUID();fs.writeFileSync(out,JSON.stringify(saved))
if(input==='download'&&!received)throw Error('Veri sağlanamadı, önceki yayını koru')
if(blocked&&!count)throw Error('Sağlayıcı istek sınırına ulaşıldı')
