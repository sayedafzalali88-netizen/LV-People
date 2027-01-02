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
/* the sites whose gate QR this person must scan (none = punch as before) */
let CUR=null;const qrReq=()=>CUR&&CUR.qr&&CUR.qr.length?CUR.qr:null;
async function getCfg(){
  try{const c=CUR=await rpc('punch_my_cfg');localStorage.setItem(CFGK,JSON.stringify(c));return c}
  catch(e){const c=jget(CFGK,null);if(c&&(navigator.onLine===false||/fetch|network/i.test(String(e.message))))return CUR=c;throw e}
}
function pos(){return new Promise((res,rej)=>{if(!navigator.geolocation)return rej(new Error('nogps'));navigator.geolocation.getCurrentPosition(p=>res(p.coords),e=>rej(e),{enableHighAccuracy:true,timeout:20000,maximumAge:0})})}
const _gps=window.gpsModal;
function legacy(kind){if(kind==='in'){if(typeof _gps==='function')_gps()}else{state.checkedOut=nowStr();toast(t('toast_out'));render()}}

async function flow(kind,msg){
  if(!live()||(!native()&&!qrReq()))return legacy(kind);
  if(LIVE.support){toast(L('Support login has no employee record. Punch with an employee login.','सपोर्ट लॉगिन का कोई कर्मचारी रिकॉर्ड नहीं है। कर्मचारी लॉगिन से पंच करें।'));return}
  if(kind==='in'&&window.TRKGATE&&!(await TRKGATE.check()))return;
  let cfg;try{cfg=await getCfg()}catch(e){return legacy(kind)}
  if(!cfg||!cfg.emp){toast(L('No employee is linked to this login','इस लॉगिन से कोई कर्मचारी नहीं जुड़ा'));return}
  const sites=qrReq();let qr=null,noqr=false;
  if(sites){const r=await siteQrScan(sites,kind,msg);if(!r)return;if(r.none)noqr=true;else qr=r.code}
  const needSelfie=!!cfg.selfie,br=cfg.branch;
  const o=document.createElement('div');o.className='mhroff-ov';o.style.zIndex=2147483050;
  o.innerHTML=`<div class="mhroff-card" style="max-width:360px"><h2>${kind==='in'?L('Punch In','पंच इन'):L('Punch Out','पंच आउट')}</h2>
   <div id="sp_loc" style="font-size:13px;margin-bottom:8px">📍 ${L('Getting your location…','आपकी लोकेशन ली जा रही है…')}</div>
   ${needSelfie?`<video id="sp_v" autoplay playsinline muted style="width:100%;border-radius:12px;background:#1b2a29;max-height:260px;object-fit:cover;transform:scaleX(-1)"></video>`:''}
   <div id="sp_rs" style="display:none"><input id="sp_r" placeholder="${L('Reason for punching from here','यहाँ से पंच का कारण')}" style="font-size:15px;letter-spacing:0;text-align:left"></div>
   ${noqr?`<div style="background:#fff8e6;border:1px solid #ecd9a0;border-radius:10px;padding:8px;margin:6px 0;font-size:12.5px;text-align:left"><b style="color:#8a5a00">${L('Punch without the QR','QR के बिना पंच')}</b><br>${L('Write what happened to the sticker. It goes to your Reporting Manager, then HR, for approval.','स्टिकर का क्या हुआ, लिखें। यह मंज़ूरी के लिए रिपोर्टिंग मैनेजर, फिर HR को जाएगा।')}</div><input id="sp_nq" placeholder="${L('Reason','कारण')}" style="font-size:15px;letter-spacing:0;text-align:left">`:qr?`<div style="color:#11683f;font-weight:600;font-size:13px">✓ ${L('QR scanned','QR स्कैन हो गया')}</div>`:''}
   <div class="mhroff-err" id="sp_e"></div>
   <button id="sp_go" disabled>${needSelfie?L('Take selfie and Punch','सेल्फ़ी लें और पंच करें'):L('Punch','पंच करें')}</button><button id="sp_x" class="ghost">${L('Cancel','रद्द करें')}</button></div>`;
  document.body.appendChild(o);
  const $=s=>o.querySelector(s);let stream=null,coords=null,far=false,gpsErr='',ask=false,mode='t',photoDone=null,reqSent=false;
  const close=()=>{try{stream&&stream.getTracks().forEach(t=>t.stop())}catch(e){}o.remove()};
  $('#sp_x').onclick=close;
  const offline=navigator.onLine===false;
  let camOk=!needSelfie;
  if(needSelfie){try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640}},audio:false});$('#sp_v').srcObject=stream;$('#sp_v').muted=true;$('#sp_v').play().catch(()=>{});camOk=true}catch(e){$('#sp_e').textContent=L('Camera is off. Allow Camera for Mirror-HR in phone Settings › Apps.','कैमरा बंद है। फ़ोन Settings › Apps में Mirror-HR को Camera की अनुमति दें।')}}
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
      const reason=($(noqr?'#sp_nq':'#sp_r')&&$(noqr?'#sp_nq':'#sp_r').value||'').trim();
      if(noqr&&reason.length<3){$('#sp_e').textContent=L('Please write a reason','कृपया कारण लिखें');btn.disabled=false;return}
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
      if(qr)args.qr=qr;
      if(args.offline)args.ts=new Date().toISOString();
      if(ask&&kind==='in'&&coords&&window.PLOC&&navigator.onLine!==false)await window.PLOC.request({name:pname,lat:coords.latitude,lng:coords.longitude,from:from,to:to,reason:reason}),reqSent=true;
      window.__geoPunch=Date.now();
      const r=await rpc('punch_geo',args);
      if(noqr&&r!=='offline'){if(window.PLOC&&PLOC.refresh)PLOC.refresh()}
      if(kind==='in')TODAY[me()]={in:nowStr(),src:'GPS selfie'};else state.checkedOut=nowStr();
      close();toast(args.offline||r==='offline'?L('Saved. It will be sent when internet is back','सेव हुआ। इंटरनेट आने पर भेजा जाएगा'):(noqr?L('Punched without the QR. It has gone to your Reporting Manager, then HR, for approval.','QR के बिना पंच हो गया। मंज़ूरी के लिए रिपोर्टिंग मैनेजर, फिर HR को भेज दिया है।'):reqSent?L('Punched in. Your location request has gone to your Reporting Manager, then HR.','पंच हो गया। आपकी लोकेशन की माँग रिपोर्टिंग मैनेजर, फिर HR को भेज दी गई है।'):kind==='in'?t('toast_in'):t('toast_out')));render();
    }catch(e){window.__geoPunch=0;const m=String(e.message||e);
      if(/^QRBAD|^QRNEEDED/.test(m)){close();try{await getCfg()}catch(x){}return flow(kind,/^QRBAD/.test(m)?L('That was not the QR of your site. Scan the one at your gate.','वह आपकी साइट का QR नहीं था। अपने गेट वाला स्कैन करें।'):'')}
      const qf=/^QRFAR: You are (\d+) m from (.*?)\. Go/.exec(m);if(qf){$('#sp_e').textContent=L(`You are ${qf[1]} m from ${qf[2]}. Go to the site and punch again.`,`आप ${qf[2]} से ${qf[1]} मीटर दूर हैं। साइट पर जाकर दोबारा पंच करें।`);coords=await pos().catch(()=>coords);btn.disabled=false;return}
      if(/^OUTSIDE/.test(m)){showAsk(m.replace(/^OUTSIDE:\s*/,''));$('#sp_e').textContent=''}else $('#sp_e').textContent=m;btn.disabled=false}
  };
}
window.gpsModal=gpsModal=function(){flow('in')};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#co,[data-mh=out]');if(!b||!live()||(!native()&&!qrReq()))return;e.preventDefault();e.stopImmediatePropagation();flow('out')},true);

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
const w=setInterval(()=>{if(live()){clearInterval(w);setTimeout(askPerms,2500);if(!native()&&LIVE.profile.employee_id)getCfg().catch(()=>{})}},3000);

