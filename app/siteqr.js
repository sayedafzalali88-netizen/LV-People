/* Attendance QR of a client site: one sticker at the gate, scanned before Punch In and Punch Out.
   The server checks the code, the distance from the site and the selfie (site_qr, punch_geo); the phone never gets the code.
   Also the one QR scanner of the app (checkpoint stickers use it too): the phone's own reader, or jsqr.min.js where the phone has none. */
(function(){'use strict';
const e_=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const live=()=>!!(window.LIVE&&LIVE.on&&LIVE.profile&&LIVE.sb);
const isHR=()=>['admin','hr'].includes(state.role);
let jq=null;
const jsqr=()=>window.jsQR?Promise.resolve():(jq=jq||new Promise((ok,no)=>{const s=document.createElement('script');s.src='jsqr.min.js';s.onload=ok;s.onerror=()=>{jq=null;no(new Error('jsqr'))};document.head.appendChild(s)}));
/* the punch screens use the look of offline.js, which adds it only in the phone app: the browser needs it too */
{const st=document.createElement('style');st.textContent=`.mhroff-ov{position:fixed;inset:0;z-index:2147483000;background:#0b3b36;display:grid;place-items:center;padding:20px;font-family:system-ui,sans-serif}.mhroff-card{background:#fff;border-radius:16px;padding:22px;width:100%;max-width:340px;text-align:center;color:#1a2b2a}.mhroff-card h2{margin:0 0 6px;font-size:19px}.mhroff-card p{margin:0 0 14px;font-size:13px;color:#4b5b5a}.mhroff-card input{width:100%;box-sizing:border-box;font-size:26px;letter-spacing:10px;text-align:center;padding:10px;border:1px solid #c9d4d3;border-radius:10px;margin-bottom:10px}.mhroff-card button{width:100%;padding:12px;border:0;border-radius:10px;font-size:15px;font-weight:600;background:#0b3b36;color:#fff;margin-top:4px}.mhroff-card button.ghost{background:none;color:#0b3b36;font-weight:500;font-size:13px}.mhroff-err{color:#b91c1c;font-size:13px;min-height:18px;margin-bottom:4px}`;document.head.prepend(st)}
/* reads the QR from a running <video>; gives a function that stops it */
window.qrWatch=async function(v,cb){let stop=false,bd=null;
  try{if('BarcodeDetector' in window&&(await BarcodeDetector.getSupportedFormats()).includes('qr_code'))bd=new BarcodeDetector({formats:['qr_code']})}catch(x){}
  if(!bd)await jsqr();
  const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});
  (async function lp(){if(stop)return;let raw='';
    try{if(v.videoWidth){if(bd){const r=await bd.detect(v);raw=r&&r[0]?r[0].rawValue:''}
      else{const k=Math.min(1,640/Math.max(v.videoWidth,v.videoHeight));c.width=Math.round(v.videoWidth*k);c.height=Math.round(v.videoHeight*k);g.drawImage(v,0,0,c.width,c.height);const d=g.getImageData(0,0,c.width,c.height),r=jsQR(d.data,d.width,d.height,{inversionAttempts:'dontInvert'});raw=r?r.data:''}}}catch(x){}
    if(stop)return;if(raw&&cb(raw)!==false){stop=true;return}setTimeout(lp,250)})();
  return ()=>{stop=true}};
