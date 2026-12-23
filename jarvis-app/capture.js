const $=id=>document.getElementById(id)
export function lens({attach,notify,prepare}){
 const dlg=$('lens'),v=$('feed'),pic=$('still')
 let stream,seq=0
 function stop(){seq++;stream?.getTracks().forEach(t=>t.stop());stream=null;v.srcObject=null;v.hidden=true}
 function reset(){stop();pic.hidden=true;pic.removeAttribute('src');$('use').hidden=true;$('take').textContent='Start camera'}
 function snapshot(src,w,h){
 if(!w||!h)return
 const a=document.createElement('canvas'),s=Math.min(1500/Math.max(w,h),1)
 a.width=w*s;a.height=h*s
 a.getContext('2d').drawImage(src,0,0,a.width,a.height)
 stop();pic.src=a.toDataURL('image/jpeg',.86);pic.hidden=false;$('take').textContent='Retake';$('use').hidden=false
 }
 $('look').onclick=()=>{prepare();reset();dlg.showModal()}
 $('take').onclick=async()=>{
 if(stream){snapshot(v,v.videoWidth,v.videoHeight);return}
 reset();const id=seq
 try{
 let feed=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:1600},height:{ideal:1200},facingMode:{ideal:'environment'}}})
 if(seq!==id){feed.getTracks().forEach(t=>t.stop());return}
 stream=feed;v.hidden=false;v.srcObject=feed;await v.play();$('take').textContent='Capture'
 }catch{reset();$('lensNote').textContent='Camera unavailable. Check browser permissions or choose an image.'}
 }
 $('uploadPhoto').onclick=()=>$('photo').click()
 $('photo').onchange=async e=>{
 let f=e.target.files[0];if(!f)return;e.target.value=''
 if(f.size>18000000){$('lensNote').textContent='Choose an image under 18 MB.';return}
 try{const img=await createImageBitmap(f);snapshot(img,img.width,img.height);img.close()}catch{$('lensNote').textContent='Try a JPEG or PNG.'}
 }
 $('use').onclick=()=>{let data=pic.src.split(',')[1];dlg.close();if(data)attach(data)}
 $('reviewSketch').onclick=()=>{let c=$('paper');if(!c.width)return;prepare();dlg.showModal();snapshot(c,c.width,c.height)}
 $('closeLens').onclick=()=>dlg.close();dlg.onclose=reset
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&dlg.open)dlg.close()})
}
