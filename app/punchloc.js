/* Punch location approval: every new employee gets a punch location (the branch point by default) that the
   Reporting Manager and then HR approve through the normal workflow (WF-033). The server decides what counts as inside.
   The employee asks for a new place from the Punch screen (today / specific days / permanent); HR/Admin can also add one here. */
(function(){
'use strict';
const live=()=>!!(window.LIVE&&LIVE.on&&LIVE.profile&&LIVE.sb);
const isHR=()=>['admin','hr'].includes(window.LIVE&&LIVE.profile&&LIVE.profile.role);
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
    const i=wfStart({wf:'WF-033',type:'Punch location',subject:n,title:`${L('Punch location','पंच लोकेशन')}: ${e.name} · ${place}${r.use_branch?'':' · '+period(r)}${r.reason?' · '+r.reason:''}`,payload:{pl:r.id},action:'pl',by:me(),opener:{page:'cockpit'}});
    if(!i)started.delete(r.id)
  });
}
const _r=window.render;
window.render=render=function(){const x=_r.apply(this,arguments);try{if(live())load()}catch(e){}return x};

/* ---- Punch locations now live in Employee 360 (tab "Punch location"). Core Setting keeps only a pointer for old Inbox links. ---- */
NEWT.ploc=['Punch locations','पंच लोकेशन'];
const _sto=settingsTabOn;settingsTabOn=function(k){if(k==='ploc')return state.stab==='ploc'&&['admin','hr'].includes(state.role);return _sto(k)};
const today=()=>new Date().toISOString().slice(0,10);
const pill=(s,r)=>s==='approved'&&r&&r.vt&&iso(r.vt)<today()?`<span class="pill p-gray">${L('Expired','समाप्त')}</span>`:s==='approved'?`<span class="pill p-ok">${L('Approved','मंज़ूर')}</span>`:s==='rejected'?`<span class="pill p-bad">${L('Rejected','अस्वीकृत')}</span>`:`<span class="pill p-warn">${L('Pending','बाकी')}</span>`;
const fdate=d=>{try{return new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short'})}catch(e){return ''}};
window.plocTab=function(){
  if(!live())return `<div class="card">${L('Works only with the live database.','सिर्फ़ लाइव डेटाबेस के साथ चलता है।')}</div>`;
  if(!P.loaded&&!P.loading)load(true);
  const pend=P.rows.filter(r=>r.status==='pending');
  return `<div class="card"><b>${L('Punch locations are now in Employee 360','पंच लोकेशन अब एम्प्लॉई 360 में हैं')}</b>
   <p class="rule" style="font-size:12.5px">${L('Open the employee, then the "Punch location" tab, to see, add or delete their places.','कर्मचारी खोलें, फिर "पंच लोकेशन" टैब में उनकी जगहें देखें, जोड़ें या हटाएँ।')}</p>
   ${pend.map(r=>{const e=empById(num(r.emp));return `<div style="padding:6px 0"><b>${esc(e?e.name:'?')}</b> · ${r.use_branch?L('Branch point','ब्रांच पॉइंट'):esc(r.name)} <button class="btn btn-o btn-s" data-plopen="${num(r.emp)}">${L('Open','खोलें')}</button></div>`}).join('')}</div>`
};
/* the panel shown inside Employee 360: n = employee id (client side), hr = Admin/HR sees Add and Delete */
function panel(n,hr){
  if(!live())return `<div class="card">${L('Works only with the live database.','सिर्फ़ लाइव डेटाबेस के साथ चलता है।')}</div>`;
  if(!P.loaded&&!P.loading)load(true);
  if(!P.loaded)return `<div class="card">${P.err?esc(P.err):L('Loading…','लोड हो रहा है…')}</div>`;
  const rows=P.rows.filter(r=>num(r.emp)===n).slice().reverse(), e=empById(n);
  const add=state.plAdd===n&&hr?`<div class="card" style="margin-bottom:12px"><b>${L('Add a place for','जगह जोड़ें:')} ${esc(e?e.name:'')}</b>
   <p class="rule" style="font-size:12.5px">${L('It goes to the Reporting Manager, then HR, for approval. Up to 3 places.','यह मंज़ूरी के लिए रिपोर्टिंग मैनेजर, फिर HR के पास जाता है। 3 जगह तक।')}</p>
   <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px">
   <label>${L('Place name','जगह का नाम')}<input class="inp" id="pl_n" placeholder="Shree Traders, Palasia"></label>
   <label>Lat<input class="inp" id="pl_la"></label><label>Lng<input class="inp" id="pl_ln"></label>
   <label>${L('Range (m)','दायरा (मी)')}<input class="inp" id="pl_r" type="number" value="200"></label>
   <label>${L('From (empty = permanent)','से (खाली = हमेशा)')}<input class="inp" id="pl_f" type="date"></label><label>${L('To','तक')}<input class="inp" id="pl_t" type="date"></label></div>
   <div style="margin-top:8px"><button class="btn btn-o btn-s" data-plgps>${L('Use my current location','मेरी मौजूदा लोकेशन')}</button> <button class="btn btn-p btn-s" data-pladd="${n}">${L('Send for approval','मंज़ूरी के लिए भेजें')}</button> <button class="btn btn-o btn-s" data-pladdx>${L('Cancel','रद्द')}</button></div></div>`:'';
  const del=state.plDel&&hr?(()=>{const r=P.rows.find(x=>x.id===state.plDel);return r?`<div class="card" style="margin-bottom:12px;border:1px solid #f0b8b8"><b>${L('Delete this place?','यह जगह हटानी है?')}</b>
   <p class="rule" style="font-size:12.5px">"${esc(r.use_branch?L('Branch point','ब्रांच पॉइंट'):r.name)}" ${L('will be removed. The employee cannot punch from here any more. Past punches stay as they are.','हट जाएगी। कर्मचारी यहाँ से पंच नहीं कर पाएगा। पुराने पंच जैसे हैं वैसे रहेंगे।')}</p>
   <label>${L('Reason (short)','कारण (छोटा)')}<input class="inp" id="pl_dr" placeholder="${L('Left that site','वह साइट छोड़ दी')}"></label>
   <div style="margin-top:8px"><button class="btn btn-s btn-d" data-pldelok="${r.id}">${L('Delete','हटाएँ')}</button> <button class="btn btn-o btn-s" data-pldelx>${L('Cancel','रद्द')}</button></div></div>`:''})():'';
  const trs=rows.map(r=>`<tr><td><b>${r.use_branch?L('Branch point','ब्रांच पॉइंट'):esc(r.name)}</b></td><td>${r.use_branch?'—':r.lat.toFixed(5)+', '+r.lng.toFixed(5)}</td><td>${r.radius||'—'} m</td><td>${esc(period(r))}</td><td>${pill(r.status,r)}</td>${hr?`<td><small>${r.by?esc(r.by)+(r.dat?' · '+fdate(r.dat):''):'—'}</small></td><td style="text-align:right"><button class="btn btn-o btn-s btn-d" data-pldel="${r.id}">${L('Delete','हटाएँ')}</button></td>`:''}</tr>`).join('');
  return `${add}${del}<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b>${hr?L('Punch location of','पंच लोकेशन:')+' '+esc(e?e.name:''):L('My punch locations','मेरी पंच लोकेशन')}</b>${hr?`<button class="btn btn-p btn-s" data-pladdo="${n}">+ ${L('Add place','जगह जोड़ें')}</button>`:''}</div>
   <p class="rule" style="font-size:12.5px;margin:6px 0">${L('Until a place is approved, Punch In is blocked.','जब तक कोई जगह मंज़ूर नहीं होती, पंच इन रुका रहता है।')}</p>
   ${rows.length?`<div style="overflow:auto"><table class="tbl nocard"><thead><tr><th>${L('Place','जगह')}</th><th>${L('Point','पॉइंट')}</th><th>${L('Range','दायरा')}</th><th>${L('Days','दिन')}</th><th>${L('Status','स्थिति')}</th>${hr?`<th>${L('Decided by','किसने तय किया')}</th><th></th>`:''}</tr></thead><tbody>${trs}</tbody></table></div>`:`<div class="card empty"><p>${L('No place yet.','अभी कोई जगह नहीं।')}${hr?'':' '+L('Ask for a new place from the Punch screen.','पंच स्क्रीन से नई जगह माँगें।')}</p></div>`}</div>`;
}
/* the tab button: Admin/HR in the Employee 360 of anyone, and each employee in their own Employee 360 */
function inject(h,attr,on,body){
  const i=h.indexOf('class="tabs"');if(i<0)return h;
  const j=h.indexOf('</div>',i);if(j<0)return h;
  let head=h.slice(0,j),rest=h.slice(j);
  const btn=`<button ${attr} class="${on?'on':''}">${L('Punch location','पंच लोकेशन')}</button>`;
  if(on){head=head.replace(/<button([^>]*) class="on"/g,'<button$1 class=""')}
  head+=btn;
  if(!on)return head+rest;
  return head+'</div>'+body;
}
{const _c=ck360;ck360=function(){
  if(!isHR()||!live())return _c.apply(this,arguments);
  const on=state.ckt==='ploc'&&state.ckemp, sv=state.ckt;let h;
  if(on)state.ckt='ov';
  try{h=_c.apply(this,arguments)}finally{state.ckt=sv}
  return inject(h,'data-ckt="ploc"',on,panel(state.ckemp,true))}}
/* My own Employee 360 is drawn by myself.js (loaded later), so the tab is added to the page after it is drawn */
{const _rr=window.render;window.render=render=function(){const x=_rr.apply(this,arguments);
  try{if(state.page==='myspace'&&live()){const m=document.getElementById('main'),t=m&&m.querySelector('.tabs');
    if(t&&t.querySelector('[data-mst]')&&!t.querySelector('[data-mst="ploc"]')){
      const on=state.mst==='ploc',btn=document.createElement('button');btn.type='button';btn.dataset.mst='ploc';btn.className=on?'on':'';btn.textContent=L('Punch location','पंच लोकेशन');
      if(on){t.querySelectorAll('button.on').forEach(b=>b.classList.remove('on'));while(t.nextSibling)t.nextSibling.remove();t.parentNode.insertAdjacentHTML('beforeend',panel(me(),false))}
      t.appendChild(btn)}}}catch(e){}
  return x}}
document.addEventListener('click',ev=>{
  const o=ev.target.closest&&ev.target.closest('[data-plopen]');if(!o)return;
  try{ckOpenEmp(+o.dataset.plopen);state.ckt='ploc';render()}catch(e){}
});
/* ---- the employee asks from the Punch screen (selfie.js calls this) ---- */
const iso=d=>d?String(d).slice(0,10):'';
const period=r=>r.use_branch?'':!r.vf?L('Permanent','हमेशा'):(r.vf===r.vt?iso(r.vf):iso(r.vf)+' → '+iso(r.vt));
window.PLOC={async request(o){
  const id=await rpc('punch_loc_request',{name_:o.name,lat_:o.lat,lng_:o.lng,from_:o.from||null,to_:o.to||null,reason_:o.reason||null});
  /* a load that was already running may have read the list before this request existed: wait for it, then reload and start the approval flow now */
  try{for(let i=0;i<25&&P.loading;i++)await new Promise(r=>setTimeout(r,200));P.last=0;await load(true);startFlows();try{render()}catch(e){}}catch(e){}return id},
/* the server itself made a request (a punch without the gate QR): start its approval */
refresh(){P.last=0;return load(true)}};

document.addEventListener('click',async ev=>{
  const b=ev.target.closest&&ev.target.closest('[data-plgps],[data-pladd],[data-pladdo],[data-pladdx],[data-pldel],[data-pldelok],[data-pldelx]');if(!b)return;
  try{
    const d=b.dataset;
    if(d.pladdo!==undefined){state.plAdd=+d.pladdo;state.plDel=null;render();return}
    if(d.pladdx!==undefined){state.plAdd=null;render();return}
    if(d.pldel!==undefined){state.plDel=d.pldel;state.plAdd=null;render();return}
    if(d.pldelx!==undefined){state.plDel=null;render();return}
    if(d.pldelok!==undefined){const why=(document.getElementById('pl_dr').value||'').trim();if(why.length<3)return toast(L('Write a short reason','छोटा कारण लिखें'));
      const r=P.rows.find(x=>x.id===d.pldelok);
      await rpc('punch_loc_delete',{pl:d.pldelok,reason_:why});
      try{const e=empById(num(r.emp));audit('Punch location','Deleted',(e?e.name:'')+' · '+(r.use_branch?'Branch point':r.name),why)}catch(e){}
      state.plDel=null;toast(L('Place deleted','जगह हटा दी'));await load(true);render();return}
    if(d.plgps!==undefined){const p=await new Promise((res,rej)=>navigator.geolocation.getCurrentPosition(x=>res(x.coords),rej,{enableHighAccuracy:true,timeout:20000}));document.getElementById('pl_la').value=p.latitude.toFixed(6);document.getElementById('pl_ln').value=p.longitude.toFixed(6);return}
    if(d.pladd!==undefined){const v=i=>document.getElementById(i).value;
      await rpc('punch_loc_add',{emp:uu(+d.pladd),name_:v('pl_n'),lat_:+v('pl_la'),lng_:+v('pl_ln'),radius_:+v('pl_r'),from_:v('pl_f')||null,to_:v('pl_t')||null});
      state.plAdd=null;toast(L('Sent for approval','मंज़ूरी के लिए भेजा'));await load(true);render()}
  }catch(e){toast(e.message||'Error')}
});
})();
