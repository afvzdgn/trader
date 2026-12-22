import {open,invite,protect} from './vault.mjs'
let user,rev,rows={}
export const group=fetch('./access.json',{cache:'no-store'}).then(r=>r.json())
export function identity(){return user}
export function enter(person){user=person}
export function lock(){user=null;location.replace('./')}
export async function issue(pin){
 const card=await invite(user,pin)
 return new URL('./',location.href).href+'#davet='+card
}
export async function setOwnerPIN(pin){
 if(!user.admin)throw Error('Yönetici gerekli')
 localStorage.setItem('trader-owner',await protect(user,pin))
}
export async function prices(){
 let packet
 for(const path of ['./market.json']){
  try{
   const r=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(20000)})
   if(!r.ok)continue
   let candidate=await r.json()
   if(candidate?.rows?.XU100&&candidate?.rows?.THYAO){packet=candidate;break}
  }catch{}
 }
 if(!packet)throw Error('Fiyat dosyası alınamadı')
 if(rev===packet.revision)return rows
 let items=Object.entries(packet.rows),fresh={}
 await Promise.all(Array.from({length:8},async()=>{
  while(items.length){
   const [c,[day,body]]=items.pop()
   if(rows[c]?.at(-1)[0]>=day){fresh[c]=rows[c];continue}
   const values=await open(body,user)
   if(values.at(-1)[0]!==day)throw Error('Seri uyuşmuyor')
   fresh[c]=values
  }
 }))
 rev=packet.revision;rows={...rows,...fresh};return rows
}
