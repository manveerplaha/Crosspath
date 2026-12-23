const num=v=>typeof v==='number'||typeof v==='string'&&/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v.trim())
export function decoder(){
 let keys=null
 return raw=>{
 const s=raw.replace(/^\uFEFF/,'').trim();if(!s||s.startsWith('#'))return
 let row=Object.create(null)
 if(s.startsWith('{')){let o=JSON.parse(s);for(let [k,v] of Object.entries(o))if(num(v))row[k]=+v}
 else{
 let a=s.split(/[,;\t]/).map(v=>v.trim().replace(/^"(.*)"$/,'$1'))
 if(a.every(v=>/^[\w .%°/-]+\s*[:=]/.test(v))){for(let v of a){let [k,n]=v.split(/[:=]/);if(!num(n))throw Error();row[k.trim()]=+n}}
 else{
 if(!keys&&a.every(v=>!num(v)&&v)&&new Set(a).size===a.length&&(a.length>1||/^[a-z_]+$/i.test(a[0]))){keys=a;return}
 if(!keys&&a.every(num))keys=a.map((v,i)=>a.length===1?'value':'ch'+(i+1))
 if(!keys||a.length!==keys.length)throw Error()
 for(let [i,k] of keys.entries()){if(num(a[i]))row[k]=+a[i];else if(!/^(timestamp|date|time)$/i.test(k))throw Error()}
 }}
 const fields=Object.keys(row)
 if(!fields.length||fields.length>32||fields.some(k=>!k||k.length>60||!Number.isFinite(row[k])||Math.abs(row[k])>1e30))throw Error()
 return row
 }
}
export function analyze(vals,low,high){
 if(!vals.length)return null
 let flags=[],outside=0,spikes=0,flat=0,repeat=1
 let sum=0,min=Infinity,max=-Infinity
 for(let [i,v] of vals.entries()){
 sum+=v;min=Math.min(min,v);max=Math.max(max,v)
 let type=''
 if(v<low||v>high){outside++;type=v<low?'Below minimum':'Above maximum'}
 if(i>=12){
 let ref=vals.slice(i-12,i).sort((a,b)=>a-b),med=(ref[5]+ref[6])/2
 let mad=ref.map(n=>Math.abs(n-med)).sort((a,b)=>a-b)
 if(Math.abs(v-med)>Math.max(6*1.4826*(mad[5]+mad[6])/2,Math.abs(med)*.05,1e-9)){
 spikes++;type+=(type?' · ':'')+'Abrupt change'
 }}
 repeat=i&&v===vals[i-1]?repeat+1:1
 if(repeat===20){flat++;type+=(type?' · ':'')+'20 identical readings'}
 if(type)flags.push({i,v,type})
 }
 return {mean:sum/vals.length,min,max,n:vals.length,last:vals.at(-1),outside,spikes,flat,flags}
}
