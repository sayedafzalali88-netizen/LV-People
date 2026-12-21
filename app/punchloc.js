/* Punch location approval: every new employee gets a punch location (the branch point by default) that the
   Reporting Manager and then HR approve through the normal workflow (WF-033). The server decides what counts as inside.
   The employee asks for a new place from the Punch screen (today / specific days / permanent); HR/Admin can also add one here. */
(function(){
'use strict';
const live=()=>!!(window.LIVE&&LIVE.on&&LIVE.profile&&LIVE.sb);
const isHR=()=>['admin','hr'].includes(LIVE&&LIVE.profile&&LIVE.profile.role);
async function rpc(n,a){const r=await LIVE.sb.rpc(n,a||{});if(r.error)throw new Error(r.error.message);return r.data}
const num=u=>LIVE.rev&&LIVE.rev.emps?+LIVE.rev.emps[u]:0;
const uu=n=>LIVE.map.emps[n];
const P={rows:[],loaded:false,loading:false,err:'',last:0};

/* the approval steps (editable in Core Setting > Approvals > Approval steps) */
/* the live database loads its own list of approval steps after this script ran and can drop this one: put it back whenever it is needed */
function ensureWf(){if(!WF_TYPES.includes('Punch Location'))WF_TYPES.push('Punch Location');if(!WFD.some(w=>w.id==='WF-033'))WFD.push({id:'WF-033',name:'Employee punch location: Reporting Manager, then HR Manager',type:'Punch Location',st:'Active',steps:[{k:'rm',role:'',multi:''},{k:'role',role:'ROL-001',multi:'first'}]})}
ensureWf();
WF_ACTIONS.pl={
  approved:i=>{if(!live())return;rpc('punch_loc_decide',{pl:i.payload.pl,ok:true}).then(()=>{audit('Punch location','Approved',i.title,'');load(true)}).catch(e=>toast(e.message))},
  rejected:i=>{if(!live())return;rpc('punch_loc_decide',{pl:i.payload.pl,ok:false,note_:''}).then(()=>load(true)).catch(e=>toast(e.message))}
};
async function load(force){
  if(!live()||P.loading||(!force&&Date.now()-P.last<45000))return;
  P.loading=true;
  try{P.rows=await rpc('punch_loc_list');P.loaded=true;P.err='';P.last=Date.now();startFlows()}
  catch(e){P.err=e.message}
  P.loading=false;
}
/* a pending place without a workflow gets one: from the employee's own browser (their request) or an HR/Admin browser */
const started=new Set();
function startFlows(){
  ensureWf();
  P.rows.filter(r=>r.status==='pending'&&(isHR()||num(r.emp)===me())).forEach(r=>{
    if(started.has(r.id)||WFI.some(i=>i.payload&&i.payload.pl===r.id))return;
    const n=num(r.emp),e=empById(n);if(!e||!e.active)return;started.add(r.id);
    const place=r.use_branch?L('Branch point','ब्रांच पॉइंट'):r.name;
    const i=wfStart({wf:'WF-033',type:'Punch location',subject:n,title:`${L('Punch location','पंच लोकेशन')}: ${e.name} · ${place}${r.use_branch?'':' · '+period(r)}${r.reason?' · '+r.reason:''}`,payload:{pl:r.id},action:'pl',by:me(),opener:{page:'settings',tab:'ploc'}});
    if(!i)started.delete(r.id)
  });
}
const _r=window.render;
window.render=render=function(){const x=_r.apply(this,arguments);try{if(live())load()}catch(e){}return x};

/* ---- Core Setting > Users and access > Punch locations ---- */
NEWT.ploc=['Punch locations','पंच लोकेशन'];
{const g=SGR.find(x=>x.id==='access');if(g&&!g.tabs.includes('ploc'))g.tabs.push('ploc')}
const _sto=settingsTabOn;settingsTabOn=function(k){if(k==='ploc')return ['admin','hr'].includes(state.role);return _sto(k)};
const today=()=>new Date().toISOString().slice(0,10);
const pill=(s,r)=>s==='approved'&&r&&r.vt&&iso(r.vt)<today()?`<span class="pill p-gray">${L('Expired','समाप्त')}</span>`:s==='approved'?`<span class="pill p-ok">${L('Approved','मंज़ूर')}</span>`:s==='rejected'?`<span class="pill p-bad">${L('Rejected','अस्वीकृत')}</span>`:`<span class="pill p-warn">${L('Pending','लंबित')}</span>`;
window.plocTab=function(){
  if(!live())return `<div class="card">${L('Works only with the live database.','सिर्फ़ लाइव डेटाबेस के साथ चलता है।')}</div>`;
  if(!P.loaded&&!P.loading)load(true);
  if(!P.loaded)return `<div class="card">${P.err?esc(P.err):L('Loading…','लोड हो रहा है…')}</div>`;
  const rows=P.rows.slice().reverse().map(r=>{const e=empById(num(r.emp));return `<tr><td><b>${esc(e?e.name:'?')}</b> <small>${esc(e?e.code:'')}</small></td><td>${r.use_branch?L('Branch point','ब्रांच पॉइंट'):esc(r.name)}</td><td>${r.use_branch?'—':r.lat.toFixed(5)+', '+r.lng.toFixed(5)}</td><td>${r.radius} m</td><td>${period(r)||'—'}</td><td>${pill(r.status,r)}</td></tr>`}).join('');
  const opts=(DATA.emps||[]).filter(e=>e.active&&uu(e.id)).map(e=>`<option value="${e.id}">${esc(e.name)} (${esc(e.code||'')})</option>`).join('');
  return `<div class="card" style="margin-bottom:12px"><b>${L('Add a place for an employee','कर्मचारी के लिए जगह जोड़ें')}</b>
   <p class="rule" style="font-size:12.5px">${L('A new employee already gets the branch point. Add a client site or field area here (up to 3). It goes to the Reporting Manager, then HR, for approval. Until a place is approved the employee can still punch, but the punch is marked "location not approved".','नए कर्मचारी को ब्रांच पॉइंट अपने आप मिलता है। यहाँ क्लाइंट साइट या फ़ील्ड एरिया जोड़ें (3 तक)। मंज़ूरी के लिए यह रिपोर्टिंग मैनेजर, फिर HR के पास जाता है। मंज़ूरी तक कर्मचारी पंच कर सकता है, पर पंच पर "लोकेशन मंज़ूर नहीं" का निशान लगता है।')}</p>
   <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px">
   <label>${L('Employee','कर्मचारी')}<select class="inp" id="pl_e">${opts}</select></label>
   <label>${L('Place name','जगह का नाम')}<input class="inp" id="pl_n" placeholder="Shree Traders, Palasia"></label>
   <label>Lat<input class="inp" id="pl_la"></label><label>Lng<input class="inp" id="pl_ln"></label>
   <label>${L('Range (m)','दायरा (मी)')}<input class="inp" id="pl_r" type="number" value="200"></label>
   <label>${L('From (empty = permanent)','से (खाली = हमेशा)')}<input class="inp" id="pl_f" type="date"></label><label>${L('To','तक')}<input class="inp" id="pl_t" type="date"></label></div>
   <div style="margin-top:8px"><button class="btn btn-o btn-s" data-plgps>${L('Use my current location','मेरी मौजूदा लोकेशन')}</button> <button class="btn btn-p btn-s" data-pladd>${L('Send for approval','मंज़ूरी के लिए भेजें')}</button></div></div>
  <div class="card"><b>${L('All punch locations','सभी पंच लोकेशन')}</b><div style="overflow:auto"><table class="tbl nocard"><thead><tr><th>${L('Employee','कर्मचारी')}</th><th>${L('Place','जगह')}</th><th>${L('Point','पॉइंट')}</th><th>${L('Range','दायरा')}</th><th>${L('Days','दिन')}</th><th>${t('status')}</th></tr></thead><tbody>${rows||`<tr><td colspan="6">${L('None yet','अभी कोई नहीं')}</td></tr>`}</tbody></table></div></div>`;
};
/* ---- the employee asks from the Punch screen (selfie.js calls this) ---- */
const iso=d=>d?String(d).slice(0,10):'';
const period=r=>r.use_branch?'':!r.vf?L('Permanent','हमेशा'):(r.vf===r.vt?iso(r.vf):iso(r.vf)+' → '+iso(r.vt));
window.PLOC={async request(o){
  const id=await rpc('punch_loc_request',{name_:o.name,lat_:o.lat,lng_:o.lng,from_:o.from||null,to_:o.to||null,reason_:o.reason||null});
  /* a load that was already running may have read the list before this request existed: wait for it, then reload and start the approval flow now */
  try{for(let i=0;i<25&&P.loading;i++)await new Promise(r=>setTimeout(r,200));P.last=0;await load(true);startFlows();try{render()}catch(e){}}catch(e){}return id}};

document.addEventListener('click',async ev=>{
  const b=ev.target.closest&&ev.target.closest('[data-plgps],[data-pladd]');if(!b)return;
  try{
    if(b.dataset.plgps!==undefined){const p=await new Promise((res,rej)=>navigator.geolocation.getCurrentPosition(x=>res(x.coords),rej,{enableHighAccuracy:true,timeout:20000}));document.getElementById('pl_la').value=p.latitude.toFixed(6);document.getElementById('pl_ln').value=p.longitude.toFixed(6);return}
    if(b.dataset.pladd!==undefined){const v=i=>document.getElementById(i).value;
      await rpc('punch_loc_add',{emp:uu(+v('pl_e')),name_:v('pl_n'),lat_:+v('pl_la'),lng_:+v('pl_ln'),radius_:+v('pl_r'),from_:v('pl_f')||null,to_:v('pl_t')||null});
      toast(L('Sent for approval','मंज़ूरी के लिए भेजा'));await load(true);render()}
  }catch(e){toast(e.message||'Error')}
});
})();
