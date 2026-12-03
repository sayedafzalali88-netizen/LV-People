/* ================= Salary advance: policy in Core Setting, and the EMI either filled by the employee or by the approver =================
   Policy (limits, default limit, minimum service, recovery months, validity, interest) now lives in Core Setting > Payroll Setup > Advance policy.
   One switch decides who fills the EMI:
     ON  (default): the employee fills the EMI in the request, as before.
     OFF: the request has no EMI. The approver sets the EMI before the last approval.
   The final approval is held until the EMI is set. */
(function(){
Object.assign(T.en,{adv_pol:'Advance policy',adv_emi_on:'Employee fills the EMI in the advance request',adv_emi_h:'OFF: the employee gives only the amount and reason. The approver sets the EMI before the final approval.',adv_setemi:'Set the EMI',adv_need_emi:'The final approval waits: set the EMI first (open the advance)',adv_emi_saved:'EMI saved, the approval can go ahead'});
Object.assign(T.hi,{adv_pol:'एडवांस नीति',adv_emi_on:'कर्मचारी माँग में EMI खुद भरे',adv_emi_h:'बंद होने पर कर्मचारी सिर्फ़ राशि और कारण भरता है। अंतिम मंज़ूरी से पहले अप्रूवर EMI तय करता है।',adv_setemi:'EMI तय करें',adv_need_emi:'अंतिम मंज़ूरी रुकी है: पहले EMI तय करें (एडवांस खोलें)',adv_emi_saved:'EMI सेव हुई, मंज़ूरी आगे बढ़ सकती है'});
NEWT.advpol=['Advance policy','एडवांस नीति'];
const pg=SGR.find(g=>g.id==='pay'); if(pg&&!pg.tabs.includes('advpol'))pg.tabs.push('advpol');

/* the policy form, in Core Setting */
function advPolTab(){
  if(!can('settings','V'))return '';
  const E=can('settings','E');
  return `<div class="card" style="max-width:720px"><h3 style="margin:0 0 4px">${L('Salary advance policy','सैलरी एडवांस नीति')}</h3>
  <p style="color:var(--muted);font-size:13px;margin:0 0 12px">${L('Used by every salary advance request. Advances already given keep their own terms.','हर सैलरी एडवांस माँग पर लागू। दिए जा चुके एडवांस अपनी शर्तों पर चलते हैं।')}</p>
  <div id="advPolForm" class="fgrid">
   ${DATA.desigs.map(d=>`<div><label>${esc(d.name)} · ${L('limit','सीमा')}</label><input class="inp" type="number" min="0" name="l${d.id}" value="${ADVPOL.limits[d.id]??''}" placeholder="${ADVPOL.def}" ${E?'':'disabled'}></div>`).join('')}
   <div><label>${L('Default limit','सामान्य सीमा')}</label><input class="inp" type="number" min="0" name="def" value="${ADVPOL.def}" ${E?'':'disabled'}></div>
   <div><label>${L('Minimum service (days)','न्यूनतम सेवा (दिन)')}</label><input class="inp" type="number" min="0" name="min" value="${ADVPOL.minDays}" ${E?'':'disabled'}></div>
   <div><label>${L('Maximum recovery months','अधिकतम वसूली महीने')}</label><input class="inp" type="number" min="1" max="36" name="mm" value="${ADVPOL.maxMonths}" ${E?'':'disabled'}></div>
   <div><label>${L('Request validity (days)','माँग की वैधता (दिन)')}</label><input class="inp" type="number" min="1" name="val" value="${ADVPOL.validity}" ${E?'':'disabled'}></div>
   <div><label>${L('Interest % a year (new requests only)','ब्याज % सालाना (सिर्फ़ नई माँग पर)')}</label><input class="inp" type="number" min="0" max="36" step="0.5" name="rate" value="${ADVPOL.rate}" ${E?'':'disabled'}></div>
  </div>
  <div class="card" style="margin-top:14px;background:var(--bg,#f4f7f7)">
   <label style="display:flex;gap:10px;align-items:flex-start;cursor:${E?'pointer':'default'}"><input type="checkbox" name="empemi" ${ADVPOL.empEmi!==false?'checked':''} ${E?'':'disabled'} style="margin-top:4px"><span><b>${t('adv_emi_on')}</b><br><small style="color:var(--muted)">${t('adv_emi_h')}</small></span></label>
  </div>
  <p style="font-size:12px;color:var(--muted);margin:10px 0 0">${L('Disbursement SLA comes from SLA master (KPI-071).','भुगतान की SLA, SLA मास्टर (KPI-071) से आती है।')}</p>
  ${E?`<div class="acts" style="margin-top:12px"><button type="button" class="btn btn-p" data-advpsave>${t('save')}</button></div>`:''}</div>`}
window.advPolTab=advPolTab;

/* the policy opens in Core Setting, from every old button */
advPolModal=function(){state.page='settings';state.sgrp='pay';state.sgSeen='pay';state.stab='advpol';render()};

document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-advpsave]');if(!b)return;e.preventDefault();
  const F=document.getElementById('advPolForm'), v=n=>F.querySelector(`[name="${n}"]`), box=F.parentElement;
  const ok=(m)=>{toast(m)};
  DATA.desigs.forEach(d=>{const x=v('l'+d.id).value;if(x!=='')ADVPOL.limits[d.id]=Math.max(0,Math.round(+x));else delete ADVPOL.limits[d.id]});
  Object.assign(ADVPOL,{def:Math.max(0,Math.round(+v('def').value)),minDays:Math.max(0,Math.round(+v('min').value)),maxMonths:Math.max(1,Math.round(+v('mm').value)),validity:Math.max(1,Math.round(+v('val').value)),rate:Math.max(0,+v('rate').value||0),empEmi:!!box.querySelector('[name=empemi]').checked});
  audit('Salary advance policy','Edit','',JSON.stringify({limits:ADVPOL.limits,empEmi:ADVPOL.empEmi}));ok(t('saved'));render()});

