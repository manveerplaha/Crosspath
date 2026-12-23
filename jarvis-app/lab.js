import {plant} from './plant.js'
const $=id=>document.getElementById(id),tau=Math.PI*2,{sin,cos}=Math
export function studio(notify,icon){
const canvas=$('space'),ctx=canvas.getContext('2d'),paper=$('paper'),pen=paper.getContext('2d')
let panX=0,panY=0,dots,shape=0,w,h,r,frame=0,last=0,yaw=0,pitch=-.28,scale=1,moving=!matchMedia('(prefers-reduced-motion: reduce)').matches,dirty=true
function generate(k){
 const arr=[];let seed=862
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 function add(x,y,z,v,c){arr.push(x,y,z,v,c)}
 if(k===0){
 for(let j=0;j<132;j++){
 let b=(j+.5)*Math.PI/132,s=sin(b),c=cos(b),n=Math.floor(410*s)+3
 for(let i=0;i<n;i++){
 let a=tau*(i+rand()*.32)/n+.033*j,u=a+1.7*c,off=sin(3*u+2*b)*s*.09+.036*cos(9*b+2*u)*s+.019*cos(19*b-3*u)*s
 let rad=.92+off+(rand()-.5)*.013,light=.28+.72*Math.pow(.5+.5*cos(b*19-3*u),3)
 add(s*cos(a)*rad,c*rad,s*sin(a)*rad,(.21+rand()*.79)*light,0)
 }}
 for(let n=0;n<35;n++){
 let b=n/34
 for(let j=0;j<780;j++){
 let a=tau*j/780,rad=1.04+.34*b+.085*sin(2*a+b*5)
 add(rad*cos(a),.29*sin(a+.24)+.28*cos(a)+.055*sin(3*a+4*b)+.13*b-.08,rad*sin(a),(.1+rand()**4)*(.45+.55*cos(5*b)**2),1)
 }}
 for(let i=0;i<3500;i++){let a=rand()*tau,b=rand()*Math.PI,rad=1+rand()**2*.74;add(rad*cos(a)*sin(b),rad*cos(b),rad*sin(a)*sin(b),rand()**3*.62,2)}
 }else if(k===1){
 for(let i=0;i<820;i++){let t=i/820*tau,a=t*2,b=t*3
 for(let j=0;j<52;j++){let q=tau*j/52,v=.75+.32*cos(b)+.205*cos(q)
 add(v*cos(a),.51*sin(b)+.205*sin(q),v*sin(a),.18+rand()*.7,0)}}
 }else{
 for(let i=-92;i<=92;i++)for(let j=-92;j<=92;j++){let x=i/75,z=j/75;add(x,0,z,.22+.5*rand(),3)}
 }
 return new Float32Array(arr)
}
const rover=plant(()=>dirty=true,notify)
let target=0,spread=0,turn=0
function setSpread(value){target=value;$('spread').value=value*100;$('percent').textContent=Math.round(value*100)+'%';dirty=true}
$('spread').oninput=e=>setSpread(e.target.value/100)
function set(k,custom){shape=k;$('layers').hidden=k!==3;if(k===3)rover.load();else dots=custom||generate(k);$('geometry').textContent=['Orbital field','Torus knot','Wave surface','Plant Doctor','Imported mesh'][k];document.querySelectorAll('[data-shape],#load').forEach((b,i)=>b.classList.toggle('active',i===k));reset()}
function zoom(v){scale=Math.max(.35,Math.min(3,v));$('scale').textContent=scale.toFixed(2)+'×';dirty=true}
function reset(){turn=0;spread=0;setSpread(0);panX=panY=0;yaw=shape===3?.32:0;pitch=shape===3?.27:shape===2?-.56:-.28;zoom(1)}
function spin(flag){moving=flag;icon($('motion'),flag?'pause':'play');$('motion').setAttribute('aria-label',flag?'Pause motion':'Play motion');$('motion').title=$('motion').ariaLabel}
function rotate(x,y){yaw+=x;pitch=Math.min(1.55,Math.max(-1.55,pitch+y));dirty=true}
function draw(t){
 if(!$('lab').hidden&&!document.hidden&&(dirty||moving)&&t-last>32){
 if(shape===3&&moving)turn+=Math.min(.05,(t-last)*.001)*.14
 if(moving)frame+=Math.min(.05,(t-last)*.001)
 dirty=false;last=t
 const b=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio,1.65,1500/b.width);w=Math.floor(b.width*dpr);h=Math.floor(b.height*dpr)
 if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
 r=Math.min(w*.29,h*.335);let cx=w*(.5+panX),cy=h*(.49+panY)
 ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(cx,cy)
 let g=ctx.createRadialGradient(0,0,0,0,0,r*1.7);g.addColorStop(0,'#ff642219');g.addColorStop(.56,'#ff631014');g.addColorStop(1,'#ff631000');ctx.fillStyle=g;ctx.fillRect(-cx,-cy,w,h)
 ctx.strokeStyle='#f2bc9530';ctx.lineWidth=.8*dpr;ctx.beginPath()
 for(let i=0;i<180;i++){let a=i*tau/180,R=r*1.25,L=dpr*(i%15===0?10:i%5===0?5:2);ctx.moveTo(R*cos(a),R*sin(a));ctx.lineTo((R+L)*cos(a),(R+L)*sin(a))}
 ctx.stroke();ctx.setLineDash([2*dpr,7*dpr]);ctx.beginPath();ctx.arc(0,0,r*1.16,0,tau);ctx.stroke();ctx.setLineDash([])
 ctx.restore()
 if(shape===3){
  spread+=(target-spread)*.17
  if(Math.abs(target-spread)>.003)dirty=true;else spread=target
  rover.draw(ctx,w,h,cx,cy+2*dpr,r*scale,yaw+turn,pitch,spread)
  requestAnimationFrame(draw);return
 }
 let size=r*scale,A=yaw+frame*.175,sa=sin(A),ca=cos(A),sb=sin(pitch),cb=cos(pitch)
 let ww=Math.floor(Math.min(w,size*3.6)),hh=Math.floor(Math.min(h,size*3.6)),im=ctx.createImageData(ww,hh),buf=im.data
 for(let i=0;i<dots.length;i+=5){
 let x=dots[i],y=dots[i+1],z=dots[i+2],v=dots[i+3],kind=dots[i+4]
 if(kind===3)y=.24*sin(5*x+frame)*cos(z*3+frame*.6)+.17*cos(7*z-2*x-frame)
 if(kind===0&&shape===0){let f=1+.036*sin(x*5+frame)*sin(y*5-frame*.62);x*=f;y*=f;z*=f}
 let a=x*ca-z*sa,b=x*sa+z*ca,c=b*cb+y*sb,u=y*cb-b*sb,s=size/(1-.1*c),px=Math.floor(ww*.5+a*s),py=Math.floor(hh*.5-u*s)
 if(px<1||px>=ww-2||py<1||py>=hh-2)continue
 let bright=v*(.62+.38*c)*(kind===1?1.18:1)*1.48
 let j=(py*ww+px)*4
 for(let k=0;k<(bright>.56?6:4);k++){
 let offset=j+(k===0?0:k===1?4:k===2?ww*4:k===3?ww*4+4:k===4?-4:-ww*4)
 let f=bright*(k===0?1:k<4?.56:.22)
 buf[offset]+=f*341;buf[offset+1]+=f*(kind===1?172:119);buf[offset+2]+=f*(kind===1?84:42);buf[offset+3]+=f*490
 }}
 if(overlay.width!==ww||overlay.height!==hh){overlay.width=ww;overlay.height=hh}oc.putImageData(im,0,0)
 ctx.globalCompositeOperation='lighter';ctx.drawImage(overlay,cx-ww/2,cy-hh/2);ctx.globalCompositeOperation='source-over'
 }
 requestAnimationFrame(draw)
}
const overlay=document.createElement('canvas'),oc=overlay.getContext('2d')
const pointers=new Map();let gap=0
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);gap=0}
canvas.onpointermove=e=>{const old=pointers.get(e.pointerId);if(!old)return;pointers.set(e.pointerId,e)
 if(pointers.size===2){const [a,b]=pointers.values(),dist=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(gap>0)zoom(scale*dist/gap);gap=dist}
 else rotate((e.clientX-old.clientX)*.009,(e.clientY-old.clientY)*.009)}
