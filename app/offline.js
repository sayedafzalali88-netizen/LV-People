/* Mirror-HR offline layer (phone app only).
   - Sits in front of the network (fetch) BEFORE live.js creates the Supabase client.
   - Saves a copy of what the server sent (encrypted with the user's PIN) and shows it when there is no internet.
   - Keeps changes made offline in a "Waiting to send" list and sends them in order when internet is back.
   - PIN lock: asked on every app start and after 8 hours in background. 5 wrong PINs wipe the local copy and sign out.
   Only active inside the Android app (or an installed PWA). The normal website is not touched. */
(function(){
'use strict';
var APP=false;
try{
  if(/[?&]source=app/.test(location.search))localStorage.setItem('mhr_app','1');
  APP=!!(window.Capacitor||localStorage.getItem('mhr_app')==='1'||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches));
}catch(e){}
if(!APP&&!(window.__MHR_OFF_FORCE))return;
if(!window.crypto||!crypto.subtle||!window.indexedDB)return;

var origFetch=window.fetch.bind(window);
var PINCFG='mhr_pin_cfg', LASTSEEN='mhr_off_seen';
var KEY=null, unlockWaiters=[], offline=false, lastUpdated=0, flushing=false, synthRefresh=false, waiting=0, failed=0;
var enc=new TextEncoder(), dec=new TextDecoder();
var MAXCACHE=500, LOCKAFTER=8*60*60*1000, MAXFAIL=5;

/* ---------- small helpers ---------- */
function b64(buf){var s='',a=new Uint8Array(buf);for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s)}
function unb64(s){var b=atob(s),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
function hex(buf){return Array.from(new Uint8Array(buf)).map(function(x){return x.toString(16).padStart(2,'0')}).join('')}
function cfg(){try{return JSON.parse(localStorage.getItem(PINCFG)||'null')}catch(e){return null}}
function configured(){return !!cfg()}
function jwtSub(t){try{var p=String(t||'').replace(/^Bearer\s+/i,'').split('.')[1];p=p.replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(atob(p)).sub||''}catch(e){return ''}}
function hhmm(t){var d=new Date(t);return d.toTimeString().slice(0,5)}

/* ---------- crypto ---------- */
async function deriveKey(pin,saltB64){
  var base=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:unb64(saltB64),iterations:150000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function seal(obj){
  var iv=crypto.getRandomValues(new Uint8Array(12));
  var ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},KEY,enc.encode(JSON.stringify(obj)));
  return {iv:b64(iv),ct:b64(ct)};
}
async function unseal(o){
  var pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(o.iv)},KEY,unb64(o.ct));
  return JSON.parse(dec.decode(pt));
}

/* ---------- IndexedDB ---------- */
var dbp=null;
function db(){
  if(dbp)return dbp;
  dbp=new Promise(function(res,rej){
    var r=indexedDB.open('mhr-offline',1);
    r.onupgradeneeded=function(){var d=r.result;d.createObjectStore('cache',{keyPath:'k'});d.createObjectStore('queue',{keyPath:'id'})};
    r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)};
  });
  return dbp;
}
function tx(store,mode,fn){
  return db().then(function(d){return new Promise(function(res,rej){
    var t=d.transaction(store,mode),s=t.objectStore(store),out=fn(s);
    t.oncomplete=function(){res(out&&out.result!==undefined?out.result:undefined)};
    t.onerror=function(){rej(t.error)};t.onabort=function(){rej(t.error)};
  })});
}
function getAll(store){return db().then(function(d){return new Promise(function(res,rej){var r=d.transaction(store).objectStore(store).getAll();r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)}})})}
function getOne(store,k){return db().then(function(d){return new Promise(function(res,rej){var r=d.transaction(store).objectStore(store).get(k);r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)}})})}
async function wipeLocal(){
  try{await tx('cache','readwrite',function(s){return s.clear()});await tx('queue','readwrite',function(s){return s.clear()})}catch(e){}
  try{localStorage.removeItem(PINCFG);localStorage.removeItem(LASTSEEN)}catch(e){}
}