/* a request with no EMI: the approver sets it on the advance */
try{const _adv=advModal;advModal=function(id){_adv.apply(this,arguments);try{
  const a=ADV.find(x=>x.id===id), bg=document.querySelector('.modal-bg'), F=bg&&bg.querySelector('form')||bg&&bg.querySelector('.modal')||bg;
  if(!a||!a.emiPending||a.status!=='Pending Approval'||!bg)return;
  const box=document.createElement('div');box.style.cssText='border:1px dashed var(--acc,#0e5a4c);border-radius:8px;padding:10px 12px;margin-top:10px';
  box.innerHTML=`<label>${t('adv_setemi')} *</label><div style="display:flex;gap:8px"><input class="inp" type="number" min="1" id="advSetEmi" style="max-width:180px"><button type="button" class="btn btn-p btn-s" id="advSetEmiGo">${t('save')}</button></div><small style="color:var(--muted)">${L('Set the EMI. Then the final approval can go ahead.','EMI तय करें। इसके बाद अंतिम मंज़ूरी हो सकेगी।')}</small>`;
  const h=bg.querySelector('.acts'); (h?h.parentElement:bg.querySelector('.modal')||bg).insertBefore(box,h||null);
  bg.querySelector('#advSetEmiGo').onclick=()=>{const m=Math.round(+bg.querySelector('#advSetEmi').value||0);if(!(m>=1))return toast(t('e_req'));
    a.emi=m;a.emiPending=false;a.hist.push({at:TODAY_S,by:USERS[state.role].name,act:`EMI set: ${m}`});audit('Salary advance','EMI set',a.no,inr(m));toast(t('adv_emi_saved'));bg.remove();render();advModal(id)};
}catch(e){console.warn('adv emi box',e)}}}catch(e){console.warn('adv hook',e)}

/* the final approval waits for the EMI */
try{const _wd=wfDecide;wfDecide=function(taskId,ok,comment,byId){
  const tk=TASKS.find(x=>x.id===taskId), inst=tk&&WFI.find(x=>x.id===tk.inst);
  if(ok&&inst&&inst.action==='adv'&&tk.step===inst.steps.length-1){const a=ADV.find(x=>x.id===inst.payload.adv);if(a&&a.emiPending){toast(t('adv_need_emi'));return false}}
  return _wd.apply(this,arguments)}}catch(e){console.warn('wf hook',e)}
})();