canvas.onlostpointercapture=e=>pointers.delete(e.pointerId)
canvas.onwheel=e=>{e.preventDefault();zoom(scale*Math.exp(-e.deltaY*.001))};$('reset').onclick=reset;$('motion').onclick=()=>spin(!moving)
for(let b of document.querySelectorAll('[data-shape]'))b.onclick=()=>set(+b.dataset.shape)
$('load').onclick=()=>$('mesh').click()
$('mesh').onchange=async e=>{
 let f=e.target.files[0];if(!f)return;e.target.value=''
 try{
 if(f.size>16*1024*1024)throw Error('Choose a mesh smaller than 16 MB.')
 let data=await f.arrayBuffer()
 if(new TextDecoder().decode(data.slice(0,40)).startsWith('# Plant Doctor | Jarvis study v1')){
  const original=await (await fetch('Plant-Doctor.obj')).arrayBuffer()
  const cmp=new Uint8Array(original)
  if(cmp.length===data.byteLength&&new Uint8Array(data).every((v,i)=>v===cmp[i])){set(3);return}
 }
 let dv=new DataView(data),list=[]
 if(data.byteLength>=84&&84+dv.getUint32(80,true)*50===data.byteLength){
 for(let i=84;i<data.byteLength;i+=50)for(let j=i+12;j<i+48;j+=4)list.push(dv.getFloat32(j,true))
 }else{
 for(let l of new TextDecoder().decode(data).split('\n'))if(/^\s*(vertex|v)\s+/.test(l)){let vals=l.trim().split(/\s+/).slice(1,4).map(Number);if(vals.length===3)list.push(...vals)}
 }
 if(list.length<9||!list.every(Number.isFinite))throw Error('Use a valid OBJ or STL mesh.')
 let lo=[Infinity,Infinity,Infinity],hi=lo.map(v=>-v)
 list.forEach((v,i)=>{let k=i%3;lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v)})
 let L=Math.max(...hi.map((v,i)=>v-lo[i]))||1,arr=[]
 for(let i=0;i<list.length;i+=3*Math.ceil(list.length/180000)){for(let k=0;k<3;k++)arr.push((list[i+k]-(hi[k]+lo[k])/2)*2/L*(k===1?-1:1));arr.push(2,1)}
 set(4,new Float32Array(arr));$('geometry').textContent=f.name.slice(0,32)
 }catch(e){notify(e.message)}
}
let paths=[],active=null
function repaint(){
 const rect=paper.getBoundingClientRect();if(!rect.width)return
 paper.width=Math.round(rect.width*2);paper.height=Math.round(rect.height*2)
 pen.fillStyle='#111113';pen.fillRect(0,0,paper.width,paper.height);pen.lineWidth=5;pen.lineJoin=pen.lineCap='round'
 for(const p of paths){pen.strokeStyle=p.color;pen.beginPath();for(const [x,y] of p.points)pen.lineTo(x*paper.width,y*paper.height);pen.stroke()}
}
function stroke(x,y){if(!active){active={color:$('ink').value,points:[]};paths.push(active)}const [a,b]=active.points.at(-1)||[x,y];active.points.push([x,y])
 pen.lineWidth=5;pen.lineJoin=pen.lineCap='round';pen.strokeStyle=active.color
 pen.beginPath();pen.moveTo(a*paper.width,b*paper.height);pen.lineTo(x*paper.width,y*paper.height);pen.stroke()}
