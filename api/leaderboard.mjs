import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const BOARD = 'crosspath:classic:leaderboard:v1';
const NAMES_A = ['Copper','Amber','Turbo','Neon','Solar','Orbit','Pixel','Crimson','Silver','Cosmic','Lunar','Retro'];
const NAMES_B = ['Falcon','Rover','Comet','Circuit','Fox','Nova','Bolt','Pilot','Hawk','Drift','Rocket','Viper'];
const ID = /^[0-9a-f]{64}$/;
const SESSION_AGE = 2 * 60 * 60 * 1000;
const TRACK_ROWS = 101;
function nickname(id) {
  return NAMES_A[parseInt(id.slice(0,2),16)%NAMES_A.length] +
    NAMES_B[parseInt(id.slice(2,4),16)%NAMES_B.length] + '-' + id.slice(4,10).toUpperCase();
}
const digest = privateKey => createHash('sha256').update(privateKey).digest('hex');
const json = (body, status=200) => Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
function config() {
  const [url, token] = [
    [process.env.LEAD_KV_REST_API_URL, process.env.LEAD_KV_REST_API_TOKEN],
    [process.env.UPSTASH_REDIS_REST_URL, process.env.UPSTASH_REDIS_REST_TOKEN],
    [process.env.KV_REST_API_URL, process.env.KV_REST_API_TOKEN]
  ].find(([url, token]) => url && token) || [];
  const secret = process.env.CROSSPATH_LEADERBOARD_SECRET;
  return url && token && secret && secret.length>=32 ? {url, token, secret} : null;
}
async function redis(c, ...command) {
  const r = await fetch(c.url.replace(/\/$/,''), {method:'POST',headers:{Authorization:'Bearer '+c.token,'Content-Type':'application/json'},body:JSON.stringify(command),signal:AbortSignal.timeout(5000)});
  if(!r.ok) throw Error('database request');
  const data=await r.json();
  if(data.error || !Object.hasOwn(data,'result'))throw Error('database response');
  return data.result;
}
const mac=(c,data)=>createHmac('sha256',c.secret).update(data).digest('hex');
function issue(c,id) {
  const data = [id,Date.now(),randomBytes(16).toString('hex')].join('.');
  return data+'.'+mac(c,data);
}
function verify(c,id,ticket) {
  if(typeof ticket!=='string'||ticket.length>220)return null;
  const parts=ticket.split('.');
  if(parts.length!==4||parts[0]!==id||!/^\d{13}$/.test(parts[1])||!/^[0-9a-f]{32}$/.test(parts[2])||!ID.test(parts[3]))return null;
  const data=parts.slice(0,3).join('.');
  if(!timingSafeEqual(Buffer.from(parts[3],'hex'),Buffer.from(mac(c,data),'hex')))return null;
  const elapsed=Date.now()-Number(parts[1]);
  return elapsed>=0&&elapsed<=SESSION_AGE?{elapsed,nonce:parts[2]}:null;
}
// Consume one ticket and only replace a player's previous record with a higher score.
const SUBMIT = `
local used = redis.call('SET', KEYS[2], '1', 'NX', 'EX', ARGV[3])
if not used then return 0 end
redis.call('ZADD', KEYS[1], 'GT', ARGV[1], ARGV[2])
return tonumber(redis.call('ZSCORE', KEYS[1], ARGV[2]))
`;
async function board(c, mine) {
  const [flat,total,own]=await Promise.all([
    redis(c,'ZREVRANGE',BOARD,0,49,'WITHSCORES'),
    redis(c,'ZCARD',BOARD),
    mine?redis(c,'ZSCORE',BOARD,mine):null
  ]);
  const rows=[];let rank=0,last=null;
  for(let i=0;i<flat.length;i+=2){
    const id=flat[i],score=Number(flat[i+1]);
    if(!ID.test(id)||!Number.isSafeInteger(score))continue;
    if(score!==last)rank=i/2+1;
    rows.push({id,nickname:nickname(id),score,rank});last=score;
  }
  let me=null;
  if(mine&&own!==null&&own!==undefined){
    const score=Number(own);
    const position=Number(await redis(c,'ZCOUNT',BOARD,'('+score,'+inf'))+1;
    me={id:mine,nickname:nickname(mine),score,rank:position};
  }
  return {rows,total:Number(total),me};
}
async function handle(request) {
  const c=config();
  if(!c)return json({error:'Leaderboard is not connected.'},503);
  const url=new URL(request.url);
  try{
    if(request.method==='GET'){
      const mine=url.searchParams.get('player');
      if(mine!==null&&!ID.test(mine))return json({error:'Invalid request.'},400);
      return json(await board(c,mine));
    }
    if(request.method!=='POST')return json({error:'Method not allowed.'},405);
    if(request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Invalid request.'},403);
    const origin=request.headers.get('origin');
    if(origin&&origin!==url.origin)return json({error:'Invalid request.'},403);
    if(!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'Invalid request.'},415);
    if(Number(request.headers.get('content-length')||0)>2048)return json({error:'Invalid request.'},413);
    const raw=await request.text();if(raw.length>2048)return json({error:'Invalid request.'},413);
    let body;try{body=JSON.parse(raw)}catch{return json({error:'Invalid request.'},400)}
    if(!body||typeof body.privateKey!=='string'||!ID.test(body.privateKey))return json({error:'Invalid request.'},400);
    const id=digest(body.privateKey);
    if(body.action==='start'){
      const ok=await redis(c,'SET',BOARD+':pace:'+id,'1','NX','EX',2);
      if(!ok)return json({error:'Please wait a moment and try again.'},429);
      return json({ticket:issue(c,id),id,nickname:nickname(id)});
    }
    if(body.action==='submit'){
      const run=verify(c,id,body.ticket),score=body.score;
      if(!run||!Number.isSafeInteger(score)||score<1||score>=TRACK_ROWS||run.elapsed<Math.max(0,(score-1)*130-1100))
        return json({error:'This run could not be verified.'},400);
      const saved=Number(await redis(c,'EVAL',SUBMIT,2,BOARD,BOARD+':ticket:'+run.nonce,score,id,Math.ceil(SESSION_AGE/1000)+60));
      if(!saved)return json({error:'This run has already been recorded.'},409);
      return json({saved,nickname:nickname(id),id});
    }
    if(body.action==='remove'){
      await redis(c,'ZREM',BOARD,id);
      return json({removed:true});
    }
    return json({error:'Invalid request.'},400);
  }catch(err){
    console.error('Leaderboard request failed:',err?.name||'Error');
    return json({error:'Leaderboard temporarily unavailable.'},503);
  }
}
export default {fetch:handle};
