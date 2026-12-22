const host='https://borsa-pusulasi-afvz.turfyplum16.chatgpt.site'
let token=''
export function api(path,options={}){
 const headers=new Headers(options.headers)
 if(token)headers.set('X-Trader-Session',token)
 const url=new URL(path,host)
 if(url.origin!==host)throw Error('Beklenmeyen kaynak')
 return fetch(url,{...options,headers,credentials:'omit',cache:'no-store',redirect:'error'})
}
export async function login(path,body){
 const r=await api(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(r.ok){
  token=(await r.json()).session
  if(!token)throw Error('Oturum açılamadı')
 }
 return r
}
export function lock(){token='';location.replace('./')}