/* ---------- the guard: scan (or type) the gate QR. Gives {code}, {none:true} (sticker torn or missing) or null (cancelled) ---------- */
const codeOf=s=>{const m=/MHR-AT:([A-Za-z0-9]+)/.exec(s||'');return m?m[1].toUpperCase():/^AT[0-9A-F]{8}$/i.test(String(s||'').trim())?String(s).trim().toUpperCase():''};
window.siteQrScan=function(sites,kind,msg){return new Promise(res=>{
  const o=document.createElement('div');o.className='mhroff-ov';o.style.zIndex=2147483060;
  const nm_=(sites||[]).map(x=>x.c+(x.s?' · '+x.s:'')).join(', ');
  o.innerHTML=`<div class="mhroff-card" style="max-width:360px"><h2>${kind==='in'?L('Punch In','पंच इन'):L('Punch Out','पंच आउट')}</h2><p style="margin-bottom:8px"><b>${L('Scan the attendance QR at the gate','गेट पर लगा हाज़िरी का QR स्कैन करें')}</b><br>${e_(nm_)}</p>
   <div style="position:relative"><video id="sq_v" autoplay playsinline muted style="width:100%;height:230px;border-radius:12px;background:#1b2a29;object-fit:cover;display:block"></video><div style="position:absolute;inset:25px calc(50% - 90px);border:3px solid #F0CB5B;border-radius:14px;pointer-events:none"></div></div>
   <div class="mhroff-err" id="sq_e" style="margin-top:6px">${e_(msg||'')}</div>
   <div id="sq_t" style="display:none"><input id="sq_c" autocomplete="off" placeholder="AT…" maxlength="12" style="font-size:18px;letter-spacing:2px;text-transform:uppercase"><button id="sq_ok">${L('Next','आगे')}</button></div>
   <button class="ghost" id="sq_ty">${L('Cannot scan? Type the code','स्कैन नहीं हो रहा? कोड लिखें')}</button><button class="ghost" id="sq_no">${L('The sticker is torn or missing','स्टिकर फटा है या नहीं है')}</button><button class="ghost" id="sq_x">${L('Cancel','रद्द करें')}</button></div>`;
  document.body.appendChild(o);const $=s=>o.querySelector(s);let stm=null,off=()=>{},done=false;
  const end=r=>{if(done)return;done=true;off();try{stm&&stm.getTracks().forEach(t=>t.stop())}catch(e){}o.remove();res(r)};
  const typed=()=>{$('#sq_t').style.display='block';$('#sq_ty').style.display='none'};
  $('#sq_x').onclick=()=>end(null);$('#sq_no').onclick=()=>end({none:true});
  $('#sq_ty').onclick=()=>{typed();$('#sq_c').focus()};
  $('#sq_ok').onclick=()=>{const c=codeOf($('#sq_c').value);if(!c){$('#sq_e').textContent=L('The code is AT and 8 letters or numbers, as on the sticker','कोड AT और उसके बाद 8 अक्षर या अंक है, जैसा स्टिकर पर छपा है');return}end({code:c})};
  (async()=>{try{stm=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280}},audio:false});if(done){stm.getTracks().forEach(t=>t.stop());return}
      const v=$('#sq_v');v.srcObject=stm;v.muted=true;v.play().catch(()=>{});off=await qrWatch(v,raw=>{const c=codeOf(raw);if(c){end({code:c});return}$('#sq_e').textContent=/MHR-CP:/.test(raw)?L('This is a round sticker. Scan the ATTENDANCE sticker','यह राउंड का स्टिकर है। ATTENDANCE वाला स्कैन करें'):L('This is not an attendance QR','यह हाज़िरी का QR नहीं है');return false});if(done)off()}
    catch(e){if(!done){$('#sq_e').textContent=L('The camera did not open. Type the code on the sticker','कैमरा नहीं खुला। स्टिकर का कोड लिखें');typed()}}})()})};
