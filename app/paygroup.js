/* ================= Payroll Setup: Salary method and Pay Groups =================
   Core Setting > Payroll Setup holds the settings of salary. A Pay Group is a set of salary components with formulas and
   the company's own deductions. An employee on the CTC way gets a pay group and a monthly CTC; the CTC is divided by the formulas,
   the statutory deductions follow the statutory assignment of the employee (as before), and the net take-home is shown.
   Nothing here touches a company that stays on the level-wise grid. */
(function(){
window.PAYGRP=window.PAYGRP||[];
const PG=window.PAYGRP;
const HOW={fixed:['Fixed amount','तय राशि'],pctg:['% of Gross','ग्रॉस का %'],pctc:['% of another component','दूसरे कंपोनेंट का %'],bal:['Balance (the rest of the Gross)','बाकी (ग्रॉस का बचा हिस्सा)']};
const uid=()=>'x'+Math.random().toString(36).slice(2,7);
const num=v=>Math.round(+v||0);
const mayEdit=()=>(state.role==='admin'||state.role==='hr')&&can('settings','E');
const grpById=id=>PG.find(g=>g.id===id);
const active=()=>PG.filter(g=>g.active!==false);
window.pgActive=active;
const howTxt=(c,g)=>{const o=(g.comps.find(x=>x.id===c.of)||{}).name||'?';return c.kind==='kpi'?L('By KPI score, up to ₹'+c.val,'KPI स्कोर से, अधिकतम ₹'+c.val):c.how==='fixed'?'₹ '+(+c.val||0).toLocaleString('en-IN'):c.how==='pctg'?c.val+' % '+L('of Gross','ग्रॉस का'):c.how==='pctc'?c.val+' % '+L('of','का')+' '+o:L('Balance of the Gross','ग्रॉस का बचा हिस्सा')};

/* ---------- the arithmetic ---------- */
/* the amounts of the earning components for one gross; the balance component takes what is left */
function pgAmts(g,gross){const amt={};let sum=0,bal=null,bad='';
  g.comps.filter(c=>c.kind!=='kpi').forEach(c=>{if(c.how==='bal'){bal=c;return}let a=0;
    if(c.how==='fixed')a=num(c.val);else if(c.how==='pctg')a=Math.round(gross*(+c.val||0)/100);else if(c.how==='pctc')a=Math.round((amt[c.of]||0)*(+c.val||0)/100);
    amt[c.id]=a;sum+=a});
  if(bal){const b=gross-sum;if(b<0){bad=L('The components are more than the Gross. Reduce them or raise the CTC.','कंपोनेंट ग्रॉस से ज़्यादा हैं। इन्हें घटाएँ या CTC बढ़ाएँ।');amt[bal.id]=0}else{amt[bal.id]=b;sum+=b}}
  const pf=g.comps.filter(c=>c.pf&&c.kind!=='kpi').reduce((s,c)=>s+(amt[c.id]||0),0);
  return{amt,sum,pf,bad}}
/* the statutory figures of one salary: for an employee they come from the employee's own statutory assignment (ctcFigures, as before);
   for the Try it box they are worked out as if PF, ESIC, PT and LWF apply */
function figsFor(e,mk,pfBase,rest,stName){if(e)return ctcFigures(e,mk,pfBase,0,rest);
  const gross=pfBase+rest, pf=r0(STAT.pfRate/100*Math.min(pfBase,STAT.pfCap)), esic=gross<=STAT.esiLimit, esiEe=esic?Math.ceil(gross*STAT.esiEe/100):0, esiEr=esic?r0(gross*STAT.esiEr/100):0, pt=ptax(stName,gross), lwf=+STAT.lwf||0;
  const grat=(typeof salDef==='function'&&salDef().inc.grat)?r0(pfBase*15/26/12):0, ins=(typeof salDef==='function'&&SALM.inc.ins)?r0(+SALM.inc.insAmt||0):0;
  return{bonus:0,gross,pf,esiEe,esiEr,pt,lwf,grat,ins,ded:pf+esiEe+pt+lwf,hand:gross-pf-esiEe-pt-lwf,er:pf+esiEr+grat+ins,ctc:gross+pf+esiEr+grat+ins,esic}}
/* the monthly CTC to the components: the largest gross whose total cost (gross + the company's share) does not cross the CTC */
function pgSolve(g,ctc,mk,e,stName){
  const tot=gr=>{const a=pgAmts(g,gr);return figsFor(e,mk,a.pf,Math.max(gr,a.sum)-a.pf,stName).ctc};
  let lo=0,hi=Math.round(ctc);while(lo<hi){const m=Math.ceil((lo+hi)/2);if(tot(m)>ctc)hi=m-1;else lo=m}
  const a=pgAmts(g,lo), gross=Math.max(lo,a.sum), f=figsFor(e,mk,a.pf,gross-a.pf,stName);
  let bad=a.bad;if(!bad&&Math.abs(f.ctc-ctc)>2)bad=L('This CTC cannot be divided by the formulas of the group.','इस CTC को ग्रुप के फ़ॉर्मूलों से बाँटा नहीं जा सकता।');
  const comps=g.comps.filter(c=>c.kind!=='kpi').map(c=>({id:c.id,name:c.name,pf:!!c.pf,amt:a.amt[c.id]||0}));
  const kpi=g.comps.filter(c=>c.kind==='kpi').map(c=>({id:'PG'+g.id+'_'+c.id,name:c.name,amt:num(c.val)}));
  const deds=(g.deds||[]).map(d=>({id:d.id,name:d.name,amt:d.how==='fixed'?num(d.val):d.how==='pctg'?Math.round(gross*(+d.val||0)/100):Math.round(((a.amt[d.of])||0)*(+d.val||0)/100)}));
  const dsum=deds.reduce((s,d)=>s+d.amt,0);
  return{gross,comps,kpi,deds,f,hand:f.hand-dsum,dsum,bad,pf:a.pf}}
window.pgSolve=pgSolve;
const rangeNote=(g,ctc)=>{const mn=+g.min||0,mx=+g.max||0;return(mn&&ctc<mn)||(mx&&ctc>mx)?L('This CTC is outside the usual range of the group (₹'+mn+' to ₹'+mx+').','यह CTC ग्रुप के सामान्य दायरे (₹'+mn+' से ₹'+mx+') से बाहर है।'):''};
window.pgRangeNote=rangeNote;

/* ---------- what the engine reads: a pay group salary record ---------- */
try{
  const _ls=lvlSplit;lvlSplit=function(e,mk){const r=ctcRec(e,mk);if(!r||!r.comps)return _ls(e,mk);
    (r.var||[]).forEach(v=>{if(!SCOMP.some(c=>c.id===v.id))SCOMP.push({id:v.id,name:v.name,head:'Pay group',method:'score',group:'Variable'})});
    const pl=r.comps.filter(c=>c.amt>0).map(c=>({id:'PG_'+c.id,name:c.name,head:c.pf?'Basic':'Other Misc.',method:'prorate',pf:!!c.pf,full:c.amt}));
    const vc={};let vmax=0;(r.var||[]).forEach(v=>{vc[v.id]=v.amt;vmax+=v.amt});
    return{lvl:e.level||0,desig:e.desig,fixed:r.basic+r.special,basic:r.basic,vmax,pgp:vmax,pli:0,oth:0,vc,pl,total:r.ctc,ctc:true}};
  /* the group's own deductions are written on the payslip like any other deduction */
  const dedOf=(emp,mk)=>{try{const e=empById(emp), r=e&&ctcRec(e,mk);return r&&r.deds?r.deds.filter(d=>d.amt>0):[]}catch(x){return []}};
  const _as=adjSum;adjSum=function(emp,mk,ty){const s=_as(emp,mk,ty);return ty==='D'?s+dedOf(emp,mk).reduce((a,d)=>a+d.amt,0):s};
  const _al=adjLines;adjLines=function(emp,mk){return _al(emp,mk).concat(dedOf(emp,mk).map(d=>({type:'D',head:d.name,amount:d.amt,reason:L('Pay group','पे ग्रुप')})))};
}catch(e){console.warn('pay group engine hooks',e)}

/* ---------- Core Setting > Payroll Setup > Pay Groups ---------- */
Object.assign(state,{pgsel:0,pgctc:25000,pgst:''});
const sts=()=>{const s=[...new Set(DATA.branches.map(b=>b.state).filter(Boolean))];return s.length?s:Object.keys(STAT.pt)};
window.paygrpTab=function(){
  if(!(state.role==='admin'||state.role==='hr'))return `<div class="card empty">${L('Only Admin or HR can open Pay Groups.','Pay Groups सिर्फ़ Admin या HR खोल सकते हैं।')}</div>`;
  const E=mayEdit(), g=grpById(+state.pgsel)||PG[0];if(g)state.pgsel=g.id;
  const users=id=>DATA.emps.filter(e=>{const A=ECTC[e.id];const l=A&&A.v&&A.v.length?A.v[A.v.length-1]:null;return e.active&&l&&l.grp===id}).length;
  const top=`<div class="card" style="margin-bottom:12px"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:240px"><h3 style="margin:0 0 2px">${L('Pay Groups','पे ग्रुप')}</h3><div style="font-size:13px;color:var(--muted)">${L('A pay group divides a CTC into components by formulas. The statutory deductions (PF, ESIC, PT, TDS, LWF) follow the statutory assignment of each employee.','पे ग्रुप CTC को फ़ॉर्मूलों से कंपोनेंट में बाँटता है। स्टेट्यूटरी कटौती (PF, ESIC, PT, TDS, LWF) हर कर्मचारी के स्टेट्यूटरी असाइनमेंट से चलती है।')}</div></div>
    ${PG.length?`<select class="inp" id="pgSel" style="max-width:240px">${PG.map(x=>`<option value="${x.id}" ${g&&x.id===g.id?'selected':''}>${esc(x.name)}${x.active===false?' ('+L('inactive','बंद')+')':''}</option>`).join('')}</select>`:''}${E?`<button class="btn btn-p" data-pgnew>+ ${L('New group','नया ग्रुप')}</button>`:''}</div>
    ${typeof salDef==='function'&&salDef().mode==='level'?`<p class="pill p-warn" style="margin:10px 0 0;white-space:normal">${L('The salary method of this company is Level-wise. Pay groups are used only when the method is "CTC with Pay Group" or "Choose when assigning" (Salary method tab).','इस कंपनी का सैलरी तरीका लेवल से है। पे ग्रुप तभी चलते हैं जब तरीका "CTC with Pay Group" या "Choose when assigning" हो (Salary method टैब)।')}</p>`:''}</div>`;
  if(!g)return top+`<div class="card empty"><p>${L('No pay group yet.','अभी कोई पे ग्रुप नहीं।')}</p>${E?`<button class="btn btn-p" data-pgnew>+ ${L('New group','नया ग्रुप')}</button>`:''}</div>`;
  const ok=g.comps.filter(c=>c.how==='bal').length===1&&g.comps.some(c=>c.pf&&c.kind!=='kpi');
  const comps=`<div class="card tw" style="margin-bottom:12px"><div style="display:flex;gap:10px;align-items:center;padding:16px 18px 0;flex-wrap:wrap"><h3 style="margin:0">${esc(g.name)} <span class="pill p-teal">${users(g.id)} ${L('employees','कर्मचारी')}</span> ${g.active===false?`<span class="pill p-bad">${L('inactive','बंद')}</span>`:''}</h3><div style="flex:1"></div>${E?`<button class="btn btn-o btn-s" data-pgren="${g.id}">${L('Rename','नाम बदलें')}</button><button class="btn btn-o btn-s" data-pgact="${g.id}">${g.active===false?t('activate'):t('inactivate')}</button><button class="btn btn-p btn-s" data-pgcomp="">+ ${L('Component','कंपोनेंट')}</button>`:''}</div>
    ${ok?'':`<p class="pill p-warn" style="margin:10px 18px 0;white-space:normal">${L('A group needs exactly one "Balance" component and at least one component that counts in PF (usually Basic).','ग्रुप में ठीक एक "Balance" कंपोनेंट और कम से कम एक PF में गिना जाने वाला कंपोनेंट (आम तौर पर Basic) होना चाहिए।')}</p>`}
    <table class="tbl"><thead><tr><th>${L('Component','कंपोनेंट')}</th><th>${L('Type','प्रकार')}</th><th>${L('How it is worked out','कैसे बनता है')}</th><th>${L('Counts in PF','PF में गिना')}</th><th></th></tr></thead><tbody>${g.comps.map((c,i)=>`<tr><td><b>${esc(c.name)}</b></td><td><span class="pill ${c.kind==='kpi'?'p-warn':'p-ok'}">${c.kind==='kpi'?L('Variable','वेरिएबल'):L('Earning','कमाई')}</span></td><td>${esc(howTxt(c,g))}</td><td>${c.pf?L('Yes','हाँ'):L('No','नहीं')}</td>
     <td style="text-align:right;white-space:nowrap">${E?`<button class="btn btn-o btn-s" data-pgup="${i}" ${i?'':'disabled'}>↑</button> <button class="btn btn-o btn-s" data-pgdown="${i}" ${i<g.comps.length-1?'':'disabled'}>↓</button> <button class="btn btn-o btn-s" data-pgcomp="${c.id}">${t('edit')}</button> <button class="btn btn-o btn-s btn-d" data-pgcdel="${c.id}">${L('Remove','हटाएँ')}</button>`:''}</td></tr>`).join('')||`<tr><td colspan="5" style="text-align:center;color:var(--muted)">${L('No component yet','अभी कोई कंपोनेंट नहीं')}</td></tr>`}</tbody></table>
    <p class="rule" style="font-size:12px;padding:0 18px 12px">${L('Components are worked out in this order. "% of another component" uses one that is above it. The Variable component is paid by the KPI score on top of the CTC.','कंपोनेंट इसी क्रम में बनते हैं। "दूसरे कंपोनेंट का %" अपने ऊपर वाले कंपोनेंट पर चलता है। वेरिएबल कंपोनेंट CTC के ऊपर KPI स्कोर से मिलता है।')}</p></div>`;
  const deds=`<div class="card tw" style="flex:1;min-width:300px;margin:0"><div style="display:flex;gap:10px;align-items:center;padding:16px 18px 0"><h3 style="margin:0">${L('Deductions','कटौती')}</h3><div style="flex:1"></div>${E?`<button class="btn btn-o btn-s" data-pgded="">+ ${L('Deduction','कटौती')}</button>`:''}</div>
    <table class="tbl"><tbody><tr><td>PF, ESIC, PT, TDS, LWF</td><td><span class="pill p-ok">${L('Automatic','अपने आप')}</span> ${L('by the statutory assignment','स्टेट्यूटरी असाइनमेंट से')}</td><td></td></tr>${(g.deds||[]).map(d=>`<tr><td><b>${esc(d.name)}</b></td><td>${d.how==='fixed'?'₹ '+(+d.val||0).toLocaleString('en-IN'):d.how==='pctg'?d.val+' % '+L('of Gross','ग्रॉस का'):d.val+' % '+L('of','का')+' '+esc((g.comps.find(x=>x.id===d.of)||{}).name||'?')}</td><td style="text-align:right;white-space:nowrap">${E?`<button class="btn btn-o btn-s" data-pgded="${d.id}">${t('edit')}</button> <button class="btn btn-o btn-s btn-d" data-pgddel="${d.id}">${L('Remove','हटाएँ')}</button>`:''}</td></tr>`).join('')}</tbody></table></div>`;
  const rng=`<div class="card" style="margin:0;min-width:260px"><h3 style="margin:0 0 6px">${L('Usual CTC range','CTC का सामान्य दायरा')}</h3><div class="fgrid"><div><label>${L('Lowest (₹ a month)','सबसे कम (₹ महीना)')}</label><input class="inp" type="number" min="0" id="pgMin" value="${+g.min||''}" ${E?'':'disabled'}></div><div><label>${L('Highest (₹ a month)','सबसे ज़्यादा (₹ महीना)')}</label><input class="inp" type="number" min="0" id="pgMax" value="${+g.max||''}" ${E?'':'disabled'}></div></div><p style="font-size:12px;color:var(--muted);margin:6px 0">${L('A CTC outside the range is flagged when the salary is given. Leave empty for no range.','दायरे से बाहर का CTC सैलरी देते समय चिह्नित होता है। ख़ाली छोड़ें तो कोई दायरा नहीं।')}</p>${E?`<button class="btn btn-o btn-s" data-pgrng>${t('save')}</button>`:''}</div>`;
  const stN=state.pgst||sts()[0]||'', ctc=num(state.pgctc), r=ok?pgSolve(g,ctc,curMk(),null,stN):null;
  const tryit=`<div class="card" style="margin-top:12px"><h3 style="margin:0 0 6px">${L('Try it','आज़माएँ')}</h3><div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap"><div><label>${L('Monthly CTC (₹)','मासिक CTC (₹)')}</label><input class="inp" type="number" min="0" id="pgCtc" value="${ctc}" style="width:150px"></div><div><label>${L('State (for PT)','राज्य (PT के लिए)')}</label><select class="inp" id="pgSt" style="width:180px">${sts().map(s=>`<option ${s===stN?'selected':''}>${esc(s)}</option>`).join('')}</select></div><button class="btn btn-p" data-pgcalc>${L('Calculate','गणना')}</button></div>
    ${r?pgTable(r,ctc,g):`<p style="color:var(--muted);margin:8px 0 0">${L('Complete the group first.','पहले ग्रुप पूरा करें।')}</p>`}<p style="font-size:12px;color:var(--muted);margin:8px 0 0">${L('This box assumes PF, ESIC, PT and LWF apply. For an employee the deductions follow the statutory assignment.','यह बॉक्स मानकर चलता है कि PF, ESIC, PT और LWF लागू हैं। कर्मचारी के लिए कटौती उसके स्टेट्यूटरी असाइनमेंट से चलती है।')}</p></div>`;
  return top+comps+`<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:stretch">${deds}${rng}</div>`+tryit};
const row=(a,b,o={})=>`<tr style="${o.b?'font-weight:700':''}"><td>${a}</td><td style="text-align:right">${b}</td></tr>`;
function pgTable(r,ctc,g){const f=r.f, rn=rangeNote(g,ctc);
  return `<div style="margin-top:10px">${r.bad?`<p class="pill p-bad" style="white-space:normal">${esc(r.bad)}</p>`:''}${rn?`<p class="pill p-warn" style="white-space:normal">${esc(rn)}</p>`:''}
   <table class="tbl" style="max-width:460px"><tbody>${r.comps.map(c=>row(esc(c.name),inr(c.amt))).join('')}${row(L('Gross','ग्रॉस'),inr(r.gross),{b:1})}${f.pf?row('PF',' − '+inr(f.pf)):''}${f.esiEe?row('ESIC',' − '+inr(f.esiEe)):''}${f.pt?row('PT',' − '+inr(f.pt)):''}${f.lwf?row('LWF',' − '+inr(f.lwf)):''}${r.deds.map(d=>row(esc(d.name),' − '+inr(d.amt))).join('')}</tbody></table>
   <div style="background:var(--teal,#0b6b5c);color:#fff;border-radius:10px;padding:10px 14px;max-width:460px;display:flex;justify-content:space-between;font-weight:700;margin-top:6px"><span>${L('Net take-home (before TDS)','हाथ में (TDS से पहले)')}</span><span>${inr(r.hand)}</span></div>
   <div style="font-size:12px;color:var(--muted);margin-top:6px">${L('Company share','कंपनी का हिस्सा')}: ${inr(f.er)} · ${L('Total CTC','कुल CTC')}: ${inr(f.ctc)}${r.kpi.length?' · '+r.kpi.map(k=>esc(k.name)+' '+L('up to','अधिकतम')+' '+inr(k.amt)).join(', ')+' '+L('(on top, by KPI score)','(ऊपर से, KPI स्कोर से)'):''}</div></div>`}
window.pgTable=pgTable;

/* ---------- the dialogs ---------- */
function compModal(gid,cid){const g=grpById(gid), c=cid?g.comps.find(x=>x.id===cid):{id:uid(),name:'',kind:'earn',how:'pctg',val:'',of:'',pf:false}, isNew=!cid;
  const prior=g.comps.slice(0,isNew?g.comps.length:g.comps.findIndex(x=>x.id===cid)).filter(x=>x.kind!=='kpi'&&x.how!=='bal');
  openModal(`<h3>${isNew?L('New component','नया कंपोनेंट'):t('edit')} · ${esc(g.name)}</h3><label>${L('Name','नाम')} *</label><input class="inp" name="name" value="${esc(c.name)}" placeholder="Basic">
   <label>${L('Type','प्रकार')}</label><select class="inp" name="kind"><option value="earn" ${c.kind!=='kpi'?'selected':''}>${L('Earning (part of the Gross)','कमाई (ग्रॉस का हिस्सा)')}</option><option value="kpi" ${c.kind==='kpi'?'selected':''}>${L('Variable (paid by KPI score, on top of the CTC)','वेरिएबल (KPI स्कोर से, CTC के ऊपर)')}</option></select>
   <div id="pgHow"><label>${L('How it is worked out','कैसे बनता है')}</label><select class="inp" name="how">${Object.keys(HOW).map(k=>`<option value="${k}" ${c.how===k?'selected':''}>${L(...HOW[k])}</option>`).join('')}</select></div>
   <div id="pgVal" class="fgrid"><div><label id="pgValL">${L('Value','मान')}</label><input class="inp" type="number" min="0" step="any" name="val" value="${c.val}"></div><div id="pgOf"><label>${L('Of which component','किस कंपोनेंट का')}</label><select class="inp" name="of">${prior.map(x=>`<option value="${x.id}" ${c.of===x.id?'selected':''}>${esc(x.name)}</option>`).join('')||'<option value="">—</option>'}</select></div></div>
   <label style="display:flex;gap:8px;font-weight:400;margin-top:8px"><input type="checkbox" name="pf" ${c.pf?'checked':''}> ${L('Counts in PF (usually Basic)','PF में गिना जाए (आम तौर पर Basic)')}</label>
   <div id="me" style="color:var(--bad);font-size:12px;margin-top:8px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${t('save')}</button></div>`,
  (f,close,bg)=>{const v=Object.fromEntries(new FormData(f)), er=m=>bg.querySelector('#me').textContent=m, name=(v.name||'').trim();
   if(!name)return er(t('e_req'));if(g.comps.some(x=>x.id!==c.id&&x.name.toLowerCase()===name.toLowerCase()))return er(t('e_dup'));
   const kpi=v.kind==='kpi', how=kpi?'fixed':v.how;
   if(how==='bal'&&g.comps.some(x=>x.id!==c.id&&x.how==='bal'&&x.kind!=='kpi'))return er(L('A group can have only one Balance component','ग्रुप में एक ही Balance कंपोनेंट हो सकता है'));
   if(how!=='bal'&&!(+v.val>0))return er(L('Enter a value above zero','शून्य से ज़्यादा मान भरें'));
   if(how==='pctc'&&!v.of)return er(L('Choose the component it is a percentage of','चुनें कि किस कंपोनेंट का प्रतिशत'));
   if((how==='pctg'||how==='pctc')&&+v.val>100)return er(L('A percentage cannot be above 100','प्रतिशत 100 से ज़्यादा नहीं हो सकता'));
   const rec={id:c.id,name,kind:kpi?'kpi':'earn',how,val:how==='bal'?0:+v.val,of:how==='pctc'?v.of:'',pf:kpi?false:!!v.pf};
   if(isNew)g.comps.push(rec);else Object.assign(c,rec);
   audit('Pay group',isNew?'Component added':'Component changed',g.name,name);close();toast(t('saved'));render()});
  const bg=document.querySelector('.modal-bg'), sync=()=>{const k=bg.querySelector('[name=kind]').value, h=bg.querySelector('[name=how]').value;bg.querySelector('#pgHow').style.display=k==='kpi'?'none':'';
    bg.querySelector('#pgVal').style.display=(k!=='kpi'&&h==='bal')?'none':'';bg.querySelector('#pgOf').style.display=(k!=='kpi'&&h==='pctc')?'':'none';
    bg.querySelector('#pgValL').textContent=k==='kpi'?L('Highest amount (₹ a month)','अधिकतम राशि (₹ महीना)'):h==='fixed'?L('Amount (₹)','राशि (₹)'):L('Percentage','प्रतिशत');bg.querySelector('[name=pf]').closest('label').style.display=k==='kpi'?'none':''};
  bg.querySelector('[name=kind]').onchange=sync;bg.querySelector('[name=how]').onchange=sync;sync()}
function dedModal(gid,did){const g=grpById(gid), d=did?g.deds.find(x=>x.id===did):{id:uid(),name:'',how:'fixed',val:'',of:''}, isNew=!did;
  openModal(`<h3>${isNew?L('New deduction','नई कटौती'):t('edit')} · ${esc(g.name)}</h3><p style="font-size:13px;color:var(--muted)">${L('Your own deduction, taken every month and written on the payslip (for example uniform). PF, ESIC, PT, TDS and LWF are not made here.','आपकी अपनी कटौती, हर महीने कटती है और पे-स्लिप पर लिखी जाती है (जैसे यूनिफ़ॉर्म)। PF, ESIC, PT, TDS और LWF यहाँ नहीं बनते।')}</p>
   <label>${L('Name','नाम')} *</label><input class="inp" name="name" value="${esc(d.name)}"><div class="fgrid"><div><label>${L('How','कैसे')}</label><select class="inp" name="how"><option value="fixed" ${d.how==='fixed'?'selected':''}>${L('Fixed amount','तय राशि')}</option><option value="pctg" ${d.how==='pctg'?'selected':''}>${L('% of Gross','ग्रॉस का %')}</option><option value="pctc" ${d.how==='pctc'?'selected':''}>${L('% of a component','कंपोनेंट का %')}</option></select></div><div><label>${L('Value','मान')} *</label><input class="inp" type="number" min="0" step="any" name="val" value="${d.val}"></div></div>
   <div id="dOf"><label>${L('Of which component','किस कंपोनेंट का')}</label><select class="inp" name="of">${g.comps.filter(x=>x.kind!=='kpi').map(x=>`<option value="${x.id}" ${d.of===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div>
   <div id="me" style="color:var(--bad);font-size:12px;margin-top:8px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${t('save')}</button></div>`,
  (f,close,bg)=>{const v=Object.fromEntries(new FormData(f)), er=m=>bg.querySelector('#me').textContent=m, name=(v.name||'').trim();
   if(!name)return er(t('e_req'));if(!(+v.val>0))return er(L('Enter a value above zero','शून्य से ज़्यादा मान भरें'));if(v.how!=='fixed'&&+v.val>100)return er(L('A percentage cannot be above 100','प्रतिशत 100 से ज़्यादा नहीं हो सकता'));
   const rec={id:d.id,name,how:v.how,val:+v.val,of:v.how==='pctc'?v.of:''};g.deds=g.deds||[];if(isNew)g.deds.push(rec);else Object.assign(d,rec);audit('Pay group',isNew?'Deduction added':'Deduction changed',g.name,name);close();toast(t('saved'));render()});
  const bg=document.querySelector('.modal-bg'), sync=()=>{bg.querySelector('#dOf').style.display=bg.querySelector('[name=how]').value==='pctc'?'':'none'};bg.querySelector('[name=how]').onchange=sync;sync()}
function nameModal(id){const g=id?grpById(id):null;
  openModal(`<h3>${g?L('Rename the group','ग्रुप का नाम बदलें'):L('New pay group','नया पे ग्रुप')}</h3><label>${L('Name','नाम')} *</label><input class="inp" name="name" value="${esc(g?g.name:'')}" placeholder="Store Staff"><div id="me" style="color:var(--bad);font-size:12px;margin-top:8px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${t('save')}</button></div>`,
  (f,close,bg)=>{const n=(new FormData(f).get('name')||'').trim(), er=m=>bg.querySelector('#me').textContent=m;if(!n)return er(t('e_req'));if(PG.some(x=>x.id!==id&&x.name.toLowerCase()===n.toLowerCase()))return er(t('e_dup'));
   if(g){audit('Pay group','Renamed',g.name,n);g.name=n}else{const ng={id:Math.max(0,...PG.map(x=>+x.id||0))+1,name:n,active:true,min:0,max:0,comps:[
     {id:uid(),name:'Basic',kind:'earn',how:'pctg',val:(salDef().tpl||{}).basic||50,of:'',pf:true},{id:uid(),name:'HRA',kind:'earn',how:'pctc',val:(salDef().tpl||{}).hra||40,of:'',pf:false},{id:uid(),name:'Special Allowance',kind:'earn',how:'bal',val:0,of:'',pf:false}],deds:[]};
     ng.comps[1].of=ng.comps[0].id;PG.push(ng);state.pgsel=ng.id;audit('Pay group','Created',n,'')}
   close();toast(t('saved'));render()})}

/* ---------- giving a pay group salary to an employee (the old CTC dialog, now with the group) ---------- */
function lastRec(id){const A=ECTC[id];return A&&A.v&&A.v.length?A.v[A.v.length-1]:null}
function pgAssignModal(id,_orig){const e=empById(id);if(!e||!can('payroll','E'))return;
  if(ctcPend(id))return toast(L('A CTC salary of this employee is waiting for approval','इस कर्मचारी की CTC सैलरी मंज़ूरी के इंतज़ार में है'));
  const sa=statAt(e,curMk());if(!sa)return _orig(id);/* the old dialog explains the statutory assignment step */
  const gs=active().filter(g=>g.comps.filter(c=>c.how==='bal').length===1&&g.comps.some(c=>c.pf&&c.kind!=='kpi'));
  if(!gs.length)return _orig(id);
  const months=[];{let d=new Date(+curMk().slice(0,4),+curMk().slice(5)-1,1);for(let i=0;i<4;i++){const m=d.getFullYear()+'-'+pad(d.getMonth()+1);if(!PAYRUN[m]||PAYRUN[m]==='draft')months.push(m);d.setMonth(d.getMonth()+1)}}
  const old=lastRec(id), plan=e.sal&&e.sal.type==='ctc'?e.sal:null, yn=v=>v?L('Yes','हाँ'):L('No','नहीं');
  openModal(`<h3>${L('Salary by CTC','CTC से सैलरी')} · ${esc(e.name)} <small style="color:var(--muted)">${esc(e.code)}</small></h3>
   <div class="card" style="margin-bottom:10px;font-size:13px">${L('Statutory assignment','स्टेट्यूटरी असाइनमेंट')}: PF ${yn(sa.pf)} · ESIC ${yn(sa.esic)} · PT ${yn(sa.pt)} · LWF ${yn(sa.lwf)}</div>
   <div class="fgrid"><div><label>${L('Pay group','पे ग्रुप')} *</label><select class="inp" name="grp">${gs.map(g=>`<option value="${g.id}" ${(old&&old.grp===g.id)||(!old&&plan&&plan.grp===g.id)?'selected':''}>${esc(g.name)}</option>`).join('')}</select></div><div><label>${L('Monthly CTC (₹)','मासिक CTC (₹)')} *</label><input class="inp" type="number" min="1" name="ctc" value="${old?old.ctc:(plan?plan.ctc:'')}"></div></div>${plan&&!old?`<p class="pill p-teal" style="white-space:normal">${plan.from==='offer'?L('From the offer letter','ऑफ़र लेटर से'):L('From the bulk upload','बल्क अपलोड से')}</p>`:''}
   <div id="pgOut" style="margin-top:8px"></div><p style="font-size:12px;color:var(--muted);margin:6px 0 0">${L('Inside the usual CTC range of the group the salary is given at once. A CTC outside the range (or a group with no range) goes for approval.','ग्रुप के सामान्य CTC दायरे के अंदर सैलरी तुरंत दी जाती है। दायरे से बाहर का CTC (या बिना दायरे वाला ग्रुप) मंज़ूरी के लिए जाता है।')}</p>
   <div class="fgrid" style="margin-top:8px"><div><label>${L('Effective from payroll month','किस पेरोल महीने से')}</label><select class="inp" name="from">${months.map(m=>`<option value="${m}">${mkP(m)}</option>`).join('')}</select></div><div><label>${L('Reason','कारण')} *</label><input class="inp" name="reason"></div></div>
   <div id="me" role="alert" style="color:var(--bad);font-size:12px;margin-top:8px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${L('Give salary','सैलरी दें')}</button></div>`,
  (f,close,bg)=>{const er=m=>bg.querySelector('#me').textContent=m, g=grpById(+f.grp.value), ctc=num(f.ctc.value), from=f.from.value, why=f.reason.value.trim();
   if(!g||!(ctc>0))return er(L('Choose the group and enter the monthly CTC','ग्रुप चुनें और मासिक CTC भरें'));if(!why)return er(L('Reason is required','कारण ज़रूरी है'));if(!from)return er(L('No payroll month is open','कोई पेरोल महीना खुला नहीं'));
   if(PAYRUN[from]&&PAYRUN[from]!=='draft')return er(L('Payroll of that month is already run','उस महीने का पेरोल चल चुका है'));
   const r=pgSolve(g,ctc,from,e);if(r.bad)return er(r.bad);
   const mw=typeof minwFor==='function'?minwFor(e,from):null;
   const rec={from,ctc,basic:r.pf,hra:0,special:r.gross-r.pf,grp:g.id,gname:g.name,comps:r.comps,var:r.kpi,deds:r.deds,reason:why,by:USERS[state.role].name};
   const rn=rangeNote(g,ctc), within=(+g.min||+g.max)&&!rn;
   if(within){/* inside the usual range of the group: no approval, the salary counts from the chosen month */const A=ECTC[id]=ECTC[id]||{v:[]};A.pend=null;A.v=A.v.filter(x=>x.from!==from);A.v.push({...rec,at:TODAY_S});A.v.sort((a,b)=>a.from<b.from?-1:1);delete e.sal;audit('Salary by CTC','Given (inside the usual range)',e.name,inr(ctc)+' ('+g.name+') from '+from);close();toast(L('Salary given','सैलरी दी गई'));render();return}
   const i=wfStart({wf:'WF-008',type:'Salary revision',subject:id,title:L('Salary by CTC','CTC से सैलरी')+': '+e.name+' '+inr(ctc)+' ('+g.name+') '+L('a month from','महीना, लागू')+' '+mkP(from)+(rn?' · '+L('outside the usual range','सामान्य दायरे से बाहर'):''),payload:{emp:id,rec},action:'ctc',by:me(),opener:{page:'payroll',tab:'struct'}});
   if(!i)return er(L('The approval workflow WF-008 is not active','अप्रूवल वर्कफ़्लो WF-008 चालू नहीं'));
   if(i.status==='Running'){ECTC[id]=ECTC[id]||{v:[]};ECTC[id].pend={inst:i.id,rec}}delete e.sal;audit('Salary by CTC','Requested',e.name,inr(ctc)+' ('+g.name+') from '+from);close();toast(L('Sent for approval','अप्रूवल के लिए भेजा'));render()});
  const bg=document.querySelector('.modal-bg'), F=bg.querySelector('form'), show=()=>{const g=grpById(+F.grp.value), ctc=num(F.ctc.value), box=bg.querySelector('#pgOut');
    if(!g||!(ctc>0)){box.innerHTML='';return}const r=pgSolve(g,ctc,F.from.value||curMk(),e);box.innerHTML=pgTable(r,ctc,g)};
  F.grp.onchange=F.ctc.oninput=F.from.onchange=show;show()}
try{const _cm=ctcModal;ctcModal=function(id){return (typeof active==='function'&&PG.length&&typeof salDef==='function'&&salDef().mode!=='level')?pgAssignModal(id,_cm):_cm(id)}}catch(e){}
window.pgAssignModal=pgAssignModal;

/* ---------- Salary method tab: the labels follow the new design ---------- */
try{const _smt=salMethodTab;salMethodTab=function(){let h=_smt();
  h=h.replace(L('CTC for each employee','हर कर्मचारी का CTC'),L('CTC with Pay Group','CTC और पे ग्रुप')).replace(L('Both','दोनों'),L('Choose when assigning','सैलरी देते समय चुनें'));
  return h.replace('</div></div>','</div></div>')}}catch(e){}

/* ---------- wiring ---------- */
try{
  NEWT.paygrp=['Pay Groups','पे ग्रुप'];NEWT.salmethod=['Salary method','सैलरी का तरीका'];
  const rl=SGR.find(g=>g.id==='rules');if(rl)rl.tabs=rl.tabs.filter(x=>x!=='salmethod');
  if(!SGR.some(g=>g.id==='pay')){const i=SGR.findIndex(g=>g.id==='xset'), at=i<0?SGR.length:i+1;SGR.splice(at,0,{id:'pay',en:'Payroll Setup',hi:'पेरोल सेटअप',tabs:['salmethod','paygrp']})}
  NEWT.sstrset=['Salary structure (grid)','सैलरी स्ट्रक्चर (ग्रिड)'];NEWT.statset=['Statutory rules','स्टेट्यूटरी नियम'];NEWT.minwset=['Wage rules','वेतन नियम'];
  const pg=SGR.find(g=>g.id==='pay');if(pg)['sstrset','statset','minwset'].forEach(k=>{if(!pg.tabs.includes(k))pg.tabs.push(k)});
  /* the settings of payroll are no longer tabs of the Payroll page */
  for(let i=PAYT2.length-1;i>=0;i--)if(['stat','sstr','minw'].includes(PAYT2[i][0]))PAYT2.splice(i,1);
  NAVSUB.payroll=NAVSUB.payroll.map(g=>(g[2]||[]).includes('stat')?[L('Assignment','असाइनमेंट').length?'Assignment and salary':'','असाइनमेंट और सैलरी',g[2].filter(x=>!['stat','minw','sstr'].includes(x))]:g);
  const PMAP={stat:'statset',sstr:'sstrset',minw:'minwset'};
  const _pp=payrollPage;payrollPage=function(){const k=PMAP[state.paytab];if(k){state.paytab='month';state.page='settings';state.stab=k;return settingsPage()}return _pp.apply(this,arguments)};
  const _rr=render;render=function(){const r=_rr.apply(this,arguments);try{const m=$('#main');if(m&&state.page==='payroll'&&canManage()&&!m.querySelector('#payMoved')&&can('settings','V')&&['month','run','struct','stasg'].includes(state.paytab||'month')){
      m.insertAdjacentHTML('afterbegin',`<div id="payMoved" style="background:var(--teal-l,#eaf5f2);border-radius:10px;padding:8px 14px;font-size:13px;margin-bottom:10px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span>${L('Salary method, Pay Groups, Salary structure (grid), Statutory rules and Wage rules are in Core Setting › Payroll Setup.','सैलरी का तरीका, पे ग्रुप, सैलरी स्ट्रक्चर (ग्रिड), स्टेट्यूटरी नियम और वेतन नियम Core Setting › Payroll Setup में हैं।')}</span><a href="#" id="payMovedGo" style="text-decoration:underline">${L('Open Payroll Setup','Payroll Setup खोलें')}</a></div>`);
      const a=m.querySelector('#payMovedGo');if(a)a.onclick=e=>{e.preventDefault();state.page='settings';state.sgrp='pay';state.stab='salmethod';render()}}}catch(e){}return r};
  const _stp=settingsTabOn;settingsTabOn=function(k){return (k==='paygrp'?modOn('payroll')&&(state.role==='admin'||state.role==='hr'):['sstrset','statset','minwset'].includes(k)?modOn('payroll')&&canManage():true)&&_stp(k)};
  const _bx=bindExtra;bindExtra=function(){_bx();const m=$('#main');if(!m)return;const on=(q,fn)=>m.querySelectorAll(q).forEach(fn), g=()=>grpById(+state.pgsel);
    on('#pgSel',s=>s.onchange=()=>{state.pgsel=+s.value;render()});
    on('[data-pgnew]',b=>b.onclick=()=>nameModal(null));on('[data-pgren]',b=>b.onclick=()=>nameModal(+b.dataset.pgren));
    on('[data-pgact]',b=>b.onclick=()=>{const x=grpById(+b.dataset.pgact);if(!x)return;if(x.active!==false&&PG.filter(y=>y.active!==false).length<2&&DATA.emps.some(e=>{const A=ECTC[e.id];const l=A&&A.v&&A.v.length?A.v[A.v.length-1]:null;return l&&l.grp===x.id}))return toast(L('Employees use this group. Keep it active.','कर्मचारी इस ग्रुप पर हैं। इसे चालू रखें।'));x.active=x.active===false;audit('Pay group',x.active?'Activated':'Inactivated',x.name,'');toast(t('saved'));render()});
    on('[data-pgcomp]',b=>b.onclick=()=>{if(g())compModal(g().id,b.dataset.pgcomp||null)});
    on('[data-pgcdel]',b=>b.onclick=()=>{const x=g();if(!x)return;const c=x.comps.find(z=>z.id===b.dataset.pgcdel);if(!c)return;if(x.comps.some(z=>z.of===c.id)||(x.deds||[]).some(z=>z.of===c.id))return toast(L('Another component or deduction uses this one. Change that first.','कोई और कंपोनेंट या कटौती इसे इस्तेमाल करती है। पहले उसे बदलें।'));x.comps=x.comps.filter(z=>z!==c);audit('Pay group','Component removed',x.name,c.name);toast(t('saved'));render()});
    on('[data-pgup]',b=>b.onclick=()=>{const x=g(), i=+b.dataset.pgup;if(!x||!i)return;[x.comps[i-1],x.comps[i]]=[x.comps[i],x.comps[i-1]];render()});
    on('[data-pgdown]',b=>b.onclick=()=>{const x=g(), i=+b.dataset.pgdown;if(!x||i>=x.comps.length-1)return;[x.comps[i+1],x.comps[i]]=[x.comps[i],x.comps[i+1]];render()});
    on('[data-pgded]',b=>b.onclick=()=>{if(g())dedModal(g().id,b.dataset.pgded||null)});
    on('[data-pgddel]',b=>b.onclick=()=>{const x=g();if(!x)return;x.deds=(x.deds||[]).filter(d=>d.id!==b.dataset.pgddel);toast(t('saved'));render()});
    on('[data-pgrng]',b=>b.onclick=()=>{const x=g();if(!x)return;const mn=num(m.querySelector('#pgMin').value), mx=num(m.querySelector('#pgMax').value);if(mn&&mx&&mn>mx)return toast(L('The lowest is more than the highest','सबसे कम, सबसे ज़्यादा से बड़ा है'));x.min=mn;x.max=mx;audit('Pay group','Range',x.name,mn+' - '+mx);toast(t('saved'));render()});
    on('[data-pgcalc]',b=>b.onclick=()=>{state.pgctc=num(m.querySelector('#pgCtc').value);state.pgst=m.querySelector('#pgSt').value;render()})};
}catch(e){console.warn('pay group wiring',e)}
window.pgNameModal=nameModal;
})();
