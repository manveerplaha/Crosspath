import glyphs from './strokes.js'
const ns='http://www.w3.org/2000/svg'
function tag(k,attrs,parent){let e=document.createElementNS(ns,k);for(let [a,b] of Object.entries(attrs))e.setAttribute(a,b);parent.append(e);return e}
const extra={
 '∫':[20,'M20 -4 Q17 -9 14 -3 C9 8 12 24 6 29 Q3 32 0 28'],
 'π':[20,'M0 10Q3 7 6 8H19 M7 8L3 22 M15 8L13 20Q13 24 18 21'],
 'θ':[18,'M10 1C1 1 -1 22 7 22S19 1 10 1 M3 12H14'],
 '√':[25,'M0 15L5 14 9 23 16 -1H24'],
 '→':[33,'M2 12H29 M22 5L29 12 22 19'],
 '∞':[25,'M12 13C-2 -7 -3 34 12 13S30 33 12 13'],
 '×':[20,'M2 4L18 20 M18 4L2 20'],
 '·':[9,'M4 13L4 14'], '±':[26,'M3 11H23M13 2V19M3 23H23'],
 '²':[11,'M1 0Q6 -7 9 -1 Q10 1 1 8H10'], '³':[11,'M1 -3H10L5 2Q14 1 9 7Q4 10 1 7']
}
export function ink(parent,text){
 parent.replaceChildren()
 let svg=tag('svg',{role:'img','aria-label':text,preserveAspectRatio:'xMinYMid meet'},parent)
 let a=0,paths=[],total=0
 for(let c of text.replace(/[–−—]/g,'-').replace(/[‘’]/g,"'")){
 if(c===' '){a+=12;continue}
 let g=glyphs[c.charCodeAt(0)-33],special=extra[c]
 const group=tag('g',{transform:'translate('+(a+5)+' '+(12+Math.sin(a*.123)*.5)+') skewX(-8)'},svg)
 if(!g&&!special){
 let tx=tag('text',{x:0,y:21,'font-size':23,fill:'currentColor',stroke:'none'},group);tx.textContent=c
 paths.push({el:tx,len:20,at:total,fallback:true});total+=20;a+=25;continue
 }
 let d=special?special[1]:g.d
 for(let section of d.split(/(?=M)/)){
 if(!section.trim())continue
 let el=tag('path',{d:section},group),len=el.getTotalLength()
 if(!len)continue
 el.setAttribute('stroke-dasharray',(len+.2)+' '+(len+1));paths.push({el,len,at:total});total+=len
 }
 a+=(special?special[0]:2*g.o)+.6
 }
 svg.setAttribute('viewBox','0 0 '+(a+16)+' 50');svg.style.width=(a+16)/44+'em'
 const pencil=tag('g',{stroke:'none'},svg)
 pencil.innerHTML='<g transform="rotate(-42)"><path fill="#f5deae" d="M0 0L14 -5V5Z"/><path fill="#403633" d="M0 0L5 -2V2Z"/><rect x="14" y="-5" width="61" height="10" rx="1" fill="#ff7737"/><path fill="#ffbf79" d="M14 -5H73V-2H14Z"/><path fill="#a43e14" d="M14 2H75V5H14Z"/><path fill="#d7d7dc" d="M68 -5H77V5H68Z"/><rect x="77" y="-5" width="8" height="10" rx="2" fill="#55555a"/></g>'
 function paint(f){
 let pos=total*f
 pencil.style.display='none'
 for(let {el,at,len,fallback} of paths){
 let part=Math.min(len,Math.max(0,pos-at))
 if(fallback){el.style.opacity=part?1:0;continue}
 el.style.opacity=part>0?1:0
 el.setAttribute('stroke-dashoffset',part>=len?0:len+.2-part)
 if(part>0&&part<len&&f<.999){
 let q=el.getPointAtLength(part),t=el.parentNode.transform.baseVal.consolidate().matrix
 let pt=new DOMPoint(q.x,q.y).matrixTransform(t)
 pencil.setAttribute('transform','translate('+pt.x+' '+pt.y+')');pencil.style.display=''
 }
 }
 }
 paint(0);return {paint,duration:Math.max(1500,Math.min(5800,total*2.35))}
}
