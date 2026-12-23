let vosk,loading
export async function getModel(){
 if(!loading)loading=(async()=>{
 await new Promise((ok,no)=>{if(window.Vosk)return ok();let s=document.createElement('script');s.src='/jarvis-assets/vosk.js';s.onload=ok;s.onerror=no;document.head.append(s)})
 vosk=await window.Vosk.createModel(new URL('/jarvis-assets/speech.tar.gz',document.baseURI).href,-1)
 return vosk
 })().catch(e=>{loading=null;throw e})
 return loading
}
export function voice(button,input,tell){
 let audio,rec,stream,node,timeout,start='',recording=false,session=0
 function stop(cancel=false){
  clearTimeout(timeout);session++;recording=false
  stream?.getTracks().forEach(t=>t.stop());node?.disconnect();audio?.close().catch(()=>{})
  stream=node=audio=null
  if(rec){const r=rec;rec=null;if(!cancel)r.retrieveFinalResult();setTimeout(()=>r.remove(),650)}
  button.classList.remove('active');button.disabled=false;button.title='Dictate a message'
 }
 button.onclick=async()=>{
 if(recording)return stop()
 let id=++session
 try{
  speechSynthesis.cancel()
  audio=new AudioContext({sampleRate:16000});await audio.resume()
  button.disabled=true;tell('Starting offline speech recognition…')
  const model=await getModel();if(id!==session)return
  const feed=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,channelCount:1},video:false})
  if(id!==session){feed.getTracks().forEach(t=>t.stop());return}
  stream=feed;recording=true;button.disabled=false;button.classList.add('active');button.title='Stop dictation'
  start=input.value.trim();let last=start
  const update=(text,final)=>{if((id!==session&&id+1!==session)||input.value.trim()!==last)return;last=[start,text].filter(Boolean).join(' ').trim();input.value=last;if(final)start=last}
  rec=new model.KaldiRecognizer(audio.sampleRate)
  rec.on('result',m=>update(m.result.text,true));rec.on('partialresult',m=>update(m.result.partial,false))
  const source=audio.createMediaStreamSource(stream)
  node=audio.createScriptProcessor(4096,1,1);node.onaudioprocess=e=>rec?.acceptWaveform(e.inputBuffer)
  source.connect(node);node.connect(audio.destination);timeout=setTimeout(()=>stop(),30000)
  tell('Listening for 30 seconds. Tap the mic to finish, then review and send.')
 }catch(e){stop(true);tell('Speech unavailable. Check microphone permission or type instead.');console.warn(e)}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop(true)})
 window.addEventListener('pagehide',()=>stop(true))
 return ()=>stop(true)
}
export async function speak(s,notify){
 if(!window.speechSynthesis)return notify('No speech engine available.')
 if(speechSynthesis.speaking){speechSynthesis.cancel();return}
 let v=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith('en'))
 if(!v)return notify('Install an English system voice to read answers aloud.')
 let u=new SpeechSynthesisUtterance(s);u.voice=v;speechSynthesis.speak(u)
}