/* ---------- request helpers ---------- */
function reqInfo(input,init){
  var url=typeof input==='string'?input:(input&&input.url)||String(input);
  var method=((init&&init.method)||(input&&input.method)||'GET').toUpperCase();
  var h=new Headers((init&&init.headers)||(input&&input.headers)||{});
  return {url:url,method:method,headers:h};
}
async function cacheKey(sub,url,range){return hex(await crypto.subtle.digest('SHA-256',enc.encode(sub+'|'+url+'|'+(range||''))))}
function isRest(u){return u.indexOf('/rest/v1/')>-1}
function isRpc(u){return u.indexOf('/rest/v1/rpc/')>-1}
function isRefresh(u){return u.indexOf('/auth/v1/token')>-1&&u.indexOf('grant_type=refresh_token')>-1}

function setOffline(v){if(offline!==v){offline=v;banner()}}

async function putCache(sub,info,resp){
  try{
    var clone=resp.clone(),body=await clone.text();
    var k=await cacheKey(sub,info.url,info.headers.get('range')||info.headers.get('Range'));
    var rec=await seal({status:resp.status,ct:resp.headers.get('content-type')||'application/json',cr:resp.headers.get('content-range')||'',body:body});
    rec.k=k;rec.t=Date.now();
    await tx('cache','readwrite',function(s){return s.put(rec)});
    lastUpdated=rec.t;try{localStorage.setItem(LASTSEEN,String(lastUpdated))}catch(e){}
    if(Math.random()<0.05)trimCache();
  }catch(e){}
}
async function trimCache(){
  try{var all=await getAll('cache');if(all.length<=MAXCACHE)return;
    all.sort(function(a,b){return a.t-b.t});
    var del=all.slice(0,all.length-MAXCACHE).map(function(x){return x.k});
    await tx('cache','readwrite',function(s){del.forEach(function(k){s.delete(k)})});}catch(e){}
}
async function fromCache(sub,info){
  try{
    var k=await cacheKey(sub,info.url,info.headers.get('range'));
    var rec=await getOne('cache',k);if(!rec)return null;
    var d=await unseal(rec);
    var h={'content-type':d.ct};if(d.cr)h['content-range']=d.cr;
    lastUpdated=rec.t;
    return new Response(d.body,{status:d.status,headers:h});
  }catch(e){return null}
}

async function enqueue(sub,info,body,forceLabel){
  var h={};info.headers.forEach(function(v,k){if(k!=='authorization')h[k]=v});
  var label='';
  try{var j=JSON.parse(body);var r=Array.isArray(j)?j[0]:j;if(r&&r.store)label=r.store+(r.key?' · '+String(r.key).slice(0,24):'')}catch(e){}
  var tbl=(info.url.split('/rest/v1/')[1]||'').split('?')[0];
  var rec=await seal({sub:sub,url:info.url,method:info.method,headers:h,body:body,label:(forceLabel||label||tbl)});
  rec.id=Date.now()+'-'+Math.random().toString(36).slice(2,6);rec.t=Date.now();rec.st='wait';
  await tx('queue','readwrite',function(s){return s.put(rec)});
  await countQueue();
}
async function countQueue(){
  try{var q=await getAll('queue');waiting=q.filter(function(x){return x.st==='wait'}).length;failed=q.filter(function(x){return x.st==='fail'}).length}catch(e){}
  banner();
}

/* ---------- the fetch wrapper ---------- */
function waitUnlock(){if(KEY)return Promise.resolve();showLock();return new Promise(function(r){unlockWaiters.push(r)})}
function netFail(e){return e&&(e.name==='TypeError'||e.name==='AbortError'||/network|fetch|load failed/i.test(String(e.message)))}

