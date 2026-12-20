/* Real selfie + GPS punch (Android app). Falls back to the old simple punch when the server part is missing or the app is not native.
   Server checks: branch range, reason when outside, selfie when the person is marked, 5 minute rule, one in and one out a day. */
(function(){
'use strict';
const native=()=>!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
const live=()=>!!(window.LIVE&&LIVE.on&&LIVE.profile&&LIVE.sb);
const CFGK='mhr_punch_cfg';
const jget=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const rad=x=>x*Math.PI/180;
const dist=(a,b)=>{const R=6371000,x=Math.sin(rad(b.lat-a.lat)/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(rad(b.lng-a.lng)/2)**2;return 2*R*Math.asin(Math.sqrt(x))};
async function rpc(n,a){const r=await LIVE.sb.rpc(n,a||{});if(r.error)throw r.error;return r.data}
async function getCfg(){
  try{const c=await rpc('punch_my_cfg');localStorage.setItem(CFGK,JSON.stringify(c));return c}
  catch(e){const c=jget(CFGK,null);if(c&&(navigator.onLine===false||/fetch|network/i.test(String(e.message))))return c;throw e}
}
function pos(){return new Promise((res,rej)=>{if(!navigator.geolocation)return rej(new Error('nogps'));navigator.geolocation.getCurrentPosition(p=>res(p.coords),e=>rej(e),{enableHighAccuracy:true,timeout:20000,maximumAge:0})})}
const _gps=window.gpsModal;
function legacy(kind){if(kind==='in'){if(typeof _gps==='function')_gps()}else{state.checkedOut=nowStr();toast(t('toast_out'));render()}}

async function flow(kind){
  if(!native()||!live())return legacy(kind);
  if(LIVE.support){toast(L('Support login has no employee record. Punch with an employee login.','सपोर्ट लॉगिन का कोई कर्मचारी रिकॉर्ड नहीं है। कर्मचारी लॉगिन से पंच करें।'));return}
  if(kind==='in'&&window.TRKGATE&&!(await TRKGATE.check()))return;
  let cfg;try{cfg=await getCfg()}catch(e){return legacy(kind)}
  if(!cfg||!cfg.emp){toast(L('No employee is linked to this login','इस लॉगिन से कोई कर्मचारी नहीं जुड़ा'));return}
  const needSelfie=!!cfg.selfie,br=cfg.branch;
  const o=document.createElement('div');o.className='mhroff-ov';o.style.zIndex=2147483050;
  o.innerHTML=`<div class="mhroff-card" style="max-width:360px"><h2>${kind==='in'?L('Punch In','पंच इन'):L('Punch Out','पंच आउट')}</h2>
   <div id="sp_loc" style="font-size:13px;margin-bottom:8px">📍 ${L('Getting your location…','आपकी लोकेशन ली जा रही है…')}</div>
   ${needSelfie?`<video id="sp_v" autoplay playsinline muted style="width:100%;border-radius:12px;background:#1b2a29;max-height:260px;object-fit:cover;transform:scaleX(-1)"></video>`:''}
   <div id="sp_rs" style="display:none"><input id="sp_r" placeholder="${L('Reason for punching from here','यहाँ से पंच का कारण')}" style="font-size:15px;letter-spacing:0;text-align:left"></div>
   <div class="mhroff-err" id="sp_e"></div>
   <button id="sp_go" disabled>${needSelfie?L('Take selfie and Punch','सेल्फ़ी लें और पंच करें'):L('Punch','पंच करें')}</button><button id="sp_x" class="ghost">${L('Cancel','रद्द करें')}</button></div>`;
  document.body.appendChild(o);
  const $=s=>o.querySelector(s);let stream=null,coords=null,far=false,gpsErr='',ask=false,mode='t',photoDone=null,reqSent=false;
  const close=()=>{try{stream&&stream.getTracks().forEach(t=>t.stop())}catch(e){}o.remove()};
  $('#sp_x').onclick=close;
  const offline=navigator.onLine===false;
  let camOk=!needSelfie;
  if(needSelfie){try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640}},audio:false});$('#sp_v').srcObject=stream;camOk=true}catch(e){$('#sp_e').textContent=L('Camera is off. Allow Camera for Mirror-HR in phone Settings › Apps.','कैमरा बंद है। फ़ोन Settings › Apps में Mirror-HR को Camera की अनुमति दें।')}}
  try{coords=await pos();const here={lat:coords.latitude,lng:coords.longitude};
    $('#sp_loc').textContent='📍 '+L('Location captured','लोकेशन ली गई')}
  catch(e){gpsErr=e&&e.code===1?L('Location is not allowed. Allow Location for Mirror-HR in phone Settings › Apps.','लोकेशन की अनुमति नहीं है। फ़ोन Settings › Apps में Mirror-HR को Location की अनुमति दें।'):L('Could not get location. Turn on GPS and try again.','लोकेशन नहीं मिली। GPS चालू करके दोबारा कोशिश करें।');$('#sp_loc').innerHTML='<span style="color:#a12">📍 '+gpsErr+'</span>'}
  /* with a branch point set, GPS is needed (except when offline: the phone keeps the punch and the server checks later) */
  const gpsOk=!!coords||offline;
  $('#sp_go').disabled=!(camOk&&gpsOk);
  const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  const showAsk=msg=>{ask=true;const box=$('#sp_rs');box.style.display='block';
    box.innerHTML=`<div style="background:#fff4f4;border:1px solid #f1c4c4;border-radius:10px;padding:8px;margin:6px 0;font-size:12.5px"><b style="color:#a12">📍 ${L('This place is not approved for you','यह जगह आपके लिए मंज़ूर नहीं है')}</b><br><small>${esc(msg)}</small></div>
    ${kind==='in'?`<input id="sp_pn" placeholder="${L('Place name, e.g. Shree Traders','जगह का नाम, जैसे श्री ट्रेडर्स')}" style="font-size:15px;letter-spacing:0;text-align:left;margin-bottom:6px">
    <div style="font-size:12px;font-weight:700;margin:4px 0">${L('How long?','कितने समय के लिए?')}</div>
    <div id="sp_seg" style="display:flex;gap:6px;margin-bottom:6px">${[['t',L('Today only','सिर्फ़ आज')],['d',L('Specific days','कुछ दिन')],['p',L('Permanent','हमेशा')]].map(x=>`<button type="button" data-m="${x[0]}" style="flex:1;padding:7px 2px;font-size:12px;border-radius:8px;border:1px solid #0f766e;background:${x[0]===mode?'#0f766e':'#fff'};color:${x[0]===mode?'#fff':'#0f766e'}">${x[1]}</button>`).join('')}</div>
    <div id="sp_dt" style="display:${mode==='d'?'flex':'none'};gap:6px;margin-bottom:6px"><input id="sp_f" type="date" value="${today()}" style="font-size:14px;letter-spacing:0"><input id="sp_t" type="date" value="${today()}" style="font-size:14px;letter-spacing:0"></div>`:''}
    <input id="sp_r" placeholder="${L('Reason','कारण')}" style="font-size:15px;letter-spacing:0;text-align:left">`;
    $('#sp_go').textContent=kind==='in'?L('Punch and send for approval','पंच करें और मंज़ूरी के लिए भेजें'):L('Punch','पंच करें');
    box.querySelectorAll('[data-m]').forEach(bt=>bt.onclick=()=>{mode=bt.dataset.m;const nm=$('#sp_pn')&&$('#sp_pn').value,rs=$('#sp_r').value;showAsk(msg);$('#sp_pn').value=nm;$('#sp_r').value=rs})};
  $('#sp_go').onclick=async()=>{
    const btn=$('#sp_go');btn.disabled=true;$('#sp_e').textContent='';
    try{
      const reason=($('#sp_r')&&$('#sp_r').value||'').trim();
      if(ask&&!reason){$('#sp_e').textContent=L('Please write a reason','कृपया कारण लिखें');btn.disabled=false;return}
      let from=null,to=null,pname='';
      if(ask&&kind==='in'){pname=($('#sp_pn').value||'').trim();if(!pname){$('#sp_e').textContent=L('Write the place name','जगह का नाम लिखें');btn.disabled=false;return}
        if(mode==='t')from=to=today();else if(mode==='d'){from=$('#sp_f').value;to=$('#sp_t').value;if(!from||!to||to<from){$('#sp_e').textContent=L('Choose the days (From – To)','दिन चुनें (से – तक)');btn.disabled=false;return}}}
      let photo=photoDone;
      if(!photo&&needSelfie&&stream){
        const v=$('#sp_v'),c=document.createElement('canvas'),w=480,h=Math.round(w*(v.videoHeight||480)/(v.videoWidth||480));c.width=w;c.height=h;c.getContext('2d').drawImage(v,0,0,w,h);
        const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',0.7));
        if(navigator.onLine!==false){const path=cfg.emp+'/'+Date.now()+'.jpg';const up=await LIVE.sb.storage.from('selfies').upload(path,blob,{contentType:'image/jpeg'});if(up.error)throw up.error;photo=photoDone=path}
      }
      const args={lat_:coords?coords.latitude:null,lng_:coords?coords.longitude:null,acc_:coords?coords.accuracy:null,photo:photo,reason:reason||null,offline:navigator.onLine===false};
      if(args.offline)args.ts=new Date().toISOString();
      if(ask&&kind==='in'&&coords&&window.PLOC&&navigator.onLine!==false)await window.PLOC.request({name:pname,lat:coords.latitude,lng:coords.longitude,from:from,to:to,reason:reason}),reqSent=true;
      window.__geoPunch=Date.now();
      const r=await rpc('punch_geo',args);
      if(kind==='in')TODAY[me()]={in:nowStr(),src:'GPS selfie'};else state.checkedOut=nowStr();
      close();toast(args.offline||r==='offline'?L('Saved. It will be sent when internet is back','सेव हुआ। इंटरनेट आने पर भेजा जाएगा'):(reqSent?L('Punched in. Your location request has gone to your Reporting Manager, then HR.','पंच हो गया। आपकी लोकेशन की माँग रिपोर्टिंग मैनेजर, फिर HR को भेज दी गई है।'):kind==='in'?t('toast_in'):t('toast_out')));render();
    }catch(e){window.__geoPunch=0;const m=String(e.message||e);if(/^OUTSIDE/.test(m)){showAsk(m.replace(/^OUTSIDE:\s*/,''));$('#sp_e').textContent=''}else $('#sp_e').textContent=m;btn.disabled=false}
  };
}
window.gpsModal=gpsModal=function(){flow('in')};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#co,[data-mh=out]');if(!b||!native()||!live())return;e.preventDefault();e.stopImmediatePropagation();flow('out')},true);

