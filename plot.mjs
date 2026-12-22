export function plot(box,rows,a,options){
 const canvas=box.querySelector('canvas'),ctx=canvas.getContext('2d'),tip=box.querySelector('.tip')
 const W=box.clientWidth,H=box.clientHeight,dpr=window.devicePixelRatio||1
 if(!W||!H)return
 canvas.width=W*dpr;canvas.height=H*dpr;ctx.scale(dpr,dpr)
 const css=getComputedStyle(document.body),col=id=>css.getPropertyValue('--'+id).trim()
 const fmt=x=>x.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})
 const date=(s,y=false)=>new Date(s+'T12:00:00').toLocaleDateString('tr-TR',{day:'numeric',month:'short',year:y?'numeric':undefined})
 const m=W<500,l=5,r=W-(a.p>=1000?85:66),top=23,bt=H-84,n=rows.length,step=(r-l)/n,x=i=>l+step*(i+.5)
 let points=rows.map(z=>z[4]),levels=[['Direnç',a.resist[0]?.price,'down'],['Destek',a.support[0]?.price,'up']].filter(v=>v[1]&&options.levels)
 const values=options.candle?rows.flatMap(z=>[z[2],z[3]]):points
 let low=Math.min(...values,...levels.map(v=>v[1])),high=Math.max(...values,...levels.map(v=>v[1])),pad=(high-low||a.p*.05)*.08
 low-=pad;high+=pad
 let y=p=>bt-(bt-top)*(p-low)/(high-low)
 function line(x1,y1,x2,y2,c,w=1,dash=[]){ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=w;ctx.setLineDash(dash);ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([])}
 function label(str,X,Y,c,align='left',weight=480){ctx.font=weight+' '+(m?11:12)+'px Inter,Arial';ctx.fillStyle=c;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(str,X,Y)}
 function draw(idx=-1){
  ctx.clearRect(0,0,W,H)
  let interval=(high-low)/5,unit=10**Math.floor(Math.log10(interval)),stride=[1,1.5,2,2.5,3,4,5,7.5,10].map(t=>unit*t).find(t=>t>=interval*.94)
  for(let i=Math.ceil(low/stride);i<=Math.floor(high/stride);i++){let yy=y(i*stride);line(l,yy,r,yy,col('grid'),1,[3,4]);if(Math.abs(yy-y(a.p))>18)label(fmt(i*stride),W-3,yy,col('sub'),'right')}
  let count=Math.min(m?4:6,n)
  for(let i=0;i<count;i++){let j=Math.round(i*(n-1)/(count-1)),xx=x(j);label(date(rows[j][0]),i===0?l:i===count-1?r:xx,H-15,col('sub'),i===0?'left':i===count-1?'right':'center')}
  if(options.volume){
   const vmax=Math.max(1,...rows.map(z=>z[5]))
   rows.forEach((z,i)=>{let h=(z[5]||0)*36/vmax;ctx.fillStyle=z[4]>=z[1]?'#4abfa87d':'#ef77877d';ctx.fillRect(x(i)-step*.35,H-39-h,Math.max(1,step*.7),h)})
  }
  if(options.candle){
   rows.forEach((z,i)=>{let color=z[4]>=z[1]?col('up'):col('down');line(x(i),y(z[2]),x(i),y(z[3]),color);ctx.fillStyle=color;ctx.fillRect(x(i)-step*.32,Math.min(y(z[1]),y(z[4])),Math.max(1,step*.64),Math.max(1,Math.abs(y(z[4])-y(z[1]))))})
  }else{
   let grad=ctx.createLinearGradient(0,top,0,bt+5);grad.addColorStop(0,'#14b79b42');grad.addColorStop(1,'#14b79b01')
   ctx.beginPath();points.forEach((p,i)=>ctx.lineTo(x(i),y(p)));ctx.strokeStyle=col('accent');ctx.lineWidth=2.4;ctx.lineJoin='round';ctx.stroke();ctx.lineTo(x(n-1),bt+5);ctx.lineTo(x(0),bt+5);ctx.closePath();ctx.fillStyle=grad;ctx.fill()
  }
  let last=-20
  for(let [name,price,role] of levels){
   const yy=y(price),color=col(role),ty=Math.max(yy,last+23);last=ty
   line(l,yy,r,yy,color,1.3,[6,5]);ctx.fillStyle=col(role==='down'?'rose':'mint');ctx.beginPath();ctx.roundRect(l,ty-11,m?106:116,22,5);ctx.fill();label(name+'  '+fmt(price),l+6,ty,color,'left',620)
  }
  let cy=y(a.p);line(x(n-1),cy,r+5,cy,col('accent'))
  ctx.fillStyle=col('accent');ctx.beginPath();ctx.arc(x(n-1),cy,4.4,0,Math.PI*2);ctx.fill();ctx.strokeStyle=col('paper');ctx.lineWidth=1.5;ctx.stroke()
  ctx.fillStyle='#087f72';ctx.beginPath();ctx.roundRect(r+4,cy-12,W-r-4,24,5);ctx.fill();label(fmt(a.p),(W+r+4)/2,cy,'white','center',630)
  if(idx>=0){let z=rows[idx];line(x(idx),10,x(idx),H-36,col('sub'),1,[4,4]);ctx.beginPath();ctx.arc(x(idx),y(z[4]),4,0,2*Math.PI);ctx.fillStyle=col('ink');ctx.fill()
   tip.hidden=false;tip.innerHTML='<b>'+date(z[0],true)+'</b><br>Açılış '+fmt(z[1])+'<br>Yüksek '+fmt(z[2])+'<br>Düşük '+fmt(z[3])+'<br>Kapanış '+fmt(z[4])+'<br>Hacim '+(z[5]?.toLocaleString('tr-TR')||'—')
   tip.style.left=(x(idx)>W/2?6:W-tip.offsetWidth-6)+'px'
  }else tip.hidden=true
 }
 canvas.onpointermove=canvas.onpointerdown=e=>draw(Math.max(0,Math.min(n-1,Math.floor((e.clientX-canvas.getBoundingClientRect().left-l)/step))))
 canvas.onpointerleave=()=>draw();canvas.onpointercancel=()=>draw();draw()
}
