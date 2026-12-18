(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const KEY='cp-classic-ranked-v1', ENDPOINT='/api/leaderboard';
  const A=['Copper','Amber','Turbo','Neon','Solar','Orbit','Pixel','Crimson','Silver','Cosmic','Lunar','Retro'];
  const B=['Falcon','Rover','Comet','Circuit','Fox','Nova','Bolt','Pilot','Hawk','Drift','Rocket','Viper'];
  let prefs={enabled:false}, active=null, serial=0, loading=0, submitting=0, refreshing=false;
  try{const saved=JSON.parse(localStorage.getItem(KEY)||'{}');if(saved&&typeof saved==='object')prefs={...prefs,...saved}}catch{}
  if(!/^[0-9a-f]{64}$/.test(prefs.privateKey||'')){prefs={enabled:false}}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(prefs))}catch{}};
  const hex=bytes=>Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
  const nickname=id=>A[parseInt(id.slice(0,2),16)%A.length]+B[parseInt(id.slice(2,4),16)%B.length]+'-'+id.slice(4,10).toUpperCase();
  async function key(force=false){
    if(force||!prefs.privateKey){
      if(!globalThis.crypto?.getRandomValues)throw Error('Nickname generation unavailable.');
      prefs.privateKey=hex(crypto.getRandomValues(new Uint8Array(32)));prefs.publicId=null;prefs.nickname=null;prefs.locked=false;
    }
    const current=prefs.privateKey;
    if(!prefs.publicId && globalThis.crypto?.subtle){
      const id=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(current)));
      if(prefs.privateKey===current)prefs.publicId=id;
    }
    if(prefs.privateKey===current&&prefs.publicId)prefs.nickname=nickname(prefs.publicId);
    save();
    return current;
  }
  async function request(action,body={}){
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),7500);
    try{
      const params=action?ENDPOINT:ENDPOINT+(prefs.publicId?'?player='+encodeURIComponent(prefs.publicId):'');
      const options={cache:'no-store',signal:abort.signal};
      if(action)Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...body})});
      const response=await fetch(params,options);
      let data;try{data=await response.json()}catch{throw Error('Leaderboard unavailable.')}
      if(!response.ok)throw Error(data.error||'Leaderboard unavailable.');
      return data;
    }finally{clearTimeout(timer)}
  }
  function showPrefs(){
    $('rankedOpt').checked=!!prefs.enabled;
    $('rankedAliasRow').hidden=!prefs.enabled;
    $('rankedAlias').textContent=prefs.nickname||'Generated when you play';
    $('rankedRegenerate').hidden=!!prefs.locked;
  }
  function status(message){$('rankedStatus').textContent=message;$('rankedStatus').hidden=!message}
  async function choose(force=false){
    $('rankedRegenerate').disabled=true;
    try{await key(force)}catch{prefs.enabled=false;save()}
    finally{$('rankedRegenerate').disabled=false;showPrefs()}
  }
  $('rankedOpt').addEventListener('change',()=>{prefs.enabled=$('rankedOpt').checked;save();showPrefs();if(prefs.enabled)choose()});
  $('rankedRegenerate').addEventListener('click',()=>{if(!prefs.locked)choose(true)});
  function startRun(){
    serial++;status('');
    const id=serial;active=null;
    if(!prefs.enabled)return;
    const run={id,key:null,promise:null};active=run;
    run.promise=(async()=>{
      try{
        prefs.locked=true;save();showPrefs();
        const privateKey=await key();run.key=privateKey;
        prefs.locked=true;save();showPrefs();
        const v=await request('start',{privateKey});
        if(prefs.privateKey===privateKey){prefs.publicId=v.id;prefs.nickname=v.nickname;save();showPrefs()}
        return v;
      }catch{return null}
    })();
  }
  async function finishRun(score){
    const run=active;active=null;
    if(!run)return;
    if(score<1){status('No score to submit.');return}
    const same=()=>run.id===serial;
    if(same())status('Saving ranked score…');
    submitting++;
    try{
      const session=await run.promise;
      if(!session||!run.key)throw Error('Online ranking unavailable.');
      const result=await request('submit',{privateKey:run.key,ticket:session.ticket,score});
      if(same())status('Ranked best: '+result.saved+' · '+result.nickname);
      if($('leaderboardDialog').open)refresh();
    }catch{if(same())status('Online score not saved. Personal best retained.')}
    finally{submitting--}
  }
  function abandon(){serial++;active=null;status('')}
  const dialog=$('leaderboardDialog');
  function empty(text){
    const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=3;td.className='lb-empty';td.textContent=text;tr.append(td);$('lbRows').replaceChildren(tr);
  }
  function render(data){
    const rows=Array.isArray(data.rows)?data.rows:[];
    $('lbCount').textContent=Number(data.total||0).toLocaleString()+' ranked players';
    $('lbStatus').textContent='All-time · Best score per nickname';
    $('lbRows').replaceChildren();
    for(const row of rows){
      const tr=document.createElement('tr'),mine=row.id===prefs.publicId;
      if(mine)tr.className='lb-mine';
      if(row.rank===1)tr.classList.add('lb-first');
      for(const value of [String(row.rank).padStart(2,'0'),row.nickname+(mine?' (you)':''),String(row.score)]){
        const td=document.createElement('td');td.textContent=value;tr.append(td);
      }
      $('lbRows').append(tr);
    }
    if(!rows.length)empty('No scores yet. Be the first.');
    $('lbOwn').textContent=data.me?'Your rank: #'+data.me.rank+' · Best: '+data.me.score:'';
    $('lbRemove').hidden=!data.me;
  }
  async function refresh(){
    if(refreshing)return;
    refreshing=true;const version=++loading;
    $('lbRefresh').disabled=true;$('lbStatus').textContent='Loading scores…';
    try{const data=await request();if(version===loading&&dialog.open)render(data)}
    catch{if(version===loading&&dialog.open){empty('Online scores are unavailable right now.');$('lbCount').textContent='';$('lbOwn').textContent='';$('lbStatus').textContent='Personal scores are still saved locally.';$('lbRemove').hidden=true}}
    finally{if(version===loading){refreshing=false;$('lbRefresh').disabled=false}}
  }
  function open(){
    if(dialog.open)return;
    empty('Loading scores…');$('lbCount').textContent='';$('lbOwn').textContent='';$('lbRemove').hidden=true;
    dialog.showModal();refresh();
  }
  $('lbGarage').addEventListener('click',open);$('lbOver').addEventListener('click',open);
  $('lbClose').addEventListener('click',()=>dialog.close());
  $('lbRefresh').addEventListener('click',refresh);
  dialog.addEventListener('close',()=>{loading++;refreshing=false});
  $('lbRemove').addEventListener('click',async()=>{
    if(!prefs.privateKey||submitting){$('lbStatus').textContent='Please wait for your score to finish saving.';return}
    if(!confirm('Remove your public score? Your personal best will stay on this device.'))return;
    $('lbRemove').disabled=true;
    try{await request('remove',{privateKey:prefs.privateKey});prefs.locked=false;prefs.enabled=false;save();showPrefs();refresh()}
    catch{$('lbStatus').textContent='Could not remove score. Try again.'}
    finally{$('lbRemove').disabled=false}
  });
  window.cpLeaderboard={startRun,finishRun,abandon,isOpen:()=>dialog.open};
  showPrefs();
})();
