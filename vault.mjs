const subtle=crypto.subtle, utf=new TextEncoder(), str=new TextDecoder()
const EC={name:'ECDH',namedCurve:'P-256'}, SIGN={name:'ECDSA',namedCurve:'P-256'}, sig={name:'ECDSA',hash:'SHA-256'}
const random=n=>crypto.getRandomValues(new Uint8Array(n))
export function enc(input){
 let bytes=new Uint8Array(input),s=''
 for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(s).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
}
export const dec=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),x=>x.charCodeAt(0))
const raw=async k=>enc(await subtle.exportKey('raw',k))
const der=async k=>enc(await subtle.exportKey('pkcs8',k))
async function pinKey(pin,salt){
 const base=await subtle.importKey('raw',utf.encode(pin),'PBKDF2',false,['deriveKey'])
 return subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
export async function protect(identity,pin){
 const salt=random(16),iv=random(12),key=await pinKey(pin,salt)
 const box=await subtle.encrypt({name:'AES-GCM',iv},key,utf.encode(JSON.stringify(identity)))
 return [enc(salt),enc(iv),enc(box)].join('.')
}
export async function unlock(card,pin){
 const [salt,iv,box]=card.split('.').map(dec)
 const data=await subtle.decrypt({name:'AES-GCM',iv},await pinKey(pin,salt),box)
 return JSON.parse(str.decode(data))
}
export async function owner(code){
 const keys=await subtle.generateKey(EC,true,['deriveKey']),sign=await subtle.generateKey(SIGN,true,['sign','verify'])
 const me={id:'owner',view:await der(keys.privateKey),admin:await der(sign.privateKey)}
 return {seal:await raw(keys.publicKey),verify:await raw(sign.publicKey),recovery:await protect(me,code)}
}
export async function invite(me,pin){
 if(!me.admin)throw Error('Yetki yok')
 const key=await subtle.importKey('pkcs8',dec(me.admin),SIGN,false,['sign'])
 const card=await protect({id:enc(random(12)),view:me.view},pin)
 return card+'.'+enc(await subtle.sign(sig,key,utf.encode(card)))
}
export async function validate(link,group){
 if(link.length>1400||link.split('.').length!==4)throw Error('Davet geçersiz')
 const card=link.slice(0,link.lastIndexOf('.'))
 const key=await subtle.importKey('raw',dec(group.verify),SIGN,false,['verify'])
 if(!await subtle.verify(sig,key,dec(link.split('.').at(-1)),utf.encode(card)))throw Error('Davet geçersiz')
 return card
}
async function transport(priv,pub){
 const other=await subtle.importKey('raw',dec(pub),EC,false,[])
 return subtle.deriveKey({name:'ECDH',public:other},priv,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function zip(bytes,compress){
 const stream=new Blob([bytes]).stream().pipeThrough(compress?new CompressionStream('gzip'):new DecompressionStream('gzip'))
 return new Response(stream).arrayBuffer()
}
export async function seal(data,pub){
 const ephemeral=await subtle.generateKey(EC,true,['deriveKey']),iv=random(12)
 const packed=await zip(utf.encode(JSON.stringify(data)),true)
 const body=await subtle.encrypt({name:'AES-GCM',iv},await transport(ephemeral.privateKey,pub),packed)
 return [await raw(ephemeral.publicKey),enc(iv),enc(body)].join('.')
}
export async function open(box,identity){
 const [pub,iv,body]=box.split('.')
 const key=await subtle.importKey('pkcs8',dec(identity.view),EC,false,['deriveKey'])
 const packed=await subtle.decrypt({name:'AES-GCM',iv:dec(iv)},await transport(key,pub),dec(body))
 return JSON.parse(str.decode(await zip(packed,false)))
}
