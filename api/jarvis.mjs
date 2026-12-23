import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
const types={js:'text/javascript',css:'text/css',svg:'image/svg+xml',html:'text/html',webmanifest:'application/manifest+json',obj:'text/plain'}
const policy={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'"}
const send=(body,status=200,headers={})=>new Response(body,{status,headers:{...policy,...headers}})
const cookie='__Host-jarvis'
const attrs='; Path=/; Secure; HttpOnly; SameSite=Strict'
function gate(message='',status=200){
return send(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Jarvis · Private workstation</title>
<style>*{box-sizing:border-box}body{margin:0;background:#0d0d0f;color:#f8eee3;font:16px system-ui;min-height:100svh;display:grid;place-items:center;background-image:radial-gradient(#ffffff0d 1px,transparent 1px),radial-gradient(ellipse at 50% 25%,#281710,transparent 58%);background-size:19px 19px,cover}main{width:min(360px,88vw);text-align:center}small,a{color:#ff9159;font:12px monospace;letter-spacing:.13em;text-decoration:none}h1{font-size:36px;margin:15px 0 30px;letter-spacing:-.05em}svg{width:100px;display:block;margin:0 auto 27px}input,button{display:block;width:100%;border-radius:12px;color:inherit}input{background:#171617;border:1px solid #584034;text-align:center;font:30px monospace;letter-spacing:.5em;padding:17px 0 17px .5em;outline-color:coral}button{font:600 16px system-ui;cursor:pointer;background:#ff8748;border:0;padding:16px;color:#190f0a;margin-top:14px}p{color:#cebbb3;font-size:14px;min-height:24px}a{letter-spacing:0;color:#bbb}</style>
<main><svg viewBox="0 0 100 100" fill="none" stroke="#ff8748"><circle cx="50" cy="50" r="47" stroke-dasharray="1 4"/><circle cx="50" cy="50" r="40" stroke-dasharray="69 15"/><path fill="#ff8748" stroke="none" d="M27 64l16-28h8L35 64zm12 0 16-28 5 8-12 20zm13 0 10-17 10 17z"/></svg><small>JARVIS / PRIVATE ACCESS</small><h1>Enter access code</h1>
<form method="post" action="/jarvis"><input type="password" aria-label="Six-digit code" autocomplete="off" inputmode="numeric" pattern="[0-9]{6}" name="pin" maxlength="6" required autofocus placeholder="••••••"><button>Unlock workstation →</button></form><p role="status">${message||'Use your six-digit code.'}</p><a href="/">← Portfolio</a></main></html>`,status,{'Content-Type':'text/html; charset=utf-8'})
}
function config(){
 const pin=process.env.JARVIS_PIN?.trim()
 const pair=['LEAD_KV_REST_API','UPSTASH_REDIS_REST','KV_REST_API'].map(k=>[process.env[k+'_URL'],process.env[k+'_TOKEN']]).find(([a,b])=>a&&b)
 if(!pair||!/^\d{6}$/.test(pin||''))return
 const [url,key]=pair
 return {pin,mac:v=>createHmac('sha256',key).update('jarvis:1:'+pin+':'+v).digest('hex'),async limit(id,max){
 const k='jarvis:attempts:'+id+':'+Math.floor(Date.now()/600000)
 const r=await fetch(url.replace(/\/$/,'')+'/multi-exec',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify([['INCR',k],['EXPIRE',k,660]]),signal:AbortSignal.timeout(4500)})
 if(!r.ok)throw Error()
 const data=await r.json()
 if(!Number.isInteger(data[0]?.result)||data[1]?.result!==1)throw Error()
 return data[0].result<=max
 }}
}
const same=(a,b)=>a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
async function handle(req){
 const u=new URL(req.url),asset=u.searchParams.get('asset')||'index.html',page=asset==='index.html'
 const c=config()
 if(req.method==='POST'&&page){
  if(req.headers.get('origin')!==u.origin||!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))return send('Forbidden',403)
  if(Number(req.headers.get('content-length'))>128)return send('Invalid request',400)
  const params=new URLSearchParams(await req.text())
  const redirect=(value,ttl)=>send(null,303,{Location:'/jarvis','Set-Cookie':cookie+'='+value+attrs+'; Max-Age='+ttl})
  if(params.has('lock'))return redirect('',0)
  if(!c)return gate('Access is not configured yet.',503)
  const pin=params.get('pin')||''
  if(!/^\d{6}$/.test(pin))return gate('Enter all six digits.',400)
  const ip=req.headers.get('x-vercel-forwarded-for')||req.headers.get('x-real-ip')||'shared'
  try{
   if(!await c.limit(c.mac(ip),8)||!await c.limit('all',80))return gate('Too many attempts. Try again in ten minutes.',429)
  }catch{return gate('Sign-in is temporarily unavailable.',503)}
  if(!same(c.pin,pin))return gate('Incorrect code. Try again.',401)
  const payload=(Date.now()+3600000)+'.'+randomBytes(16).toString('hex')
  return redirect(payload+'.'+c.mac(payload),3600)
 }
 if(!['GET','HEAD'].includes(req.method))return send('Method not allowed',405)
 const token=(req.headers.get('cookie')||'').split(/;\s*/).find(v=>v.startsWith(cookie+'='))?.slice(cookie.length+1)||''
 const parts=token.match(/^(\d{13}\.([a-f0-9]{32}))\.([a-f0-9]{64})$/)
 if(!c||!parts||Number(parts[1].split('.')[0])<=Date.now()||!same(c.mac(parts[1]),parts[3]))return page?gate():send('Locked',401)
 if(!/^[a-z0-9-]+\.(js|css|svg|html|obj|webmanifest)$/i.test(asset))return send('Missing',404)
 try{
  const data=await readFile(join(process.cwd(),'jarvis-app',asset))
  return send(req.method==='HEAD'?null:data,200,{'Content-Type':types[asset.split('.').pop()]+'; charset=utf-8'})
 }catch{return send('Missing',404)}
}
export default {fetch:handle}
