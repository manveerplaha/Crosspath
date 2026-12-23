export function plot(host,plan){
 const {kind,flow}=plan
 host.replaceChildren()
 if(!['log','projectile','rlc'].includes(kind)){
 const items=flow?.length?flow:plan.steps.map(s=>s.ink)
 let title=document.createElement('small');title.textContent=flow?.length?'PROCESS':'OUTLINE';host.append(title)
 for(let item of items){let row=document.createElement('div');row.className='flow';row.textContent=item;host.append(row)}
 return
 }
 const log=kind==='log',flight=kind==='projectile'
 const controls=log?[['Inspect x',.15,4,2,.05]]:flight?[['Angle °',5,85,40,1],['Speed m/s',5,40,20,1]]:[['Resistance Ω',4,60,12,1],['Capacitance µF',5,60,10,1]]
 host.innerHTML='<small>'+ (log?'DERIVATIVE CHECK':flight?'TRAJECTORY':'RESONANCE')+'</small><svg viewBox="0 0 300 175" role="img" aria-label="Calculated graph"></svg><div class="result"></div>'+controls.map(([name,min,max,v,step])=>`<label>${name} <output></output><input type="range" min="${min}" max="${max}" value="${v}" step="${step}"></label>`).join('')
 const inputs=[...host.querySelectorAll('input')]
 function redraw(){
 let [a,b]=inputs.map(input=>{input.previousElementSibling.textContent=input.value;return +input.value})
 let angle=a*Math.PI/180,g=9.81,range=b*b*Math.sin(2*angle)/g,f0=1/(2*Math.PI*Math.sqrt(.1*b/1e6))
 let xmax=log?4:flight?Math.max(4,b*b/g):300,ymin=log?-1.35:0,ymax=log?2:flight?xmax*.55:3.2
 let fn=log?x=>x*Math.log(x)-x:flight?x=>x*Math.tan(angle)-g*x*x/(2*(b*Math.cos(angle))**2):x=>12/Math.hypot(a,.2*Math.PI*x-1e6/(2*Math.PI*x*b))
 let x0=log?a:flight?range/2:f0
 const X=x=>32+x*253/xmax,Y=y=>149-131*(y-ymin)/(ymax-ymin)
 let d='',grid=''
 for(let i=0;i<=260;i++){let x=.001+(flight?range:xmax)*i/260;d+=(i?'L':'M')+X(x)+' '+Y(fn(x))}
 for(let i=0;i<=4;i++){let x=xmax*i/4;grid+='<path d="M'+X(x)+' 15V149 M32 '+(18+i*32.75)+'H285" stroke="#ffffff16"/><text x="'+X(x)+'" y="165" text-anchor="middle">'+(+x.toFixed(1))+'</text>'}
 let line=''
 if(log){let tangent=x=>fn(a)+Math.log(a)*(x-a);line='<path stroke="#8cd7b0" stroke-width="1.6" d="M'+X(Math.max(0,a-.9))+' '+Y(tangent(Math.max(0,a-.9)))+'L'+X(Math.min(4,a+.9))+' '+Y(tangent(Math.min(4,a+.9)))+'"/>'}
 host.querySelector('svg').innerHTML=`<g fill="#a9a7a6" font-family="Mono" font-size="10">${grid}<text x="0" y="21">${+ymax.toFixed(1)}</text><text x="0" y="149">${ymin}</text><text x="34" y="11">${log?'F(x) = x ln x − x':flight?'Height (m) / distance (m)':'Current (A) / frequency (Hz)'}</text></g><path d="M32 ${Y(0)}H285" stroke="#ffffff45"/><path d="${d}" stroke="#ff8846" stroke-width="2.4" fill="none"/>${line}<circle cx="${X(x0)}" cy="${Y(fn(x0))}" r="3.4" fill="white"/>`
 host.querySelector('.result').textContent=log?'Tangent slope = ln('+a+') = '+Math.log(a).toFixed(3):flight?'Range '+range.toFixed(2)+' m · peak '+fn(x0).toFixed(2)+' m':'Peak '+(12/a).toFixed(2)+' A at '+f0.toFixed(1)+' Hz · 100 mH, 12 V'
 }
 inputs.forEach(i=>i.oninput=redraw);redraw()
}
