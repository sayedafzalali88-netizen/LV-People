/* ================= Giving a salary: one clear way, whatever the salary method of the company is =================
   Level-wise grid: the career level is chosen when the employee is added (no "Set later").
   CTC with Pay Group: the salary dialog (pay group + monthly CTC) opens as soon as the employee is saved.
   Choose when assigning: the person who adds the employee picks the salary type first.
   Also: the Inbox task goes straight to the employee, and the employee's profile has a Salary card with Change salary. */
(function(){
const mode=()=>{try{return salDef().mode}catch(e){return 'level'}};
Object.assign(state,{saltype:''});
const chosenType=()=>mode()==='ctc'?'ctc':mode()==='level'?'level':(state.saltype||'level');

/* an Inbox row can name the employee: "struct@12" opens the salary dialog of employee 12, "edit@12" opens the employee to choose the level */
try{const _g=goTo;goTo=function(page,tab){const m=/^(struct|edit)@(\d+)$/.exec(tab||'');if(!m)return _g(page,tab);
  const id=+m[2], e=empById(id);if(!e||!e.id)return _g(page);
  if(m[1]==='edit'){if(!can('employees','V'))return toast(L('You do not have access to that page','उस पेज का आपको अधिकार नहीं'));state.page='employees';resetViews();state.view={type:'edit',id};return render()}
  _g(page,'struct');state.ctcq=e.code;render();setTimeout(()=>{try{ctcModal(id)}catch(x){}},80)}}catch(e){console.warn('goTo hook',e)}

/* the salary part of the Add employee form */
try{const _h=ctcHint;ctcHint=function(e){const m=mode(), t=chosenType();
  if(e&&e.id&&m!=='level')return '<div id="ctcHint" style="grid-column:1/-1"></div>';
  const note=`<div class="rule" id="ctcHint" style="grid-column:1/-1;font-size:13px;background:var(--teal-l,#eaf5f2);border-radius:10px;padding:10px 12px">${L('<b>Salary:</b> after you save, a dialog opens: choose the pay group and the monthly CTC. The salary then goes for approval. The career level above is optional (for growth and KPI).','<b>सैलरी:</b> सेव करने के बाद एक डायलॉग खुलेगा: पे ग्रुप और मासिक CTC चुनें। फिर सैलरी मंज़ूरी के लिए जाती है। ऊपर का करियर लेवल वैकल्पिक है (ग्रोथ और KPI के लिए)।')}</div>`;
  if(m==='level')return _h(e);
  if(m==='ctc')return note;
  const radios=`<div id="ctcHint" style="grid-column:1/-1;font-size:13px"><div style="display:flex;gap:16px;flex-wrap:wrap;margin-bottom:6px"><b>${L('Salary type','सैलरी का प्रकार')} *</b><label style="margin:0;font-weight:400;display:flex;gap:6px"><input type="radio" name="saltype" value="level" ${t==='level'?'checked':''}> ${L('Level grid','लेवल ग्रिड')}</label><label style="margin:0;font-weight:400;display:flex;gap:6px"><input type="radio" name="saltype" value="ctc" ${t==='ctc'?'checked':''}> ${L('Pay Group (CTC)','पे ग्रुप (CTC)')}</label></div>${t==='ctc'?note.replace('id="ctcHint"',''):_h(e).replace('id="ctcHint"','')}</div>`;
  return radios}}catch(e){console.warn('ctcHint hook',e)}
try{const _ef=empForm;empForm=function(id,back,draft,errs){let h=_ef(id,back,draft,errs);
  if(!id&&chosenType()==='level')h=h.replace(/(<select class="inp" name="level">)<option value="">[^<]*<\/option>/,'$1<option value="">'+L('— Choose the level (it decides the salary) —','— लेवल चुनें (सैलरी इसी से तय होती है) —')+'</option>');
  return h}}catch(e){console.warn('empForm hook',e)}
try{const _bx=bindExtra;bindExtra=function(){_bx();const m=$('#main');if(!m)return;
  m.querySelectorAll('#empForm [name=saltype]').forEach(r=>r.onchange=()=>{state.saltype=r.value;const h=$('#ctcHint');const f=$('#empForm');if(h&&f)h.outerHTML=ctcHint({desig:+(f.querySelector('[name=desig]')||{}).value,level:+(f.querySelector('[name=level]')||{}).value});
    m.querySelectorAll('#empForm [name=saltype]').forEach(x=>x.onchange=r.onchange);const l=f&&f.querySelector('[name=level]');if(l)l.dispatchEvent(new Event('change'))})}}catch(e){}
try{const _sf=saveForm;saveForm=function(form){const isNew=!form.dataset.id, t=chosenType();
  if(isNew&&t==='level'){const l=form.querySelector('[name=level]');if(l&&!l.value){l.classList.add('bad');l.focus();return toast(L('Choose the career level: it decides the salary','करियर लेवल चुनें: सैलरी इसी से तय होती है'))}}
  const before=DATA.emps.length;_sf(form);
  if(isNew&&DATA.emps.length>before){const e=DATA.emps[DATA.emps.length-1];if(mode()==='both'){SALM.emp[e.id]=t==='ctc'?'ctc':'level';audit('Salary method','Salary type',e.name,t==='ctc'?'Pay Group':'Level grid')}
    if(t==='ctc'&&salMethod(e)==='ctc'){state.saltype='';setTimeout(()=>{try{ctcModal(e.id)}catch(x){}},300)}}}}catch(e){console.warn('saveForm hook',e)}

/* ---------- the Salary card on the employee's Job tab ---------- */
function salCard(e){const own=e.id===MYEMP[state.role];if(!(canManage()||own||apSens('salary')))return '';
  const m=salMethod(e), mk=curMk(), r=ctcRec(e,mk), A=ECTC[e.id], pend=ctcPend(e.id);
  const row=(a,b)=>`<tr><td style="color:var(--muted)">${a}</td><td style="text-align:right"><b>${b}</b></td></tr>`;let rows='',hist='';
  if(m==='ctc'){
    if(r){let hand=0,gross=r.basic+r.special;try{const f=ctcFigures(e,mk,r.basic,0,r.special);hand=f.hand-(r.deds||[]).reduce((s,d)=>s+d.amt,0);gross=f.gross}catch(x){}
      rows=row(L('Salary type','सैलरी का प्रकार'),L('Pay Group','पे ग्रुप')+(r.gname?' · '+esc(r.gname):''))+row(L('Monthly CTC','मासिक CTC'),inr(r.ctc))+row(L('Gross','ग्रॉस'),inr(gross))+(hand?row(L('Net take-home (before TDS)','हाथ में (TDS से पहले)'),inr(hand)):'')+row(L('Since','कब से'),mkP(r.from));
      hist=(A.v||[]).slice(-4).reverse().map(x=>`${mkP(x.from)}: ${inr(x.ctc)}${x.gname?' ('+esc(x.gname)+')':''}`).join(' → ')}
    else rows=row(L('Salary type','सैलरी का प्रकार'),L('Pay Group','पे ग्रुप'))+row(L('Salary','सैलरी'),`<span class="pill ${pend?'p-teal':'p-warn'}">${pend?L('Waiting for approval','मंज़ूरी के इंतज़ार में'):L('Not given yet','अभी नहीं दी गई')}</span>`)}
  else{const s=lvlSplit(e,mk);rows=row(L('Salary type','सैलरी का प्रकार'),L('Level grid','लेवल ग्रिड'))+row(L('Career level','करियर लेवल'),e.level?esc(nm('levels',e.level)):`<span class="pill p-warn">${L('Not chosen','चुना नहीं')}</span>`)+(s?row(L('Monthly (fixed + variable up to)','मासिक (तय + वेरिएबल अधिकतम)'),inr(s.total))+row(L('Annual CTC','वार्षिक CTC'),inr(s.total*12)):row(L('Salary','सैलरी'),`<span class="pill p-warn">${L('Salary Structure Not Configured','सैलरी स्ट्रक्चर तय नहीं')}</span>`))}
  const btn=canManage()&&can('payroll','E')?`<button class="btn btn-p btn-s" data-salchg="${e.id}">${m==='ctc'?L('Change salary','सैलरी बदलें'):L('Change level','लेवल बदलें')}</button>`:'';
  return `<div class="card" id="salCard" style="margin-top:14px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h3 style="margin:0">${L('Salary','सैलरी')}</h3>${btn}</div><table class="tbl" style="margin-top:6px"><tbody>${rows}</tbody></table>${hist?`<p style="font-size:12px;color:var(--muted);margin:8px 0 0">${L('History','इतिहास')}: ${hist}</p>`:''}</div>`}
try{const _r=render;render=function(){const x=_r.apply(this,arguments);try{
  const main=$('#main');if(main&&state.ptab==='job'&&((state.page==='employees'&&state.view&&state.view.type==='view')||state.page==='profile')&&!main.querySelector('#salCard')){
    const id=state.page==='profile'?me():state.view.id, e=empById(id), kv=main.querySelector('.kv');
    if(e&&e.id&&kv&&!(state.page==='employees'&&!canManage()&&!apSens('salary'))){const h=salCard(e);if(h){kv.insertAdjacentHTML('afterend',h);const b=main.querySelector('[data-salchg]');
      if(b)b.onclick=()=>{const eid=+b.dataset.salchg;if(salMethod(empById(eid))==='ctc')ctcModal(eid);else{state.page='employees';state.view={type:'edit',id:eid};render()}}}}}
  }catch(e2){console.warn('salary card',e2)}return x}}catch(e){console.warn('salary card hook',e)}
})();
