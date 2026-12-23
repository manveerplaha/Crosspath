// Keep the two-part prompt local. Only completed utterances reach the app.
export function gate(){
 let until=0,continuous=false
 const prefix=/^(?:(?:hey|hi|okay|ok) (?:jarvis|jervis|jar vis|jar vase|service|travis)|jarvis|jervis)\b[,. ]*/i
 return {
  get continuous(){return continuous},
  toggle(){until=0;return continuous=!continuous},
  awake(now){return continuous||now<until},
  prefix(t){return prefix.test(t)},
  result(text,now,echo){
   let t=text.trim().toLowerCase()
   if(!t)return
   if(t==='stop listening'||t==='turn off the microphone')return {stop:true}
   let called=prefix.test(t)
   if(!called&&(echo||(!continuous&&now>=until)))return
   t=t.replace(prefix,'').trim()
   if(!t){until=now+12000;return {ready:true}}
   until=0
   if(/^(?:go to sleep|stand by|standby|never mind|cancel)$/.test(t)){continuous=false;return {idle:true}}
   if(t==='stop listening')return {stop:true}
   return {command:t}
  }
 }
}
export function natural(t){
 t=t.toLowerCase().trim().replace(/[?.!]+$/,'').replace(/^(?:(?:hey |hi )?(?:jarvis|jervis)[, ]+|please |(?:would|can|could) you (?:please )?)+/,'').replace(/ please$/,'')
 t=t.replace(/^(?:take me to|switch to|go to|bring up|pull up|launch|open|show me|show) (?:my |the )?/,'')
 return ({
 'laboratory':'lab','spatial lab':'lab','three d lab':'lab','3d lab':'lab','experiments':'bench','experiment bench':'bench','sensor data':'bench','sensors':'bench','workbench':'bench','writing board':'board','whiteboard':'board','white board':'board','sketchpad':'draw','sketch pad':'draw','sketch':'draw','notebook':'notes','to do list':'tasks','dashboard':'chat','home':'chat','assistant':'chat','sphere':'orb','orbital field':'orb','the globe':'orb','torus knot':'knot','wave surface':'wave','the next model':'next model','make it bigger':'zoom in','make it smaller':'zoom out','spin it':'resume rotation','stop spinning':'pause rotation','stop rotating':'pause rotation','freeze it':'pause rotation','reset the view':'reset view','reset the model':'reset view','next slide':'next step','previous slide':'previous step','keep going':'resume','go back one step':'previous step','say that again':'repeat','explain that':'why this step','what else can we do':'another method','another way':'another method','read my sensors':'check sensors','check my sensors':'check sensors','give me a briefing':'brief me','give me an update':'brief me','what is on my list':'show tasks','my tasks':'show tasks','take a note':'notes','turn off hand tracking':'stop tracking','stop hand tracking':'stop tracking'
 })[t]||t
}
