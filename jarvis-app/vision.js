import {controls} from './hands.js'
const $=id=>document.getElementById(id),links=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[17,0]]
const demo=[[94,185],[62,150],[44,124],[25,109],[10,88],[65,95],[60,67],[55,43],[50,21],[94,88],[94,51],[94,25],[94,5],[122,92],[127,60],[132,38],[135,18],[145,108],[156,85],[164,68],[171,53]]
export function vision(lab,page,notify,action){
 const c=$('skeleton'),ctx=c.getContext('2d'),video=document.querySelector('video'),btn=$('enable'),tag=$('live')
 let model,stream,raf,token=0,last=-1,lastTime=0
 let cursor=document.createElement('div');cursor.style='position:absolute;pointer-events:none;width:14px;height:14px;border:2px solid #ff8549;border-radius:50%;transform:translate(-50%,-50%);background:#ff854944;z-index:4';cursor.hidden=true;$('stage').append(cursor)
 function render(hands){
 let w=c.width=c.clientWidth*2,h=c.height=c.clientHeight*2
 if(!w||!h)return
 const s=stream?Math.min(w/video.videoWidth,h/video.videoHeight):Math.min(w/225,h/230),W=stream?video.videoWidth*s:0,H=stream?video.videoHeight*s:0
 if(!stream){hands=[demo];ctx.strokeStyle='#ff864228';ctx.lineWidth=1.5;ctx.setLineDash([6,7]);ctx.beginPath();ctx.arc(w/2,h/2,s*91,0,Math.PI*2);ctx.stroke();ctx.setLineDash([])}
 for(let hand of hands){
 let p=hand.map(a=>stream?[w/2+(.5-a.x)*W,h/2+(a.y-.5)*H]:[w/2+(a[0]-92)*s,h/2+(a[1]-97)*s])
 ctx.lineWidth=stream?3:2.8;ctx.strokeStyle='#ff8a45';ctx.fillStyle='#ff783314';ctx.beginPath();for(let k of [0,1,2,5,9,13,17])ctx.lineTo(...p[k]);ctx.fill()
 const line=([a,b])=>{ctx.beginPath();ctx.moveTo(...p[a]);ctx.lineTo(...p[b]);ctx.stroke()}
 ctx.strokeStyle='#ff8a455c';[[0,5],[0,9],[0,13],[2,9],[5,13],[9,17],[2,0]].forEach(line);ctx.strokeStyle='#fc8243';links.forEach(line)
 for(let [i,[x,y]] of p.entries()){ctx.beginPath();ctx.arc(x,y,i%4===0?6:4.6,0,7);ctx.fillStyle=i%4===0?'#ff9a59':'#231713';ctx.fill();ctx.stroke()}
 }}
 function status(v){tag.textContent=v;document.querySelectorAll('#gestures div').forEach(d=>d.classList.toggle('used',d.dataset.key===v))}
 const ctl=controls({page,lab,notify,action,cursor})
 function release(){ctl.clear()}
 function detect(hands){status(ctl.motion(hands,performance.now()))}
 const button=$('handSwitch')
 function tracking(v){
  $('handBar').hidden=!v
  button.ariaPressed=String(v)
  button.ariaLabel=button.title=v?'Stop hand tracking':'Start hand tracking'
 }
 button.onclick=()=>{if(stream||btn.disabled)stop();else btn.click()}
 $('handOff').onclick=stop
 function tick(t){
 if(!stream)return
 if(t-lastTime>48&&video.readyState>=2&&video.currentTime!==last){
 lastTime=t;last=video.currentTime
 try{const {landmarks}=model.detectForVideo(video,t);render(landmarks);detect(landmarks)}catch(e){stop();notify('Tracking stopped. Try reopening the camera.');return}
 }
 raf=requestAnimationFrame(tick)
 }
 function stop(){
 ctl.close();tracking(false);token++;cancelAnimationFrame(raf);release()
 if(stream)stream.getTracks().forEach(t=>t.stop());video.srcObject=null;stream=null
 btn.classList.remove('on');btn.lastElementChild.textContent='Enable camera';btn.disabled=false;status('Off');render()
 }
 btn.onclick=async()=>{
 if(stream)return stop()
 let id=++token
 if(!navigator.mediaDevices?.getUserMedia)return notify('Camera requires HTTPS or localhost.')
 tracking(true);$('handState').textContent='Starting…';btn.disabled=true;btn.lastElementChild.textContent='Starting…';status('Loading')
 try{
 const feed=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},facingMode:'user'},audio:false})
 if(token!==id){feed.getTracks().forEach(t=>t.stop());return}
 stream=feed;video.srcObject=stream;await video.play()
 if(!model){
 const {HandLandmarker,FilesetResolver}=await import('/jarvis-assets/vision_bundle.mjs')
 model=await HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(new URL('/jarvis-assets',document.baseURI).href),{baseOptions:{modelAssetPath:new URL('/jarvis-assets/hands.task',document.baseURI).href,delegate:'CPU'},runningMode:'VIDEO',numHands:2})
 }
 if(token!==id)return
 const track=stream.getVideoTracks()[0];if(!track)throw Error("No camera track");track.onended=stop;btn.disabled=false;btn.classList.add('on');btn.lastElementChild.textContent='Stop camera';raf=requestAnimationFrame(tick)
 }catch(e){if(id===token){stop();notify(e.name==='NotAllowedError'?'Camera permission denied. Use touch or a mouse.':'Camera unavailable. Check permissions and offline files.');console.warn(e.message)}}
 }
 new ResizeObserver(()=>{if(!stream)render()}).observe(c)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});window.addEventListener('pagehide',stop)
 return {stop,release,menu(){if(stream)ctl.show();else notify('Click Hands to enable hand tracking.')}}
}
