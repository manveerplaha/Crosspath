export async function local(path,body={},signal){
 if(location.origin!=='http://127.0.0.1:8086')throw Error('Run preview.py on your Mac.')
 let r=await fetch('/local/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Jarvis':'local'},body:JSON.stringify(body),signal})
 if(!r.ok)throw Error('Start Ollama and install qwen3-vl:8b. Check the Local menu.')
 return r
}
export async function streamChat(turns,signal,onText,profile){
 let messages=[],left=24500
 for(let t of turns.slice(-14).reverse()){
  const content=t.text
  if(content.length>left)break
  messages.unshift({role:t.role,content});left-=content.length
 }
 if(messages[0]?.role==='assistant')messages.shift()
 let res=await local('chat',{messages,profile},signal),reader=res.body.pipeThrough(new TextDecoderStream()).getReader(),part='',text=''
 while(true){
 let {value,done}=await reader.read();part+=value||''
 let lines=part.split('\n');part=lines.pop()
 if(done&&part)lines.push(part)
 for(let line of lines){if(!line.trim())continue
 let data=JSON.parse(line);if(data.error)throw Error('Local generation failed.')
 text+=data.message?.content||'';onText(text)
 if(data.done){if(data.done_reason==='length')onText(text+'\n[Length limit reached]');return}
 }
 if(done)throw Error('Local model disconnected.')
 }
}
