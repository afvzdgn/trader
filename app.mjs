import {identity as person,lock,issue,setOwnerPIN,prices} from './transport.mjs?v=2'
const identityUser=person()
import {analysis} from './analysis.mjs'
import {plot} from './plot.mjs'
import {dateTR} from './data.mjs'
const $=s=>document.querySelector(s),app=$('#app'),dlg=$('#dialog')
const icon=(name,size=19)=>'<i data-lucide="'+name+'" width="'+size+'" height="'+size+'"></i>'
function icons(){lucide.createIcons({attrs:{'stroke-width':1.85}})}
const btn=(action,label,style='btn')=>'<button type="button" class="'+style+'" data-act="'+action+'">'+label+'</button>'
const sq=(action,name,label,style='')=>'<button class="square '+style+'" title="'+label+'" aria-label="'+label+'" data-act="'+action+'">'+icon(name,20)+'</button>'
const fmt=(n,d=2)=>n==null?'—':n.toLocaleString('tr-TR',{minimumFractionDigits:d,maximumFractionDigits:d})
const pct=n=>(n>0?'+':n<0?'−':'')+'%'+fmt(Math.abs(n)),color=n=>n>0?'up':n<0?'down':'sub'
const price=n=>fmt(n)+' ₺',date=s=>new Date(s+'T12:00:00').toLocaleDateString('tr-TR',{day:'numeric',month:'short',year:'numeric'})
const load=(k,v)=>{try{return JSON.parse(localStorage.getItem('trader-v2-'+identityUser.id+'-'+k))??v}catch{return v}}
const save=(k,v)=>{try{localStorage.setItem('trader-v2-'+identityUser.id+'-'+k,JSON.stringify(v))}catch{toast('Bu cihazda kaydedilemedi.')}}
let toastId
function toast(s){clearTimeout(toastId);$('#toast').textContent=s;toastId=setTimeout(()=>$('#toast').textContent='',4100)}
function modal(title,body){dlg.innerHTML='<header class="between"><h2>'+title+'</h2>'+sq('close','x','Kapat')+'</header>'+body;icons();if(!dlg.open)dlg.showModal()}
function esc(s){return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}
const defaultWatch=['THYAO','ASELS','TUPRS','BIMAS','EREGL','GARAN']
let watch=load('watch',defaultWatch),hold=load('hold',{}),alerts=load('alerts',[]),current=load('last','THYAO'),page='analysis',period=63,filters=new Set(),data={},names={},a={},full=false,options={levels:true,volume:true,candle:false},busy=false,cache={},logos=[]
document.body.classList.toggle('dark',load('dark',false))
const mark='<span class="brand"><img src="mark.svg" alt=""><span>Borsa <span>Pusulası</span></span></span>'
const logo=c=>'<span class="logo">'+(logos.includes(c)?'<img src="'+c+'.png" alt="">':c.slice(0,2))+'</span>'
const navs=[['analysis','chart-no-axes-combined','Hisse Analizi'],['explore','compass','Keşfet'],['portfolio','wallet','Portföyüm']]
function header(){
 let index=a.XU100,day=a[current].day
 return '<header class="top"><div class="bar flex">'+btn('home',mark,'')+'<nav class="nav">'+navs.map(([id,i,title])=>btn('page:'+id,icon(i)+title,page===id?'active':'')).join('')+'</nav><div class="tools flex">'+
 '<button class="find" data-act="search" aria-label="Hisse ara">'+icon('search')+'<span>Hisse ara...</span><kbd>/</kbd></button>'+
 sq('alerts','bell','Alarmlar',alerts.some(triggered)?'dot':'')+sq('theme',document.body.classList.contains('dark')?'sun':'moon','Temayı değiştir')+sq('settings','settings-2','Ayarlar')+'</div></div></header><main>'+
 '<div class="market between"><button class="flex" data-act="stock:XU100"><b>BIST 100</b><span class="indexvalue">'+fmt(index.p)+'</span><b class="'+color(index.change)+'">'+pct(index.change)+'</b></button>'+
 '<div class="flex sub"><span class="updated">'+icon('clock-3',16)+' Gün sonu · </span>'+(date(page==='analysis'?day:index.day))+
 sq('refresh','refresh-cw',busy?'Güncelleniyor':'Verileri yenile',busy?'spin':'')+'</div></div>'
}
function spark(c){
 const values=data[c].slice(-23).map(z=>z[4]),min=Math.min(...values),max=Math.max(...values)
 let path=values.map((v,i)=>(i?'L':'M')+(i*86/(values.length-1)).toFixed(2)+','+(31-27*(v-min)/(max-min||1)).toFixed(1)).join(' ')
 return '<svg class="spark '+color(a[c].change)+'" viewBox="0 0 88 36" aria-hidden="true"><path d="'+path+'" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" fill="none"/></svg>'
}
function identity(c){return logo(c)+'<span class="grow"><b>'+c+'</b><small>'+esc(names[c])+'</small></span>'}
function sidebar(){return '<section class="card"><div class="heading between"><h2 class="flex">'+icon('star',20)+' Takip listem</h2>'+sq('addWatch','plus','Hisse ekle','outline')+'</div>'+
 (watch.length?watch.map(c=>btn('stock:'+c,identity(c)+(a[c]?spark(c)+'<span class="right"><b>'+fmt(a[c].p)+'</b><small class="'+color(a[c].change)+'">'+pct(a[c].change)+'</small>'+(a[c].day!==a.XU100.day?'<small>'+date(a[c].day)+'</small>':'')+'</span>':'<small>Yükle</small>'),'watchrow '+(current===c?'active':''))).join(''):'<div class="empty">Henüz hisse eklemedin.</div>')+btn('manage',icon('list-filter',17)+' Listeyi düzenle','edit')+'</section>'}
