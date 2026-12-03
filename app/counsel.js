/* ================= Counselling assigned by hand =================
   Counselling cases are made from the rules (late, unauthorised leave, sales bottom group, final score) and go to the
   reporting manager. HR or the Performance coordinator can now also make one case by hand: an employee, a reason in words,
   a counsellor and a due date. A hand made case is kept as it is when the rules are checked again.
   Only one open case per employee per month. */
(function(){
Object.assign(T.en,{ct_manual:'Manual case',ct_new:'+ New counselling',ct_new_t:'New counselling case',ct_note:'Reason in words',ct_by:'Counsellor',ct_by_h:'The reporting manager is used when the employee has one',ct_dupe:'This person already has a counselling case for this month',ct_need:'Choose the employee, write the reason and the counsellor'});
Object.assign(T.hi,{ct_manual:'हाथ से बनाया केस',ct_new:'+ नई काउंसलिंग',ct_new_t:'नई काउंसलिंग केस',ct_note:'कारण शब्दों में',ct_by:'काउंसलर',ct_by_h:'कर्मचारी का रिपोर्टिंग मैनेजर हो तो वही काउंसलर होगा',ct_dupe:'इस व्यक्ति का इस महीने का काउंसलिंग केस पहले से है',ct_need:'कर्मचारी चुनें, कारण लिखें और काउंसलर चुनें'});

/* a hand made case stays as it is when the rules are checked again */
const _ctS=ctSync;
ctSync=function(){const keep={};Object.values(CT).forEach(c=>{if(c.manual&&c.p===CUR_P)keep[ctKey(c)]={reasons:c.reasons,status:c.status}});
  const r=_ctS.apply(this,arguments);
  Object.values(CT).forEach(c=>{const k=keep[ctKey(c)];if(k&&c.manual){c.reasons=k.reasons;if(c.status!=='Completed')c.status=k.status==='Not Required'?'Open':k.status}});
  return r};

function ctNewModal(){
  if(!can('pms','E'))return toast(L('You do not have access','अधिकार नहीं है'));
  const es=DATA.emps.filter(e=>e.active&&e.status==='Working'), ps=DATA.emps.filter(e=>e.active&&e.status==='Working');
  openModal(`<h3>${t('ct_new_t')}</h3>
   <label>${t('employees')} *</label><select class="inp" name="emp">${es.map(e=>`<option value="${e.id}">${esc(e.name)} (${esc(e.code||'')})</option>`).join('')}</select>
   <label>${t('ct_note')} *</label><textarea class="inp" name="note" rows="3" placeholder="${L('For example: repeated mistakes in the billing','उदाहरण: बिलिंग में बार-बार गलती')}"></textarea>
   <div class="fgrid"><div><label>${t('ct_by')} *</label><select class="inp" name="by"><option value="">—</option>${ps.map(e=>`<option value="${e.id}">${esc(e.name)}</option>`).join('')}</select><small style="color:var(--muted)">${t('ct_by_h')}</small></div>
   <div><label>${t('ct_due')} *</label><input class="inp" type="date" name="due" value="${addD(TODAY_S,7)}" min="${TODAY_S}"></div></div>
   <div id="me" style="color:var(--bad);font-size:12px;margin-top:8px"></div>
   <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${t('save')}</button></div>`,
  (f,close,bg)=>{const er=m=>bg.querySelector('#me').textContent=m, v=Object.fromEntries(new FormData(f));
    const emp=+v.emp, by=+v.by, note=String(v.note||'').trim();
    if(!emp||!by||!note||!v.due)return er(t('ct_need'));
    if(v.due<TODAY_S)return er(L('Due date cannot be in the past','देय तारीख़ बीती नहीं हो सकती'));
    const key=emp+'|'+CUR_P, old=CT[key];
    if(old&&old.status!=='Not Required')return er(t('ct_dupe'));
    CT[key]={emp,p:CUR_P,reasons:['manual'],status:'Open',created:TODAY_S,due:v.due,done:null,asg:0,by,manual:true,note};
    audit('Counselling','Manual case',empById(emp).name,`${note} · ${empById(by).name} · ${v.due}`);
    close();toast(t('saved'));render()});
}
window.ctNewModal=ctNewModal;

/* the button on the Counselling tab, next to Rules */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ctnew]');if(b){e.preventDefault();ctNewModal()}});
{const _rCN=render;render=function(){const r=_rCN.apply(this,arguments);try{
  if(state.page==='pms'&&state.pmtab==='counsel'&&can('pms','E')){const m=$('#main');const tools=m&&m.querySelector('.tools');
    if(tools&&!tools.querySelector('[data-ctnew]'))tools.insertAdjacentHTML('beforeend',`<button class="btn btn-p" data-ctnew style="margin-left:8px">${t('ct_new')}</button>`)}}catch(e){}return r}}

/* the counselling history of one employee, for the Cockpit 360 view (all months, latest first) */
function ckCns(e){
  const rows=Object.values(CT).filter(c=>c.emp===e.id&&c.status!=='Not Required').sort((a,b)=>a.p<b.p?1:-1);
  if(!rows.length)return `<div class="card"><p style="color:var(--muted)">${L('No counselling case so far.','अब तक कोई काउंसलिंग केस नहीं।')}</p></div>`;
  const done=rows.filter(c=>c.status==='Completed').length;
  return `<div class="card tw"><div style="padding:14px 18px 0"><h3 style="margin:0">${L('Counselling history','काउंसलिंग का इतिहास')}</h3><small style="color:var(--muted)">${L('Cases','केस')}: ${rows.length} · ${L('completed','पूरे')}: ${done} · ${L('open','खुले')}: ${rows.length-done}</small></div>
  <table class="tbl"><thead><tr><th>${L('Month','महीना')}</th><th>${t('ct_reason')}</th><th>${t('ct_mgr')}</th><th>${t('ct_due')}</th><th>${t('status')}</th><th>${L('Notes','नोट')}</th></tr></thead><tbody>
  ${rows.map(c=>`<tr><td>${esc(c.p)}</td><td>${c.manual?`<span class="pill p-teal">${t('ct_manual')}</span> ${esc(c.note||'')}`:c.reasons.map(r=>`<span class="pill p-warn" style="margin-right:4px">${t('ct_'+r)}</span>`).join('')}</td>
   <td>${nmE(ctMgr(c))}</td><td>${fmtY(c.due)}</td><td><span class="pill ${c.status==='Completed'?'p-ok':c.due<TODAY_S?'p-bad':'p-warn'}">${t(c.status==='Completed'?'ct_done':c.due<TODAY_S?'ct_overdue':'ct_open')}</span></td>
   <td style="font-size:12px">${c.done?`${fmtY(c.done.date)} · ${esc(c.done.disc||'')}`:'—'}</td></tr>`).join('')}</tbody></table></div>`}
window.ckCns=ckCns;

})();
