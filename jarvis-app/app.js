import {natural} from './wake.js'
import {identity} from './lessons.js'
import {lens} from './capture.js'
import {board} from './board.js'
import {voice,speak} from './voice.js'
import {bench} from './bench.js'
import {local,streamChat} from './mac.js'
import {studio} from './lab.js'
import {vision} from './vision.js'
import {brain} from './brain.js'
const $=id=>document.getElementById(id)
const icons={board:'M2 4h20v14H2ZM8 22l4-4 4 4M6 13l4-4 3 3 5-5',bench:'M3 3v18h19M5 14h4l3-8 4 11 2-5h4',mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 1 1-6 0ZM5 11a7 7 0 1 0 14 0m-7 7v4m-4 0h8',clip:'M21 11 11 21C4 26-1 17 4 12L14 2C19-2 24 5 19 9L9 19Q4 20 7 15L16 6',
lab:'M12 2 22 7.5V17L12 22 2 17V7.5ZM2 7.5l10 5 10-5M12 12.5V22M7 5l10 5',
draw:'M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-6 2ZM15 5l4 4M13 21h9',
notes:'M5 3h14v13l-5 5H5ZM14 21v-5h5M8 8h8M8 12h5',
tasks:'M9 6h12M9 12h12M9 18h12M2 5l2 2 3-4M2 11l2 2 3-4M2 17l2 2 3-4',
focus:'M12 5a8 8 0 1 0 .01 0M9 2h6M12 9v4l3 1M18 7l2-2',
chat:'M20 16a3 3 0 0 1-3 3H9l-6 3V6a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3ZM7 9h9M7 13h6',
settings:'M9 4l1-2h4l1 2 2 1 2-.3 2 3.5-1.5 2v3.6l1.5 2-2 3.5-2-.3-2 1-1 2h-4l-1-2-2-1-2 .3-2-3.5 1.5-2v-3.6L3 8.2l2-3.5 2 .3ZM12 8.6a3.4 3.4 0 1 0 .01 0',
info:'M12 2a10 10 0 1 0 .01 0M12 11v6M12 7v.5',
expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
orb:'M12 2a10 10 0 1 0 .01 0M2 12h20M12 2c-6 4-6 16 0 20 6-4 6-16 0-20',
ring:'M4 19C-4 11 16-3 21 6S9 24 4 19ZM8 15C5 11 15 6 17 9S10 19 8 15Z',
wave:'M2 7q5-4 10 0t10 0M2 12q5-4 10 0t10 0M2 17q5-4 10 0t10 0',
upload:'M12 16V3m-6 6 6-6 6 6M3 15v6h18v-6',download:'M12 3v13m-6-6 6 6 6-6M3 16v5h18v-5',
pause:'M8 5v14M16 5v14',play:'M6 4l14 8-14 8Z',reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6',
rover:'M4 14V9h16v5M6 9l2-4h8l2 4M4 14h16v4H4zM5 18v2H2v-6h2m15 4v2h3v-6h-2M8 11h2m4 0h2',
camera:'M2 8h5l2-3h6l2 3h5v12H2ZM12 10a3.5 3.5 0 1 0 .01 0',
sound:'M2 10v4M6 6v12M10 3v18M14 7v10M18 5v14M22 10v4',up:'M12 20V4m-7 7 7-7 7 7',
close:'M5 5l14 14M5 19 19 5',undo:'M8 5l-5 5 5 5M3 10h11q7 0 7 8',trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7',
point:'M9 12V4a2 2 0 0 1 4 0v6l6 1q3 1 2 5l-2 6h-9l-7-8q0-3 3-2l3 3Z',
pinch:'M3 10q-1-6 5-6h4a2 2 0 0 1 0 4H8l-1 3 5 1 5-1q2 0 2 2l-5 3-3 5H5ZM19 3v5M17 6l2 2 2-2',
zoom:'M3 10V3h7M3 3l7 7m11 4v7h-7m7 0-7-7',help:'M12 2a10 10 0 1 0 .01 0M9 9a3 3 0 1 1 4 2.9q-1 1-1 2M12 17v.1'}
function svg(k,n=20){return `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65" aria-hidden="true"><path d="${icons[k]}"/></svg>`}
function icon(el,k){el.innerHTML=svg(k,k==='sound'?26:20);el.title=el.getAttribute('aria-label')||''}
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon))
let tt
function notify(s){clearTimeout(tt);$('toast').textContent=s;$('toast').hidden=false;tt=setTimeout(()=>$('toast').hidden=true,3400)}
let current='lab',offline=false
const pages={chat:['Chat','Assistant'],board:['Board','Writing board'],bench:['Bench','Experiment bench'],lab:['Lab','Spatial lab'],draw:['Sketch','Sketchpad'],notes:['Notes','Notebook'],tasks:['Tasks','Tasks'],focus:['Focus','Focus timer']}
const lab=studio(notify,icon),camera=vision(lab,()=>current,notify,control)
function open(k){
 if(current==='board'&&k!=='board')tutor.pause()
 if(k!=='board')tutor.speech.quiet()
 document.body.classList.toggle('teaching',k==='board')
 camera.release();current=k

 document.body.classList.toggle('testing',k==='bench')
 document.body.classList.toggle('working',!['lab','draw'].includes(k))
 $('shareLabel').hidden=k!=='chat'
 for(let id in pages){$(id).hidden=id!==k;$('nav-'+id).classList.toggle('active',id===k)}
 $('title').textContent=pages[k][1];lab.refresh();lab.repaint()
 if(k==='chat')$('history').scrollTop=$('history').scrollHeight
 $('gestures').innerHTML=(k==='draw'?[['point','Point','Aim pen'],['pinch','Pinch','Draw'],['zoom','Release','Lift pen']]:[['point','Point','Move cursor'],['pinch','Pinch & drag','Rotate'],['zoom','Spread hands','Zoom']]).map(([ic,name,act])=>`<div data-key="${act.split(' ').pop()==='cursor'?'Point':act}">${svg(ic)}${name}<span>${act}</span></div>`).join('')
}
for(const [id,[label]] of Object.entries({...pages,help:['Help']})){
 let b=document.createElement('button');b.id='nav-'+id;b.innerHTML=svg(id,22)+label;b.onclick=()=>id==='help'?help():open(id);$('nav').append(b)
}
$('expand').onclick=()=>{let wide=document.body.classList.toggle('wide');$('expand').ariaLabel=wide?'Restore panels':'Expand work area';icon($('expand'),wide?'close':'expand');if(wide&&$('enable').classList.contains('on'))notify('Camera is still on. Restore panels to stop it.')}
function save(k,v){try{localStorage.setItem('jarvis-1-'+k,JSON.stringify(v));return true}catch{notify('Storage unavailable. Export before closing.');return false}}
function get(k,d){try{return JSON.parse(localStorage.getItem('jarvis-1-'+k))??d}catch{return d}}
$('memo').value=get('note','');$('memo').oninput=()=>{$('saved').textContent=save('note',$('memo').value)?'Saved locally':'Unsaved'}
$('export').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('memo').value],{type:'text/plain'}));a.download='Jarvis-notes.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
$('askNotes').onclick=()=>{if(!$('memo').value.trim())return notify('Write a note first.');$('prompt').value='Summarize this note: '+$('memo').value.slice(0,1700);open('chat');$('prompt').focus();if($('memo').value.length>1700)notify('Attached the first 1,700 characters.')}
let tasks=get('tasks',[])
function renderTasks(){
 $('todo').textContent=tasks.find(t=>!t.done)?.text||'No pending tasks.'
 $('list').replaceChildren();if(!tasks.length)$('list').textContent='Your list is clear.'
 tasks.forEach((v,i)=>{const row=document.createElement('div');row.className='line';row.innerHTML='<label><input type="checkbox"><span></span></label><button aria-label="Delete task">'+svg('trash')+'</button>';row.querySelector('span').textContent=v.text
 const cb=row.querySelector('input');cb.checked=v.done;cb.onchange=()=>{v.done=cb.checked;save('tasks',tasks);renderTasks()}
 row.querySelector('button').onclick=()=>{tasks.splice(i,1);save('tasks',tasks);renderTasks()};$('list').append(row)})
}
renderTasks()
function addTask(text){tasks.push({text:text.slice(0,180),done:false});save('tasks',tasks);renderTasks()}
$('add').onsubmit=e=>{e.preventDefault();if($('task').value.trim())addTask($('task').value.trim());$('task').value=''}
let timer=get('timer',{duration:1500,left:1500,end:0})
function minutes(n,run=false){timer={duration:n*60,left:n*60,end:run?Date.now()+n*60000:0};save('timer',timer);tick()}
function tick(){
 $('clock').textContent=new Date().toLocaleTimeString('en-GB',{hour12:false})
 if(timer.end){timer.left=Math.max(0,Math.ceil((timer.end-Date.now())/1000));if(!timer.left){notify('Focus session complete');timer.end=0;save('timer',timer)}}
 let time=[Math.floor(timer.left/60),timer.left%60].map(n=>String(n).padStart(2,'0')).join(':')
 $('counter').textContent=time;$('run').textContent=timer.end?'Pause':timer.left===timer.duration?'Start':timer.left?'Resume':'Again';$('timerLabel').textContent=timer.left?'Focus session':'Session complete'
 $('nav-focus').lastChild.textContent=timer.end?time:'Focus'
}
tick();setInterval(tick,500)
$('run').onclick=()=>{if(!timer.left)timer.left=timer.duration;timer.end=timer.end?0:Date.now()+timer.left*1000;save('timer',timer);tick()}
$('restart').onclick=()=>minutes(timer.duration/60)
document.querySelectorAll('[data-min]').forEach(b=>b.onclick=()=>minutes(+b.dataset.min))
function dialog(name,html){$('content').innerHTML='<h2>'+name+'</h2>'+html;if(!$('modal').open)$('modal').showModal()}
function help(){dialog('Using Jarvis',`<p>Open Board or say “integrate ln x”. Use the timeline, arrow keys or the pause button. Click Hey Jarvis once. Say “Hey Jarvis” and wait for the chime, then ask a question within 12 seconds. Or say “Hey Jarvis, open the lab”. Repeat the wake phrase for each request. Select Wake phrase to switch to Open mic, which sends every recognized phrase. Say “stop listening” to finish. The microphone stops after ten minutes. Use headphones to avoid feedback. The small mic only dictates.</p><p>Click the camera to attach a photo. Qwen3 VL processes a still image on this Mac. Always verify the transcription. The Board uses local AI for open questions. Type “chat: ” before a prompt for a prose answer.</p><p>Choose the fourth model in Lab or say “Show Plant Doctor”. Try “Explode the model” and “Reassemble”. Say “Explain Plant Doctor” for the board walkthrough. Drag the field to rotate. Scroll or use two fingers to zoom. Import an OBJ or STL under 16 MB to inspect its vertices.</p><p>Enable the camera and hold one hand in view. Pinch your thumb and index finger together and move to rotate in Lab or draw in Sketch. Release to let go. In Lab, move both hands apart or together to zoom. Hold an open palm still for 1.1 seconds to open the tool wheel. Point toward a tool and pinch. Swipe an open hand toward screen right for next, left for previous. In Board pinch and move horizontally to seek. Hold a fist to play or pause the board or model. In Bench swipe through channels. In Sketch hold a V to change ink. Use Stop hands to end tracking.</p><p>Try <b>brief me</b>, <b>check sensors</b>, <b>note: tune steering</b>, <b>task: test motors</b>, <b>timer 15</b>, <b>open sketch</b>, <b>show knot</b>, or <b>pause rotation</b>. Use the Local button to install chat.</p><p>Notes and tasks save on this browser. Export sketches before leaving. Use the chat selector to resume a conversation. Escape closes a panel or stops the camera.</p>`)}
$('gestureHelp').onclick=$('info').onclick=help
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('modal').open){if(document.body.classList.contains('wide'))$('expand').click();else camera.stop()}})
function refresh(){
 $('state').lastElementChild.textContent='Browser mode'
 showEngine()
}
function settings(){
 dialog('Local intelligence',`<h2>Browser workstation</h2><p>For private photo review and larger AI models, launch the Mac edition and <a href="http://127.0.0.1:8086/jarvis/" target="_blank" rel="noopener noreferrer">open it locally</a>. Browser chat uses the smaller model below.</p><button id="retry">Reconnect</button>
 <h2>Qwen 2.5 · 0.5B</h2><p>${brain.installed?(brain.temporary?'Available until you close this tab.':'Installed locally. Ready for offline chat.'):'Optional 491 MB download from Hugging Face. Local commands and camera controls work without it.'} This small model can make mistakes. It receives recent messages and any attachments or enabled readings. Chats and sent file contents are saved in this browser.</p>
 <small id="progress"></small><button id="install" class="hot"></button><div id="alt"><p>Alternatively, <a href="${brain.url}" target="_blank" rel="noreferrer">download the GGUF file</a> and import it here.</p><input type="file" accept=".gguf" id="import"></div>
 <p>Anyone using this browser profile can access local notes and tasks. Lock signs you out. It leaves local data on this browser.</p><button id="helpButton">Controls and commands ↗</button>`)
 const profileButton=document.createElement('button');profileButton.textContent='Edit memory';profileButton.onclick=editProfile;$('content').prepend(profileButton)
 $('retry').onclick=async()=>{await connect();settings()};$('progress').textContent=brain.progress
 $('install').textContent=brain.busy?'Stop':brain.installed?'Remove model':'Install offline chat'
 $('alt').hidden=brain.busy||brain.installed
 $('install').onclick=async()=>{if(brain.busy){brain.stop();return}if(brain.installed){try{await brain.remove();refresh();settings()}catch{notify('Could not remove file. Clear site storage in browser settings.')}}else install()}
 $('import').onchange=e=>{if(e.target.files[0])install(e.target.files[0])};$('helpButton').onclick=help
}
async function install(f){
 settings();$('alt').hidden=true;$('install').textContent='Cancel';$('install').onclick=()=>brain.stop()
 let status='';try{await brain.install(f,s=>{status=s;if($('progress'))$('progress').textContent=s})}
 catch(e){status=e.name==='AbortError'?'Download stopped.':'Could not install. Use the exact GGUF from the link and import it. '+e.message}
 refresh();if($('progress')&&$('modal').open){settings();$('progress').textContent=status}else notify(status)
}
$('model').onclick=$('settings').onclick=$('state').onclick=$('modelInfo').onclick=settings
$('assistant').onclick=()=>open('chat')
let history=[],controller=null,mac=false,attached='',threads=get('threads',[]),thread=null
const busy=()=>brain.busy||!!controller
const stopVoice=voice($('mic'),$('prompt'),notify)
async function connect(){
 try{const state=await (await local('status')).json();mac=state.ready;modelName=state.model;visionCap=modelName==='qwen3-vl:8b';if(!person&&state.profile){person=state.profile;save('profile',person)}}catch{mac=false;visionCap=false}
 personalise()
 refresh()
}
function showEngine(){
 const label=mac?(visionCap?'Qwen3 VL':'Qwen3 · 8B'):brain.installed?'Qwen · 0.5B':'Set up AI'
 $('model').firstChild.textContent=label+' ';$('modelInfo').textContent=label
 $('engineText').textContent=mac?'Running on your Mac':brain.installed?'Browser model':'Choose a local model'
}
function message(who,text){
 let b=document.createElement('small'),p=document.createElement('p');b.textContent=who;p.textContent=text;$('history').append(b,p);$('history').scrollTop=$('history').scrollHeight;return p
}
function tools(p){
 let row=document.createElement('div');row.className='answer'
 function action(label,fn){let b=document.createElement('button');b.textContent=label;b.onclick=fn;row.append(b)}
 action('Write on board',()=>{if(!busy())tutor.request('Explain this answer in clear steps: '+p.textContent.slice(0,3500),{force:true})})
 action('Copy',()=>navigator.clipboard.writeText(p.textContent).then(()=>notify('Copied')).catch(()=>notify('Select the text to copy it.')))
 action('Read aloud',()=>speak(p.textContent,notify))
 action('Save to notes',()=>{$('memo').value+=($('memo').value?'\n\n':'')+p.textContent;$('memo').oninput();notify($('saved').textContent)})
 $('history').append(row);$('history').scrollTop=$('history').scrollHeight
}
function choices(){
 $('threads').replaceChildren(new Option('New chat',''),...threads.map(t=>new Option(t.turns[0].text.slice(0,42),t.id)))
 $('threads').value=thread||''
}
function remember(){
 if(!thread)thread=String(Date.now())
 const next=[{id:thread,turns:history.slice()},...threads.filter(t=>t.id!==thread)]
 if(JSON.stringify(next).length>1100000||!save('threads',next)){notify('Chat archive full. This turn is in memory only.');return}
 threads=next;choices()
}
function loadChat(id){
 if(busy()){choices();return}
 const t=threads.find(t=>t.id===id);history=t?t.turns.slice():[];thread=t?.id||null
 $('history').replaceChildren();$('welcome').hidden=!!history.length;choices()
 for(let turn of history){let p=message(turn.role==='user'?'YOU':'JARVIS',turn.text);if(turn.role==='assistant')tools(p)}
}
$('threads').onchange=e=>loadChat(e.target.value)
$('newChat').onclick=()=>loadChat('')
$('clearChat').onclick=()=>{if(!busy()&&thread&&confirm('Delete this conversation from this browser?')){threads=threads.filter(t=>t.id!==thread);save('threads',threads);loadChat('')}}
function ask(text){open('chat');$('prompt').value=text;$('prompt').focus()}
const station=bench({open,notify,save,get,ask})
$('openBench').onclick=()=>open('bench')
$('demoChat').onclick=()=>{station.demo();open('bench')}
$('resumeChat').onclick=()=>ask('Brief me')
$('attach').onclick=()=>{if(attached){attached='';$('attach').classList.remove('active');$('attachment').hidden=true;return}$('file').click()}
$('file').onchange=async e=>{
 let f=e.target.files[0];if(!f)return;e.target.value=''
 if(f.size>100000)return notify('Choose a shorter text or source file.')
 let text=await f.text()
 if(!text.trim()||text.includes('\0'))return notify('Choose a nonempty plain text file.')
 attached=f.name+'\n'+text;$('attach').classList.add('active');$('attachment').hidden=false;$('attachment').textContent=f.name+' ×';open('chat')
}
$('attachment').onclick=()=>$('attach').click()
$('reviewCode').onclick=()=>{if(!attached)$('file').click();ask('Review this code. Identify a specific bug and explain a fix.')}
$('sideSetup').onclick=()=>settings()
let person=get('profile',null),visionCap=false,photo='',modelName='',startup
const defaults={name:'Manveer Singh Plaha',call:'Manveer',about:'Student maker interested in robotics, physics and embedded AI.',ambition:'My goal is to build intelligent machines and an engineering assistant that works alongside me.',projects:'Plant Doctor, Crosspath and Jarvis.'}
const profile=()=>person||defaults
function describe(){return Object.entries(profile()).map(([k,v])=>k+' = '+v).join('\n')}
function editProfile(){
 dialog('Your memory',`<p>Starts from your local profile. Edits are saved in this browser. Changes stay on this device. Selected context is included in local model requests.</p><form id="memoryForm"></form>`)
 const form=$('memoryForm')
 const names={name:'Full name',call:'First name',about:'Background',ambition:'Ambitions',projects:'Projects and working notes'}
 for(let [key,title] of Object.entries(names)){
 let label=document.createElement('label');label.textContent=title;let el=document.createElement(['call','name'].includes(key)?'input':'textarea');el.name=key;el.required=true;el.value=profile()[key];el.maxLength=key==='projects'?2000:key==='call'?32:key==='name'?72:800;label.append(el);form.append(label)
 }
 const submit=document.createElement('button');submit.className='hot';submit.textContent='Save memory';form.append(submit)
 form.onsubmit=e=>{e.preventDefault();let updated=Object.fromEntries(new FormData(form));if(Object.values(updated).some(x=>!x.trim()))return notify('Complete each field.');if(save('profile',updated)){person=updated;personalise();$('modal').close();notify('Local memory updated.')}}
}
function personalise(){document.querySelector('#welcome h2').textContent='What are we building, '+profile().call+'?';document.querySelector('.identity').textContent=profile().call+'’s studio'}
$('profileBtn').onclick=editProfile
function respond(q,text){
 if(!history.length)$('welcome').hidden=true
 history.push({role:'user',text:q},{role:'assistant',text});remember()
 message('YOU',q);let p=message('JARVIS',text);tools(p)
}
function loading(flag){
 $('processing').hidden=!flag
 $('send').ariaLabel=flag?'Stop response':'Send';icon($('send'),flag?'close':'up')
}
async function generate(q,image){
 await startup
 if(!mac||(image&&!visionCap)){settings();return null}
 if(!attached&&$('share').checked&&station.summary())q+='\nSelected bench data:\n'+station.summary()
 if(q.length>21000){notify('Shorten the question or attachment.');return null}
 controller=new AbortController();loading(true)
 try{
 const turns=history.slice(-4).map(m=>({role:m.role,content:m.text.slice(0,1000)}))
 const raw=await (await local('board',{messages:[...turns,{role:'user',content:q}],profile:describe(),image},controller.signal)).json()
 if(!raw?.steps?.length||!Array.isArray(raw.steps)||raw.steps.some(step=>typeof step.ink!=='string'||!step.ink.trim()||typeof step.say!=='string'))throw Error('Incomplete response')
 return {title:String(raw.title||'Working notes').slice(0,95),steps:raw.steps.slice(0,6).map(v=>({ink:v.ink.slice(0,180),say:v.say.slice(0,520)})),alternative:String(raw.alternative||''),flow:Array.isArray(raw.flow)?raw.flow.slice(0,5).map(s=>String(s).slice(0,70)):[],source:image?'Camera review · check transcription':'Local model · verify the result'}
 }catch(e){notify(e.name==='AbortError'?'Stopped.':'Could not generate the board. Check Ollama and try a shorter question.');return null}
 finally{controller=null;loading(false)}
}
const tutor=board({open,current:()=>current,profile,notify,log:respond,generate,stopDictation:stopVoice,submit:t=>{
 if($('modal').open||$('lens').open)return
 if(control(natural(t)))return
 if(busy()){notify('Wait for the current answer or press Stop.');return}
 if($('prompt').value.trim()||attached||photo){notify('Review your draft before sending.');return}
 $('prompt').value=t;$('command').requestSubmit()
}})
lens({notify,prepare:()=>{camera.stop();tutor.pause();tutor.speech.stop();stopVoice()},attach:img=>{
 photo=img;$('photoBadge').hidden=false
 if(!$('prompt').value.trim())$('prompt').value='Read my work. Explain what you can verify, find the first mistake if there is one, and show an alternative approach.'
 $('prompt').focus()
}})
$('photoBadge').onclick=()=>{photo='';$('photoBadge').hidden=true}
$('mic').addEventListener('click',()=>{tutor.speech.stop();tutor.pause()},true)
for(const button of document.querySelectorAll('[data-lesson]'))button.onclick=()=>{if(!busy())tutor.request(button.dataset.lesson)}
function commandBoard(t){
 return /^(?:please )?(?:(?:can|could) you )?(?:write |solve |teach |draw |derive |integrate |differentiate |explain |model |graph |review my |check my |show me how |work out |on the board|show on the board)/i.test(t)
}