window.fetch=async function(input,init){
  var info=reqInfo(input,init),u=info.url;
  var rest=isRest(u),ref=isRefresh(u);
  if(!rest&&!ref)return origFetch(input,init);
  if(configured()&&!KEY)await waitUnlock();
  var sub=jwtSub(info.headers.get('authorization'));
  var canStore=!!KEY&&!!sub;

  if(ref){
    try{
      if(navigator.onLine===false)throw new TypeError('offline');
      var rr=await origFetch(input,init);setOffline(false);synthRefresh=false;return rr;
    }catch(e){
      if(!netFail(e))throw e;
      var s=storedSession();
      if(!s)throw e;
      setOffline(true);synthRefresh=true;
      s.expires_in=60;s.expires_at=Math.floor(Date.now()/1000)+60;
      return new Response(JSON.stringify(s),{status:200,headers:{'content-type':'application/json'}});
    }
  }

  /* REST */
  if(info.method==='GET'||info.method==='HEAD'){
    try{
      if(navigator.onLine===false)throw new TypeError('offline');
      var ctl=new AbortController(),tm=setTimeout(function(){ctl.abort()},20000);
      var o2=Object.assign({},init||{});if(!o2.signal)o2.signal=ctl.signal;
      var resp;try{resp=await origFetch(input,o2)}finally{clearTimeout(tm)}
      setOffline(false);
      if(resp.ok&&canStore&&info.method==='GET')putCache(sub,info,resp);
      if(resp.ok&&(waiting||failed))setTimeout(flush,200);
      return resp;
    }catch(e){
      if(!netFail(e))throw e;
      setOffline(true);
      if(canStore){var c=await fromCache(sub,info);if(c)return c}
      throw e;
    }
  }
  /* writes */
  try{
    if(navigator.onLine===false)throw new TypeError('offline');
    var wr=await origFetch(input,init);setOffline(false);return wr;
  }catch(e){
    if(netFail(e)&&canStore&&/\/rest\/v1\/rpc\/punch_geo(\?|$)/.test(u)){
      /* selfie and GPS punch made without internet: keep the phone's time and place; the selfie cannot be sent now */
      var nw=new Date(),bj={};try{bj=JSON.parse(init.body||'{}')}catch(x){}
      bj.offline=true;bj.ts=nw.toISOString();bj.photo=null;
      setOffline(true);
      await enqueue(sub,info,JSON.stringify(bj),'Punch at '+hhmm(nw.getTime()));
      return new Response('"offline"',{status:200,headers:{'content-type':'application/json'}});
    }
    if(netFail(e)&&canStore&&/\/rest\/v1\/rpc\/punch(\?|$)/.test(u)){
      /* a punch made without internet: keep the phone's time, the server checks it when it is sent */
      var now=new Date();
      var pi={url:u.replace('/rpc/punch','/rpc/punch_at'),method:'POST',headers:info.headers};
      setOffline(true);
      await enqueue(sub,pi,JSON.stringify({ts:now.toISOString()}),'Punch at '+hhmm(now.getTime()));
      return new Response('"offline"',{status:200,headers:{'content-type':'application/json'}});
    }
    if(!netFail(e)||!canStore||isRpc(u))throw e;
    var body=init&&init.body;
    if(typeof body!=='string'&&body!=null)throw e;
    setOffline(true);
    await enqueue(sub,info,body||'');
    return new Response(info.method==='DELETE'?null:'[]',{status:info.method==='DELETE'?204:201,headers:{'content-type':'application/json'}});
  }
};

function storedSession(){
  try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(/^sb-.*-auth-token$/.test(k)){var s=JSON.parse(localStorage.getItem(k));if(s&&s.access_token&&s.refresh_token&&s.user)return {access_token:s.access_token,token_type:'bearer',refresh_token:s.refresh_token,user:s.user}}}}catch(e){}
  return null;
}

/* ---------- sending the waiting list ---------- */
async function flush(){
  if(flushing||!KEY||navigator.onLine===false)return;
  flushing=true;
  try{
    var sbc=window.LIVE&&LIVE.sb;if(!sbc){return}
    if(synthRefresh){try{await sbc.auth.refreshSession()}catch(e){}}
    var sess=(await sbc.auth.getSession()).data.session;if(!sess){return}
    var q=(await getAll('queue')).filter(function(x){return x.st==='wait'}).sort(function(a,b){return a.t<b.t?-1:1});
    var sent=0;
    for(var i=0;i<q.length;i++){
      var rec=q[i],d;
      try{d=await unseal(rec)}catch(e){await tx('queue','readwrite',function(s){return s.delete(rec.id)});continue}
      if(d.sub!==sess.user.id)continue;
      var h=Object.assign({},d.headers);h['authorization']='Bearer '+sess.access_token;
      var r;
      try{r=await origFetch(d.url,{method:d.method,headers:h,body:d.body||undefined})}catch(e){break}
      if(r.ok){await tx('queue','readwrite',function(s){return s.delete(rec.id)});sent++;continue}
      var txt='';try{txt=await r.text()}catch(e){}
      if(r.status>=500||r.status===401||/JWT/i.test(txt))break;
      var why='';try{why=JSON.parse(txt).message||txt}catch(e){why=txt}
      rec.st='fail';rec.reason=String(why||('Error '+r.status)).slice(0,200);
      await tx('queue','readwrite',function(s){return s.put(rec)});
    }
    await countQueue();
    if(sent)note(sent+' offline change'+(sent>1?'s':'')+' sent');
  }finally{flushing=false}
}