/* ---- first login: explain and ask for Location and Camera ---- */
async function askPerms(){
  if(!native()||localStorage.getItem('mhr_perm_done')==='1')return;
  if(document.querySelector('.mhroff-ov'))return;
  localStorage.setItem('mhr_perm_done','1');
  const o=document.createElement('div');o.className='mhroff-ov';
  o.innerHTML=`<div class="mhroff-card"><h2>${L('Allow access','अनुमति दें')}</h2><p style="text-align:left"><b>${L('Location','लोकेशन')}</b><br>${L('To check you are at your branch or site when you punch.','पंच करते समय यह जाँचने के लिए कि आप ब्रांच या साइट पर हैं।')}<br><br><b>${L('Camera','कैमरा')}</b><br>${L('To take your selfie when you punch in and out.','पंच इन/आउट पर आपकी सेल्फ़ी लेने के लिए।')}<br><br><small>${L('Android will now ask. For location, if your company uses tracking choose "Allow all the time"; otherwise "While using the app".','अब Android पूछेगा। अगर कंपनी ट्रैकिंग इस्तेमाल करती है तो लोकेशन के लिए "हमेशा अनुमति दें" चुनें, नहीं तो "ऐप इस्तेमाल करते समय"।')}</small></p><button id="pm_go">${L('Allow','अनुमति दें')}</button><button id="pm_x" class="ghost">${L('Not now','अभी नहीं')}</button></div>`;
  document.body.appendChild(o);
  o.querySelector('#pm_x').onclick=()=>o.remove();
  o.querySelector('#pm_go').onclick=async()=>{o.remove();
    try{await pos()}catch(e){}
    try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});s.getTracks().forEach(t=>t.stop())}catch(e){}};
}
const w=setInterval(()=>{if(live()){clearInterval(w);setTimeout(askPerms,2500)}},3000);

