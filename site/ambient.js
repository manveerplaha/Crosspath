/* Crosspath continuous soundtrack. One player per top-level visit. */
(()=>{if(window.cpAmbient)return;try{if(parent!==window&&parent.cpAmbient){window.cpAmbient=parent.cpAmbient;return}}catch{};
const audio=new Audio('music/copper-signal.mp3');audio.loop=true;audio.preload='none';let wanted=false,study=false,level=.24,ducks=new Set(),subscribers=new Set();try{let v=localStorage.getItem('cp-ambient-level');if(v!==null)level=Math.max(0,Math.min(1,+v||0))}catch{}
function notify(){for(const f of subscribers){try{f()}catch{}}}
function adjust(){audio.volume=level*(ducks.size?.12:study?.47:1);notify()}
function play(){wanted=true;adjust();if(!document.hidden)audio.play().catch(()=>notify());notify()}
function pause(){wanted=false;audio.pause();notify()}
const api={audio,play,pause,toggle(){wanted&&!audio.paused?pause():play()},restart(){audio.currentTime=0;play()},study(v){study=!!v;adjust()},duck(key,on){if(on)ducks.add(key);else ducks.delete(key);adjust()},clear(){ducks.clear();adjust()},get wanted(){return wanted},get playing(){return wanted&&!audio.paused},get level(){return level},setLevel(v){level=Math.max(0,Math.min(1,+v||0));try{localStorage.setItem('cp-ambient-level',String(level))}catch{}adjust()},subscribe(f){subscribers.add(f);f();return()=>subscribers.delete(f)}};
window.cpAmbient=api;for(const ev of ['playing','pause','error'])audio.addEventListener(ev,notify);document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.pause();else if(wanted)play()});adjust();})();