/* ---------- screens ---------- */
function css(){
  if(document.getElementById('mhroff-css'))return;
  var s=document.createElement('style');s.id='mhroff-css';
  s.textContent='#mhroff-bar{position:fixed;left:0;right:0;top:0;z-index:2147482000;font:600 12px/1.3 system-ui,sans-serif;text-align:center;padding:5px 8px;color:#fff;cursor:pointer}'
  +'#mhroff-bar.off{background:#b45309}#mhroff-bar.snd{background:#0b3b36}#mhroff-bar.bad{background:#b91c1c}'
  +'.mhroff-ov{position:fixed;inset:0;z-index:2147483000;background:#0b3b36;display:grid;place-items:center;padding:20px;font-family:system-ui,sans-serif}'
  +'.mhroff-card{background:#fff;border-radius:16px;padding:22px;width:100%;max-width:340px;text-align:center;color:#1a2b2a}'
  +'.mhroff-card h2{margin:0 0 6px;font-size:19px}.mhroff-card p{margin:0 0 14px;font-size:13px;color:#4b5b5a}'
  +'.mhroff-card input{width:100%;box-sizing:border-box;font-size:26px;letter-spacing:10px;text-align:center;padding:10px;border:1px solid #c9d4d3;border-radius:10px;margin-bottom:10px}'
  +'.mhroff-card button{width:100%;padding:12px;border:0;border-radius:10px;font-size:15px;font-weight:600;background:#0b3b36;color:#fff;margin-top:4px}'
  +'.mhroff-card button.ghost{background:none;color:#0b3b36;font-weight:500;font-size:13px}'
  +'.mhroff-err{color:#b91c1c;font-size:13px;min-height:18px;margin-bottom:4px}'
  +'.mhroff-li{text-align:left;font-size:12px;border-bottom:1px solid #e5eceb;padding:7px 0}.mhroff-li b{display:block;font-size:13px}'
  +'#mhroff-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:70px;z-index:2147482500;background:#0b3b36;color:#fff;padding:8px 14px;border-radius:20px;font:600 13px system-ui}';
  document.head.appendChild(s);
}
function ready(fn){if(document.body)fn();else document.addEventListener('DOMContentLoaded',fn)}
function banner(){
  ready(function(){
    css();var b=document.getElementById('mhroff-bar');
    var msg='',cls='';
    if(offline){cls='off';msg='No internet — saved data'+(lastUpdated?' (updated '+hhmm(lastUpdated)+')':'')+(waiting?' · '+waiting+' waiting to send':'')}
    else if(failed){cls='bad';msg=failed+' change'+(failed>1?'s':'')+' not applied — tap to see'}
    else if(waiting){cls='snd';msg='Sending '+waiting+' saved change'+(waiting>1?'s':'')+'…'}
    if(!msg){if(b)b.remove();return}
    if(!b){b=document.createElement('div');b.id='mhroff-bar';b.onclick=showQueue;document.body.appendChild(b)}
    b.className=cls;b.textContent=msg;
  });
}
function note(t){ready(function(){css();var o=document.getElementById('mhroff-toast');if(o)o.remove();var d=document.createElement('div');d.id='mhroff-toast';d.textContent=t;document.body.appendChild(d);setTimeout(function(){d.remove()},3500)})}
function overlay(html){
  css();var o=document.createElement('div');o.className='mhroff-ov';o.innerHTML='<div class="mhroff-card">'+html+'</div>';document.body.appendChild(o);return o;
}
async function showQueue(){
  var q=await getAll('queue');q.sort(function(a,b){return a.t<b.t?-1:1});
  var rows='';
  for(var i=0;i<q.length;i++){var d={label:'?'};try{d=await unseal(q[i])}catch(e){}
    rows+='<div class="mhroff-li"><b>'+esc(d.label)+'</b>'+hhmm(q[i].t)+' · '+(q[i].st==='fail'?'<span style="color:#b91c1c">Not applied — '+esc(q[i].reason||'')+'</span>':'Waiting to send')+'</div>'}
  var o=overlay('<h2>Offline changes</h2><p>'+(q.length?'These were saved on your phone.':'Nothing is waiting.')+'</p><div style="max-height:45vh;overflow:auto">'+rows+'</div>'
    +(q.some(function(x){return x.st==='fail'})?'<button id="mhq-clr" class="ghost">Remove the ones not applied</button>':'')+'<button id="mhq-ok">Close</button>');
  o.querySelector('#mhq-ok').onclick=function(){o.remove()};
  var c=o.querySelector('#mhq-clr');if(c)c.onclick=async function(){await tx('queue','readwrite',function(s){q.filter(function(x){return x.st==='fail'}).forEach(function(x){s.delete(x.id)})});await countQueue();o.remove()};
}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}