function level(type,title,role,ic){
 let z=a[current],l=z[type][0],v=l?.price
 return btn('details','<div class="flex"><span class="round bg '+role+'">'+icon(ic,18)+'</span><b>'+title+'</b></div><div class="between"><strong>'+(l?price(v):'—')+'</strong>'+(l?'<span class="pill bg '+role+'">'+pct(100*(v/z.p-1))+'</span>':'')+'</div><span class="sub">'+(l?'Son kapanışa uzaklık '+price(Math.abs(v-z.p)):'Belirgin bir seviye yok')+'</span>','card level')
}
function summary(z){
 const {p,ma,ma50,trend,resist,support,volume}=z
 const text=trend==='Yükseliş'?'Kapanış 20 günlük ortalamanın, bu ortalama da 50 günlük ortalamanın üzerinde.':trend==='Düşüş'?'Kapanış 20 günlük ortalamanın, bu ortalama da 50 günlük ortalamanın altında.':ma50?'20 ve 50 günlük ortalamalar net bir yön göstermiyor.':'Trend için en az 50 seans gerekiyor.'
 const near=[resist[0],support[0]].filter(Boolean).sort((x,y)=>Math.abs(p-x.price)-Math.abs(p-y.price))[0]
 return '<section class="card pad summary"><div class="between"><h2>Teknik özet</h2><span class="pill bg '+(trend==='Yükseliş'?'up':trend==='Düşüş'?'down':'sub')+'">'+icon(trend==='Yükseliş'?'trending-up':trend==='Düşüş'?'trending-down':'minus',17)+trend+'</span></div><p>'+text+(near?' En yakın '+(near.price>p?'direnç':'destek')+' '+fmt(near.price)+' TL seviyesinde.':'')+(volume?' İşlem hacmi önceki 20 seansın ortalamasından %'+fmt(Math.abs(volume-1)*100,0)+(volume>1?' yüksek.':' düşük.'):'')+'</p></section>'
}
function technical(z){
 let series=data[current],idx=data.XU100,match=new Map(idx.map(r=>[r[0],r[4]])),base=series.at(-21),diff=base&&match.get(base[0])&&match.get(z.day)?100*(z.p/base[4]-match.get(z.day)/match.get(base[0])):null
 let list=[['RSI (14)',fmt(z.rsi,1),z.rsi==null?'Veri yetersiz':z.rsi>70?'Aşırı alım bölgesinde':z.rsi<30?'Aşırı satım bölgesinde':'30–70 aralığında, nötr'],['MACD (12, 26, 9)',fmt(z.macd),z.signal==null?'Veri yetersiz':'Sinyal çizgisinin ('+fmt(z.signal)+') '+(z.macd>z.signal?'üzerinde':'altında')],...[20,50,200].map((n,i)=>{let x=[z.ma,z.ma50,z.ma200][i];return [n+' günlük ortalama',x?price(x):'—',x?'Kapanış ortalamanın '+(z.p>x?'üzerinde':z.p<x?'altında':'seviyesinde'):'Veri yetersiz']}),['İşlem hacmi',fmt(z.v,0),z.volume?'Önceki 20 seans ortalamasının '+fmt(z.volume)+' katı':'Karşılaştırma yapılamadı']]
 if(current!=='XU100')list.push(['BIST 100’e göre fark',diff==null?'—':fmt(diff)+' puan','Son 20 seansta fiyat getirisi farkı'])
 return '<section class="card pad"><div class="between"><h2>Teknik göstergeler</h2>'+sq('info','circle-help','Hesaplama yöntemi')+'</div>'+list.map(([n,v,t])=>'<div class="metric"><span>'+n+'</span><b>'+v+'</b><small>'+t+'</small></div>').join('')+'</section>'
}
function dashboard(){
 const z=a[current],sel=watch.includes(current),diff=z.p-z.prev,role=color(diff)
 return '<div class="layout"><div class="stack"><section class="card stock '+(full?'full':'')+'"><div class="between"><div class="identity">'+logo(current)+'<div><div class="flex"><h1>'+current+'</h1>'+sq('star:'+current,'star',sel?'Takipten çıkar':'Takibe ekle',sel?'star':'')+'</div><p class="sub">'+esc(names[current])+'</p></div></div>'+btn('alarm',icon('bell-plus',17)+' Alarm kur')+'</div>'+
 '<div class="quote"><strong class="price">'+fmt(z.p)+(current==='XU100'?'':' <i>₺</i>')+'</strong><span class="pill bg '+role+'">'+icon(diff>=0?'trending-up':'trending-down',17)+pct(z.change)+'</span><span class="sub">'+(diff>0?'+':'')+fmt(diff)+(current==='XU100'?' puan':' ₺')+' <span class="hideXS">· Günlük</span></span></div>'+
 '<div class="tool">'+[[5,'1H'],[21,'1A'],[63,'3A'],[126,'6A'],[252,'1Y']].map(([n,t])=>'<button title="'+n+' seans" class="tab '+(period===n?'on':'')+'" data-act="period:'+n+'">'+t+'</button>').join('')+
 '<div class="modes flex">'+sq('line','chart-line','Çizgi grafik',options.candle?'':'on')+sq('candle','chart-candlestick','Mum grafik',options.candle?'on':'')+'</div>'+sq('full',full?'minimize':'maximize','Grafik boyutunu değiştir')+'</div>'+
 '<div class="chart"><canvas aria-label="Fiyat ve hacim grafiği"></canvas><div class="tip" hidden></div></div><div class="legend flex">'+btn('levels','<i style="color:var(--up)"></i>Destek',options.levels?'':'off')+btn('levels','<i style="color:var(--down)"></i>Direnç',options.levels?'':'off')+btn('volume',icon('chart-column',15)+'Hacim',options.volume?'':'off')+'</div></section>'+
 '<div class="levels">'+level('support','En yakın destek','up','move-up-right')+level('resist','En yakın direnç','down','move-down-right')+'</div><div class="mobile">'+summary(z)+'</div>'+technical(z)+'</div><aside class="stack">'+sidebar()+'<div class="wide">'+summary(z)+'</div></aside></div>'
}
let shown=42
const tests={'Yükseliş eğiliminde':z=>z.trend==='Yükseliş','Desteğe yakın':z=>z.support[0]?.price>=z.p*.97,'Dirence yakın':z=>z.resist[0]?.price<=z.p*1.03,'Yüksek hacim':z=>z.volume>=1.5,'RSI 30 altında':z=>z.rsi!=null&&z.rsi<30,'50 günün üzerinde':z=>z.ma50&&z.p>z.ma50}
function explore(){
 let all=Object.keys(a).filter(c=>c!=='XU100'&&a[c].day===a.XU100.day),list=all.filter(c=>[...filters].every(k=>tests[k](a[c]))).sort((c,d)=>a[d].change-a[c].change)
 return '<div class="stack"><section class="card pad"><div class="between"><h1>Hisse keşfet</h1>'+btn('clear','Filtreleri temizle','link')+'</div><div class="filters">'+Object.keys(tests).map(k=>btn('filter:'+k,(filters.has(k)?icon('check',16):'')+k,'btn '+(filters.has(k)?'sel':''))).join('')+'</div><p class="sub">'+all.length+' hisseden '+list.length+' sonuç · BIST 100 ile aynı tarihli kapanışlar. Yakınlık eşiği %3, yüksek hacim eşiği 1,5 kat.</p></section><div class="listgrid">'+list.slice(0,shown).map(c=>{let z=a[c];return btn('stock:'+c,'<div class="flex">'+identity(c)+spark(c)+'</div><div class="between"><b class="price">'+price(z.p)+'</b><b class="'+color(z.change)+'">'+pct(z.change)+'</b></div><div class="between sub"><span>'+z.trend+'</span><span>RSI '+fmt(z.rsi,1)+'</span></div>','card tile')}).join('')+'</div>'+(list.length>shown?btn('more','Daha fazla göster'):'')+(!list.length?'<div class="empty">Bu koşullara uyan hisse bulunamadı.</div>':'')+'</div>'
}
function portfolio(){
 let sum=0,cost=0,missing=false,rows=Object.entries(hold).map(([c,h])=>{
 const z=a[c],value=z?.p*h.n,gain=value-h.n*h.cost
 if(z){sum+=value;cost+=h.cost*h.n}else missing=true
 return '<section class="card pad stack"><div class="between">'+btn('stock:'+c,identity(c),'lineitem grow')+sq('edit:'+c,'pencil','Düzenle')+'</div><div class="between"><b>'+fmt(h.n,0)+' lot</b><span>'+price(h.cost)+' maliyet</span></div>'+(z?'<div class="between"><strong>'+price(value)+'</strong><b class="'+color(gain)+'">'+pct(100*(z.p/h.cost-1))+'</b></div><small>'+date(z.day)+' · Kâr / zarar '+price(gain)+'</small>':btn('stock:'+c,'Veriyi yükle'))+'</section>'
 })
 return '<div class="stack"><section class="card pad stack"><div class="between"><h1>Portföyüm</h1>'+btn('position',icon('plus')+' Hisse ekle','btn primary')+'</div>'+(rows.length?'<div class="flex wrap"><b class="price">'+price(sum)+'</b><span class="pill bg '+color(sum-cost)+'">'+price(sum-cost)+(cost?' ('+pct((sum/cost-1)*100)+')':'')+'</span></div>':'')+'<p class="sub">'+(missing?'Fiyatı eksik hisseler toplamdan çıkarıldı. ':'')+'Bu cihazda saklanır. Hesaplamalar son kapanışa göre yapılır, komisyon ve temettü içermez.</p></section><div class="listgrid">'+rows.join('')+'</div>'+(!rows.length?'<section class="card empty">'+icon('wallet',36)+'<p>İlk hisseni, lot sayını ve ortalama maliyetini ekle.</p>'+btn('position','Hisse ekle')+'</section>':'')+'</div>'
}
function chart(){if($('.chart'))plot($('.chart'),data[current].slice(-period),a[current],options)}
function render(){
 app.innerHTML=header()+(page==='analysis'?dashboard():page==='explore'?explore():portfolio())+'</main><footer class="between wrap"><span>Yahoo Finance · Günlük kapanışlar · Yatırım tavsiyesi değildir.</span>'+btn('info','Veri ve yöntem','')+'</footer>'
 if(current==='XU100'&&page==='analysis')for(const el of document.querySelectorAll('.level,.summary,.metric'))el.innerHTML=el.innerHTML.replaceAll(' ₺',' puan').replaceAll(' TL',' puan')
 icons();chart()
}
function triggered(x){return !!a[x.c]&&(x.dir==='above'?a[x.c].p>=x.p:a[x.c].p<=x.p)}
function search(mode){
 modal(mode==='position'?'Portföye ekle':mode==='addWatch'?'Takibe ekle':'Hisse ara','<input id="q" type="search" autocomplete="off" placeholder="Hisse kodu veya şirket adı" aria-label="Hisse ara"><div id="results" class="items"></div>')
 let field=$('#q'),normalize=s=>s.toLocaleLowerCase('tr').replaceAll('ı','i').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 field.oninput=()=>{
  let q=normalize(field.value.trim()),list=[...new Set([...defaultWatch,...Object.keys(data),...Object.keys(names)])].filter(c=>!(mode==='position'&&c==='XU100')&&normalize(c+' '+names[c]).includes(q))
  list.sort((x,y)=>Number(normalize(y).startsWith(q))-Number(normalize(x).startsWith(q)))
  $('#results').innerHTML=list.slice(0,45).map(c=>btn(mode+'Pick:'+c,identity(c)+(mode==='addWatch'&&watch.includes(c)?icon('check'):a[c]?fmt(a[c].p):''),'lineitem')).join('')||'<p>Hisse bulunamadı.</p>';icons()
 };field.onkeydown=e=>{if(e.key==='Enter')$('#results button')?.click()};field.oninput();field.focus()
}
function edit(c){let h=hold[c]
 modal(c+' · '+(h?'Pozisyonu düzenle':'Portföye ekle'),'<form class="stack" id="position"><label>Lot sayısı<input id="lots" type="number" min="1" max="1000000000" step="1" required value="'+(h?.n||'')+'"></label><label>Ortalama maliyet (₺)<input id="cost" inputmode="decimal" required value="'+(h?.cost??a[c].p)+'"></label><button class="btn primary">Kaydet</button>'+(h?btn('remove:'+c,'Portföyden çıkar','btn down'):'')+'</form>')
 $('#position').onsubmit=e=>{e.preventDefault();let value=Number($('#cost').value.replace(',','.'));if(!Number.isFinite(value)||value<=0||value>1e10)return $('#cost').reportValidity()&&($('#cost').setCustomValidity('Pozitif bir fiyat girin.'),$('#cost').reportValidity());hold[c]={n:+$('#lots').value,cost:value};save('hold',hold);dlg.close();page='portfolio';render()}
 $('#cost').oninput=e=>e.target.setCustomValidity('')
}
function alarm(){
 modal(current+' · Fiyat alarmı','<form class="stack" id="alarm"><label>Günlük kapanış<div class="select"><select id="dir"><option value="above">Bu fiyata ulaşırsa veya üzerine çıkarsa</option><option value="below">Bu fiyata iner veya altına düşerse</option></select>'+icon('chevron-down',16)+'</div></label><label>Fiyat<input inputmode="decimal" id="target" required value="'+(a[current].resist[0]?.price||a[current].p).toFixed(2).replace('.',',')+'"></label><small>Site açıldığında ve veriler yenilendiğinde kontrol edilir. Arka planda bildirim gönderilmez.</small><button class="btn primary">Alarmı kaydet</button></form>')
 $('#target').oninput=e=>e.target.setCustomValidity('')
 $('#alarm').onsubmit=e=>{e.preventDefault();let p=Number($('#target').value.replace(',','.'));if(!Number.isFinite(p)||p<=0){$('#target').setCustomValidity('Geçerli bir fiyat girin.');return $('#target').reportValidity()}alerts.push({p,dir:$('#dir').value,c:current});save('alerts',alerts);dlg.close();render();toast('Alarm kaydedildi.')}
}
function settings(){
 modal('Ayarlar','<div class="stack">'+btn('theme',icon('sun-moon')+' Temayı değiştir')+btn('info',icon('info')+' Veri ve yöntem')+(identityUser.admin?btn('invite',icon('user-plus')+' Kişi ekle')+btn('pin',icon('key-round')+' Yönetici PIN’ini değiştir'):'')+btn('exit',icon('log-out')+' Çıkış yap')+'</div>')
}
function changePIN(person=false){
 if(!identityUser.admin)return
 modal(person?'Kişi ekle':'Yönetici PIN’i','<form id="pinform" class="stack"><p class="sub">'+(person?'Kişiye özel bir PIN belirle. Bağlantıyı ve PIN’i ayrı ilet. Oluşturduğun davet sonradan tek başına iptal edilemez.':'Yeni PIN yalnızca bu tarayıcıda geçerlidir.')+'</p><label>Yeni PIN (8–12 rakam)<input id="newpin" autocomplete="new-password" type="password" inputmode="numeric" pattern="[0-9]{8,12}" required></label><label>PIN tekrarı<input id="again" autocomplete="new-password" type="password" inputmode="numeric" required></label><span class="error"></span><button class="btn primary">'+(person?'Davet oluştur':'Kaydet')+'</button></form>')
 $('#pinform').onsubmit=async e=>{
  e.preventDefault()
  const pin=$('#newpin').value
  if(pin!==$('#again').value)return $('.error').textContent='PIN’ler eşleşmiyor.'
  e.submitter.disabled=true
  try{
   if(!person){await setOwnerPIN(pin);dlg.close();toast('Yönetici PIN’i güncellendi.');return}
   let link=await issue(pin)
   modal('Davet hazır','<div class="stack"><p>Bu bağlantıyı yalnızca davet ettiğin kişiyle paylaş. PIN’i ayrı ilet.</p><textarea readonly rows="4" aria-label="Kişisel davet bağlantısı" style="width:100%;word-break:break-all"></textarea>'+btn('copy','Bağlantıyı kopyala','btn primary')+'<small>Bu pencereyi kapatmadan önce bağlantıyı kaydet.</small></div>')
   $('textarea').value=link
  }catch{if($('.error'))$('.error').textContent='Kaydedilemedi.';e.submitter.disabled=false}
 }
}
async function fetchOne(c){return !!a[c]}
async function refresh(manual=false){
 if(busy)return
 busy=true;render()
 try{data=await prices();for(let [c,rows] of Object.entries(data))a[c]=analysis(rows);if(manual)toast('Son kapanış '+date(a[current].day))}
 catch{toast('Yenileme başarısız. Önceki kapanışlar korunuyor.')}
 finally{busy=false;render()}
}
function toggle(c){watch=watch.includes(c)?watch.filter(v=>v!==c):[...watch,c];save('watch',watch)}
function manage(){modal('Takip listem','<div class="stack"><div>'+watch.map(c=>'<div class="lineitem">'+identity(c)+sq('unwatch:'+c,'trash-2',c+' çıkar')+'</div>').join('')+'</div>'+btn('addWatch','Hisse ekle','btn primary')+'</div>')}
let ticket=0
document.addEventListener('click',async e=>{
 let b=e.target.closest('[data-act]');if(!b)return
 let [act,c]=b.dataset.act.split(':'),turn=++ticket,z=a[current]
 if(act==='reload')return location.reload()
 if(act==='close')return dlg.close()
 if(['search','addWatch','position'].includes(act))return search(act)
 if(['stock','searchPick','addWatchPick','positionPick'].includes(act)){
  if(act==='addWatchPick'&&watch.includes(c)){toggle(c);dlg.close();render();return}
  if(!a[c]){b.disabled=true;b.innerHTML='Yükleniyor…';let ok=await fetchOne(c);if(turn!==ticket)return
   if(!ok){dlg.close();render();return modal('Veri alınamadı','<p>'+c+' için günlük seri gelmedi. Bir sonraki güncellemeyi bekle.</p>'+btn('stock:'+c,'Tekrar dene'))}}
  dlg.close()
  if(act==='positionPick')return edit(c)
  if(act==='addWatchPick'){toggle(c);render();toast(c+' eklendi');return}
  current=c;save('last',c);page='analysis';full=false;render();window.scrollTo(0,0);return
 }
 if(act==='page'||act==='home'){page=c||'analysis';window.scrollTo(0,0);}
 if(act==='theme'){document.body.classList.toggle('dark');save('dark',document.body.classList.contains('dark'))}
 if(act==='period')period=+c
 if(act==='levels'||act==='volume')options[act]=!options[act]
 if(act==='candle'||act==='line')options.candle=act==='candle'
 if(act==='full')full=!full
 if(act==='star')toggle(c)
 if(act==='settings')return settings()
 if(act==='invite')return changePIN(true)
 if(act==='copy'){try{await navigator.clipboard.writeText($('textarea').value);b.textContent='Kopyalandı'}catch{$('textarea').select();b.textContent='Seçilen bağlantıyı kopyala'}return}
 if(act==='pin')return changePIN()
 if(act==='exit'){lock();return}
 if(act==='more')shown+=42
 if(act==='clear')filters.clear()
 if(act==='filter')filters.has(c)?filters.delete(c):filters.add(c)
 if(act==='edit')return edit(c)
 if(act==='remove')return modal('Pozisyonu kaldır','<p>'+c+' portföyünden çıkarılsın mı?</p>'+btn('confirm:'+c,'Çıkar','btn down'))
 if(act==='confirm'){delete hold[c];save('hold',hold);dlg.close()}
 if(act==='refresh')return refresh(true)
 if(act==='manage')return manage()
 if(act==='unwatch'){toggle(c);render();return manage()}
 if(act==='alarm')return alarm()
 if(act==='delAlarm'){alerts.splice(+c,1);save('alerts',alerts);render()}
 if(act==='alerts'||act==='delAlarm')return modal('Fiyat alarmları','<div class="stack">'+(alerts.length?alerts.map((x,i)=>'<div class="lineitem"><button class="grow" data-act="stock:'+x.c+'"><b>'+x.c+' '+(x.dir==='above'?'≥':'≤')+' '+fmt(x.p)+'</b><small>'+(a[x.c]?date(a[x.c].day)+(triggered(x)?' · Koşul sağlandı':' · Bekliyor'):'Veri bekleniyor')+'</small></button>'+sq('delAlarm:'+i,'trash-2','Alarmı sil')+'</div>').join(''):'<p>Henüz alarm kurmadın.</p>')+btn('alarm',current+' için alarm kur','btn primary')+'</div>')
 if(act==='details')return modal('Destek ve direnç', '<p class="sub">Son 120 seansta kümelenen dönüş noktaları ve dönem uçları. Bunlar yaklaşık seviyelerdir.</p>'+['resist','support'].map((k,i)=>z[k].slice(0,3).map((v,j)=>'<div class="metric"><b class="'+(i?'up':'down')+'">'+(i?'Destek ':'Direnç ')+(j+1)+'</b><b>'+price(v.price)+'</b><small>'+v.touches+' seans · Kapanışa göre '+pct((v.price/z.p-1)*100)+'</small></div>').join('')).join(''))
 if(act==='info')return modal('Veri ve yöntem','<div class="data"><h3>Gün sonu verisi</h3><p>Yahoo Finance günlük fiyatları kullanılır. Bugünkü seans Türkiye saatiyle 19.00’dan önce dahil edilmez. Kaynak gecikebilir. Her zaman kapanış tarihini kontrol et.</p><h3>Hisse kapsamı</h3><p>İş Yatırım listesindeki '+(Object.keys(names).length-1)+' kod aranabilir. Keşfet ekranı son veri dosyasındaki aynı tarihli hisseleri tarar. Her kod için veri gelmeyebilir.</p><h3>Destek ve direnç</h3><p>Son kapanıştan önceki 120 seansta iki yandaki ikişer güne göre yerel tepe ve dipler bulunur. Birbirine yakın seviyeler, 14 günlük ortalama gerçek aralığın %40’ı veya fiyatın %0,4’ünden büyük olanıyla gruplanır. Dönem uçları da eklenir.</p><h3>Trend ve grafik</h3><p>Kapanış, 20 ve 50 günlük ortalamalar sırasıyla büyükten küçüğe ise yükseliş, tersi düşüş, diğer durumlar yatay kabul edilir. 1H bir hafta, 1A bir ay, 1Y bir yıldır. Grafik aralığı göstergeleri değiştirmez.</p><h3>Sınırlamalar</h3><p>Şirket işlemleri ve veri eksikleri sonuçları etkileyebilir. Fiyat getirileri temettü içermez. Alarmlar site açıkken yenilemede kontrol edilir. Geçmiş hareketler geleceği garanti etmez.</p></div>')
 render()
})
window.addEventListener('keydown',e=>{if(!dlg.open&&e.key==='/'){e.preventDefault();search('search')}else if(e.key==='Escape'&&full&&!dlg.open){full=false;render()}})
window.addEventListener('resize',chart)
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&a[current]&&a[current].day!==dateTR())refresh()})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
async function start(){
 const pair=await Promise.all([fetch('./symbols.json').then(r=>r.json()),prices()])
 names=pair[0];data=pair[1];logos=['YKBNK', 'THYAO', 'KCHOL', 'TUPRS', 'EREGL', 'SAHOL', 'ISCTR', 'AKBNK', 'TCELL', 'ASELS', 'FROTO', 'SISE', 'BIMAS', 'GARAN', 'PGSUS']
 for(let [c,rows] of Object.entries(data))a[c]=analysis(rows)
 if(!a[current]){let old=current;current='THYAO';if(names[old]&&await fetchOne(old))current=old}
 render();document.fonts.ready.then(chart)

}
start().catch(e=>{console.error(e);app.innerHTML='<main class="empty"><p>Veriler yüklenemedi.</p><button class="btn" data-act="reload">Yeniden dene</button></main>'})
