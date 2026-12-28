/* Employee tracking (GPS). Admin sets who is tracked; the Android app records the route and sends it; only allowed people see it.
   All data goes through checked server functions (track_*). Nothing here reads the tables directly. */
(function(){
'use strict';
const sbc=()=>window.LIVE&&LIVE.sb;
const isApp=()=>!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
const TRK={loaded:false,loading:false,err:'',cfg:{},viewers:[],set:{every_min:2,every_m:50,stop_min:10,keep_days:90,shift_from:'09:00:00',shift_to:'18:00:00'},sel:{},live:null,day:null,dayEmp:0,dayDate:'',who:null};
window.TRK=TRK;
const uu=n=>LIVE&&LIVE.map&&LIVE.map.emps?LIVE.map.emps[n]:null;
const nn=u=>{const m=LIVE&&LIVE.rev&&LIVE.rev.emps;return m?+m[u]:0};
const hm=s=>String(s||'').slice(0,5);
const emps=()=>(DATA.emps||[]).filter(e=>e.active&&uu(e.id));
async function rpc(n,a){const r=await sbc().rpc(n,a||{});if(r.error)throw new Error(r.error.message);return r.data}
async function load(){
  if(TRK.loading)return;TRK.loading=true;
  try{const d=await rpc('track_admin_get');TRK.cfg={};(d.cfg||[]).forEach(c=>{TRK.cfg[c.emp]=c});TRK.viewers=d.viewers||[];Object.assign(TRK.set,d.settings||{});TRK.loaded=true;TRK.err=''}
  catch(e){TRK.err=e.message}
  TRK.loading=false;render();
}
/* ---------- Core Setting > Tracking ---------- */
NEWT.trk=['Tracking (GPS)','ट्रैकिंग (GPS)'];
{const g=SGR.find(x=>x.id==='access');if(g&&!g.tabs.includes('trk'))g.tabs.push('trk')}
const _sto=settingsTabOn;settingsTabOn=function(k){if(k==='trk')return state.role==='admin'&&(()=>{try{return curSG().tabs.includes('trk')}catch(e){return true}})();return _sto(k)};
/* one place that works out where a tracked person stands now (used by the Tracking page) */
function statusOf(c,id){
  const last=c.last?new Date(c.last).getTime():0,ago=last?Math.round((Date.now()-last)/60000):null,st=c.status||{};
  const n=new Date(Date.now()+19800000),m=n.getUTCHours()*60+n.getUTCMinutes();
  const co=()=>inShift({on:true,mode:'shift',from:TRK.set.shift_from,to:TRK.set.shift_to});
  let inS,wo=false,txt=hm(TRK.set.shift_from)+'–'+hm(TRK.set.shift_to);
  if(c.mode==='24h'){inS=true;txt=L('Any time','कभी भी')}
  else{try{const d=today(),a=asgFor(id,d),sh=a&&shiftFor(id,d),hh=x=>String(Math.floor(x/60)%24).padStart(2,'0')+':'+String(x%60).padStart(2,'0');
    wo=!!(a&&a.wo!=null&&a.wo===new Date(d+'T00:00:00Z').getUTCDay());
    if(sh){txt=hh(sh.start)+'–'+hh(sh.end);inS=!wo&&(sh.end>sh.start?m>=sh.start&&m<=sh.end:m>=sh.start||m<=sh.end)}else inS=co()}catch(e){inS=co()}}
  if(wo)txt=L('Weekly off','साप्ताहिक छुट्टी');
  const o={shift:txt,ago:ago,last:last,batt:c.dev&&st.batt===false,inS:inS,wo:wo};
  if(!c.dev){o.k='notset';o.todo=L('Ask them to install the latest app, open it and tap I agree','नया ऐप डालने, खोलने और "मैं सहमत हूँ" दबाने को कहें');return o}
  if(ago!=null&&ago<=15){o.k='ok';o.todo=o.batt?L('Battery is restricted: tracking may stop','बैटरी रोक है: ट्रैकिंग बंद हो सकती है'):'';return o}
  if(!inS){o.k=wo?'wo':'off';o.todo='';return o}
  o.k='nosig';
  o.why=!st.bg?L('Location "Allow all the time" is off','लोकेशन "हमेशा" बंद'):st.gps===false?L('GPS is off','GPS बंद'):L('The phone may have stopped the app','फ़ोन ने ऐप बंद कर दिया होगा');
  o.todo=!st.bg?L('Call them: set Location to "Allow all the time"','फ़ोन करें: लोकेशन "हमेशा" करवाएँ'):st.gps===false?L('Call them: turn GPS on','फ़ोन करें: GPS चालू करवाएँ'):L('Ask them to open the app and set Battery to Unrestricted','ऐप खोलने और बैटरी Unrestricted करने को कहें');
  return o}
function trkShown(){const F=TRK.f||{},q=(F.q||'').toLowerCase();return emps().filter(e=>{const on=!!(TRK.cfg[uu(e.id)]||{}).on;
  return (!q||(e.name+' '+(e.code||'')).toLowerCase().includes(q))&&(!F.fb||String(e.branch)===F.fb)&&(!F.fd||String(e.dept)===F.fd)&&(!F.fg||String(e.desig)===F.fg)&&(!F.fs||(F.fs==='on')===on)})}
window.trkTab=function(){
  if(!sbc()||!LIVE.on)return `<div class="card">${L('Tracking works only with the live database.','ट्रैकिंग सिर्फ़ लाइव डेटाबेस के साथ चलती है।')}</div>`;
  if(!TRK.loaded&&!TRK.loading)load();
  if(!TRK.loaded)return `<div class="card">${TRK.err?esc(TRK.err):L('Loading…','लोड हो रहा है…')}</div>`;
  const all=emps(),F=TRK.f=TRK.f||{q:'',fb:'',fd:'',fg:'',fs:''};
  const opts=(k,tbl,cur)=>`<option value="">${L('All','सभी')}</option>`+[...new Set(all.map(e=>String(e[k])).filter(x=>x&&x!=='undefined'&&x!=='null'))].map(v=>`<option value="${esc(v)}" ${cur===v?'selected':''}>${esc(nm(tbl,+v)||v)}</option>`).join('');
  const rows=trkShown().map(e=>{const c=TRK.cfg[uu(e.id)]||{},on=!!c.on,b=(x,lab,yes)=>`<button class="btn ${yes?'btn-p':'btn-o'} btn-s" ${x}>${lab}</button>`;
    return `<tr data-trkq="${esc((e.name+' '+(e.code||'')).toLowerCase())}"><td><b>${esc(e.name)}</b> <small>${esc(e.code||'')}</small></td><td>${esc(nm('branches',e.branch)||'')}</td><td>${esc(nm('desigs',e.desig)||'')}</td>
     <td style="white-space:nowrap">${b(`data-trkset="${e.id}|1"`,L('On','चालू'),on)} <button class="btn ${on?'btn-o':'btn-p'} btn-s" ${on?'':'style="background:#c0392b;border-color:#c0392b"'} data-trkset="${e.id}|0">${L('Off','बंद')}</button></td>
     <td style="white-space:nowrap">${on?b(`data-trkmode="${e.id}|shift"`,L('Shift hours','शिफ़्ट के घंटे'),c.mode!=='24h')+' '+b(`data-trkmode="${e.id}|24h"`,L('24 hours','24 घंटे'),c.mode==='24h'):'—'}</td>
     <td style="white-space:nowrap">${on?b(`data-trkblk="${e.id}|1"`,L('Yes','हाँ'),!!c.block)+' '+b(`data-trkblk="${e.id}|0"`,L('No','नहीं'),!c.block):'—'}</td></tr>`}).join('');
  const s=TRK.set;
  return `<div class="card" style="margin-bottom:12px"><b>${L('Who is tracked','किसे ट्रैक करना है')}</b>
   <p class="rule" style="font-size:12.5px">${L('Tracking runs only in the Android app, only for people switched On here, and the person is asked for consent. Only Admin can see tracking; every view is logged. Each tap saves at once.','ट्रैकिंग सिर्फ़ Android ऐप में चलती है, सिर्फ़ उनकी जिन्हें यहाँ चालू किया गया है, और कर्मचारी से सहमति ली जाती है। ट्रैकिंग सिर्फ़ Admin देख सकता है; हर बार देखना दर्ज होता है। हर टैप तुरंत सेव होता है।')}</p>
   <div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"><input class="inp" id="trkq" placeholder="${L('Search name or code…','नाम या कोड खोजें…')}" value="${esc(F.q)}" style="width:210px">
    <select class="inp" data-trkf="fb">${opts('branch','branches',F.fb)}</select><select class="inp" data-trkf="fd">${opts('dept','depts',F.fd)}</select><select class="inp" data-trkf="fg">${opts('desig','desigs',F.fg)}</select>
    <select class="inp" data-trkf="fs"><option value="">${L('Tracking: All','ट्रैकिंग: सभी')}</option><option value="on" ${F.fs==='on'?'selected':''}>${L('On','चालू')}</option><option value="off" ${F.fs==='off'?'selected':''}>${L('Off','बंद')}</option></select>
    <span style="flex:1"></span><button class="btn btn-o btn-s" data-trkallset="1">${L('Set all shown: On','दिखे सब: चालू')}</button> <button class="btn btn-o btn-s" data-trkallset="0">${L('Set all shown: Off','दिखे सब: बंद')}</button></div>
   <div style="max-height:460px;overflow:auto"><table class="tbl nocard"><thead><tr><th>${L('Employee','कर्मचारी')}</th><th>${L('Branch','ब्रांच')}</th><th>${L('Designation','पद')}</th><th>${L('Tracking','ट्रैकिंग')}</th><th>${L('When','कब')}</th><th>${L('Block punch-in if tracking is off','ट्रैकिंग बंद हो तो पंच-इन रोकें')}</th></tr></thead><tbody>${rows||`<tr><td colspan="6"><small>${L('Nobody matches.','कोई नहीं मिला।')}</small></td></tr>`}</tbody></table></div></div>
  <div class="card" style="margin-bottom:12px"><b>${L('Settings','सेटिंग')}</b>
   <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:8px">
   <label>${L('Point every (minutes)','हर कितने मिनट')}<input class="inp" id="trk_min" type="number" min="1" max="30" value="${s.every_min}"></label>
   <label>${L('or every (metres)','या हर (मीटर)')}<input class="inp" id="trk_m" type="number" min="10" max="500" value="${s.every_m}"></label>
   <label>${L('Stop = standing (minutes)','रुकना = खड़े (मिनट)')}<input class="inp" id="trk_stop" type="number" min="5" max="120" value="${s.stop_min}"></label>
   <label>${L('Keep route (days)','रूट रखें (दिन)')}<input class="inp" id="trk_keep" type="number" min="7" max="365" value="${s.keep_days}"></label>
   <label>${L('Shift from','शिफ़्ट शुरू')}<input class="inp" id="trk_from" type="time" value="${hm(s.shift_from)}"></label>
   <label>${L('Shift to','शिफ़्ट ख़त्म')}<input class="inp" id="trk_to" type="time" value="${hm(s.shift_to)}"></label></div>
   <button class="btn btn-p btn-s" style="margin-top:8px" data-trksave>${L('Save settings','सेटिंग सेव करें')}</button></div>
  <div class="card" style="margin-bottom:12px"><b>${L('Who can see tracking','कौन ट्रैकिंग देख सकता है')}</b>
   <p class="rule" style="font-size:12.5px">${L('Only Admin. No one else can open tracking: not HR, not managers, not the employee. Every look by Admin is logged ("Who viewed").','सिर्फ़ Admin। और कोई ट्रैकिंग नहीं खोल सकता: न HR, न मैनेजर, न कर्मचारी। Admin का हर बार देखना दर्ज होता है ("किसने देखा")।')}</p></div>
  <div class="card"><b>${L('Watch tracking','ट्रैकिंग देखें')}</b><p class="rule" style="font-size:12.5px">${L('Who is on duty, who has no signal, the map and day reports are on the Tracking page.','कौन ड्यूटी पर है, किसका सिग्नल नहीं है, मैप और दिन की रिपोर्ट Tracking पेज पर हैं।')}</p><button class="btn btn-p btn-s" data-trkopen>${L('Open Tracking page','Tracking पेज खोलें')}</button></div>`;
};
/* ---------- map (Leaflet, loaded when first needed) ---------- */
function leaflet(){
  if(window.L&&window.L.map)return Promise.resolve();
  return new Promise((res,rej)=>{
    const c=document.createElement('link');c.rel='stylesheet';c.href='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';document.head.appendChild(c);
    const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';s.onload=res;s.onerror=()=>rej(new Error('map'));document.head.appendChild(s)});
}
let LM=null;
async function showMap(el,pts,line){
  el.style.display='block';await leaflet();
  if(LM){LM.remove();LM=null}
  LM=window.L.map(el);window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(LM);
  const ll=[];
  pts.forEach(p=>{window.L.marker([p.lat,p.lng]).addTo(LM).bindPopup(p.label||'');ll.push([p.lat,p.lng])});
  if(line&&line.length>1){window.L.polyline(line.map(p=>[p.lat,p.lng]),{color:'#0f766e',weight:4}).addTo(LM);line.forEach(p=>ll.push([p.lat,p.lng]))}
  if(ll.length)LM.fitBounds(ll,{padding:[20,20],maxZoom:17});else LM.setView([22.5,79],5);
}
/* ---------- day report maths ---------- */
const rad=x=>x*Math.PI/180;
function dist(a,b){const R=6371000,dl=rad(b.lat-a.lat),dn=rad(b.lng-a.lng),x=Math.sin(dl/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
window.trkAnalyse=function(pts,stopMin,gapMin){
  stopMin=stopMin||10;gapMin=gapMin||15;
  const P=pts.map(p=>({t:new Date(p.t).getTime(),lat:p.lat,lng:p.lng,steps:p.steps})).sort((a,b)=>a.t-b.t);
  let km=0;const stops=[],gaps=[];
  for(let i=1;i<P.length;i++){const d=dist(P[i-1],P[i]),dt=(P[i].t-P[i-1].t)/60000;
    if(dt>gapMin)gaps.push({from:P[i-1].t,to:P[i].t,min:Math.round(dt)});else if(d<200000)km+=d/1000}
  let i=0;while(i<P.length){let j=i;while(j+1<P.length&&dist(P[i],P[j+1])<60&&(P[j+1].t-P[j].t)/60000<=gapMin)j++;
    const m=(P[j].t-P[i].t)/60000;if(j>i&&m>=stopMin)stops.push({from:P[i].t,to:P[j].t,min:Math.round(m),lat:P[i].lat,lng:P[i].lng});i=j+1}
  const sv=P.map(p=>p.steps).filter(x=>x!=null);const steps=sv.length?Math.max(0,Math.max(...sv)):null;
  return {km:km,stops:stops,gaps:gaps,steps:steps,first:P[0],last:P[P.length-1],n:P.length};
};
const ft=t=>new Date(t).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',hour12:false});
async function dayReport(num,date){
  const box=document.getElementById('trkday');if(!box)return;
  box.innerHTML=`<div class="card">${L('Loading…','लोड हो रहा है…')}</div>`;
  try{
    const u=uu(num),pts=await rpc('track_day',{emp:u,d:date});
    const e=DATA.emps.find(x=>x.id===num);
    if(!pts.length){box.innerHTML=`<div class="card"><b>${esc(e.name)}</b> · ${date}<p>${L('No points recorded this day.','इस दिन कोई पॉइंट दर्ज नहीं।')}</p></div>`;return}
    const a=trkAnalyse(pts,TRK.set.stop_min);
    box.innerHTML=`<div class="card"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px"><b>${esc(e.name)} · ${date}</b><span><input type="date" class="inp" id="trkd" value="${date}"> <button class="btn btn-o btn-s" data-trkgo="${num}">${L('Go','देखें')}</button> <button class="btn btn-o btn-s" data-trkwho="${num}">${L('Who viewed','किसने देखा')}</button></span></div>
     <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin:10px 0"><div class="card"><small>${L('Distance','दूरी')}</small><br><b>${a.km.toFixed(1)} km</b></div><div class="card"><small>${L('Steps','क़दम')}</small><br><b>${a.steps==null?'—':a.steps}</b></div><div class="card"><small>${L('Stops','रुकना')}</small><br><b>${a.stops.length}</b></div><div class="card"><small>${L('First / last','पहला / आख़िरी')}</small><br><b>${ft(a.first.t)} – ${ft(a.last.t)}</b></div></div>
     <div id="trkdmap" style="height:300px;border-radius:10px;background:#e8f1ee"></div>
     <table class="tbl" style="margin-top:8px"><thead><tr><th>${L('Time','समय')}</th><th>${L('What','क्या')}</th></tr></thead><tbody>${a.stops.map(s=>`<tr><td>${ft(s.from)}–${ft(s.to)}</td><td>${L('Stop','रुका')} ${s.min} min</td></tr>`).join('')}${a.gaps.map(g=>`<tr><td>${ft(g.from)}–${ft(g.to)}</td><td><span class="pill p-warn">${L('Gap: no points (GPS or phone off)','गैप: पॉइंट नहीं (GPS या फ़ोन बंद)')} ${g.min} min</span></td></tr>`).join('')}</tbody></table><div id="trkwho"></div></div>`;
    const marks=[{lat:a.first.lat,lng:a.first.lng,label:L('Start','शुरू')+' '+ft(a.first.t)},...a.stops.map(s=>({lat:s.lat,lng:s.lng,label:L('Stop','रुका')+' '+s.min+' min'})),{lat:a.last.lat,lng:a.last.lng,label:L('End','अंत')+' '+ft(a.last.t)}];
    showMap(document.getElementById('trkdmap'),marks,pts);
  }catch(err){box.innerHTML=`<div class="card" style="color:var(--bad)">${esc(err.message)}</div>`}
}
const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
document.addEventListener('click',async ev=>{
  const t_=ev.target.closest&&ev.target.closest('[data-trkset],[data-trkmode],[data-trkblk],[data-trkallset],[data-trksel],[data-trkon],[data-trkoff],[data-trkall],[data-trksave],[data-trkvsave],[data-trklive],[data-trkday],[data-trkgo],[data-trkwho],[data-trkblock],[data-trkopen]');if(!t_)return;
  const d=t_.dataset;
  try{
    const done=()=>{TRK.loaded=false;toast(L('Saved','सेव हुआ'));load()};
    if(d.trkset!==undefined){const [i,v]=d.trkset.split('|'),u=uu(+i);if(!u)return;await rpc('track_set',{emps:[u],on_:v==='1',mode_:'shift'});done();return}
    if(d.trkmode!==undefined){const [i,m]=d.trkmode.split('|'),u=uu(+i);if(!u)return;await rpc('track_set',{emps:[u],on_:true,mode_:m});done();return}
    if(d.trkblk!==undefined){const [i,v]=d.trkblk.split('|'),u=uu(+i);if(!u)return;await rpc('track_set_block',{emps:[u],on_:v==='1'});done();return}
    if(d.trkallset!==undefined){const on=d.trkallset==='1',ids=trkShown().filter(e=>!!(TRK.cfg[uu(e.id)]||{}).on!==on).map(e=>uu(e.id));if(!ids.length){toast(L('Nothing to change','बदलने को कुछ नहीं'));return}
      await rpc('track_set',{emps:ids,on_:on,mode_:'shift'});done();return}
    if(d.trksel!==undefined){TRK.sel[d.trksel]=t_.checked;return}
    const ids=()=>Object.keys(TRK.sel).filter(k=>TRK.sel[k]).map(k=>uu(+k)).filter(Boolean);
    if(d.trkall!==undefined){const all=emps().every(e=>TRK.sel[e.id]);emps().forEach(e=>TRK.sel[e.id]=!all);render();return}
    if(d.trkon!==undefined||d.trkoff!==undefined){const a=ids();if(!a.length){toast(L('Select people first','पहले लोग चुनें'));return}
      const on=d.trkon!==undefined;await rpc('track_set',{emps:a,on_:on,mode_:on?d.trkon:'shift'});TRK.sel={};TRK.loaded=false;toast(L('Saved','सेव हुआ'));load();return}
    if(d.trkopen!==undefined){state.page='trkmon';render();return}
    if(d.trkblock!==undefined){const a=ids();if(!a.length){toast(L('Select people first','पहले लोग चुनें'));return}
      await rpc('track_set_block',{emps:a,on_:d.trkblock==='1'});TRK.sel={};TRK.loaded=false;toast(L('Saved','सेव हुआ'));load();return}
    if(d.trksave!==undefined){const v=i=>document.getElementById(i).value;
      await rpc('track_set_settings',{every_min_:+v('trk_min'),every_m_:+v('trk_m'),stop_min_:+v('trk_stop'),keep_days_:+v('trk_keep'),from_:v('trk_from'),to_:v('trk_to')});toast(L('Saved','सेव हुआ'));TRK.loaded=false;load();return}
    if(d.trklive!==undefined){const rows=await rpc('track_live');const pts=rows.map(r=>{const e=DATA.emps.find(x=>x.id===nn(r.emp));return {lat:r.lat,lng:r.lng,label:(e?e.name:'?')+' · '+ft(r.t)}});
      document.getElementById('trklist').innerHTML=rows.length?'':`<p>${L('No recent points yet.','अभी कोई ताज़ा पॉइंट नहीं।')}</p>`;
      await showMap(document.getElementById('trkmap'),pts);return}
    if(d.trkday!==undefined){TRK.dayEmp=+d.trkday;dayReport(+d.trkday,today());document.getElementById('trkday').scrollIntoView({behavior:'smooth'});return}
    if(d.trkgo!==undefined){dayReport(+d.trkgo,document.getElementById('trkd').value);return}
    if(d.trkwho!==undefined){const w=await rpc('track_who_viewed',{emp:uu(+d.trkwho)});
      document.getElementById('trkwho').innerHTML=`<p><b>${L('Who looked at this person','किसने देखा')}</b></p>`+(w.length?w.map(x=>{const p=(DATA.emps||[]).find(e=>LIVE.prof&&LIVE.prof[e.id]&&LIVE.prof[e.id].user_id===x.viewer);return `<div style="font-size:12.5px">${new Date(x.at).toLocaleString('en-IN')} · ${esc(p?p.name:x.viewer.slice(0,8))} · ${esc(x.kind)}</div>`}).join(''):'<small>—</small>');return}
  }catch(err){toast(err.message)}
});
/* ---------- phone: record the route ---------- */
const BUF='mhr_trk_buf',CFGK='mhr_trk_cfg',CONSENT='mhr_trk_consent';
const jget=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const buf=()=>jget(BUF,[]);
const saveBuf=a=>{try{localStorage.setItem(BUF,JSON.stringify(a.slice(-3000)))}catch(e){}};
let watcher=null,lastPt=null,cfg=null,BG=null,recOn=false;
/* weekly off, holiday and approved leave (the same rules as attendance): tracking is off on these days */
function offReason(s,id){try{
  if(typeof onLeave==='function'&&onLeave(id,s)){const l=LEAVES.find(x=>x.emp===id&&x.st==='approved'&&x.from<=s&&s<=x.to),n=l&&LT[l.type]&&(LT[l.type].name||(LT[l.type].k&&t(LT[l.type].k)));return L('On leave','छुट्टी पर')+(n?': '+n:'')}
  if(isHoli(s,id))return L('Holiday','छुट्टी का दिन');
  if(isWO(id,s))return L('Weekly off','साप्ताहिक अवकाश')}catch(e){}return ''}
function myEmp(){try{return +MYEMP[state.role]||0}catch(e){return 0}}
function offList(){const id=myEmp(),out=[];if(!id)return out;try{for(let i=0;i<10;i++){const s=addD(TODAY_S,i);if(offReason(s,id))out.push(s)}}catch(e){}return out}
function offToday(){const id=myEmp();return id?offReason(TODAY_S,id):''}
function inShift(c){if(!c||!c.on)return false;if(offToday())return false;if(c.mode==='24h')return true;const n=new Date(Date.now()+19800000),m=n.getUTCHours()*60+n.getUTCMinutes();
  /* the employee's own Time Office shift (wins), else the company window */
  if(Array.isArray(c.wins))return c.wins.some(w=>m>=w.from&&m<=w.to);
  const f=String(c.from).split(':'),t=String(c.to).split(':');return m>=+f[0]*60+ +f[1]&&m<=+t[0]*60+ +t[1]}
/* no Yes / No screen any more: the one-time permission screen (perms.js) and the banner on the first screen say it clearly */
function consent(){return Promise.resolve(true)}
function sign(on){let b=document.getElementById('trksign');if(!on){if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='trksign';b.style.cssText='position:fixed;right:8px;bottom:8px;z-index:2147482400;background:#0b3b36;color:#fff;font:600 11px system-ui;padding:4px 9px;border-radius:12px;opacity:.9';document.body.appendChild(b)}
  b.textContent='● '+L('Tracking On','ट्रैकिंग चालू')}
async function onPoint(l,c){
  if(!l||l.latitude==null)return;
  const t=l.time||Date.now(),p={t:t,lat:l.latitude,lng:l.longitude,acc:l.accuracy};const sv=stepsNow();if(sv!=null)p.steps=sv;
  if(lastPt){const dt=(t-lastPt.t)/1000,dm=dist(lastPt,p);if(dt<c.every_min*60&&dm<c.every_m)return}
  lastPt=p;const b=buf();b.push(p);saveBuf(b);
}
async function flush(){
  const b=buf();if(!b.length||!sbc()||!LIVE.on||navigator.onLine===false)return;
  for(let i=0;i<b.length;i+=200){const part=b.slice(i,i+200);try{await rpc('track_push',{pts:part})}catch(e){return}saveBuf(buf().filter(x=>!part.includes(x)&&!part.some(y=>y.t===x.t)))}
}
/* steps: the phone's step sensor, counted only while recording; the day total is kept on the phone and sent with each point */
const STK='mhr_trk_st';let PED=null,sessSteps=0,pedOn=false;
const istDay=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
const stLoad=()=>{const o=jget(STK,null);return o&&o.d===istDay()?o:{d:istDay(),base:0,sess:0}};
const stSave=o=>{try{localStorage.setItem(STK,JSON.stringify(o))}catch(e){}};
function stepsNow(){return pedOn?stLoad().base+sessSteps:null}
async function startSteps(){
  try{PED=PED||Capacitor.registerPlugin('CapacitorPedometer');
    let pm=await PED.checkPermissions();if(pm.activityRecognition!=='granted')pm=await PED.requestPermissions();
    if(pm.activityRecognition!=='granted')return;
    {const o=stLoad();o.base+=o.sess||0;o.sess=0;stSave(o)}
    sessSteps=0;await PED.removeAllListeners();await PED.addListener('measurement',e=>{sessSteps=e&&e.numberOfSteps||0;const o=stLoad();o.sess=sessSteps;stSave(o)});
    await PED.startMeasurementUpdates();pedOn=true}catch(e){pedOn=false}}
async function stopSteps(){
  if(!PED||!pedOn)return;
  try{const o=stLoad();o.base+=sessSteps;o.sess=0;stSave(o);await PED.stopMeasurementUpdates()}catch(e){}
  sessSteps=0;pedOn=false}
async function startRec(c){
  if(recOn||!isApp())return;
  const ok=await consent();if(!ok)return;
  BG=BG||Capacitor.registerPlugin('BackgroundGeolocation');
  try{
    watcher=await BG.addWatcher({backgroundMessage:'Mirror-HR tracking is On during your shift',backgroundTitle:'Mirror-HR',requestPermissions:true,stale:false,distanceFilter:Math.max(10,c.every_m)},(loc,err)=>{if(err){if(err.code==='NOT_AUTHORIZED'){toast(L('Please allow location "All the time" for Mirror-HR','कृपया Mirror-HR के लिए लोकेशन "हमेशा" की अनुमति दें'))}return}onPoint(loc,c)});
    recOn=true;sign(true);startSteps();
  }catch(e){}
}
async function stopRec(){if(!recOn||!BG)return;stopSteps();try{await BG.removeWatcher({id:watcher})}catch(e){}recOn=false;watcher=null;sign(false)}
async function tick(){
  if(!isApp()||!sbc()||!LIVE.on||!LIVE.profile)return;
  try{
    if(navigator.onLine!==false){cfg=await rpc('track_my_cfg');localStorage.setItem(CFGK,JSON.stringify(cfg))}else cfg=jget(CFGK,null);
  }catch(e){cfg=jget(CFGK,null)}
  try{window.TRKBAR&&TRKBAR()}catch(e){}
  if(await nativeTick(cfg))return;
  if(cfg&&inShift(cfg))await startRec(cfg);else await stopRec();
  flush();
}
/* ---------- native service (new APK): records with the app closed ---------- */
const NTK='mhr_trk_dev';
let NT=null;
function nat(){if(NT)return NT;try{if(isApp()&&Capacitor.isPluginAvailable&&Capacitor.isPluginAvailable('MhrTrack'))NT=Capacitor.registerPlugin('MhrTrack')}catch(e){}return NT}
async function nativeTick(c){
  const P=nat();if(!P)return false;
  try{
    if(recOn)await stopRec();            /* old recorder off, the service takes over */
    if(!c||!c.on){await P.setCfg({on:false});await P.stop();sign(false);return true}
    if(!(await consent())){await P.stop();return true}
    const me=LIVE.profile&&LIVE.profile.user_id;let d=jget(NTK,null);
    if((!d||d.u!==me||!d.t)&&navigator.onLine!==false){const tok=await rpc('track_device_register');d={u:me,t:tok};localStorage.setItem(NTK,JSON.stringify(d))}
    if(!d||!d.t)return true;
    await P.configure({url:'https://okhikmjugdytahgnddjm.supabase.co',key:'sb_publishable_2rSs43HfAzKoTbqw5_AQkA_7XzAxMv0',token:d.t});
    await P.setCfg(Object.assign({},c,{off:offList()}));
    const st=await P.getStatus();
    if(inShift(c)){
      if(!st.fine||!st.act){try{await P.requestPerms()}catch(e){}}
      await P.start();sign(true);
    }else{await P.stop();sign(false)}
    try{await P.uploadNow()}catch(e){}
  }catch(e){}
  return true;
}
/* ---------- the line on the first screen: under tracking, or off today ---------- */
const hh=m=>{m=((m%1440)+1440)%1440;const h=Math.floor(m/60),x=m%60,ap=h<12?'am':'pm';return (h%12||12)+':'+String(x).padStart(2,'0')+' '+ap};
function barHTML(){
  const c=cfg||jget(CFGK,null);if(!isApp()||!c||!c.on)return '';
  const why=offToday();
  if(why)return `<div id="trkbar" style="background:#eef0f2;color:#556;border-radius:12px;padding:10px 12px;margin:0 0 10px;font-size:13px;font-weight:600">○ ${esc(L('Tracking is off today','आज ट्रैकिंग बंद है'))} (${esc(why)})</div>`;
  let hrs='';if(c.mode==='24h')hrs=L('all day','पूरे दिन');else{const w=Array.isArray(c.wins)&&c.wins[0];const f=String(c.from||'09:00').split(':'),t2=String(c.to||'18:00').split(':');hrs=w?hh(w.from)+' – '+hh(w.to):hh(+f[0]*60+ +f[1])+' – '+hh(+t2[0]*60+ +t2[1])}
  return `<div id="trkbar" style="background:#dcf5e8;color:#11683f;border-radius:12px;padding:10px 12px;margin:0 0 10px;font-size:13px;font-weight:600">● ${esc(L('You are under tracking during duty hours','आप ड्यूटी के घंटों में ट्रैकिंग में हैं'))} (${esc(hrs)})</div>`}
window.TRKBAR=function(){const m=document.getElementById('main');if(!m||state.page!=='dashboard'||!isApp())return;const o=m.querySelector('#trkbar'),h=barHTML();if(o)o.remove();if(h)m.insertAdjacentHTML('afterbegin',h)};
try{const _rb=render;render=function(){const r=_rb.apply(this,arguments);try{const m=document.getElementById('main');if(m&&state.page==='dashboard'&&isApp()){const o=m.querySelector('#trkbar');if(o)o.remove();const h=barHTML();if(h)m.insertAdjacentHTML('afterbegin',h)}}catch(e){}return r}}catch(e){}
/* ---------- punch-in gate: for people Admin marked "Block punch-in", tracking must be able to run ---------- */
window.TRKGATE={
  async missing(){
    const P=nat();let c=jget(CFGK,null);
    if(navigator.onLine!==false&&sbc()&&LIVE.on){try{c=await rpc('track_my_cfg');localStorage.setItem(CFGK,JSON.stringify(c))}catch(e){}}
    if(!P||!c||!c.on||!c.block)return [];
    const st=await P.getStatus(),m=[];
    if(!st.bg)m.push({k:'bg',need:1,t:L('Location: Allow all the time','लोकेशन: हमेशा अनुमति दें'),d:L('In Settings › Permissions › Location choose "Allow all the time".','Settings › Permissions › Location में "हमेशा अनुमति दें" चुनें।'),b:L('Open permission setting','परमिशन सेटिंग खोलें'),a:st.fine?'app':'perm'});
    if(!st.gps)m.push({k:'gps',need:1,t:L('GPS is On','GPS चालू करें'),d:L('Turn on Location (GPS) on the phone.','फ़ोन में लोकेशन (GPS) चालू करें।'),b:L('Open Location setting','लोकेशन सेटिंग खोलें'),a:'location'});
    if(!st.batt)m.push({k:'batt',need:0,t:L('Battery: Unrestricted (advised)','बैटरी: Unrestricted (सुझाव)'),d:L('Does not stop punch-in, but some phones switch tracking off without it. On Xiaomi / Oppo / Vivo also turn on Autostart.','पंच-इन नहीं रोकता, पर कुछ फ़ोन इसके बिना ट्रैकिंग बंद कर देते हैं। Xiaomi / Oppo / Vivo में Autostart भी चालू करें।'),b:L('Open Battery setting','बैटरी सेटिंग खोलें'),a:'battery'});
    return m;
  },
  /* resolves true when the person may punch in */
  async check(){
    let m;try{m=await this.missing()}catch(e){return true}
    if(!m.some(x=>x.need))return true;
    const P=nat();
    return new Promise(res=>{
      const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:2147483200;background:#0b3b36;overflow:auto;padding:16px;font-family:system-ui';
      const draw=()=>{o.innerHTML='<div style="background:#fff;border-radius:16px;padding:18px;max-width:380px;margin:20px auto"><h2 style="margin:0 0 6px;font-size:18px">'+L('Tracking must be on for your shift','आपकी शिफ़्ट के लिए ट्रैकिंग चालू होनी चाहिए')+'</h2><p style="font-size:13px;color:#4b5b5a;margin:0 0 10px">'+L('Admin has asked that tracking stays on while you are on duty. Fix these, then punch in.','Admin ने कहा है कि ड्यूटी में ट्रैकिंग चालू रहे। इन्हें ठीक करें, फिर पंच इन करें।')+'</p>'+m.map((x,i)=>'<div style="border:1px solid #dfe7e6;border-radius:12px;padding:10px;margin-bottom:8px"><b style="font-size:14px">'+x.t+'</b> <span style="font-size:11px;color:'+(x.need?'#a12':'#8a5a00')+'">'+(x.need?L('Not done','बाकी'):L('Advised','सुझाव'))+'</span><br><small style="color:#4b5b5a">'+x.d+'</small><button data-i="'+i+'" style="display:block;width:100%;margin-top:6px;padding:9px;border:0;border-radius:9px;background:#0b3b36;color:#fff;font-weight:600">'+x.b+'</button></div>').join('')+'<button id="tg_re" style="width:100%;padding:12px;border:0;border-radius:10px;background:#0f766e;color:#fff;font-weight:600;font-size:15px">'+L('I fixed it, check again','मैंने ठीक कर दिया, फिर जाँचें')+'</button><button id="tg_x" style="width:100%;padding:10px;border:0;background:none;color:#0b3b36;margin-top:4px">'+L('Cancel','रद्द करें')+'</button></div>';
        o.querySelectorAll('[data-i]').forEach(b=>b.onclick=async()=>{const x=m[+b.dataset.i];try{if(x.a==='perm')await P.requestPerms();else await P.openSettings({type:x.a})}catch(e){}});
        o.querySelector('#tg_re').onclick=async()=>{try{m=await TRKGATE.missing()}catch(e){m=[]}if(!m.some(x=>x.need)){o.remove();tick();res(true)}else draw()};
        o.querySelector('#tg_x').onclick=()=>{o.remove();res(false)}};
      draw();document.body.appendChild(o);
    });
  }
};
setInterval(tick,5*60*1000);setInterval(()=>{if(recOn)flush()},2*60*1000);
const _wait=setInterval(()=>{if(window.LIVE&&LIVE.on&&LIVE.profile){clearInterval(_wait);tick()}},3000);
window.addEventListener('online',()=>setTimeout(()=>{tick()},1500));
window.TRKTICK=tick;
window.TRKX={statusOf:statusOf,get TRK(){return TRK},load:load,rpc:rpc,showMap:showMap,ft:ft,today:today,uu:uu,nn:nn,emps:emps};
document.addEventListener('input',ev=>{const q=ev.target&&ev.target.id==='trkq'?ev.target:null;if(!q)return;(TRK.f=TRK.f||{}).q=q.value;const v=q.value.toLowerCase();document.querySelectorAll('[data-trkq]').forEach(r=>{r.style.display=r.dataset.trkq.includes(v)?'':'none'})});
document.addEventListener('change',ev=>{const f=ev.target&&ev.target.dataset&&ev.target.dataset.trkf;if(!f)return;(TRK.f=TRK.f||{})[f]=ev.target.value;render()});
})();