/* ---------- fingerprint unlock (Android app): the PIN is kept in the phone's secure store and handed out only after the fingerprint is accepted ---------- */
var BIOSRV='pro.mirrorhr.app';
function bioPlug(){try{var C=window.Capacitor;if(C&&C.isNativePlatform&&C.isNativePlatform())return C.registerPlugin('NativeBiometric')}catch(e){}return null}
async function bioAvail(){var P=bioPlug();if(!P)return false;try{var r=await P.isAvailable({useFallback:false});return !!(r&&r.isAvailable)}catch(e){return false}}
function bioOn(){return localStorage.getItem('mhr_bio')==='1'}
async function bioOff(){localStorage.removeItem('mhr_bio');var P=bioPlug();try{if(P)await P.deleteCredentials({server:BIOSRV})}catch(e){}}
async function bioAsk(){var P=bioPlug();await P.verifyIdentity({reason:'Unlock Mirror-HR',title:'Unlock Mirror-HR',subtitle:'Touch the fingerprint sensor',negativeButtonText:'Use PIN',useFallback:false,maxAttempts:3})}
async function bioUnlock(){
  var P=bioPlug();if(!P)return false;
  try{await bioAsk();var cr=await P.getCredentials({server:BIOSRV});var ok=await unlock(cr.password);if(!ok)await bioOff();return ok}
  catch(e){return false}
}
function offerBio(pin){
  return new Promise(async function(res){
    var sk=+localStorage.getItem('mhr_bio_skip')||0;
    if(localStorage.getItem('mhr_bio')==='1'||Date.now()-sk<7*24*3600*1000||!(await bioAvail())){res();return}
    var o=overlay('<h2>Use fingerprint next time?</h2><p>Open Mirror-HR with your fingerprint instead of typing the PIN. Your PIN still works if the fingerprint fails.</p><div class="mhroff-err" id="mhb-e"></div><button id="mhb-y">Yes, use fingerprint</button><button id="mhb-n" class="ghost">Not now</button>');
    o.querySelector('#mhb-n').onclick=function(){localStorage.setItem('mhr_bio_skip',String(Date.now()));o.remove();res()};
    o.querySelector('#mhb-y').onclick=async function(){
      try{await bioAsk();await bioPlug().setCredentials({username:'pin',password:pin,server:BIOSRV});localStorage.setItem('mhr_bio','1');o.remove();res()}
      catch(e){o.querySelector('#mhb-e').textContent='Fingerprint was not turned on. Try again or tap Not now.'}
    };
  });
}