/* ---------- Admin / HR: Core Setting > Clients & Sites > Daily Surveillance ---------- */
const Q={rows:null,loading:false,err:''};
async function rpc(n,a){const r=await LIVE.sb.rpc(n,a||{});if(r.error)throw new Error(r.error.message);return r.data}
async function load(){if(Q.loading)return;Q.loading=true;try{Q.rows=await rpc('site_qr_list');Q.err=''}catch(e){Q.rows=[];Q.err=e.message}Q.loading=false;render()}
const all=()=>(typeof CLCLI!=='undefined'?CLCLI:[]).filter(c=>c.active!==false).flatMap(c=>clSites(c).filter(s=>s.active!==false).map(s=>({c,s})));
const row=(cl,si)=>(Q.rows||[]).find(r=>+r.cl===+cl&&+r.site===+si);
const find=k=>{const [a,b]=k.split('|');return all().find(x=>+x.c.id===+a&&+x.s.id===+b)};
function card(){
  if(!isHR())return '';
  const head=`<h3 style="margin:0 0 6px">${L('Attendance QR of sites','साइट का हाज़िरी QR')}</h3><p style="color:var(--muted);font-size:13px;margin:0 0 8px">${L('Where the QR is On, the guards posted at that site scan the gate sticker before Punch In and Punch Out, and must be near the site. Selfie and GPS stay. Everyone else punches as before.','जिस साइट का QR चालू है, वहाँ लगे गार्ड को पंच इन और पंच आउट से पहले गेट का स्टिकर स्कैन करना होगा और साइट के पास होना होगा। सेल्फ़ी और GPS वैसे ही रहेंगे। बाकी सब पहले जैसे पंच करेंगे।')}</p>`;
  if(!live())return `<div class="card">${head}<p style="color:var(--muted)">${L('Works only with the live database.','सिर्फ़ लाइव डेटाबेस के साथ चलता है।')}</p></div>`;
  if(!Q.rows){load();return `<div class="card">${head}${L('Loading…','लोड हो रहा है…')}</div>`}
  if(Q.err)return `<div class="card">${head}<p style="color:var(--bad)">${e_(Q.err)}</p><button class="btn btn-o btn-s" data-aqrre="1">${L('Try again','फिर कोशिश करें')}</button></div>`;
  const xs=all();
  return `<div class="card tw">${head}<table class="tbl"><thead><tr><th>${L('Site','साइट')}</th><th>${L('QR needed','QR ज़रूरी')}</th><th>${L('Place of the site (GPS)','साइट की जगह (GPS)')}</th><th>${L('How far (meter)','कितनी दूर तक (मीटर)')}</th><th></th></tr></thead><tbody>${xs.map(({c,s})=>{const r=row(c.id,s.id),k=c.id+'|'+s.id,g=r&&r.lat!=null;
    if(!+s.id)return `<tr><td><b>${e_(c.name)}</b></td><td colspan="4"><small style="color:var(--muted)">${L('Open this client once in Clients & Sites and save its site first.','पहले Clients & Sites में यह क्लाइंट खोलकर इसकी साइट सेव करें।')}</small></td></tr>`;
    return `<tr><td><b>${e_(c.name)}</b> · ${e_(s.name||'Main site')}</td><td><label style="display:flex;gap:6px;align-items:center;font-weight:600;margin:0"><input type="checkbox" data-aqron="${k}" ${r&&r.req?'checked':''}> ${r&&r.req?L('On','चालू'):L('Off','बंद')}</label></td><td>${g?`<span class="pill p-ok">${L('Set','तय है')}</span>`:`<span class="pill p-warn">${L('Not set','तय नहीं')}</span>`} <button class="btn btn-o btn-s" data-aqrgps="${k}">${g?L('Change','बदलें'):L('Set the place','जगह तय करें')}</button></td><td>${g?`<input class="inp" type="number" min="50" max="2000" step="10" style="width:90px" data-aqrr="${k}" value="${r.radius}">`:'—'}</td><td style="text-align:right;white-space:nowrap">${g?`<button class="btn btn-o btn-s" data-aqrnew="${k}">${L('New QR','नया QR')}</button> <button class="btn btn-p btn-s" data-aqrpr="${k}">${L('Print sticker','स्टिकर प्रिंट')}</button>`:''}</td></tr>`}).join('')||`<tr><td style="color:var(--muted)">${L('No active client yet.','अभी कोई एक्टिव क्लाइंट नहीं।')}</td></tr>`}</tbody></table></div>`}
const _t=window.svTab;if(_t)window.svTab=function(){return _t.apply(this,arguments)+card()};
async function save(k,a,what){const x=find(k);if(!x)return;const r=await rpc('site_qr_set',Object.assign({cl_:+x.c.id,site_:+x.s.id},a));
  const i=(Q.rows||[]).findIndex(y=>+y.cl===+r.cl&&+y.site===+r.site);if(i>=0)Q.rows[i]=r;else Q.rows.push(r);
  audit('Attendance QR',what,x.c.name+' · '+(x.s.name||''),'');toast(L('Saved','सेव हुआ'));render()}