/* ---- Core Setting: branch points, who needs a selfie, punch log ---- */
const S={loaded:false,loading:false,err:'',cfg:{},branches:[],sel:{},log:null,logDate:'',q:'',fb:'',fd:'',fg:'',fs:''};
async function load(){if(S.loading)return;S.loading=true;try{const d=await rpc('punch_cfg_get');S.cfg={};(d.cfg||[]).forEach(c=>S.cfg[c.emp]=c);S.branches=d.branches||[];S.loaded=true;S.err=''}catch(e){S.err=e.message}S.loading=false;render()}
NEWT.spun=['Selfie and location punch','सेल्फ़ी और लोकेशन पंच'];
{const g=SGR.find(x=>x.id==='access');if(g&&!g.tabs.includes('spun'))g.tabs.push('spun')}
const _sto=settingsTabOn;settingsTabOn=function(k){if(k==='spun')return ['admin','hr'].includes(state.role)&&(()=>{try{return curSG().tabs.includes('spun')}catch(e){return true}})();return _sto(k)};
const uu=n=>LIVE.map.emps[n];
const selfieOn=e=>{const c=S.cfg[uu(e.id)];return !(c&&c.selfie===false)};
const empName=u=>{const n=LIVE.rev&&LIVE.rev.emps?+LIVE.rev.emps[u]:0,e=(DATA.emps||[]).find(x=>x.id===n);return e?e.name:''};
const spShown=()=>(DATA.emps||[]).filter(e=>e.active&&uu(e.id)&&(!S.fb||String(e.branch)===S.fb)&&(!S.fd||String(e.dept)===S.fd)&&(!S.fg||String(e.desig)===S.fg)&&(!S.fs||(S.fs==='on')===selfieOn(e)));
window.spunTab=function(){
  if(!live())return `<div class="card">${L('Works only with the live database.','सिर्फ़ लाइव डेटाबेस के साथ चलता है।')}</div>`;
  if(!S.loaded&&!S.loading)load();
  if(!S.loaded)return `<div class="card">${S.err?esc(S.err):L('Loading…','लोड हो रहा है…')}</div>`;
  const all=(DATA.emps||[]).filter(e=>e.active&&uu(e.id));
  const opts=(k,tbl,cur)=>`<option value="">${L('All','सभी')}</option>`+[...new Set(all.map(e=>String(e[k])).filter(x=>x&&x!=='undefined'&&x!=='null'))].map(v=>`<option value="${esc(v)}" ${cur===v?'selected':''}>${esc(nm(tbl,+v)||v)}</option>`).join('');
  const rows=spShown().map(e=>{const on=selfieOn(e),c=S.cfg[uu(e.id)]||{};
    return `<tr data-spq="${esc((e.name+' '+(e.code||'')).toLowerCase())}"><td><b>${esc(e.name)}</b> <small>${esc(e.code||'')}</small></td><td>${esc(nm('branches',e.branch)||'')}</td><td>${esc(nm('desigs',e.desig)||'')}</td>
     <td style="white-space:nowrap"><button class="btn ${on?'btn-p':'btn-o'} btn-s" data-spset="${e.id}|1">${L('On','चालू')}</button> <button class="btn ${on?'btn-o':'btn-p'} btn-s" ${on?'':'style="background:#c0392b;border-color:#c0392b"'} data-spset="${e.id}|0">${L('Off','बंद')}</button></td>
     <td><small>${on?'':esc(L('Off by','बंद किया'))+' '+esc(empName(c.by))+' · '+(c.at?new Date(c.at).toLocaleDateString('en-IN'):'')+(c.reason?' · "'+esc(c.reason)+'"':'')}</small></td></tr>`}).join('');
  return `<div class="card" style="margin-bottom:12px"><b>${L('Who must take a selfie','किसे सेल्फ़ी लेनी है')}</b>
   <div class="rule" style="font-size:12.5px;margin:6px 0">${L('Selfie is On for everyone by default, new employees too. Turn it Off only for a special request: a short reason is saved with who did it and when.','सेल्फ़ी सबके लिए डिफ़ॉल्ट चालू है, नए कर्मचारी के लिए भी। बंद सिर्फ़ ख़ास रिक्वेस्ट पर करें: छोटा कारण, किसने और कब, सेव होता है।')}</div>
   <div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"><input class="inp" id="selq" placeholder="${L('Search name or code…','नाम या कोड खोजें…')}" value="${esc(S.q)}" style="width:210px">
    <select class="inp" data-spf="fb">${opts('branch','branches',S.fb)}</select><select class="inp" data-spf="fd">${opts('dept','depts',S.fd)}</select><select class="inp" data-spf="fg">${opts('desig','desigs',S.fg)}</select>
    <select class="inp" data-spf="fs"><option value="">${L('Selfie: All','सेल्फ़ी: सभी')}</option><option value="on" ${S.fs==='on'?'selected':''}>${L('On','चालू')}</option><option value="off" ${S.fs==='off'?'selected':''}>${L('Off','बंद')}</option></select>
    <span style="flex:1"></span><button class="btn btn-o btn-s" data-spall="1">${L('Set all shown: On','दिखे सब: चालू')}</button> <button class="btn btn-o btn-s" data-spall="0">${L('Set all shown: Off','दिखे सब: बंद')}</button></div>
   <div style="max-height:460px;overflow:auto"><table class="tbl nocard"><thead><tr><th>${L('Employee','कर्मचारी')}</th><th>${L('Branch','ब्रांच')}</th><th>${L('Designation','पद')}</th><th>${L('Selfie','सेल्फ़ी')}</th><th>${L('Note','नोट')}</th></tr></thead><tbody>${rows||`<tr><td colspan="5"><small>${L('Nobody matches.','कोई नहीं मिला।')}</small></td></tr>`}</tbody></table></div></div>
  <div class="card"><b>${L('Punch log with selfie and place','सेल्फ़ी और जगह के साथ पंच लॉग')}</b>
   <div style="margin:8px 0"><input type="date" class="inp" id="splogd" value="${S.logDate||new Date(Date.now()+19800000).toISOString().slice(0,10)}"> <button class="btn btn-o btn-s" data-splog>${L('Show','दिखाएँ')}</button></div><div id="splog">${S.log||''}</div></div>`;
};
/* Off asks for a short reason */
function askReason(n){return new Promise(res=>{
  const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:2147483100;background:#0008;display:grid;place-items:center;padding:16px';
  o.innerHTML='<div style="background:#fff;border-radius:14px;padding:16px;max-width:360px;width:100%"><b>'+L('Turn selfie Off for ','सेल्फ़ी बंद करें: ')+n+'</b><p style="font-size:12.5px;color:#556;margin:6px 0">'+L('Write the reason (saved with your name and the date).','कारण लिखें (आपके नाम और तारीख़ के साथ सेव होगा)।')+'</p><input id="sr_t" class="inp" style="width:100%" maxlength="120"><div style="margin-top:10px;display:flex;gap:8px;justify-content:flex-end"><button class="btn btn-o btn-s" id="sr_x">'+L('Cancel','रद्द')+'</button><button class="btn btn-p btn-s" id="sr_ok">'+L('Turn Off','बंद करें')+'</button></div></div>';
  document.body.appendChild(o);const t=o.querySelector('#sr_t');t.focus();
  o.querySelector('#sr_x').onclick=()=>{o.remove();res(null)};
  o.querySelector('#sr_ok').onclick=()=>{const v=t.value.trim();if(v.length<3){t.style.borderColor='#c0392b';return}o.remove();res(v)}})}