var lockEl=null;
function showLock(){
  if(lockEl||KEY)return;
  ready(function(){
    if(lockEl||KEY)return;
    lockEl=overlay('<h2>Mirror-HR</h2><p>Enter your PIN</p><input id="mhl-p" type="password" inputmode="numeric" maxlength="6" autocomplete="off"><div class="mhroff-err" id="mhl-e"></div><button id="mhl-go">Unlock</button><button id="mhl-fg" class="ghost">Forgot PIN — sign out</button>');
    var p=lockEl.querySelector('#mhl-p'),e=lockEl.querySelector('#mhl-e');
    function go(){var typed=p.value;unlock(typed).then(function(ok){if(ok){lockEl.remove();lockEl=null;offerBio(typed)}else{p.value='';var c=cfg();e.textContent=c?('Wrong PIN. '+(MAXFAIL-(c.fails||0))+' tries left'):'';}})}
    lockEl.querySelector('#mhl-go').onclick=go;
    p.onkeydown=function(ev){if(ev.key==='Enter')go()};
    lockEl.querySelector('#mhl-fg').onclick=function(){if(confirm('This signs you out and erases the saved copy on this phone. Continue?'))fullWipe()};
    if(bioOn()){
      var fb=document.createElement('button');fb.id='mhl-bio';fb.className='ghost';fb.textContent='Use fingerprint';
      lockEl.querySelector('#mhl-fg').parentNode.insertBefore(fb,lockEl.querySelector('#mhl-fg'));
      var tryBio=function(){bioUnlock().then(function(ok){if(ok&&lockEl){lockEl.remove();lockEl=null}else if(!ok&&lockEl){e.textContent='Fingerprint did not open. Use your PIN.'}})};
      fb.onclick=tryBio;setTimeout(tryBio,300);
    }
    setTimeout(function(){p.focus()},100);
  });
}
async function unlock(pin){
  var c=cfg();if(!c)return true;
  try{
    var k=await deriveKey(pin,c.salt);
    var pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(c.v.iv)},k,unb64(c.v.ct));
    if(dec.decode(pt)!=='mhr-ok')throw 0;
    KEY=k;c.fails=0;localStorage.setItem(PINCFG,JSON.stringify(c));
    var w=unlockWaiters;unlockWaiters=[];w.forEach(function(r){r()});
    countQueue();setTimeout(flush,1500);
    return true;
  }catch(e){
    c.fails=(c.fails||0)+1;localStorage.setItem(PINCFG,JSON.stringify(c));
    if(c.fails>=MAXFAIL)fullWipe();
    return false;
  }
}
async function fullWipe(){
  await wipeLocal();await bioOff();
  try{for(var i=localStorage.length-1;i>=0;i--){var k=localStorage.key(i);if(/^sb-.*-auth-token$/.test(k))localStorage.removeItem(k)}}catch(e){}
  location.reload();
}
async function setPin(pin){
  var salt=b64(crypto.getRandomValues(new Uint8Array(16)));
  var k=await deriveKey(pin,salt);
  var iv=crypto.getRandomValues(new Uint8Array(12));
  var ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,enc.encode('mhr-ok'));
  localStorage.setItem(PINCFG,JSON.stringify({salt:salt,v:{iv:b64(iv),ct:b64(ct)},fails:0}));
  KEY=k;
}
function offerSetup(){
  if(configured()||document.getElementById('mhs-ov'))return;
  var skip=+localStorage.getItem('mhr_pin_skip')||0;if(Date.now()-skip<24*3600*1000)return;
  var o=overlay('<h2>Set a PIN</h2><p>Use Mirror-HR even without internet. Your saved data stays locked with this PIN (4 to 6 digits).</p><input id="mhs-a" type="password" inputmode="numeric" maxlength="6" placeholder="PIN" autocomplete="off"><input id="mhs-b" type="password" inputmode="numeric" maxlength="6" placeholder="Again" autocomplete="off"><div class="mhroff-err" id="mhs-e"></div><button id="mhs-go">Save PIN</button><button id="mhs-later" class="ghost">Not now</button>');
  o.id='mhs-ov';
  o.querySelector('#mhs-later').onclick=function(){localStorage.setItem('mhr_pin_skip',String(Date.now()));o.remove()};
  o.querySelector('#mhs-go').onclick=async function(){
    var a=o.querySelector('#mhs-a').value,b=o.querySelector('#mhs-b').value,e=o.querySelector('#mhs-e');
    if(!/^\d{4,6}$/.test(a)){e.textContent='PIN must be 4 to 6 digits';return}
    if(a!==b){e.textContent='The two PINs do not match';return}
    await setPin(a);o.remove();await offerBio(a);location.reload();
  };
}

/* ---------- start ---------- */
if(configured())showLock();
window.addEventListener('online',function(){setOffline(false);setTimeout(flush,800)});
window.addEventListener('offline',function(){setOffline(true)});
var hiddenAt=0;
document.addEventListener('visibilitychange',function(){
  if(document.hidden){hiddenAt=Date.now();return}
  if(configured()&&KEY&&hiddenAt&&Date.now()-hiddenAt>LOCKAFTER){KEY=null;showLock()}
  hiddenAt=0;
});
setInterval(function(){
  if(!configured()&&window.LIVE&&LIVE.on&&LIVE.profile)offerSetup();
  if(KEY&&(waiting||failed===0)&&!flushing&&waiting)flush();
},4000);
try{lastUpdated=+localStorage.getItem(LASTSEEN)||0}catch(e){}
window.MHROFF={setPin:setPin,unlock:unlock,flush:flush,count:countQueue,info:function(){return {offline:offline,waiting:waiting,failed:failed,locked:configured()&&!KEY}},list:function(){return getAll('queue')}};
})();
