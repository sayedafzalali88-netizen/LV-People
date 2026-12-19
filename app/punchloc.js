/* Punch location approval: every new employee gets a punch location (the branch point by default) that the
   Reporting Manager and then HR approve through the normal workflow (WF-033). The server decides what counts as inside.
   HR can add up to 3 more places per employee (client sites, field areas). */
(function(){
'use strict';
const live=()=>!!(window.LIVE&&LIVE.on&&LIVE.profile&&LIVE.sb);
const isHR=()=>['admin','hr'].includes(LIVE&&LIVE.profile&&LIVE.profile.role);
async function rpc(n,a){const r=await LIVE.sb.rpc(n,a||{});if(r.error)throw new Error(r.error.message);return r.data}
const num=u=>LIVE.rev&&LIVE.rev.emps?+LIVE.rev.emps[u]:0;
const uu=n=>LIVE.map.emps[n];
const P={rows:[],loaded:false,loading:false,err:'',last:0};

/* the approval steps (editable in Core Setting > Approvals > Approval steps) */
if(!WF_TYPES.includes('Punch Location'))WF_TYPES.push('Punch Location');if(!WFD.some(w=>w.id==='WF-033'))WFD.push({id:'WF-033',name:'Employee punch location: Reporting Manager, then HR Manager',type:'Punch Location',st:'Active',steps:[{k:'rm',role:'',multi:''},{k:'role',role:'ROL-001',multi:'first'}]});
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
  P.rows.filter(r=>r.status==='pending'&&(isHR()||num(r.emp)===me())).forEach(r=>{
    if(started.has(r.id)||WFI.some(i=>i.payload&&i.payload.pl===r.id))return;
    const n=num(r.emp),e=empById(n);if(!e||!e.active)return;started.add(r.id);
    const place=r.use_branch?L('Branch point','ब्रांच पॉइंट'):r.name;
    const i=wfStart({wf:'WF-033',type:'Punch location',subject:n,title:`${L('Punch location','पंच लोकेशन')}: ${e.name} · ${place}`,payload:{pl:r.id},action:'pl',by:me(),opener:{page:'settings',tab:'ploc'}});
    if(!i)started.delete(r.id)
  });
}
const _r=window.render;
window.render=render=function(){const x=_r.apply(this,arguments);try{if(live())load()}catch(e){}return x};

/* ---- Core Setting > Users and access > Punch locations ---- */
NEWT.ploc=['Punch locations','पंच लोकेशन'];
{const g=SGR.find(x=>x.id==='access');if(g&&!g.tabs.includes('ploc'))g.tabs.push('ploc')}
const _sto=settingsTabOn;settingsTabOn=function(k){if(k==='ploc')return ['admin','hr'].includes(state.role);return _sto(k)};
const pill=s=>s==='approved'?`<span class="pill p-ok">${L('Approved','मंज़ूर')}</span>`:s==='rejected'?`<span class="pill p-bad">${L('Rejected','अस्वीकृत')}</span>`:`<span class="pill p-warn">${L('Pending','लंबित')}</span>`;
window.plocTab=function(){
  if(!live())return `<div class="card">${L('Works only with the live database.','सिर्फ़ लाइव डेटाबेस के साथ चलता है।')}</div>`;
  if(!P.loaded&&!P.loading)load(true);
  if(!P.loaded)return `<div class="card">${P.err?esc(P.err):L('Loading…','लोड हो रहा है…')}</div>`;
  const rows=P.rows.slice().reverse().map(r=>{const e=empById(num(r.emp));return `<tr><td><b>${esc(e?e.name:'?')}</b> <small>${esc(e?e.code:'')}</small></td><td>${r.use_branch?L('Branch point','ब्रांच पॉइंट'):esc(r.name)}</td><td>${r.use_branch?'—':r.lat.toFixed(5)+', '+r.lng.toFixed(5)}</td><td>${r.radius} m</td><td>${pill(r.status)}</td></tr>`}).join('');
  const opts=(DATA.emps||[]).filter(e=>e.active&&uu(e.id)).map(e=>`<option value="${e.id}">${esc(e.name)} (${esc(e.code||'')})</option>`).join('');
  return `<div class="card" style="margin-bottom:12px"><b>${L('Add a place for an employee','कर्मचारी के लिए जगह जोड़ें')}</b>
   <p class="rule" style="font-size:12.5px">${L('A new employee already gets the branch point. Add a client site or field area here (up to 3). It goes to the Reporting Manager, then HR, for approval. Until a place is approved the employee can still punch, but the punch is marked "location not approved".','नए कर्मचारी को ब्रांच पॉइंट अपने आप मिलता है। यहाँ क्लाइंट साइट या फ़ील्ड एरिया जोड़ें (3 तक)। मंज़ूरी के लिए यह रिपोर्टिंग मैनेजर, फिर HR के पास जाता है। मंज़ूरी तक कर्मचारी पंच कर सकता है, पर पंच पर "लोकेशन मंज़ूर नहीं" का निशान लगता है।')}</p>
   <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px">
   <label>${L('Employee','कर्मचारी')}<select class="inp" id="pl_e">${opts}</select></label>
   <label>${L('Place name','जगह का नाम')}<input class="inp" id="pl_n" placeholder="Shree Traders, Palasia"></label>
   <label>Lat<input class="inp" id="pl_la"></label><label>Lng<input class="inp" id="pl_ln"></label>
   <label>${L('Range (m)','दायरा (मी)')}<input class="inp" id="pl_r" type="number" value="200"></label></div>
   <div style="margin-top:8px"><button class="btn btn-o btn-s" data-plgps>${L('Use my current location','मेरी मौजूदा लोकेशन')}</button> <button class="btn btn-p btn-s" data-pladd>${L('Send for approval','मंज़ूरी के लिए भेजें')}</button></div></div>
  <div class="card"><b>${L('All punch locations','सभी पंच लोकेशन')}</b><div style="overflow:auto"><table class="tbl nocard"><thead><tr><th>${L('Employee','कर्मचारी')}</th><th>${L('Place','जगह')}</th><th>${L('Point','पॉइंट')}</th><th>${L('Range','दायरा')}</th><th>${t('status')}</th></tr></thead><tbody>${rows||`<tr><td colspan="5">${L('None yet','अभी कोई नहीं')}</td></tr>`}</tbody></table></div></div>`;
};
/* ---- employee side: My Requests > My punch locations (the employee raises it from their own login) ---- */
const _pm=PAGEFN.myreq;
PAGEFN.myreq=function(){
  const base=_pm.apply(this,arguments);
  try{
    if(!live()||!LIVE.rev||!LIVE.rev.emps||!uu(me()))return base;
    if(!P.loaded&&!P.loading)load(true);
    const mine=P.rows.filter(r=>num(r.emp)===me()).reverse();
    const lines=mine.map(r=>`<tr><td>${r.use_branch?L('Branch point','ब्रांच पॉइंट'):esc(r.name)}</td><td>${r.use_branch?'—':r.lat.toFixed(5)+', '+r.lng.toFixed(5)}</td><td>${pill(r.status)}</td></tr>`).join('');
    const open=mine.filter(r=>!r.use_branch&&r.status!=='rejected').length;
    return `<div class="card" style="margin-bottom:12px"><b>${L('My punch locations','मेरे पंच लोकेशन')}</b>
     <p class="rule" style="font-size:12.5px">${L('Stand at the place where you will work, then ask for it. It goes to your Reporting Manager, then HR. After approval it is fixed on your ID and your punch is checked against it.','जिस जगह काम करेंगे वहाँ खड़े होकर माँग भेजें। यह आपके रिपोर्टिंग मैनेजर, फिर HR के पास जाती है। मंज़ूरी के बाद यह आपकी ID पर तय हो जाती है और पंच इसी से जाँचा जाता है।')}</p>
     <div style="overflow:auto"><table class="tbl nocard"><thead><tr><th>${L('Place','जगह')}</th><th>${L('Point','पॉइंट')}</th><th>${t('status')}</th></tr></thead><tbody>${lines||`<tr><td colspan="3">${L('None yet','अभी कोई नहीं')}</td></tr>`}</tbody></table></div>
     ${open>=3?`<p class="rule">${L('You already have 3 places.','आपके 3 जगह हो चुकी हैं।')}</p>`:`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><input class="inp" id="pm_n" placeholder="${L('Place name, e.g. Shree Traders','जगह का नाम, जैसे श्री ट्रेडर्स')}" style="flex:1;min-width:160px"><button class="btn btn-p btn-s" data-pmreq>${L('Ask with my current location','मेरी मौजूदा लोकेशन से माँगें')}</button></div>`}</div>`+base;
  }catch(e){return base}
};
document.addEventListener('click',async ev=>{
  const q=ev.target.closest&&ev.target.closest('[data-pmreq]');
  if(q){try{const n=(document.getElementById('pm_n').value||'').trim();if(!n)return toast(L('Write the place name','जगह का नाम लिखें'));
    const c=await new Promise((res,rej)=>navigator.geolocation.getCurrentPosition(x=>res(x.coords),rej,{enableHighAccuracy:true,timeout:20000}));
    await rpc('punch_loc_add',{emp:uu(me()),name_:n,lat_:c.latitude,lng_:c.longitude,radius_:200});
    toast(L('Sent to your Reporting Manager','आपके रिपोर्टिंग मैनेजर को भेजा'));await load(true);render()}catch(e){toast(e.message||'Error')}return}
  const b=ev.target.closest&&ev.target.closest('[data-plgps],[data-pladd]');if(!b)return;
  try{
    if(b.dataset.plgps!==undefined){const p=await new Promise((res,rej)=>navigator.geolocation.getCurrentPosition(x=>res(x.coords),rej,{enableHighAccuracy:true,timeout:20000}));document.getElementById('pl_la').value=p.latitude.toFixed(6);document.getElementById('pl_ln').value=p.longitude.toFixed(6);return}
    if(b.dataset.pladd!==undefined){const v=i=>document.getElementById(i).value;
      await rpc('punch_loc_add',{emp:uu(+v('pl_e')),name_:v('pl_n'),lat_:+v('pl_la'),lng_:+v('pl_ln'),radius_:+v('pl_r')});
      toast(L('Sent for approval','मंज़ूरी के लिए भेजा'));await load(true);render()}
  }catch(e){toast(e.message||'Error')}
});
})();
