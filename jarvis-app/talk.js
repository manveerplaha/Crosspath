import {gate} from './wake.js'
import {getModel} from './voice.js'
export function talk({notify,heard,interrupt}){
 const $=id=>document.getElementById(id),s=window.speechSynthesis
 let sound=true,epoch=0,speaking=false,timeout=0,live=false,audio,node,feed,rec,ticket=0,ending=0,ignoreUntil=0
 function quiet(){epoch++;clearTimeout(timeout);speaking=false;s?.cancel()}
 function narrate(text,done=()=>{}){
 quiet()
 if(!sound||!s){done();return}
 let voices=s.getVoices().filter(v=>v.localService&&/^en/i.test(v.lang))
 let voice=voices.find(v=>/Daniel|Alex|Samantha|Karen/.test(v.name))||voices[0]
 if(!voice){$('narrate').textContent='No voice';$('narrate').title='Install a local English voice in system settings';done();return}
 const id=epoch,u=new SpeechSynthesisUtterance(text)
 u.voice=voice;u.rate=1.03;u.lang=voice.lang;speaking=true
 const finish=()=>{if(epoch!==id)return;epoch++;clearTimeout(timeout);speaking=false;ignoreUntil=performance.now()+350;done()}
 u.onend=u.onerror=finish;timeout=setTimeout(()=>{if(epoch===id){finish();s.cancel()}},Math.max(8500,text.length*110))
 s.speak(u)
 }
 s?.getVoices()
 $('narrate').onclick=()=>{sound=!sound;$('narrate').textContent=sound?'Voice on':'Voice off';if(!sound)quiet()}
 function stop(){
 clearTimeout(reset);clearTimeout(defer);limited?.remove();limited=null;ticket++;live=false;clearTimeout(ending)
 if(node)node.disconnect();feed?.getTracks().forEach(t=>t.stop());rec?.remove();audio?.close().catch(()=>{})
 node=feed=rec=audio=null;$('listen').classList.remove('live');$('listen').textContent='Hey Jarvis';$('listening').hidden=true
 }
 let reset,limited,defer
 async function toggle(){
 if(live){stop();return}
 let id=++ticket;live=true;$('listen').textContent='Cancel…';$('listen').classList.add('live')
 try{
 audio=new AudioContext({sampleRate:16000});await audio.resume();if(id!==ticket)return
 const model=await getModel()
 if(id!==ticket)return
 let input=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1}})
 if(id!==ticket){input.getTracks().forEach(t=>t.stop());return}
 feed=input;rec=new model.KaldiRecognizer(audio.sampleRate)
 $('listen').textContent='Stop listening';$('listening').hidden=false
 const label=$('transcript'),g=gate(),mode=$('listenMode')
 let overlap=false,cut=false
 function idle(){
  mode.textContent=g.continuous?'Open mic':'Wake phrase'
  mode.ariaPressed=String(g.continuous)
  label.textContent=g.continuous?'All speech is sent to Jarvis':'Say “Hey Jarvis”'
 }
 mode.onclick=()=>{g.toggle();clearTimeout(reset);idle()}
 idle()
 rec.on('partialresult',m=>{
  if(id!==ticket)return
  const t=m.result.partial.trim()
  if(!t)return
  const now=performance.now()
  if(speaking||now<ignoreUntil)overlap=true
  if(!cut&&g.prefix(t)&&(!overlap||/^(hey|hi|okay|ok) /i.test(t))){cut=true;interrupt()}
  if(cut||(!overlap&&g.awake(now)))label.textContent=t
 })
 // A narrow decoder handles common control phrases. The original decoder
 // still receives the full waveform for arbitrary questions.
 let rescue='',lastFree=-5000
 const shortcuts=['show plant doctor','open plant doctor','explode the model','reassemble','open the lab','open the board','open the bench','open the sketch pad','show the wave','open chat','zoom in','zoom out','pause','resume','stop listening','next step','previous step','next model','reset view','next channel','check sensors','who am i','integrate natural log of x','open the hand menu']
 const grammar=['hey jarvis',...shortcuts.map(s=>'hey jarvis '+s),'[unk]']
 try{
  limited=new model.KaldiRecognizer(audio.sampleRate,JSON.stringify(grammar))
  limited.on('result',m=>{
   if(id!==ticket)return
   const t=m.result.text.trim()
   if(!grammar.includes(t)||!t.startsWith('hey jarvis'))return
   rescue=t
   clearTimeout(defer)
   defer=setTimeout(()=>{if(id===ticket&&rescue&&performance.now()-lastFree>1350){dispatch(rescue);lastFree=performance.now()}rescue=''},520)
  })
 }catch{limited=null}
 rec.on('result',m=>{
  if(id!==ticket)return
  const t=m.result.text.trim(),now=performance.now()
  if(!t)return
  if(rescue&&now-lastFree>1350&&(rescue!=='hey jarvis'||!g.prefix(t))){
   const alt=rescue;rescue='';clearTimeout(defer);dispatch(alt);lastFree=now;return
  }
  if(g.prefix(t)||g.awake(now)||t==='stop listening'){
   if(now-lastFree<900&&g.prefix(t))return
   if(g.prefix(t))lastFree=now
   dispatch(t)
  }else{cut=overlap=false}
 })
 function dispatch(t){
  const now=performance.now()
  const echo=overlap||speaking||now<ignoreUntil
  const interrupted=cut
  cut=overlap=false
  if(echo&&!interrupted&&!/^(hey|hi|okay|ok) /i.test(t))return
  const event=g.result(t,now,echo)
  if(!event)return
  clearTimeout(reset)
  if(event.stop){stop();return}
  if(event.idle){idle();return}
  if(g.prefix(t)&&!interrupted)interrupt()
  if(event.ready){
   label.textContent='Listening for your request…'
   reset=setTimeout(idle,12000)
   try{
    const o=audio.createOscillator(),gain=audio.createGain(),start=audio.currentTime
    o.frequency.value=740;gain.gain.value=.036;gain.gain.exponentialRampToValueAtTime(.0001,start+.14)
    o.connect(gain);gain.connect(audio.destination);o.start();o.stop(start+.15)
   }catch{}
   return
  }
  label.textContent='Heard · '+event.command
  reset=setTimeout(idle,2700)
  heard(event.command)
 }
 const src=audio.createMediaStreamSource(feed)
 node=audio.createScriptProcessor(4096,1,1)
 node.onaudioprocess=e=>{limited?.acceptWaveform(e.inputBuffer);rec?.acceptWaveform(e.inputBuffer)}
 src.connect(node);node.connect(audio.destination)
 ending=setTimeout(()=>{stop();notify('Voice mode ended after 10 minutes.')},600000)
 feed.getAudioTracks()[0].onended=stop
 }catch(err){if(ticket===id){stop();notify('Microphone unavailable. Use the message box instead.')}}
 }
 $('listen').onclick=toggle
 $('stopListen').onclick=stop
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();quiet()}})
 window.addEventListener('pagehide',stop)
 return {narrate,quiet,stop,get speaking(){return speaking},get enabled(){return sound},get active(){return live}}
}
