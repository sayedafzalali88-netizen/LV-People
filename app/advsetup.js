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


/* ---------- limit by designation: a rupee amount, or months of the monthly salary (annual CTC / 12); blank = the default ---------- */
if(!ADVPOL.lmon)ADVPOL.lmon={};
const mSal=e=>Math.round(((e&&e.ctc)||0)/12);
const limOf=(d,e)=>{if(ADVPOL.lmon[d]!=null)return Math.round(ADVPOL.lmon[d]*mSal(e));if(ADVPOL.limits[d]!=null)return ADVPOL.limits[d];return ADVPOL.defType==='mon'?Math.round((ADVPOL.defMon||1)*mSal(e)):ADVPOL.def};
advFor=function(e){return limOf(e.desig,e)};
window.advLimOf=limOf;
const segH=(n,v,E)=>`<select class="inp" name="${n}" style="max-width:130px" ${E?'':'disabled'}><option value="amt" ${v!=='mon'?'selected':''}>₹ ${L('Amount','राशि')}</option><option value="mon" ${v==='mon'?'selected':''}>${L('Months of salary','महीने की सैलरी')}</option></select>`;
function advLimHTML(E){const cnt=d=>DATA.emps.filter(e=>e.active&&e.desig===d.id).length, ex=d=>DATA.emps.find(e=>e.active&&e.desig===d.id);
 const rows=DATA.desigs.filter(d=>!d.off).map(d=>{const mon=ADVPOL.lmon[d.id]!=null, val=mon?ADVPOL.lmon[d.id]:(ADVPOL.limits[d.id]??''), e=ex(d), set=val!=='';
  const show=set?(mon?`${val} × ${inr(mSal(e))}${e?'':' ('+L('no employee','कोई कर्मचारी नहीं')+')'} = ${inr(limOf(d.id,e))}`:inr(val)):`${!e&&ADVPOL.defType==='mon'?(ADVPOL.defMon||1)+' × '+L('monthly salary','मासिक सैलरी'):inr(limOf(d.id,e))} <span class="pill p-teal">${L('Default','डिफ़ॉल्ट')}</span>`;
  return `<tr data-alrow="${esc(d.name.toLowerCase())}"><td><input type="checkbox" data-alsel="${d.id}" ${E?'':'disabled'}></td><td><b>${esc(d.name)}</b></td><td>${cnt(d)}</td><td>${segH('t'+d.id,mon?'mon':'amt',E)}</td><td><input class="inp" type="number" min="0" step="any" name="l${d.id}" value="${val}" placeholder="${L('Default','डिफ़ॉल्ट')}" style="max-width:130px" ${E?'':'disabled'}></td><td style="font-size:12px">${show}</td></tr>`}).join('');
 return `<h3 style="margin:18px 0 4px">${L('Limit by designation','पद के हिसाब से सीमा')}</h3><p style="color:var(--muted);font-size:12px;margin:0 0 8px">${L('A blank line uses the default limit. "Months of salary" = monthly salary (annual CTC ÷ 12) × the number you write, worked out for each employee.','ख़ाली लाइन पर डिफ़ॉल्ट सीमा लगेगी। "महीने की सैलरी" = मासिक सैलरी (सालाना CTC ÷ 12) × लिखी हुई संख्या, हर कर्मचारी के लिए अलग।')}</p>
 <div class="fgrid"><div><label>${L('Default limit (all designations)','डिफ़ॉल्ट सीमा (सभी पद)')}</label><div style="display:flex;gap:6px">${segH('deft',ADVPOL.defType,E)}<input class="inp" type="number" min="0" step="any" name="def" value="${ADVPOL.defType==='mon'?(ADVPOL.defMon||1):ADVPOL.def}" ${E?'':'disabled'}></div></div></div>
 <div class="tools" style="margin-top:8px"><input class="inp grow" id="alQ" placeholder="${L('Search designation','पद खोजें')}">${E?`${segH('bt','amt',true)}<input class="inp" type="number" min="0" step="any" id="alBv" placeholder="${L('Limit','सीमा')}" style="max-width:120px"><button type="button" class="btn btn-o btn-s" data-albulk>${L('Apply to selected','चुने हुए पर लगाएँ')}</button><label class="btn btn-o btn-s" style="margin:0;cursor:pointer">${L('Upload CSV','CSV अपलोड')}<input type="file" id="alFile" accept=".csv,.txt" style="display:none"></label><button type="button" class="btn btn-o btn-s" data-altpl>${L('Template','टेम्पलेट')}</button>`:''}</div>
 <div class="tw" style="max-height:420px;overflow:auto"><table class="tbl"><thead><tr><th><input type="checkbox" data-alall ${E?'':'disabled'}></th><th>${L('Designation','पद')}</th><th>${L('Employees','कर्मचारी')}</th><th>${L('Limit type','सीमा का प्रकार')}</th><th>${L('Limit','सीमा')}</th><th>${L('Limit works out to (example)','सीमा कितनी बनेगी (उदाहरण)')}</th></tr></thead><tbody>${rows||`<tr><td colspan="6" style="color:var(--muted)">${L('No designation yet','अभी कोई पद नहीं')}</td></tr>`}</tbody></table></div>`}