/* ---- Core Setting: branch points, who needs a selfie, punch log ---- */
const S={loaded:false,loading:false,err:'',cfg:{},branches:[],sel:{},log:null,logDate:''};
async function load(){if(S.loading)return;S.loading=true;try{const d=await rpc('punch_cfg_get');S.cfg={};(d.cfg||[]).forEach(c=>S.cfg[c.emp]=c.selfie);S.branches=d.branches||[];S.loaded=true;S.err=''}catch(e){S.err=e.message}S.loading=false;render()}
NEWT.spun=['Selfie and location punch','सेल्फ़ी और लोकेशन पंच'];
{const g=SGR.find(x=>x.id==='access');if(g&&!g.tabs.includes('spun'))g.tabs.push('spun')}
const _sto=settingsTabOn;settingsTabOn=function(k){if(k==='spun')return state.role==='admin';return _sto(k)};
const uu=n=>LIVE.map.emps[n];
window.spunTab=function(){
  if(!live())return `<div class="card">${L('Works only with the live database.','सिर्फ़ लाइव डेटाबेस के साथ चलता है।')}</div>`;
  if(!S.loaded&&!S.loading)load();
  if(!S.loaded)return `<div class="card">${S.err?esc(S.err):L('Loading…','लोड हो रहा है…')}</div>`;
  const br=S.branches.map(b=>`<tr><td><b>${esc(b.name)}</b></td><td><input class="inp" style="width:110px" data-bl="${b.id}" data-f="lat" value="${b.lat==null?'':b.lat}" placeholder="lat"></td><td><input class="inp" style="width:110px" data-bl="${b.id}" data-f="lng" value="${b.lng==null?'':b.lng}" placeholder="lng"></td><td><input class="inp" style="width:70px" data-bl="${b.id}" data-f="radius" value="${b.radius||200}"></td><td><button class="btn btn-o btn-s" data-spgps="${b.id}">${L('Use my location','मेरी लोकेशन')}</button> <button class="btn btn-p btn-s" data-spsave="${b.id}">${L('Save','सेव')}</button></td></tr>`).join('');
  const em=(DATA.emps||[]).filter(e=>e.active&&uu(e.id)).map(e=>`<label style="display:block;margin:3px 0"><input type="checkbox" data-spsel="${e.id}" ${S.sel[e.id]?'checked':''}> ${esc(e.name)} <small>${esc(e.code||'')}</small> ${S.cfg[uu(e.id)]?`<span class="pill p-ok">${L('Selfie on','सेल्फ़ी चालू')}</span>`:''}</label>`).join('');
  return `<div class="card" style="margin-bottom:12px"><b>${L('Branch location and range','ब्रांच की लोकेशन और दायरा')}</b>
   <p class="rule" style="font-size:12.5px">${L('Stand at the branch with your phone and tap "Use my location", then Save. Outside this range an employee can still punch but must write a reason, and HR sees it.','फ़ोन लेकर ब्रांच पर खड़े हों, "मेरी लोकेशन" दबाएँ, फिर सेव करें। इस दायरे के बाहर कर्मचारी पंच कर सकता है पर कारण लिखना होगा, और HR को दिखेगा।')}</p>
   <div style="overflow:auto"><table class="tbl nocard"><thead><tr><th>${L('Branch','ब्रांच')}</th><th>Lat</th><th>Lng</th><th>${L('Range (m)','दायरा (मी)')}</th><th></th></tr></thead><tbody>${br}</tbody></table></div></div>
  <div class="card" style="margin-bottom:12px"><b>${L('Who must take a selfie','किसे सेल्फ़ी लेनी है')}</b>
   <div style="margin:8px 0"><button class="btn btn-p btn-s" data-spon="1">${L('Selfie On','सेल्फ़ी चालू')}</button> <button class="btn btn-o btn-s" data-spon="0">${L('Selfie Off','सेल्फ़ी बंद')}</button></div>
   <div style="max-height:260px;overflow:auto">${em}</div></div>
  <div class="card"><b>${L('Punch log with selfie and place','सेल्फ़ी और जगह के साथ पंच लॉग')}</b>
   <div style="margin:8px 0"><input type="date" class="inp" id="splogd" value="${S.logDate||new Date(Date.now()+19800000).toISOString().slice(0,10)}"> <button class="btn btn-o btn-s" data-splog>${L('Show','दिखाएँ')}</button></div><div id="splog">${S.log||''}</div></div>`;
};
async function showLog(){
  const d=document.getElementById('splogd').value;S.logDate=d;const box=document.getElementById('splog');box.textContent='…';
  try{const rows=await rpc('punch_log',{d});
    const one=async(g,label)=>{if(!g)return '';let img='';if(g.photo){const u=await LIVE.sb.storage.from('selfies').createSignedUrl(g.photo,300);if(u.data)img=`<img src="${u.data.signedUrl}" style="width:64px;height:64px;object-fit:cover;border-radius:8px;vertical-align:middle;margin-right:6px">`}
      return `<div style="margin:4px 0">${img}<b>${label}</b> ${g.far?`<span class="pill p-bad">${g.dist} m</span>`:g.dist!=null?`<span class="pill p-ok">${g.dist} m</span>`:''} ${g.reason?esc(g.reason):''} ${g.nophoto?`<span class="pill p-warn">${L('No selfie','सेल्फ़ी नहीं')}</span>`:''} ${g.unapproved?`<span class="pill p-bad">${L('Location not approved','लोकेशन मंज़ूर नहीं')}</span>`:''} ${g.locreq?`<span class="pill p-ok">${L('Location request','लोकेशन रिक्वेस्ट')}</span>`:''} ${g.offline?`<span class="pill p-gray">${L('Offline','ऑफ़लाइन')}</span>`:''}</div>`};
    let h='';for(const r of rows){h+=`<div style="border-top:1px solid var(--line);padding:8px 0"><b>${esc(r.name)}</b> <small>${r.in?new Date(r.in).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}):''} – ${r.out?new Date(r.out).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}):''}</small>${await one(r.in_geo,L('In','इन'))}${await one(r.out_geo,L('Out','आउट'))}</div>`}
    box.innerHTML=h||`<small>${L('No selfie or location punches on this day.','इस दिन कोई सेल्फ़ी/लोकेशन पंच नहीं।')}</small>`;
  }catch(e){box.textContent=e.message}
}
document.addEventListener('click',async ev=>{
  const b=ev.target.closest&&ev.target.closest('[data-spsel],[data-spon],[data-spsave],[data-spgps],[data-splog]');if(!b)return;const d=b.dataset;
  try{
    if(d.spsel!==undefined){S.sel[d.spsel]=b.checked;return}
    if(d.spon!==undefined){const a=Object.keys(S.sel).filter(k=>S.sel[k]).map(k=>uu(+k));if(!a.length){toast(L('Select people first','पहले लोग चुनें'));return}await rpc('punch_cfg_set',{emps:a,selfie_:d.spon==='1'});S.sel={};S.loaded=false;toast(L('Saved','सेव हुआ'));load();return}
    if(d.spgps!==undefined){const p=await pos();document.querySelector(`[data-bl="${d.spgps}"][data-f=lat]`).value=p.latitude.toFixed(6);document.querySelector(`[data-bl="${d.spgps}"][data-f=lng]`).value=p.longitude.toFixed(6);return}
    if(d.spsave!==undefined){const g=f=>document.querySelector(`[data-bl="${d.spsave}"][data-f=${f}]`).value;await rpc('branch_geo_set',{b:d.spsave,lat_:+g('lat'),lng_:+g('lng'),radius_:+g('radius')});toast(L('Saved','सेव हुआ'));S.loaded=false;load();return}
    if(d.splog!==undefined){showLog();return}
  }catch(err){toast(err.message||'Error')}
});
})();