function routine(text){
 let t=text.toLowerCase().replace(/^jarvis[, ]+/,'').replace(/[?.!]$/,'').trim()
 if(['brief me','status','what is my status','what should i do next','what is next'].includes(t)){
 let todo=tasks.filter(t=>!t.done)
 return (todo.length?'Next task · '+todo[0].text+'\n'+todo.length+' open tasks.':'No pending tasks.')+'\n\n'+station.brief()
 }
 if(['analyze readings','check sensors','analyse readings','sensor report','check readings'].includes(t))return station.brief()
 if(t==='show tasks')return tasks.map(v=>(v.done?'Done · ':'Open · ')+v.text).join('\n')||'No tasks yet.'
 return ''
}
function control(t){
 if(/^(?:open |show |load |display )?(?:the |my )?plant doctor(?: rover| model| in (?:the )?lab| in 3d| in three d)?$/.test(t)){
  open('lab');lab.set(3);return true
 }
 if(/^(explode|separate|assemble|reassemble|collapse)( (the )?(model|layers|rover|plant doctor))?$/.test(t)){
  if(current!=='lab')open('lab')
  lab.explode(/^(explode|separate)/.test(t));return true
 }
 const field=$('channel')
 if(t==='stop tracking'){camera.stop();return true}
 if(t==='hand menu'){camera.menu();return true}
 if(t==='go to sleep'){tutor.speech.stop();return true}
 if(t==='stop listening'){tutor.speech.stop();return true}
 if(t==='stop speaking'||t==='quiet'){tutor.speech.quiet();return true}
 if(t==='toggle motion'){
  if(current==='lab')$('motion').click()
  if(current==='board'&&tutor.has())$('go').click()
  return true
 }
 if(t==='change ink'){
  let inks=['#ff803d','#8ed8bc','#9ebdff','#ffffff'],el=$('ink');el.value=inks[(inks.indexOf(el.value)+1)%inks.length];return true
 }
 if(t==='forward'||t==='backward'){
  const dir=t==='forward'?1:-1
  if(current==='lab')lab.cycle(dir)
  else if(current==='board'&&tutor.has())$(dir>0?'nextStep':'previous').click()
  else if(current==='bench')control(dir>0?'next channel':'previous channel')
  else if(current==='draw')control('change ink')
  else if(current==='focus')notify('Hold your palm to switch tools.')
  else {const el=$(current==='chat'?'history':current==='notes'?'memo':current);el.scrollBy({top:dir*el.clientHeight*.7,behavior:'smooth'})}
  return true
 }
 if(/^(next|previous) channel$/.test(t)){
  if(!field.options.length){notify('Load a test in Bench first.');return true}
  if(current!=='bench')open('bench')
  const count=field.options.length
  field.selectedIndex=(field.selectedIndex+count+(t.startsWith('next')?1:-1))%count
  field.dispatchEvent(new Event('input'));notify(field.value);return true
 }
 if(/^(zoom in|zoom out|next model|previous model|reset view|rotate (left|right|up|down)|pause rotation|resume rotation)$/.test(t)){
  if(current!=='lab')open('lab')
  if(t==='reset view')lab.reset()
  if(t.startsWith('zoom'))lab.magnify(t==='zoom in'?1.25:.8)
  if(t.endsWith('model'))lab.cycle(t.startsWith('next')?1:-1)
  if(t.endsWith('rotation'))lab.spin(t.startsWith('resume'))
  if(t.startsWith('rotate '))lab.rotate(t.endsWith('left')?-.6:t.endsWith('right')?.6:0,t.endsWith('up')?-.4:t.endsWith('down')?.4:0)
  return true
 }
 if(/^open (lab|bench|board|chat|draw|notes|tasks|focus)$/.test(t)){open(t.slice(5));return true}
 return false
}