const parse=s=>{const m=/(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/.exec(s||'');return m&&Math.abs(+m[1])<=90&&Math.abs(+m[2])<=180?[+m[1],+m[2]]:null};
function gpsForm(k){const x=find(k),r=x&&row(x.c.id,x.s.id);if(!x)return;
  openModal(`<h3>${L('Place of the site','साइट की जगह')}</h3><p style="font-size:13px;color:var(--muted)">${e_(x.c.name)} · ${e_(x.s.name||'')}</p><p style="font-size:13px">${L('Stand at the gate with the phone and press the button. Or, in Google Maps, press and hold on the gate and paste the two numbers here.','गेट पर खड़े होकर फ़ोन से बटन दबाएँ। या Google Maps में गेट पर उँगली दबाकर रखें और वहाँ आए दो नंबर यहाँ डालें।')}</p>
   <button type="button" class="btn btn-o" id="sq_g">📍 ${L('Take the GPS here','यहाँ का GPS लें')}</button><div style="margin-top:8px"><label>${L('GPS point','GPS पॉइंट')}</label><input class="inp" name="p" autocomplete="off" placeholder="21.1959, 72.8302" value="${r&&r.lat!=null?r.lat+', '+r.lng:''}"></div><div id="sq_ge" style="font-size:12px;margin-top:6px;color:var(--muted)"></div>
   <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${t('save')}</button></div>`,
   async(f,close)=>{const p=parse(f.p.value),m=f.querySelector('#sq_ge');if(!p){m.style.color='var(--bad)';m.textContent=L('Write the two numbers with a comma between','दो नंबर, बीच में कॉमा लगाकर लिखें');return}
     try{await save(k,{lat_:p[0],lng_:p[1]},'Site place set');close()}catch(e){m.style.color='var(--bad)';m.textContent=e.message}},false);
  const b=document.getElementById('sq_g');if(b)b.onclick=()=>{const m=document.getElementById('sq_ge');m.style.color='var(--muted)';m.textContent=L('Getting the location…','लोकेशन ली जा रही है…');
    navigator.geolocation.getCurrentPosition(p=>{const a=Math.round(p.coords.accuracy||0);b.closest('.modal').querySelector('[name=p]').value=p.coords.latitude.toFixed(6)+', '+p.coords.longitude.toFixed(6);m.style.color=a>60?'var(--bad)':'var(--muted)';m.textContent=a>60?L('Not exact (about '+a+' m). Go in the open and take it again.','सही नहीं आया (लगभग '+a+' मीटर का फ़र्क़)। खुले में जाकर दोबारा लें।'):L('Taken, exact to about '+a+' m','ले लिया, लगभग '+a+' मीटर तक सही')},()=>{m.style.color='var(--bad)';m.textContent=L('The location did not come. Turn on GPS.','लोकेशन नहीं मिली। GPS चालू करें।')},{enableHighAccuracy:true,timeout:20000,maximumAge:0})}}
async function printOne(k){const x=find(k),r=x&&row(x.c.id,x.s.id);if(!r)return;let im;try{im=await qrPic('MHR-AT:'+r.code,330)}catch(e){return toast(L('Could not load the QR maker','QR बनाने वाला लोड नहीं हुआ'))}
  const h=`<!doctype html><html><head><meta charset="utf-8"><title>Attendance QR</title><style>*{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}body{font-family:Arial,"Noto Sans Devanagari",sans-serif;text-align:center;margin:20px}.s{display:inline-block;width:480px;border:3px solid #0b4f4a;border-radius:22px;overflow:hidden}.h{background:#0b4f4a;color:#fff;padding:20px;font-size:38px;font-weight:800;letter-spacing:1px}.h small{display:block;color:#f2d67c;font-size:22px;margin-top:4px}.q{padding:28px 0 12px}.n{font-size:26px;font-weight:800;padding:0 14px}.c{font-size:17px;color:#445;margin:6px 0 18px}.f{background:#f0cb5b;padding:16px;font-size:20px;font-weight:700}@media print{.np{display:none}}</style></head><body><p class="np"><button onclick="print()">Print</button></p><div class="s"><div class="h">ATTENDANCE<small>हाज़िरी यहाँ लगाएँ</small></div><div class="q">${im}</div><div class="n">${e_(x.c.name)}</div><div class="c">${e_(x.s.name||'')} · ${e_(r.code)}</div><div class="f">Mirror-HR → Punch In → Scan</div></div></body></html>`;
  window.open(URL.createObjectURL(new Blob([h],{type:'text/html'})),'_blank')}
document.addEventListener('change',async ev=>{const d=ev.target.dataset||{};if(!isHR()||!(d.aqron||d.aqrr))return;
  try{if(d.aqron){const x=find(d.aqron),r=x&&row(x.c.id,x.s.id);if(ev.target.checked&&!(r&&r.lat!=null)){ev.target.checked=false;toast(L('Set the place of the site first','पहले साइट की जगह तय करें'));return gpsForm(d.aqron)}
      if(ev.target.checked&&!confirm(L('From now the guards of this site can punch only after scanning the gate QR. Is the sticker put up?','अब से इस साइट के गार्ड गेट का QR स्कैन करके ही पंच कर सकेंगे। क्या स्टिकर लग गया है?'))){ev.target.checked=false;return}
      await save(d.aqron,{req_:ev.target.checked},ev.target.checked?'On':'Off')}
    else await save(d.aqrr,{radius_:Math.round(+ev.target.value)||150},'Distance changed')}catch(e){toast(e.message);render()}});
document.addEventListener('click',async ev=>{const b=ev.target.closest&&ev.target.closest('[data-aqrgps],[data-aqrnew],[data-aqrpr],[data-aqrre]');if(!b||!isHR())return;const d=b.dataset;
  try{if(d.aqrre){Q.rows=null;render()}else if(d.aqrgps)gpsForm(d.aqrgps);else if(d.aqrpr)await printOne(d.aqrpr);
    else if(d.aqrnew&&confirm(L('Make a new QR? The old sticker stops working at once: print and put up the new one.','नया QR बनाएँ? पुराना स्टिकर तुरंत बंद हो जाएगा: नया प्रिंट करके लगाना होगा।')))await save(d.aqrnew,{newcode:true},'New QR')}catch(e){toast(e.message)}});
})();
