import {group,enter,setOwnerPIN} from "./transport.mjs?v=2"
import {unlock,validate} from "./vault.mjs"
const $=s=>document.querySelector(s)
function art(){
 const c=$('#art'),ctx=c.getContext('2d'),w=c.width=innerWidth*2,h=c.height=innerHeight*1.52
 let path=new Path2D(),y=.72
 for(let i=0;i<=128;i++){
   y=.75-i*.0043+Math.sin(i/4)*.05+Math.sin(i*.85)*.022+Math.cos(i*.4)*.02+Math.sin(i*13.42)*.025
   let x=w*i/128;path.lineTo(x,y*h)
   ctx.fillStyle='#64dbcd18';ctx.fillRect(x,h*(y+.115),w/200,h*(.025+.08*Math.abs(Math.cos(i*3.4))))
 }
 ctx.strokeStyle='#51d8c186';ctx.lineWidth=3;ctx.stroke(path);path.lineTo(w,h);path.lineTo(0,h);path.closePath()
 let g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#48dac547');g.addColorStop(1,'#48dac500');ctx.fillStyle=g;ctx.fill(path)
}
art();window.onresize=art
let setup=false,form=$('form')
function field(n,text,min=6,max=12){return '<label>'+text+'<input type="password" required inputmode="numeric" pattern="[0-9]{'+min+','+max+'}" maxlength="'+max+'" autocomplete="'+(setup?'new-password':'current-password')+'" name="'+n+'"><button type="button" class="square" aria-label="Kodu göster veya gizle"><i data-lucide="eye" width="19"></i></button></label>'}
let link=location.hash.startsWith('#davet=')?location.hash.substring(7):'',bad=false
let pub,card,adminMode=false
const last=()=>localStorage.getItem('trader-last')
function render(){
 const first=adminMode&&!card
 $('h1').textContent=setup?'Yönetici kurulumu':first?'Borsa Pusulası’na giriş':adminMode?'Yönetici girişi':'Hoş geldin'
 $('p').textContent=setup?'Özel kurulum kodunu gir ve bu cihaz için bir PIN belirle.':first?'İlk giriş için kişisel davet bağlantını aç. Site sahibiysen yönetici kurulumunu seç.':adminMode?'Bu cihazdaki yönetici PIN’ini gir.':'Kişisel davet bağlantınla aldığın PIN’i gir.'
 form.innerHTML=(setup?field('admin','Kurulum kodu',12,12):'')+(!first||setup?field('pin',setup?'Yeni yönetici PIN’i (8–12 rakam)':'Giriş PIN’i',8,12):'')+(setup?field('again','PIN tekrarı',8,12):'')+'<div class="error" role="alert"></div>'+(!first||setup?'<button type="submit" class="btn primary">'+(setup?'PIN’i kaydet':'Giriş yap')+'</button>':'')
 $('#toggle').textContent=setup?'Geri dön':adminMode?'Yönetici kurulumu':'Yönetici girişi'
 for(let b of form.querySelectorAll('button[type=button]'))b.onclick=e=>{e.preventDefault();let el=b.previousElementSibling;el.type=el.type==='text'?'password':'text';b.innerHTML='<i data-lucide="'+(el.type==='text'?'eye-off':'eye')+'" width="19"></i>';lucide.createIcons()}
 lucide.createIcons()
}
function owner(){adminMode=true;card=localStorage.getItem('trader-owner');render()}
$('#toggle').onclick=()=>{if(!adminMode){owner();return}setup=!setup;render()}
form.onsubmit=async e=>{
 e.preventDefault()
 let obj=Object.fromEntries(new FormData(form)),err=$('.error'),submit=$('button[type=submit]')
 if(setup&&obj.again!==obj.pin){err.textContent='PIN’ler eşleşmiyor.';return}
 if(!submit)return
 submit.disabled=true;$('#toggle').disabled=true
 try{
  const me=await unlock(setup?pub.recovery:card,setup?obj.admin:obj.pin)
  if(!!me.admin!==adminMode)throw Error()
  enter(me)
  if(setup)await setOwnerPIN(obj.pin)
  localStorage.setItem('trader-last',adminMode?'owner':link)
  form.reset();window.onresize=null;history.replaceState(null,'',location.pathname)
  document.title='Borsa Pusulası · BIST'
  document.querySelector('#loginSheet').remove()
  document.body.innerHTML='<div id="app"></div><dialog id="dialog"></dialog><div id="toast" role="status"></div>'
  await import('./app.mjs?v=2')
 }catch{
  if(!document.body.contains(form)){location.reload();return}
  err.textContent=setup?'Kurulum kodunu kontrol et.':'PIN veya davet bağlantısı geçersiz.'
 }finally{submit.disabled=false;$('#toggle').disabled=false}
}
try{
 pub=await group
 link=link||last()
 if(!link||link==='owner')owner()
 else{card=await validate(link,pub);render()}
}catch{owner();$('.error').textContent='Davet açılamadı. Bağlantıyı ve internetini kontrol et.'}