function command(text){
 const t=natural(text)
 if(control(t))return true
 if(/^(?:orb|knot|wave|lab|bench|board|chat|draw|notes|tasks|focus)$/.test(t))text=t
 if(/^(?:add (?:a )?task|remind me to|make a note|take a note|note down) /i.test(text)){
  text=text.replace(/^(?:add (?:a )?task|remind me to) /i,'task: ').replace(/^(?:make a note|take a note|note down) /i,'note: ')
 }

 let m=text.match(/^(?:add )?(task|note)[: ]+(.+)/is)
 if(m){if(m[1].toLowerCase()==='task'){addTask(m[2]);open('tasks')}else{$('memo').value+=($('memo').value?'\n':'')+m[2];$('memo').oninput();open('notes')}return true}
 if(m=text.match(/^(?:start )?(?:timer|focus)[: ]+(\d{1,3})(?: min(?:utes?)?)?$/i)){if(+m[1]){minutes(+m[1],true);open('focus')}else notify('Use at least one minute.');return true}
 if(m=text.match(/^(?:show )?(wave|orb|sphere|knot)$/i)){open('lab');lab.set(({wave:2,knot:1})[m[1].toLowerCase()]||0);return true}
 if(/^(pause|resume) rotation$/i.test(text)){open('lab');lab.spin(/^resume/i.test(text));return true}
 if(text==='help'||text==='/help'){help();return true}
 for(const k in pages)if([k,pages[k][0].toLowerCase(),pages[k][1].toLowerCase()].includes(text.toLowerCase().replace(/^open /,''))){open(k);return true}
 return false
}
$('command').onsubmit=async e=>{
 e.preventDefault();stopVoice()
 if(controller){controller.abort();return}
 if(brain.busy){if(brain.progress)settings();else brain.stop();return}
 let text=$('prompt').value.trim();if(!text)return $('prompt').focus()
 await startup
 const noFiles=!attached&&!photo
 if(noFiles&&command(text)){$('prompt').value='';return}
 let quick=noFiles&&(identity(text,profile())||routine(natural(text)))
 const details=$('share').checked?station.summary():''
 const extra=(details?'\nExperiment data (selected channel):\n'+details:'')+(attached?'\nAttached file:\n'+attached:'')
 if(!quick){
 const force=!!photo||((current==='board'||commandBoard(text))&&mac&&!/^chat: /i.test(text))

 const outcome=await tutor.request(text,{force,image:photo,extra:attached?extra:''})
 if(outcome){
  if(outcome===true){
    if($('prompt').value.trim()===text)$('prompt').value=''
    if(attached)$('attach').click();if(photo)$('photoBadge').click()
  }
  return
 }
 if(!mac&&!brain.installed){if(tutor.speech.active){notify('Open Set up AI for open questions. Try “integrate natural log of x”.');$('prompt').value=''}else settings();return}
 }
 open('chat')
 if(quick){
 $('prompt').value='';respond(text,quick);tutor.speech.narrate(quick.slice(0,550));return
 }
 if((text+extra).length>(mac?20000:2600))return notify('Too long for the selected model. Attach a shorter excerpt or uncheck sensor context.')
 $('prompt').value='';$('welcome').hidden=true;message('YOU',text+(attached?'\n[File · '+attached.split('\n')[0]+']':'')+(details?'\n[Sensor snapshot]':''))
 let out=message('JARVIS','Thinking…'),answer=''
 let q={role:'user',text:text+extra}
 if(attached)$('attach').click()
 loading(true)
 try{
 const update=s=>{answer=s;out.textContent=s;$('history').scrollTop=$('history').scrollHeight}
 if(mac){controller=new AbortController();await streamChat([...history,q],controller.signal,update,describe())}
 else await brain.reply([...history,q],update,describe())
 if(answer){history.push(q,{role:'assistant',text:answer});remember();tools(out);if(tutor.speech.active)tutor.speech.narrate(answer.slice(0,600))}else out.textContent='Stopped.'
 }catch(err){out.textContent=err.name==='AbortError'?'Stopped.':'Could not finish. '+err.message;$('prompt').value=text;if(q.text.includes('\nAttached file:'))notify('Reattach the file before retrying.')}
 finally{controller=null;loading(false);refresh()}
}
$('prompt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('command').requestSubmit()}}
loadChat('');open('chat');startup=connect();brain.check().then(refresh)
$('lock').onclick=async()=>{
   try{await fetch('/jarvis',{method:'POST',body:new URLSearchParams({lock:'1'})})}finally{location.replace('/jarvis')}
  }
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
  setInterval(async()=>{try{if((await fetch('/jarvis/app.js',{method:'HEAD',cache:'no-store'})).status===401)location.replace('/jarvis')}catch{}},60000)
  const signal=$('signal'),cx=signal.getContext('2d')
function ripple(ms){
 if(!$('chat').hidden&&!$('welcome').hidden&&signal.clientWidth){
 let w=signal.width=signal.clientWidth*1.5,h=signal.height=signal.clientHeight*1.5
 let time=matchMedia('(prefers-reduced-motion: reduce)').matches?0:ms/1300
 cx.globalCompositeOperation='lighter'
 for(let i=0;i<62;i++){
 let z=i/62
 cx.beginPath()
 for(let x=0;x<w;x+=2){
 let u=x/w*2-1
 let a=Math.exp(-u*u*5)
 let y=h*(.5+a*(.32*Math.sin(7*u+4*z+time)+.11*Math.sin(15*u-5*z-time)+.16*(z-.5)))
 cx.lineTo(x,y)
 }
 cx.strokeStyle='rgba(255,95,26,'+(.08+.21*Math.sin(5*z)**4)+')';cx.stroke()
 }
 }
 setTimeout(()=>requestAnimationFrame(ripple),50)
}
requestAnimationFrame(ripple)
