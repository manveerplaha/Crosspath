import {decoder,analyze} from './signals.js'
const $=id=>document.getElementById(id),fmt=n=>Number.isFinite(n)?String(+n.toPrecision(5)):'—'
function download(name,text){
 const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'})),a=document.createElement('a')
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
export function bench({open,notify,save,get,ask}){
 $('bench').innerHTML=`<div class="line source"><button id="demo">Run demo</button><button id="csv">Load CSV</button><input hidden id="csvFile" type="file" accept=".txt,.log,.csv,.ndjson,.jsonl"><select id="baud" aria-label="Baud rate"><option>115200</option><option>9600</option><option>57600</option><option>230400</option></select><button id="usb" class="hot">Connect USB</button></div>
 <div class="line"><input id="project" aria-label="Experiment name" placeholder="Name this experiment" maxlength="72"><small id="source">No input</small></div>
 <div class="limits"><label>Channel<select id="channel"></select></label><label>Min<input id="low" type="number" step="any" placeholder="None"></label><label>Max<input id="high" type="number" step="any" placeholder="None"></label></div>
 <div id="metrics"></div><canvas id="trace" aria-label="Readings plotted against sample number"></canvas><div id="verdict"></div><div id="flags"></div>
 <div class="line actions"><button id="saveRun">Save run</button><button id="dataOut">Export CSV</button><button id="report">Report ↓</button><button id="question" class="hot">Ask Jarvis ↗</button></div>
 <div class="line"><select id="prior" aria-label="Saved experiments"></select><button id="restore">Load</button><button id="forget">Delete</button></div>
 <p id="compare"></p><small>Checks use your limits, large changes versus the last 12 values and sequences of 20 identical readings. Flags suggest what to inspect. They do not establish a cause.</small>`
 let rows=[],fields=[],bad=0,source='No input',port,reader,ending=false,parse=decoder(),stats=null,values=[],last=0,serial=false,runId=0
 let links="",runs=get('experiments',[])
 const channel=$('channel'),project=$('project'),prior=$('prior')
 function options(){prior.replaceChildren(...runs.map((r,i)=>new Option(r.name+' / '+r.key+' · '+r.when,i)));if(!runs.length)prior.add(new Option('No saved runs',''))}
 options()
 function clear(label){stats=null;rows=[];values=[];fields=[];bad=0;parse=decoder();channel.replaceChildren();source=label;last=0;$('low').value=$('high').value='';project.value='';render()}
 function read(line){
 try{let row=parse(line);if(!row)return
 const keys=Object.keys(row)
 if(fields.length>0&&(keys.length!==fields.length||keys.some(k=>!fields.includes(k))))throw Error()
 if(!fields.length){fields=keys;for(let k of fields)channel.add(new Option(k,k));channel.value=fields.find(k=>! /^(time|timestamp|t|ms|id|sample|time_ms)$/i.test(k))||fields[0]}
 if(rows.length<20000){rows.push(row);last=Date.now()}
 }catch{bad++}
 }
 function draw(){
 const c=$('trace'),w=c.clientWidth,h=c.clientHeight;if(!w)return
 c.width=w*2;c.height=h*2;const ctx=c.getContext('2d');ctx.scale(2,2);ctx.font='11px Mono';ctx.fillStyle='#aaa'
 if(!stats){ctx.fillText('Awaiting readings',15,h/2);return}
 let {min,max}=stats,span=max-min||Math.max(1,Math.abs(max)*.05),bottom=min-.14*span,top=max+.14*span
 let x=i=>60+(w-75)*i/Math.max(1,values.length-1),y=v=>12+(h-40)*(top-v)/(top-bottom)
 for(let i=0;i<4;i++){
 let val=min+(max-min)*i/3;if(max===min&&i)break
 ctx.fillText(fmt(val),5,y(val)+4);ctx.strokeStyle='#303033';ctx.beginPath();ctx.moveTo(56,y(val));ctx.lineTo(w-9,y(val));ctx.stroke()
 }
 ctx.fillText('1',56,h-7);ctx.fillText('Sample '+values.length,w-100,h-7)
 ctx.lineWidth=1.6;ctx.strokeStyle='#ff8b49';ctx.beginPath();values.forEach((v,i)=>ctx.lineTo(x(i),y(v)));ctx.stroke()
 ctx.fillStyle='#ff5362';for(let f of stats.flags){ctx.beginPath();ctx.arc(x(f.i),y(f.v),3.5,0,7);ctx.fill()}
 ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x(values.length-1),y(stats.last),3,0,7);ctx.fill()
 }
 function related(){
 if(!stats?.spikes||fields.length<2)return ''
 let ids=new Set(stats.flags.filter(f=>f.type.includes('Abrupt')).map(f=>f.i))
 let hits=[]
 for(let key of fields.filter(k=>k!==channel.value&&!/^(time|timestamp|sample|date|ms|time_ms|id)$/i.test(k)).slice(0,7)){
  let other=analyze(rows.map(r=>r[key]),-Infinity,Infinity)
  for(let f of other.flags)if(ids.has(f.i)&&f.type.includes('Abrupt'))hits.push('Sample '+(f.i+1)+' · '+channel.value+' = '+fmt(values[f.i])+', '+key+' = '+fmt(f.v))
 }
 return hits.length?'Changes at the same sample (cause unknown)\n'+hits.slice(-4).join('\n'):''
 }
 function render(){
 const low=$('low').value,high=$('high').value
 const invalid=low!==''&&high!==''&&+low>+high||$('low').validity.badInput||$('high').validity.badInput
 values=rows.map(r=>r[channel.value]);stats=invalid?null:analyze(values,low===''?-Infinity:+low,high===''?Infinity:+high)
 $('source').textContent=source+' · '+rows.length+' samples'+(bad?' · '+bad+' skipped':'')+(serial&&last&&Date.now()-last>3500?' · No data for 3.5 s':'')
 $('metrics').innerHTML=['Last','Mean','Min','Max'].map((v,i)=>'<div><small>'+v+'</small><strong>'+fmt(stats?.[['last','mean','min','max'][i]])+'</strong></div>').join('')
 $('verdict').textContent=invalid?'Minimum must be at or below maximum.':!stats?'Send numeric CSV with a header, JSON lines or one number per line.':stats.flags.length?stats.flags.length+' flagged '+(stats.flags.length===1?'sample':'samples')+' · '+stats.outside+' outside limits · '+stats.spikes+' abrupt changes · '+stats.flat+' flat stretches':'No flags in this channel'+(low===''&&high===''?' · No limits set':'')
 $('flags').replaceChildren()
 links=serial?'':related()
 $('signalNote').textContent=links||'Open a test or load readings to look for changes across channels.'

 for(let f of stats?.flags.slice(-6).reverse()||[]){let el=document.createElement('div');el.textContent='#'+(f.i+1)+'   '+f.type+'  /  '+fmt(f.v);$('flags').append(el)}
 let r=runs[prior.value]
 $('compare').textContent=!r||!stats?'':r.key!==channel.value?'Select a saved run with the same channel to compare.':'Mean difference from saved run: '+fmt(stats.mean-r.mean)+' · Confirm matching units.'
 $('mini').textContent=stats?source+' · '+channel.value+'\n'+stats.n+' samples · '+stats.flags.length+' flagged':invalid?'Check limits':'No active measurements'
 draw()
 }
 function brief(){
 if(!stats)return 'No readings available. Open Bench to load a CSV or connect a device.'
 return [project.value||'Untitled test',source,channel.value,stats.n+' readings, '+bad+' malformed rows skipped.','Minimum '+fmt(stats.min)+', maximum '+fmt(stats.max)+', mean '+fmt(stats.mean)+', latest '+fmt(stats.last)+'.','Limits '+($('low').value||'unset')+' to '+($('high').value||'unset')+'.',$('verdict').textContent,$('compare').textContent,links,...stats.flags.slice(-6).map(f=>'Sample '+(f.i+1)+' '+f.type+' '+fmt(f.v))].filter(Boolean).join('\n')
 }
 function gate(){render();if(!stats){notify('Load readings and check limits first.');return false}return true}
 function demo(){
 if(serial)return notify('Disconnect USB first.')
 clear('Simulated data');project.value='Plant Doctor · inference latency';$('low').value=900;$('high').value=1300
 read('sample,latency_ms,supply_v')
 for(let i=1;i<=120;i++)read([i,[38,84].includes(i)?(i===38?1540:1710):Math.round(1166+22*Math.sin(i*.4)+15*Math.cos(i*.95)),i===84?3.02:(3.3+.01*Math.cos(i)).toFixed(3)].join(','))
 render()
 }
 $('demo').onclick=demo
 $('csv').onclick=()=>$('csvFile').click()
 $('csvFile').onchange=async e=>{let f=e.target.files[0];if(!f)return;e.target.value=''
 if(f.size>4e6)return notify('File limit is 4 MB.')
 const lines=(await f.text()).trim().split(/\r?\n/);if(lines.length>20001||(lines.length===20001&&/^[-+.0-9{]/.test(lines[0])))return notify('Limit is 20,000 samples.')
 if(serial)return
 clear('File · '+f.name);project.value=f.name.slice(0,72);lines.forEach(read);render()}
 function toggle(lock){for(let k of ['demo','csv','restore','baud'])$(k).disabled=lock;$('usb').textContent=lock?'Disconnect':'Connect USB'}
 $('usb').onclick=async()=>{
 if(serial){ending=true;await reader?.cancel().catch(()=>{});return}
 if(!navigator.serial)return notify('Use desktop Chrome or Edge for USB serial, or import CSV.')
 let session=++runId
 try{
 $('usb').disabled=true
 port=await navigator.serial.requestPort()
 await port.open({baudRate:+$('baud').value});serial=true;ending=false;toggle(true)
 clear('USB live');$('usb').disabled=false
 reader=port.readable.getReader()
 const decode=new TextDecoder();let buf=''
 while(!ending&&session===runId){
 let {value,done}=await reader.read();if(done)break
 buf+=decode.decode(value,{stream:true});let lines=buf.split('\n');buf=lines.pop();if(buf.length>8192){bad++;buf=''}
 for(let line of lines){read(line);if(rows.length===20000){ending=true;notify('20,000 samples captured. Save or export your run.');break}}
 }
 }catch(e){if(e.name!=='NotFoundError')notify('Serial unavailable or disconnected. Close other serial monitors and check permissions.')}
 finally{if(serial){source='USB capture';serial=false;reader?.releaseLock();reader=null;await port?.close().catch(()=>{});port=null}toggle(false);$('usb').disabled=false;render()}
 }
 setInterval(()=>{if(serial)render()},350)
 for(let k of ['low','high','prior','channel'])$(k).oninput=()=>{if(k==='channel')$('low').value=$('high').value='';render()}
 $('saveRun').onclick=()=>{
 if(!gate())return
 let r={name:project.value||'Test',when:new Date().toLocaleString(),key:channel.value,mean:stats.mean,rows:rows.slice(),source:source==='USB live'?'USB capture':source,low:$('low').value,high:$('high').value}
 let next=[r,...runs]
 if(JSON.stringify(next).length>1600000)return notify('Local archive full. Export CSV and delete an old run.')
 if(save('experiments',next)){runs=next;options();render();notify('Saved a snapshot of all channels.')}
 }
 $('forget').onclick=()=>{if(runs.length&&confirm('Delete this saved run?')){runs.splice(+prior.value,1);save('experiments',runs);options();render()}}
 $('restore').onclick=()=>{let r=runs[prior.value];if(!r||serial)return;clear(r.source.replace('USB live','USB capture'));project.value=r.name;rows=r.rows.slice();fields=Object.keys(rows[0]);fields.forEach(k=>channel.add(new Option(k,k)));channel.value=r.key;$('low').value=r.low;$('high').value=r.high;render()}
 $('dataOut').onclick=()=>{if(gate())download('readings.csv',[fields.map(x=>x.replace(/[^A-Za-z0-9_.% ]/g,'_')).join(','),...rows.map(r=>fields.map(k=>r[k]).join(','))].join('\n'))}
 $('report').onclick=()=>{if(gate())download('experiment.txt',new Date().toLocaleString()+'\n'+brief()+'\n\nFlagged samples\n'+stats.flags.map(f=>[f.i+1,f.type,f.v].join(' · ')).join('\n'))}
 $('question').onclick=()=>{if(gate()){$('share').checked=true;ask('What stands out in this experiment? Suggest one follow-up test.')}}
 new ResizeObserver(draw).observe($('trace'));render()
 return {brief,demo,render,has:()=>!!stats,summary:()=>stats?brief()+'\nLast 12 values: '+values.slice(-12).map(fmt).join(', '):''}
}
