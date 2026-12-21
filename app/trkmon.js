/* Tracking page (Admin only): who is on duty, who needs a call, the live map and one person's day.
   The setup (who is tracked, settings, block punch-in) stays in Core Setting > Tracking (GPS). */
(function(){
'use strict';
const X=()=>window.TRKX;
const M={f:'att',loaded:false,loading:false,err:'',live:null,det:null,t:0};
const live=()=>!!(window.LIVE&&LIVE.on&&LIVE.sb);
const isAdmin=()=>{try{return state.role==='admin'}catch(e){return false}};
const addDays=(s,n)=>new Date(Date.parse(s+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);

async function refresh(){
  if(!live()||!X()||M.loading)return;M.loading=true;
  try{const d=await X().rpc('track_admin_get');const T=X().TRK;T.cfg={};(d.cfg||[]).forEach(c=>{T.cfg[c.emp]=c});Object.assign(T.set,d.settings||{});M.loaded=true;M.err='';M.t=Date.now();
    try{const rows=await X().rpc('track_live');M.live=rows||[]}catch(e){}}
  catch(e){M.err=e.message}
  M.loading=false;if(state.page==='trkmon')render();
}
function people(){
  const T=X().TRK;
  return X().emps().map(e=>{const c=T.cfg[X().uu(e.id)];if(!c||!c.on)return null;return {e:e,c:c,s:X().statusOf(c,e.id)}}).filter(Boolean);
}
const pill=s=>{const m={ok:['dg',L('On duty','ड्यूटी पर')],nosig:['dr',L('No signal','सिग्नल नहीं')],notset:['dy',L('Phone not set up','फ़ोन सेट नहीं')],off:['dx',L('Off shift','शिफ़्ट बाहर')],wo:['dx',L('Off today','आज छुट्टी')]}[s.k];
  return `<span class="tm-dot ${m[0]}"></span>${m[1]}${s.k==='nosig'&&s.ago!=null?' '+(s.ago>=60?Math.floor(s.ago/60)+' h':s.ago+' min'):s.k==='nosig'?'':''}`};
const needs=p=>p.s.k==='nosig'||p.s.k==='notset'||(p.s.k==='ok'&&p.s.batt);

window.trkmonPage=function(){
  if(!isAdmin())return `<div class="card">${L('Only Admin can open Tracking.','Tracking सिर्फ़ Admin खोल सकता है।')}</div>`;
  if(!live())return `<div class="card">${L('Tracking works only with the live database.','ट्रैकिंग सिर्फ़ लाइव डेटाबेस के साथ चलती है।')}</div>`;
  if(!M.loaded&&!M.loading)refresh();
  if(!M.loaded)return `<div class="card">${M.err?esc(M.err):L('Loading…','लोड हो रहा है…')}</div>`;
  const P=people(),cnt=k=>P.filter(p=>p.s.k===k).length,att=P.filter(needs);
  const shown=M.f==='att'?att:M.f==='duty'?P.filter(p=>p.s.k==='ok'||p.s.k==='nosig'):P;
  const kp=(n,l,c)=>`<div class="card tm-k"><b style="color:${c}">${n}</b><small>${l}</small></div>`;
  const rows=shown.sort((a,b)=>({nosig:0,notset:1,ok:2,off:3,wo:4}[a.s.k]-({nosig:0,notset:1,ok:2,off:3,wo:4}[b.s.k]))||a.e.name.localeCompare(b.e.name)).map(p=>`<tr data-tmname="${esc((p.e.name+' '+(p.e.code||'')).toLowerCase())}"><td><b>${esc(p.e.name)}</b><br><small>${esc(p.e.code||'')}${p.e.desig?' · '+esc(nm('desigs',p.e.desig)):''}</small></td><td>${esc(p.s.shift)}</td><td>${pill(p.s)}</td><td>${p.s.last?X().ft(p.s.last)+(p.s.ago!=null&&p.s.ago<60?'<br><small>'+p.s.ago+' min ago</small>':''):'—'}</td><td style="max-width:260px">${esc(p.s.todo||'')||'<small>—</small>'}</td><td><button class="btn btn-o btn-s" data-tmdet="${p.e.id}">${L('Details','विवरण')}</button></td></tr>`).join('');
  return `<div class="page-h"><div><h1>${L('Tracking','ट्रैकिंग')}</h1><p>${L('Who is on duty, who needs a call, the live map and each person\'s day. Setup is in Core Setting.','कौन ड्यूटी पर है, किसे फ़ोन करना है, लाइव मैप और हर व्यक्ति का दिन। सेटअप Core Setting में है।')}</p></div></div><style>.tm-k{margin:0;text-align:left}.tm-k b{font-size:24px;display:block}.tm-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}.tm-dot.dg{background:#1faa6b}.tm-dot.dr{background:#d33}.tm-dot.dy{background:#e0a100}.tm-dot.dx{background:#9aa5ab}.tm-chip{display:inline-block;border:1px solid #cfd8dc;border-radius:20px;padding:4px 12px;font-size:12.5px;margin:0 6px 6px 0;background:#fff;cursor:pointer}.tm-chip.a{background:#0f766e;color:#fff;border-color:#0f766e}</style>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:12px">${kp(cnt('ok'),L('On duty · signal OK','ड्यूटी पर · सिग्नल ठीक'),'#11683f')}${kp(cnt('nosig'),L('No signal (needs a call)','सिग्नल नहीं (फ़ोन करें)'),'#d33')}${kp(cnt('notset'),L('Phone not set up','फ़ोन सेट नहीं'),'#8a5a00')}${kp(cnt('off')+cnt('wo'),L('Off shift / off today','शिफ़्ट बाहर / छुट्टी'),'#667')}</div>
  <div class="card" style="margin-bottom:12px"><div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between"><div>
    <span class="tm-chip ${M.f==='att'?'a':''}" data-tmf="att">${L('Needs attention','ध्यान चाहिए')} (${att.length})</span><span class="tm-chip ${M.f==='duty'?'a':''}" data-tmf="duty">${L('On duty','ड्यूटी पर')} (${cnt('ok')+cnt('nosig')})</span><span class="tm-chip ${M.f==='all'?'a':''}" data-tmf="all">${L('All tracked','सभी ट्रैक्ड')} (${P.length})</span></div>
    <div><input class="inp" id="tmq" placeholder="${L('Search name…','नाम खोजें…')}" style="width:180px"> <button class="btn btn-o btn-s" data-tmref>${L('Refresh','रिफ़्रेश')}</button></div></div>
   <div style="overflow:auto"><table class="tbl nocard"><thead><tr><th>${L('Employee','कर्मचारी')}</th><th>${L('Shift','शिफ़्ट')}</th><th>${L('Status','स्थिति')}</th><th>${L('Last seen','आख़िरी बार')}</th><th>${L('What to do','क्या करें')}</th><th></th></tr></thead><tbody>${rows||`<tr><td colspan="6"><p style="margin:10px 0">${P.length?L('Nobody needs attention right now.','अभी किसी पर ध्यान देने की ज़रूरत नहीं।'):L('Nobody is tracked yet. Turn tracking On in Core Setting > Tracking (GPS).','अभी किसी को ट्रैक नहीं किया जा रहा। Core Setting > Tracking (GPS) में चालू करें।')}</p></td></tr>`}</tbody></table></div>
   <small style="color:#667">${L('Updates every minute. Admin views are logged.','हर मिनट अपडेट। Admin का देखना दर्ज होता है।')}</small></div>
  <div id="tmdet">${detail()}</div>
  <div class="card"><b>${L('Live map','लाइव मैप')}</b> <small>${L('everyone with a recent point (last 15 minutes)','जिनका ताज़ा पॉइंट है (पिछले 15 मिनट)')}</small><div id="tmmap" style="height:320px;margin-top:8px;border-radius:10px;background:#e8f1ee"></div><div id="tmmapn" style="font-size:12.5px;margin-top:4px"></div></div>`;
};

function detail(){
  const D=M.det;if(!D)return '';
  const e=DATA.emps.find(x=>x.id===D.num);if(!e)return '';
  const head=`<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:center"><b style="font-size:15px">${esc(e.name)} · ${esc(e.code||'')}</b><span><button class="btn btn-o btn-s" data-tmd="-1">◀</button> <b>${D.date}</b> <button class="btn btn-o btn-s" data-tmd="1">▶</button> ${e.mobile?`<a class="btn btn-p btn-s" href="tel:${esc(e.mobile)}">${L('Call','फ़ोन करें')}</a>`:''} <button class="btn btn-o btn-s" data-tmwho>${L('Who viewed','किसने देखा')}</button> <button class="btn btn-o btn-s" data-tmx>✕</button></span></div>`;
  if(D.loading)return `<div class="card" style="margin-bottom:12px">${head}<p>${L('Loading…','लोड हो रहा है…')}</p></div>`;
  if(D.err)return `<div class="card" style="margin-bottom:12px">${head}<p style="color:var(--bad)">${esc(D.err)}</p></div>`;
  if(!D.pts.length)return `<div class="card" style="margin-bottom:12px">${head}<p>${L('No points recorded this day.','इस दिन कोई पॉइंट दर्ज नहीं।')}</p>${D.reason?`<p class="rule">${esc(D.reason)}</p>`:''}${D.who||''}</div>`;
  const a=trkAnalyse(D.pts,X().TRK.set.stop_min),ft=X().ft;
  const items=[{t:a.first.t,h:`${L('Started','शुरू')}`},...a.stops.map(s=>({t:s.from,h:`${L('Stopped','रुका')} ${s.min} min (${ft(s.from)}–${ft(s.to)})`})),...a.gaps.map(g=>({t:g.from,bad:1,h:`${L('No signal','सिग्नल नहीं')} ${g.min} min (${ft(g.from)}–${ft(g.to)})`})),{t:a.last.t,h:L('Last point','आख़िरी पॉइंट')}].sort((x,y)=>x.t-y.t);
  return `<div class="card" style="margin-bottom:12px">${head}
   <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin:10px 0"><div class="card"><small>${L('Distance','दूरी')}</small><br><b>${a.km.toFixed(1)} km</b></div><div class="card"><small>${L('Steps','क़दम')}</small><br><b>${a.steps==null?'—':a.steps}</b></div><div class="card"><small>${L('Stops','रुकना')}</small><br><b>${a.stops.length}</b></div><div class="card"><small>${L('First / last','पहला / आख़िरी')}</small><br><b>${ft(a.first.t)} – ${ft(a.last.t)}</b></div></div>
   <div id="tmdmap" style="height:300px;border-radius:10px;background:#e8f1ee"></div>
   <div style="margin-top:8px">${items.map(i=>`<div style="padding:5px 0;border-bottom:1px solid #eef1f3;font-size:12.5px"><span style="display:inline-block;width:64px;color:#667">${ft(i.t)}</span>${i.bad?`<b style="color:#d33">${i.h}</b>`:i.h}</div>`).join('')}</div>
   ${D.reason?`<div class="rule" style="margin-top:8px">${esc(D.reason)}</div>`:''}${D.who||''}</div>`;
}
async function openDet(num,date){
  const e=DATA.emps.find(x=>x.id===num);if(!e)return;
  const c=X().TRK.cfg[X().uu(num)]||{},s=X().statusOf(c,num);
  M.det={num:num,date:date||X().today(),loading:true,pts:[],reason:''};render();
  try{const pts=await X().rpc('track_day',{emp:X().uu(num),d:M.det.date});M.det.pts=pts||[];M.det.loading=false;
    if(M.det.date===X().today()&&s.k==='nosig')M.det.reason=L('Why no signal: ','सिग्नल क्यों नहीं: ')+s.why;
    else if(M.det.date===X().today()&&s.k==='notset')M.det.reason=s.todo}
  catch(err){M.det.loading=false;M.det.err=err.message}
  render();const el=document.getElementById('tmdet');if(el)el.scrollIntoView({behavior:'smooth',block:'start'});
}
/* after each draw: maps and search */
function after(){
  const D=M.det;
  if(D&&D.pts&&D.pts.length&&document.getElementById('tmdmap')){const a=trkAnalyse(D.pts,X().TRK.set.stop_min),ft=X().ft;
    X().showMap(document.getElementById('tmdmap'),[{lat:a.first.lat,lng:a.first.lng,label:L('Start','शुरू')+' '+ft(a.first.t)},...a.stops.map(s=>({lat:s.lat,lng:s.lng,label:L('Stop','रुका')+' '+s.min+' min'})),{lat:a.last.lat,lng:a.last.lng,label:L('End','अंत')+' '+ft(a.last.t)}],D.pts).catch(()=>{})}
  else if(document.getElementById('tmmap')&&M.live){
    const fresh=M.live.filter(r=>Date.now()-new Date(r.t).getTime()<=15*60000);
    const pts=fresh.map(r=>{const e=DATA.emps.find(x=>x.id===X().nn(r.emp));return {lat:r.lat,lng:r.lng,label:(e?e.name:'?')+' · '+X().ft(r.t)}});
    const n=document.getElementById('tmmapn');if(n)n.textContent=pts.length?pts.length+' '+L('on the map','मैप पर'):L('No recent points yet.','अभी कोई ताज़ा पॉइंट नहीं।');
    if(pts.length||!window.__tmEmpty){window.__tmEmpty=!pts.length;X().showMap(document.getElementById('tmmap'),pts).catch(()=>{})}}
  const q=document.getElementById('tmq');if(q&&!q.__b){q.__b=1;q.oninput=()=>{const v=q.value.toLowerCase();document.querySelectorAll('[data-tmname]').forEach(r=>{r.style.display=r.dataset.tmname.includes(v)?'':'none'})}}
}
document.addEventListener('click',async ev=>{
  const b=ev.target.closest&&ev.target.closest('[data-tmf],[data-tmdet],[data-tmd],[data-tmx],[data-tmwho],[data-tmref]');if(!b||!isAdmin())return;const d=b.dataset;
  try{
    if(d.tmf!==undefined){M.f=d.tmf;render();return}
    if(d.tmref!==undefined){M.loaded=false;refresh();return}
    if(d.tmdet!==undefined){openDet(+d.tmdet);return}
    if(d.tmx!==undefined){M.det=null;render();return}
    if(d.tmd!==undefined&&M.det){openDet(M.det.num,addDays(M.det.date,+d.tmd));return}
    if(d.tmwho!==undefined&&M.det){const w=await X().rpc('track_who_viewed',{emp:X().uu(M.det.num)});
      M.det.who=`<p><b>${L('Who looked at this person','किसने देखा')}</b></p>`+(w.length?w.map(x=>{const p=(DATA.emps||[]).find(e=>LIVE.prof&&LIVE.prof[e.id]&&LIVE.prof[e.id].user_id===x.viewer);return `<div style="font-size:12.5px">${new Date(x.at).toLocaleString('en-IN')} · ${esc(p?p.name:x.viewer.slice(0,8))} · ${esc(x.kind)}</div>`}).join(''):'<small>—</small>');render();return}
  }catch(err){toast(err.message)}
});
setInterval(()=>{if(isAdmin()&&state.page==='trkmon'&&Date.now()-M.t>55000){M.loaded&&refresh()}},30000);
const _r=window.render;
window.render=render=function(){const x=_r.apply(this,arguments);try{if(state.page==='trkmon')setTimeout(after,30)}catch(e){}return x};
try{const _ph=placeholder;placeholder=function(P){return P==='trkmon'?trkmonPage():_ph.apply(this,arguments)}}catch(e){}
try{
  Object.assign(T.en,{trkmon:'Tracking'});Object.assign(T.hi,{trkmon:'ट्रैकिंग'});
  PAGES.push('trkmon');Object.keys(RIGHTS).forEach(r=>RIGHTS[r].trkmon=r==='admin'?['V']:[]);
  NAV.push({id:'trkmon',ic:'M12 21s-7-6.2-7-11a7 7 0 1114 0c0 4.8-7 11-7 11zM12 12a2 2 0 100-4 2 2 0 000 4',roles:[],day:'—',built:true});
  PAGEFN.trkmon=()=>trkmonPage();
  {const g=(typeof NAVMODS!=='undefined'?NAVMODS:[]).find(x=>x.h&&x.h[0]==='Administration');if(g&&!g.ids.includes('trkmon'))g.ids.push('trkmon')}
}catch(e){console.error('trkmon',e)}
})();
