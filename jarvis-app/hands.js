const clamp=(n,l=0,h=1)=>Math.max(l,Math.min(h,n))
const len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const $=s=>document.getElementById(s)
const items=['lab','board','bench','draw','chat','notes','tasks','focus']
const hints={lab:'Pinch to turn · Two hands to zoom · Fist to freeze',draw:'Pinch to draw · V to change ink',board:'Pinch to seek · Fist to pause or play',bench:'Swipe to switch channels',chat:'Swipe to scroll',notes:'Swipe to scroll',tasks:'Swipe to scroll',focus:'Hold palm for tools'}
export function pose(h){
 const size=Math.max(.04,len(h[0],h[9]))
 const fingers=[8,12,16,20].map(i=>len(h[0],h[i])>1.22*len(h[0],h[i-2])&&len(h[i],h[i-3])>.6*size)
 return {pinch:len(h[4],h[8])/size,flat:fingers.every(Boolean),fist:!fingers.some(Boolean)&&[8,12,16,20].every(i=>len(h[i],h[0])<1.33*size),v:fingers.join('')==='truetruefalsefalse'}
}
export function controls({page,lab,notify,action,cursor}){
 const bar=$('handBar'),menu=$('orbitMenu'),dial=$('dial'),dot=$('airDot'),msg=$('handState')
 let start=0,mode='',anchor=0,block=0,prev,hold=false,both,selected=-1,expire,locked=false,seen=0
 const tiles=items.map((id,i)=>{
  const b=document.createElement('button'),a=i*Math.PI/4
  b.textContent=['Lab','Board','Bench','Sketch','Chat','Notes','Tasks','Focus'][i]
  b.style.left=50+37*Math.sin(a)+'%';b.style.top=50-37*Math.cos(a)+'%'
  b.onclick=()=>choose(i);dial.append(b);return b
 })
 function clear(){prev=both=null;hold=false;mode='';cursor.hidden=true;lab.end();bar.style.setProperty('--amount','0%')}
 function close(){menu.hidden=true;clearTimeout(expire);clear();block=performance.now()+650;locked=true}
 function choose(i){close();if(i>=0)action('open '+items[i])}
 function show(){
  clear();menu.hidden=false;selected=-1;tiles.forEach(b=>b.classList.remove('picked'))
  dot.hidden=true;expire=setTimeout(close,13000)
 }
 $('handMenu').onclick=show;$('dismissDial').onclick=close
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){e.stopImmediatePropagation();close()}},true)
 function showState(text,p=0){
  msg.textContent=text;bar.style.setProperty('--amount',100*clamp(p)+'%')
  $('handHint').textContent=hints[page()]||'Hold palm for tools'
  return text
 }
 function motion(hands,t){
  if($('modal').open||$('lens').open||!hands.length){
   clear();if(t-seen>400)locked=false
   return showState('Show a hand')
  }
  seen=t
  const h=hands[0],state=pose(h),tip=h[8],k=page()
  let x=clamp((.88-tip.x)/.76),y=clamp((tip.y-.12)/.76)
  if(prev){x=.50*prev.x+.50*x;y=.50*prev.y+.50*y}
  const pinch=state.pinch<(hold?.48:.32)
  if(!menu.hidden){
   const angle=Math.atan2(x-.5,.5-y)
   if(!pinch)selected=Math.hypot(x-.5,y-.5)<.14?-1:(Math.round(angle*4/Math.PI)+8)%8
   dot.hidden=false;dot.style.left=x*100+'%';dot.style.top=y*100+'%'
   tiles.forEach((b,i)=>b.classList.toggle('picked',selected===i))
   if(pinch&&!hold&&prev&&selected>=0){choose(selected);return showState('Selected')}
   prev={x,y};hold=pinch;return showState('Pinch to select')
  }
  if(t<block)return showState('Release')
  if(hands.length===2&&k==='lab'){
   const [a,b]=hands.map(hand=>hand[9]).sort((a,b)=>a.x-b.x)
   const next={x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:len(a,b),angle:Math.atan2(b.y-a.y,b.x-a.x)}
   if(both&&next.d>.09&&both.d>.09){
    lab.magnify(clamp(next.d/both.d,.92,1.08))
    lab.shift((both.x-next.x)*1.25,(next.y-both.y)*1.25)
    if(Math.abs(next.angle-both.angle)<.4)lab.rotate(both.angle-next.angle,0)
   }
   clear();both=next;return showState('Zoom + move')
  }
  both=null
  const shape=state.fist?'fist':pinch?'pinch':state.flat?'palm':state.v?'v':'point'
  if(shape!==mode){start=t;mode=shape;anchor=h[9].x}
  if(!state.flat&&!state.fist&&!state.v)locked=false
  const dt=t-start
  if(shape==='palm'||shape==='fist'||(shape==='v'&&k==='draw')){
   lab.end();cursor.hidden=true;prev=null;hold=false
   if(locked)return showState('Release')
   if(shape==='palm'){
    const dx=anchor-h[9].x
    if(Math.abs(dx)>.21&&dt<750){
     locked=true;action(dx>0?'forward':'backward');return showState(dx>0?'Next':'Previous')
    }
    if(Math.abs(dx)>.09&&dt>=750){anchor=h[9].x;start=t;return showState('Hold still')}
    if(dt>1100){show();return showState('Choose a tool')}
    return showState('Hold for menu',dt/1100)
   }
   if(shape==='fist'&&!['lab','board'].includes(k))return showState('Open palm for menu')
   if(dt>750){locked=true;action(shape==='v'?'change ink':'toggle motion');return showState('Release')}
   return showState(shape==='v'?'Change ink':'Play / pause',dt/750)
  }
  cursor.hidden=!['lab','draw'].includes(k);cursor.style.left=x*100+'%';cursor.style.top=y*100+'%';cursor.style.background=pinch?'#ff8439':'#ff854944'
  let label='Point'
  if(pinch&&k==='draw'){lab.stroke(x,y);label='Draw'}
  else if(pinch&&k==='lab'&&hold&&prev){lab.rotate((x-prev.x)*5,(y-prev.y)*5);label='Rotate'}
  else if(pinch&&k==='board'&&!$('boardWork').hidden){
   const slider=$('scrub');slider.value=Math.round(x*1000);slider.dispatchEvent(new Event('input'));label='Seek '+Math.round(x*100)+'%'
  }else lab.end()
  prev={x,y};hold=pinch;return showState(label)
 }
 return {motion,clear,close,show}
}