function end(){active=null}
paper.onpointerdown=e=>{paper.setPointerCapture(e.pointerId);paper.onpointermove(e)}
paper.onpointermove=e=>{if(paper.hasPointerCapture(e.pointerId))stroke(e.offsetX/paper.clientWidth,e.offsetY/paper.clientHeight)}
paper.onlostpointercapture=end
$('undo').onclick=()=>{end();paths.pop();repaint()};$('erase').onclick=()=>{if(paths.length&&confirm('Clear your sketch?')){end();paths=[];repaint()}}
$('png').onclick=()=>{let a=document.createElement('a');a.download='Jarvis-sketch.png';a.href=paper.toDataURL();a.click()}
new ResizeObserver(()=>{dirty=true;repaint()}).observe($('stage'))
spin(moving);set(0);requestAnimationFrame(draw)
return {explode(flag){if(shape!==3)set(3);setSpread(flag?1:0)},cycle(dir){set(((shape===4?(dir>0?-1:0):shape)+4+dir)%4)},shift(dx,dy){panX=Math.min(.27,Math.max(-.27,panX+dx));panY=Math.min(.27,Math.max(-.27,panY+dy));dirty=true},set,spin,reset,rotate,stroke,end,repaint,refresh(){dirty=true},magnify:n=>zoom(n*scale)}
}