window.advLimHTML=advLimHTML;
function advLimRead(F){const v=n=>F.querySelector(`[name="${n}"]`);
 DATA.desigs.forEach(d=>{const el=v('l'+d.id);if(!el)return;const x=el.value, mon=v('t'+d.id).value==='mon';delete ADVPOL.limits[d.id];delete ADVPOL.lmon[d.id];
  if(x==='')return;if(mon)ADVPOL.lmon[d.id]=Math.max(0,+x);else ADVPOL.limits[d.id]=Math.max(0,Math.round(+x))});
 const dt=v('deft').value, dv=+v('def').value||0;ADVPOL.defType=dt;if(dt==='mon')ADVPOL.defMon=Math.max(0,dv);else ADVPOL.def=Math.max(0,Math.round(dv))}
window.advLimRead=advLimRead;
document.addEventListener('input',e=>{if(e.target.id!=='alQ')return;const q=e.target.value.trim().toLowerCase();document.querySelectorAll('[data-alrow]').forEach(r=>r.style.display=!q||r.dataset.alrow.includes(q)?'':'none')});
document.addEventListener('change',e=>{const t0=e.target;
 if(t0.matches&&t0.matches('[data-alall]'))document.querySelectorAll('[data-alrow]').forEach(r=>{if(r.style.display!=='none'){const c=r.querySelector('[data-alsel]');if(c)c.checked=t0.checked}});
 if(t0.id==='alFile'&&t0.files[0]){const rd=new FileReader();rd.onload=()=>{const F=document.getElementById('advPolForm'), lines=String(rd.result).replace(/\r/g,'').split('\n').filter(x=>x.trim()).slice(1), miss=[];let n=0;
   lines.forEach(l=>{const c=l.split(/,|\t/).map(x=>x.trim().replace(/^"|"$/g,'')), d=DATA.desigs.find(x=>x.name.toLowerCase()===(c[0]||'').toLowerCase()||String(x.code||'').toLowerCase()===(c[0]||'').toLowerCase());
    if(!d){miss.push(c[0]);return}const el=F.querySelector(`[name="l${d.id}"]`);if(!el)return;F.querySelector(`[name="t${d.id}"]`).value=/mon/i.test(c[1]||'')?'mon':'amt';el.value=c[2]||'';n++});
   toast(`${n} ${L('filled. Press Save.','भरे गए। Save दबाएँ।')}${miss.length?' '+L('Not found:','नहीं मिले:')+' '+miss.join(', '):''}`);t0.value=''};rd.readAsText(t0.files[0])}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-albulk],[data-altpl]');if(!b)return;e.preventDefault();
 if(b.hasAttribute('data-altpl'))return csvDl('advance-limits.csv',[['Designation','Type (Amount / Months)','Limit'],...DATA.desigs.filter(d=>!d.off).map(d=>[d.name,ADVPOL.lmon[d.id]!=null?'Months':'Amount',ADVPOL.lmon[d.id]??ADVPOL.limits[d.id]??''])]);
 const F=document.getElementById('advPolForm'), ty=F.querySelector('[name=bt]').value, val=document.getElementById('alBv').value, sel=[...F.querySelectorAll('[data-alsel]:checked')];
 if(!sel.length)return toast(L('Select designations first','पहले पद चुनें'));
 sel.forEach(c=>{F.querySelector(`[name="t${c.dataset.alsel}"]`).value=ty;F.querySelector(`[name="l${c.dataset.alsel}"]`).value=val});toast(`${sel.length} ${L('filled. Press Save.','भरे गए। Save दबाएँ।')}`)});

/* the policy form, in Core Setting */
function advPolTab(){
  if(!can('settings','V'))return '';
  const E=can('settings','E');
  return `<div class="card" style="max-width:980px"><h3 style="margin:0 0 4px">${L('Salary advance policy','सैलरी एडवांस नीति')}</h3>
  <p style="color:var(--muted);font-size:13px;margin:0 0 12px">${L('Used by every salary advance request. Advances already given keep their own terms.','हर सैलरी एडवांस माँग पर लागू। दिए जा चुके एडवांस अपनी शर्तों पर चलते हैं।')}</p>
  <div id="advPolForm"><div class="fgrid">
   <div><label>${L('Minimum service (days)','न्यूनतम सेवा (दिन)')}</label><input class="inp" type="number" min="0" name="min" value="${ADVPOL.minDays}" ${E?'':'disabled'}></div>
   <div><label>${L('Maximum recovery months','अधिकतम वसूली महीने')}</label><input class="inp" type="number" min="1" max="36" name="mm" value="${ADVPOL.maxMonths}" ${E?'':'disabled'}></div>
   <div><label>${L('Request validity (days)','माँग की वैधता (दिन)')}</label><input class="inp" type="number" min="1" name="val" value="${ADVPOL.validity}" ${E?'':'disabled'}></div>
   <div><label>${L('Interest % a year (new requests only)','ब्याज % सालाना (सिर्फ़ नई माँग पर)')}</label><input class="inp" type="number" min="0" max="36" step="0.5" name="rate" value="${ADVPOL.rate}" ${E?'':'disabled'}></div>
  </div>${advLimHTML(E)}</div>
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
  advLimRead(F);
  Object.assign(ADVPOL,{minDays:Math.max(0,Math.round(+v('min').value)),maxMonths:Math.max(1,Math.round(+v('mm').value)),validity:Math.max(1,Math.round(+v('val').value)),rate:Math.max(0,+v('rate').value||0),empEmi:!!box.querySelector('[name=empemi]').checked});
  audit('Salary advance policy','Edit','',JSON.stringify({limits:ADVPOL.limits,lmon:ADVPOL.lmon,def:ADVPOL.defType==='mon'?ADVPOL.defMon+' months':ADVPOL.def,empEmi:ADVPOL.empEmi}));ok(t('saved'));render()});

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
