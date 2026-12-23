import {natural} from './wake.js'
import {ink} from './pen.js'
import {plot} from './plots.js'
import {talk} from './talk.js'
import {clean,lessonFor,followup} from './lessons.js'
const $=id=>document.getElementById(id)
export function board({notify,open,current,profile,submit,generate,log,stopDictation}){
 let active=null,idx=0,amount=0,playing=false,raf=0,start=0,lines=[],auto=true,waiting=false,back=null,lastQ='',branch=null
 const speech=talk({notify,heard:t=>{const n=natural(t);if(route(n))return;submit(/^(why this step|another method)$/.test(n)?n:t)},interrupt:()=>{if(playing)pause();else speech.quiet()}})
 $('listen').addEventListener('click',stopDictation,true)
 function route(t){
  const x=clean(t)
  if(!active||current()!=='board')return false
  if(/^(?:pause|wait|hold on|stop|stop writing|pause please)$/.test(x)){pause();return true}
  if(/^(?:resume|carry on|go on|continue|continue writing)$/.test(x)){resume();return true}
  if(/^(?:next|next step|skip)$/.test(x)){jump(idx+1);return true}
  if(/^(?:repeat|repeat that|repeat this step)$/.test(x)){jump(idx);return true}
  if(/^(?:start over|replay|again)$/.test(x)){jump(0);return true}
  if(/^(?:go back|previous|previous step)$/.test(x)){jump(idx-1);return true}
  return false
 }
 function status(name){
 $('boardState').textContent=name;$('go').textContent=playing?'Pause':amount===1&&idx===lines.length-1?'Replay':'Resume'
 $('count').textContent=String(idx+1).padStart(2,'0')+' / '+String(lines.length).padStart(2,'0')
 $('scrub').value=1000*(idx+amount)/lines.length
 $('previous').disabled=idx===0;$('nextStep').disabled=idx===lines.length-1&&amount===1
 }
 function pause(){cancelAnimationFrame(raf);speech.quiet();playing=false;if(active)status('Paused')}
 function frame(t){
 if(!playing)return
 const ms=Math.max(0,Math.min(80,t-start));start=t
 const pen=lines[idx].pen
 amount=Math.min(1,amount+ms*Number($('rate').value)/pen.duration)
 pen.paint(amount)
 status(amount<1?'Writing':speech.speaking?'Speaking':'Written')
 if(amount===1&&!speech.speaking){
 if(idx===lines.length-1){playing=false;status('Complete');return}
 if(!auto){playing=false;status('Paused');return}
 if(!waiting)waiting=t
 if(t-waiting>530){jump(idx+1);return}
 }
 raf=requestAnimationFrame(frame)
 }
 function locate(){
 const list=$('sheet'),item=lines[idx].row
 if(item.offsetTop+item.offsetHeight>list.scrollTop+list.clientHeight||item.offsetTop<list.scrollTop)list.scrollTop=Math.max(0,item.offsetTop+item.offsetHeight-list.clientHeight+26)
 }
 function view(){
 lines.forEach(({row,pen},i)=>{row.hidden=i>idx;row.classList.toggle('now',i===idx);pen.paint(i<idx?1:i===idx?amount:0)})
 $('insight').textContent=active.steps[idx].say;$('explainTitle').textContent='Step '+(idx+1)
 requestAnimationFrame(locate)
 }
 function resume(){
 speech.quiet();cancelAnimationFrame(raf)
 if(!active)return
 view()
 if(amount===1&&idx===lines.length-1){idx=0;amount=0;view()}
 else if(amount===1){idx++;amount=0;view()}
 playing=true;start=performance.now();waiting=0
 speech.narrate(active.steps[idx].say)
 status('Writing');raf=requestAnimationFrame(frame)
 }
 function jump(i){
 pause();idx=Math.max(0,Math.min(i,lines.length-1));amount=i>=lines.length?1:0;view()
 if(i<lines.length)resume();else status('Complete')
 }
 function show(plan,question,position=null){
 pause();active=plan;lastQ=question;open('board')
 $('boardTitle').textContent=plan.title;$('sourceName').textContent=plan.source||'Local AI · verify the result'
 $('sheet').replaceChildren();$('boardEmpty').hidden=true;$('boardWork').hidden=false
 $('backStep').hidden=!back
 lines=plan.steps.map(({ink:text,say},i)=>{
 const row=document.createElement('div');row.className='inkRow';row.innerHTML='<span></span><div><div class="hand"></div><p></p></div>'
 row.firstChild.textContent=('0'+(i+1)).slice(-2);row.querySelector('p').textContent=say
 $('sheet').append(row)
 row.onclick=()=>{if(!window.getSelection()?.toString())jump(i)}
 return {row,pen:ink(row.querySelector('.hand'),text)}
 })
 plot($('graph'),plan)
 $('alternative').disabled=!plan.alternative
 if(position){idx=position.idx;amount=position.amount;view();status('Paused')}else jump(0)
 }
 function breadcrumb(){return {plan:active,idx,amount,question:lastQ}}
 function explain(text){
 pause();$('explainTitle').textContent='Further explanation';$('insight').textContent=text
 $('go').textContent='Resume';speech.narrate(text)
 if(innerWidth<761)$('explainBox').scrollIntoView({block:'nearest'})
 }
 async function request(q,{force=false,image='',extra=''}={}){
 const inBoard=active&&current()==='board'
 if(!image&&!extra&&route(q))return true
 let ans=!image&&!extra&&((inBoard&&followup(q,active,idx))||lessonFor(q,profile()))
 if(typeof ans==='string'){explain(ans);log(q,ans);return true}
 if(!ans&&!force&&!image)return false
 const isFollow=inBoard&&(!ans||/another|alternative|different/i.test(q))
 const previous=isFollow?breadcrumb():null
 if(!ans){
 pause()
 let context=previous?'Current board: '+active.title+'\n'+active.steps.map((a,i)=>(i===idx?'[current] ':'')+a.ink+' '+a.say).join('\n'):''
 ans=await generate(q+'\n'+extra+'\n'+context,image)
 if(!ans)return 'failed'
 }
 back=previous
 const full=ans.steps.map((a,i)=>i+1+'. '+a.ink+' — '+a.say).join('\n')
 log(q,full+'\n'+(ans.alternative||''))
 show(ans,q)
 return true
 }
 $('backStep').onclick=()=>{if(back){let old=back;back=null;show(old.plan,old.question,old)}}
 $('previous').onclick=()=>jump(idx-1);$('nextStep').onclick=()=>jump(idx+1)
 $('go').onclick=()=>playing?pause():resume()
 $('replay').onclick=()=>jump(0)
 $('why').onclick=()=>active?.source?.match(/^(Local model|Camera review)/)?request('Explain the current step in more depth. Give a concrete check and explain why the step is justified.',{force:true}):request('Why this step?')
 $('alternative').onclick=()=>request('Show another method')
 $('scrub').oninput=e=>{let part=lines.length*e.target.value/1000;pause();idx=Math.min(lines.length-1,Math.floor(part));amount=part-idx;view();status('Paused')}
 $('stepsMode').onclick=e=>{auto=!auto;e.target.textContent=auto?'Auto':'Step by step'}
 $('saveBoard').onclick=()=>{
 if(!active)return
 const a=document.createElement('a');a.download='Jarvis-board.txt'
 a.href=URL.createObjectURL(new Blob([lastQ+'\n'+active.title+'\n'+active.steps.map(s=>s.ink+'\n'+s.say).join('\n\n')+'\n'+active.alternative],{type:'text/plain'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
 document.addEventListener('keydown',e=>{if(current()!=='board'||!active||e.target.closest('button,textarea,input,select,dialog')||$('modal').open)return
 if(e.key===' '){e.preventDefault();$('go').click()}
 if(e.key==='ArrowRight')$('nextStep').click()
 if(e.key==='ArrowLeft')$('previous').click()
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 return {request,pause,speech,has:()=>!!active,explain,restore(plan){back=null;show(plan,plan.title)}}
}
