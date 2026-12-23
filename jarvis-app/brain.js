const url='https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf',size=491400032
let engine,abort,ready=false,busy=false,installed=false,progress=''
let memory=null
async function saved(){
 if(memory)return memory
 let dir=await navigator.storage.getDirectory()
 let f=await (await dir.getFileHandle('jarvis-qwen-v1.gguf')).getFile()
 return f.size===size?f:null
}
async function check(){try{installed=!!(await saved())}catch{}return installed}
async function install(file,update){
 if(busy)return
 busy=true;abort=new AbortController()
 try{
 let blob=file
 if(!file){
 let res=await fetch(url,{signal:abort.signal,credentials:'omit',referrerPolicy:'no-referrer'})
 if(!res.ok)throw Error('Download failed')
 let r=res.body.getReader(),parts=[],n=0
 while(true){let {value,done}=await r.read();if(done)break;n+=value.length;if(n>size)throw Error('Unexpected size');parts.push(value);update(progress='Downloading · '+Math.floor(n/size*100)+'%')}
 blob=new Blob(parts);parts=[]
 }
 if(blob.size!==size)throw Error('Wrong model size. Check the selected file.')
 update(progress='Checking the model…')
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('')
 abort.signal.throwIfAborted();if(hash!=='74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db')throw Error('Model verification failed.')
 try{
 const dir=await navigator.storage.getDirectory(),f=await dir.getFileHandle('jarvis-qwen-v1.gguf',{create:true}),out=await f.createWritable()
 await out.write(blob);await out.close();memory=null
 }catch{memory=blob;installed=true;update(progress='Storage unavailable. Model ready for this tab only.');return}
 installed=true;update(progress='Verified and saved on this device.')
 }finally{busy=false;abort=null;progress=''}
}
async function reply(history,onText,profile=""){
 if(busy)throw Error('Wait for the current operation to finish.')
 busy=true;abort=new AbortController()
 try{
 if(!ready){
 onText('Loading Qwen on this device…')
 const {Wllama}=await import('/jarvis-assets/llm.js')
 let cached=await saved().catch(()=>null)
 if(!cached){installed=false;throw Error('Install Qwen in settings first.')}
 engine=new Wllama({'single-thread/wllama.wasm':new URL('/jarvis-assets/wllama.wasm',document.baseURI).href})
 await engine.loadModel([cached],{n_ctx:2048,n_threads:1,n_batch:128})
 ready=true
 }
 if(abort.signal.aborted)return
 const clean=s=>s.replace(/<\|/g,'< |')
 let messages=history.slice(-6)
 let format=()=>'<|im_start|>system\nYou are Jarvis, an offline engineering assistant. The human user is Manveer Singh Plaha. User profile: '+clean(profile.slice(0,1050))+' . You cannot see the camera, control the device or browse the internet. Answer in English.<|im_end|>\n'+messages.map(m=>'<|im_start|>'+m.role+'\n'+clean(m.text)+'<|im_end|>\n').join('')+'<|im_start|>assistant\n'
 while((await engine.tokenize(format())).length>1660){if(messages.length<3)throw Error('Shorten the question or the attached note.');messages=messages.slice(2)}
 await engine.createCompletion(format(),{nPredict:320,stopTokens:[151645,151643],sampling:{temp:.35,top_p:.9},abortSignal:abort.signal,onNewToken:(t,b,s)=>onText(s)})
 }finally{busy=false;abort=null}
}
async function remove(){if(busy)return;if(engine)await engine.exit();ready=installed=false;engine=null;memory=null;try{await (await navigator.storage.getDirectory()).removeEntry('jarvis-qwen-v1.gguf')}catch(e){if(e.name!=='NotFoundError')throw e}}
export const brain={url,check,reply,install,remove,stop:()=>abort?.abort(),get temporary(){return !!memory},get busy(){return busy},get installed(){return installed},get progress(){return progress}}