async function spApply(ids,on){
  if(!ids.length)return;let reason=null;
  if(!on){reason=await askReason(ids.length===1?(((DATA.emps||[]).find(e=>uu(e.id)===ids[0])||{}).name||''):ids.length+' '+L('people','लोग'));if(!reason)return}
  await rpc('punch_cfg_set',{emps:ids,selfie_:on,reason_:reason});S.loaded=false;toast(L('Saved','सेव हुआ'));load()}
document.addEventListener('input',ev=>{const q=ev.target&&ev.target.id==='selq'?ev.target:null;if(!q)return;S.q=q.value;const v=q.value.toLowerCase();document.querySelectorAll('[data-spq]').forEach(r=>{r.style.display=r.dataset.spq.includes(v)?'':'none'})});
document.addEventListener('change',ev=>{const f=ev.target&&ev.target.dataset&&ev.target.dataset.spf;if(!f)return;S[f]=ev.target.value;render()});
async function showLog(){
  const d=document.getElementById('splogd').value;S.logDate=d;const box=document.getElementById('splog');box.textContent='…';
  try{const rows=await rpc('punch_log',{d});
    const one=async(g,label)=>{if(!g)return '';let img='';if(g.photo){const u=await LIVE.sb.storage.from('selfies').createSignedUrl(g.photo,300);if(u.data)img=`<img src="${u.data.signedUrl}" style="width:64px;height:64px;object-fit:cover;border-radius:8px;vertical-align:middle;margin-right:6px">`}
      return `<div style="margin:4px 0">${img}<b>${label}</b> ${g.far?`<span class="pill p-bad">${g.dist} m</span>`:g.dist!=null?`<span class="pill p-ok">${g.dist} m</span>`:''} ${g.reason?esc(g.reason):''} ${g.nophoto?`<span class="pill p-warn">${L('No selfie','सेल्फ़ी नहीं')}</span>`:''} ${g.unapproved?`<span class="pill p-bad">${L('Location not approved','लोकेशन मंज़ूर नहीं')}</span>`:''} ${g.qr?`<span class="pill ${g.qr==='ok'?'p-ok':'p-bad'}">${g.qr==='ok'?'QR ✓ '+esc(g.site||''):g.qr==='bad'?L('Wrong QR','ग़लत QR'):g.qr==='far'?L('QR, but far from the site','QR, पर साइट से दूर'):g.qr==='nogps'?L('QR, no GPS','QR, GPS नहीं'):L('Without QR','QR के बिना')}</span>`:''} ${g.locreq?`<span class="pill p-ok">${L('Location request','लोकेशन रिक्वेस्ट')}</span>`:''} ${g.offline?`<span class="pill p-gray">${L('Offline','ऑफ़लाइन')}</span>`:''}</div>`};
    let h='';for(const r of rows){h+=`<div style="border-top:1px solid var(--line);padding:8px 0"><b>${esc(r.name)}</b> <small>${r.in?new Date(r.in).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}):''} – ${r.out?new Date(r.out).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}):''}</small>${await one(r.in_geo,L('In','इन'))}${await one(r.out_geo,L('Out','आउट'))}</div>`}
    box.innerHTML=h||`<small>${L('No selfie or location punches on this day.','इस दिन कोई सेल्फ़ी/लोकेशन पंच नहीं।')}</small>`;
  }catch(e){box.textContent=e.message}
}
document.addEventListener('click',async ev=>{
  const b=ev.target.closest&&ev.target.closest('[data-spset],[data-spall],[data-splog]');if(!b)return;const d=b.dataset;
  try{
    if(d.spset!==undefined){const [id,v]=d.spset.split('|');const e=(DATA.emps||[]).find(x=>x.id===+id);if(e&&selfieOn(e)===(v==='1'))return;await spApply([uu(+id)],v==='1');return}
    if(d.spall!==undefined){const ids=spShown().filter(e=>selfieOn(e)!==(d.spall==='1')).map(e=>uu(e.id));if(!ids.length){toast(L('Nothing to change','बदलने को कुछ नहीं'));return}await spApply(ids,d.spall==='1');return}
    if(d.splog!==undefined){showLog();return}
  }catch(err){toast(err.message||'Error')}
});
})();
