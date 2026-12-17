/* Inbox → Inbox insight (Admin / HR with access only):
   "Pending with" = what waits with one person; "Request of" = what one employee has asked for and where it is now.
   From here the approvals can also be decided on behalf of the holder (a reason is kept in the trail). */
(function(){try{
Object.assign(state,{insMode:'with',insQ:'',insEmp:0,insAll:false});
const days=d=>d?Math.max(0,Math.round((dt(TODAY_S)-dt(String(d).slice(0,10)))/864e5)):0;
const agePill=n=>`<span class="pill ${n>=4?'p-bad':n>=2?'p-warn':'p-ok'}">${n} ${n===1?L('day','दिन'):L('days','दिन')}</span>`;
const holders=a=>(a&&a.length?a.map(h=>nmE(h)).join(', '):'—');
const find=q=>{q=String(q||'').trim().toLowerCase();if(!q)return 0;const es=DATA.emps.filter(e=>e.active||true);
  const ex=es.find(e=>String(e.code).toLowerCase()===q||String(e.id)===q);if(ex)return ex.id;
  const c=es.filter(e=>(e.name||'').toLowerCase().includes(q)||String(e.code||'').toLowerCase().includes(q));return c.length?c[0].id:0};
function rows(mode,p,all){
  const R=[], inst=tk=>tk.inst?WFI.find(x=>x.id===tk.inst):null;
  TASKS.forEach(tk=>{if(!tk||['notice','info'].includes(tk.kind)||tk.status!=='Pending'||String(tk.key||'').startsWith('ibr'))return;
    const i=inst(tk), mine=(tk.to||[]).includes(p), of=tk.subject===p||(i&&i.by===p);
    if(mode==='with'?!mine:!of)return;
    R.push({title:tk.title,subject:tk.subject,type:i?i.type:L(...(KINDL[tk.kind]||[tk.kind,tk.kind])),who:tk.to||[],step:i?`${tk.step+1} / ${i.steps.length}`:'—',at:tk.at,tk,inst:i})});
  LEAVES.filter(l=>l.st==='pending').forEach(l=>{const e=empById(l.emp), h=e&&e.mgr?+e.mgr:hrId();if(mode==='with'?h!==p:l.emp!==p)return;
    R.push({title:`${t(LT[l.type].k)} · ${l.days}d · ${fmtS(l.from)}${l.to!==l.from?' – '+fmtS(l.to):''}`,subject:l.emp,type:L('Leave','छुट्टी'),who:[h],step:'1 / 1',at:l.at||l.created||l.from,leave:l})});
  AR.filter(a=>!a.inst&&['Pending RM','Pending HR','Approved - awaiting correction'].includes(a.status)).forEach(a=>{const e=empById(a.emp), h=a.status==='Pending RM'&&e.mgr?+e.mgr:hrId();if(mode==='with'?h!==p:a.emp!==p)return;
    R.push({title:`${a.no} · ${arFmt(a)}`,subject:a.emp,type:L('Attendance request','हाज़िरी माँग'),who:[h],step:'—',at:a.created,ar:a})});
  if(mode==='of'&&all)WFI.filter(w=>w.status!=='Running'&&(w.subject===p||w.by===p)).forEach(w=>R.push({title:w.title,subject:w.subject,type:w.type,who:[],step:`${w.steps.length} / ${w.steps.length}`,at:w.at,inst:w,done:w.status}));
  return R.sort((a,b)=>((a.done?1:0)-(b.done?1:0))||(String(a.at)<String(b.at)?-1:1))}
function actions(r){let h='';
  if(r.tk&&r.inst&&r.inst.status==='Running'&&r.tk.subject!==me())h+=`<button class="btn btn-p btn-s" data-insap="1:${r.tk.id}">${L('Approve','मंज़ूर')}</button><button class="btn btn-o btn-s btn-d" data-insap="0:${r.tk.id}">${L('Reject','अस्वीकार')}</button>`;
  if(r.leave&&canAct(r.leave.emp))h+=`<button class="btn btn-p btn-s" data-inslv="${r.leave.id}">${L('Review','देखें')}</button>`;
  if(r.ar)h+=`<button class="btn btn-o btn-s" data-insar="${r.ar.id}">${L('Open','खोलें')}</button>`;
  if(r.inst)h+=`<button class="btn btn-o btn-s" data-ibinst="${r.inst.id}">${L('Trail','क्रम')}</button>`;return h}
window.ibInsight=function(){
  if(!canManage())return '';
  const mode=state.insMode, p=state.insEmp, e=p?empById(p):null, R=p?rows(mode,p,state.insAll):[];
  const dl=`<datalist id="insEmps">${DATA.emps.filter(x=>x.active).map(x=>`<option value="${esc(x.code+' · '+x.name)}"></option>`).join('')}</datalist>`;
  const head=`<div class="card" style="margin-bottom:12px"><div class="seg" style="display:inline-flex;gap:0">${[['with',L('Pending with','किसके पास पेंडिंग')],['of',L('Request of','किसकी रिक्वेस्ट')]].map(([k,l])=>`<button class="btn ${mode===k?'btn-p':'btn-o'} btn-s" data-insmode="${k}">${l}</button>`).join('')}</div>
   <div class="tools" style="margin-top:10px"><input class="inp" id="insQ" list="insEmps" autocomplete="off" placeholder="${L('Employee name or code','कर्मचारी का नाम या कोड')}" value="${esc(state.insQ)}" style="max-width:280px"><button class="btn btn-p btn-s" data-inssearch>${L('Search','खोजें')}</button>
   ${mode==='of'?`<label style="margin:0 0 0 10px;font-weight:400;display:flex;gap:6px;align-items:center"><input type="checkbox" data-insall ${state.insAll?'checked':''}> ${L('Show finished too','पूरे हुए भी दिखाएँ')}</label>`:''}</div>${dl}
   <p class="rule" style="font-size:12px;margin:8px 0 0">${mode==='with'?L('Enter a person to see everything that is waiting with them.','किसी व्यक्ति को डालें, उनके पास जो कुछ रुका है वह दिखेगा।'):L('Enter an employee to see everything they asked for and where it is now.','किसी कर्मचारी को डालें, उनकी हर माँग और वह अभी कहाँ है दिखेगा।')}</p></div>`;
  if(!p)return head+`<div class="card empty"><p>${state.insQ?L('No employee found for this name or code.','इस नाम या कोड का कर्मचारी नहीं मिला।'):L('Search an employee to begin.','शुरू करने के लिए कर्मचारी खोजें।')}</p></div>`;
  const oldest=R.filter(r=>!r.done).reduce((m,r)=>Math.max(m,days(r.at)),0), by={};R.filter(r=>!r.done).forEach(r=>by[r.type]=(by[r.type]||0)+1);
  const chips=`<div style="margin:0 0 8px"><span class="pill p-teal"><b>${R.filter(r=>!r.done).length}</b> ${mode==='with'?L('pending with','पेंडिंग है')+' ':L('pending requests of','की पेंडिंग माँग')+' '}${esc(e.name)}</span> ${oldest?`<span class="pill p-warn">${L('Oldest','सबसे पुरानी')}: ${oldest} ${L('days','दिन')}</span> `:''}${Object.entries(by).map(([k,v])=>`<span class="pill p-teal">${esc(k)} ${v}</span>`).join(' ')}</div>`;
  return head+chips+`<div class="card tw"><table class="tbl"><thead><tr><th>${L('Request','माँग')}</th><th>${mode==='with'?L('Request of','किसकी'):L('Now with','अभी किसके पास')}</th><th>${L('Type','प्रकार')}</th><th>${L('Step','स्टेप')}</th><th>${L('Since','कब से')}</th><th>${L('Age','उम्र')}</th><th></th></tr></thead><tbody>${
   R.map(r=>`<tr><td><b>${esc(r.title)}</b></td><td>${mode==='with'?(r.subject?nmE(r.subject):'—'):(r.done?`<span class="pill ${r.done==='Approved'?'p-ok':'p-bad'}">${esc(r.done)}</span>`:holders(r.who))}</td><td>${esc(r.type)}</td><td>${r.step}</td><td>${fmtS(r.at)}</td><td>${r.done?'—':agePill(days(r.at))}</td><td style="text-align:right;white-space:nowrap">${r.done?(r.inst?`<button class="btn btn-o btn-s" data-ibinst="${r.inst.id}">${L('Trail','क्रम')}</button>`:''):actions(r)}</td></tr>`).join('')||`<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:20px">${L('Nothing pending.','कुछ पेंडिंग नहीं।')}</td></tr>`}</tbody></table></div>`};
/* decide a workflow step for the holder: a reason is required and goes into the trail */
function onBehalf(tkId,ok){const tk=TASKS.find(x=>x.id===tkId), i=tk&&WFI.find(x=>x.id===tk.inst);if(!tk||!i||tk.status!=='Pending'||i.status!=='Running')return toast(L('This is no longer pending','यह अब पेंडिंग नहीं है'));
  const mine=(tk.to||[]).includes(me()), who=(tk.to||[]).map(nm_).join(', ');
  const bg=openModal(`<h3>${ok?L('Approve','मंज़ूर करें'):L('Reject','अस्वीकार करें')} · ${i.no}</h3><p style="font-size:13px">${esc(tk.title)}</p>${mine?'':`<p class="pill p-warn" style="white-space:normal">${L('This is waiting with','यह इनके पास है')} ${esc(who)}. ${L('You decide in their place; your name and the reason are kept in the trail.','आप इनकी जगह फ़ैसला कर रहे हैं; आपका नाम और कारण क्रम में रहेगा।')}</p>`}
   <label>${mine?L('Comment','टिप्पणी'):L('Reason (required)','कारण (ज़रूरी)')}</label><textarea class="inp" id="obr" rows="2"></textarea><div id="me" style="color:var(--bad);font-size:12px;margin-top:6px"></div>
   <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button type="button" class="btn ${ok?'btn-p':'btn-d btn-o'}" id="obgo">${ok?L('Approve','मंज़ूर करें'):L('Reject','अस्वीकार करें')}</button></div>`,(f,c)=>c());
  bg.querySelector('#obgo').onclick=()=>{const r=bg.querySelector('#obr').value.trim();if(!r&&(!mine||!ok))return bg.querySelector('#me').textContent=t('cr_remark_req');
    const note=mine?r:`${L('On behalf of','की तरफ़ से')} ${who}${r?': '+r:''}`;
    if(!wfDecide(tkId,ok,note,me()))return toast(L('This is no longer pending','यह अब पेंडिंग नहीं है'));
    if(!mine)audit('Workflow','Decided on behalf',i.no,`${ok?'approved':'rejected'} for ${who}${r?' · '+r:''}`);bg.remove();toast(t('saved'));render()}}
document.addEventListener('click',e=>{const t_=e.target.closest&&e.target.closest('#main [data-insmode],#main [data-inssearch],#main [data-insap],#main [data-inslv],#main [data-insar]');if(!t_)return;
  if(t_.dataset.insmode){state.insMode=t_.dataset.insmode;render();return}
  if(t_.dataset.inssearch!==undefined){const q=(document.getElementById('insQ')||{}).value||'';state.insQ=q;const code=q.split('·')[0].trim();state.insEmp=find(code)||find(q);render();return}
  if(t_.dataset.insap){const [ok,id]=t_.dataset.insap.split(':');onBehalf(+id,ok==='1');return}
  if(t_.dataset.inslv){leaveDecideModal(+t_.dataset.inslv);return}
  if(t_.dataset.insar){arModal(+t_.dataset.insar)}});
document.addEventListener('change',e=>{if(e.target.matches&&e.target.matches('#main [data-insall]')){state.insAll=e.target.checked;render()}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='insQ'){e.preventDefault();const b=document.querySelector('#main [data-inssearch]');if(b)b.click()}});
}catch(e){console.error('inboxins',e)}})();
