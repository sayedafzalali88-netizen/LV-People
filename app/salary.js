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


/* ---------- the offer letter (Recruitment): the same picker ---------- */
function offerPay(cid,_orig){const c=candById(cid), v=vacById(c.vac);
  const gs=pgActive().filter(g=>g.comps.filter(x=>x.how==='bal').length===1&&g.comps.some(x=>x.pf&&x.kind!=='kpi'));
  if(!gs.length)return toast(L('Make a Pay Group first (Core Setting > Payroll Setup > Pay Groups)','पहले पे ग्रुप बनाएँ (Core Setting > Payroll Setup > Pay Groups)'));
  const stN=((DATA.branches.find(b=>b.id==v.branch)||{}).state)||'';
  openModal(`<h3>${L('Make offer','ऑफ़र दें')} · ${esc(c.name)}</h3><p style="color:var(--muted);font-size:13px">${esc(vacName(v))}</p>
   <div class="fgrid"><div><label>${L('Pay group','पे ग्रुप')} *</label><select class="inp" name="grp">${gs.map(g=>`<option value="${g.id}">${esc(g.name)}</option>`).join('')}</select></div><div><label>${L('Monthly CTC (₹)','मासिक CTC (₹)')} *</label><input class="inp" type="number" min="1" name="ctc"></div></div>
   <div id="pgOut" style="margin-top:8px"></div><label>${L('Joining date','जॉइनिंग की तारीख़')}</label><input class="inp" type="date" name="jd" value="${addD(TODAY_S,7)}">
   <div id="me" style="color:var(--bad);font-size:12px;margin-top:8px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${t('save')}</button></div>`,
  (f,close,bg)=>{const er=m=>bg.querySelector('#me').textContent=m, g=pgActive().find(x=>x.id===+f.grp.value), ctc=Math.round(+f.ctc.value||0);
   if(!g||!(ctc>0))return er(L('Choose the pay group and enter the monthly CTC','पे ग्रुप चुनें और मासिक CTC भरें'));if(!f.jd.value||f.jd.value<TODAY_S)return er(L('Joining date cannot be in the past','जॉइनिंग की तारीख़ बीती नहीं हो सकती'));
   const r=pgSolve(g,ctc,curMk(),null,stN);if(r.bad)return er(r.bad);
   RC.offer.push({id:++seq,no:offerNo(),cand:cid,ctc:ctc*12,mctc:ctc,grp:g.id,gname:g.name,type:'ctc',lvl:v.lvl||1,joinDate:f.jd.value,st:'Offered',date:TODAY_S,validTill:addD(TODAY_S,SLA.offerValid),signer:me()});
   cdMove(c,'Offered',inr(ctc*12));close();toast(L('Offer made','ऑफ़र दिया गया'));render();cdModal(cid)});
  const bg=document.querySelector('.modal-bg'), F=bg.querySelector('form'), show=()=>{const g=pgActive().find(x=>x.id===+F.grp.value), ctc=Math.round(+F.ctc.value||0), box=bg.querySelector('#pgOut');if(!g||!(ctc>0)){box.innerHTML='';return}box.innerHTML=pgTable(pgSolve(g,ctc,curMk(),null,stN),ctc,g)};
  F.grp.onchange=F.ctc.oninput=show;show()}
try{const _rom=rcOfferModal;rcOfferModal=function(cid){const m=mode();if(m==='level')return _rom(cid);if(m==='ctc')return offerPay(cid,_rom);
  openModal(`<h3>${L('Salary type','सैलरी का प्रकार')}</h3><p style="color:var(--muted);font-size:13px">${L('How is the salary of this person decided?','इस व्यक्ति की सैलरी कैसे तय होती है?')}</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="btn btn-p" data-offt="level">${L('Level grid','लेवल ग्रिड')}</button><button type="button" class="btn btn-p" data-offt="ctc">${L('Pay Group (CTC)','पे ग्रुप (CTC)')}</button></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button></div>`,()=>{});
  const bg=document.querySelector('.modal-bg');bg.querySelectorAll('[data-offt]').forEach(b=>b.onclick=()=>{bg.remove();b.dataset.offt==='ctc'?offerPay(cid,_rom):_rom(cid)})}}catch(e){console.warn('offer hook',e)}
/* when the candidate joins on a pay group offer, the salary dialog opens with the group and the CTC of the offer */
try{const _cm=cdMove;cdMove=function(c,stage,note){const r=_cm.apply(this,arguments);
  if(stage==='Joined'&&c&&c.empId){const off=RC.offer.find(o=>o.cand===c.id&&o.st==='Accepted'&&o.type==='ctc'), e=empById(c.empId);
    if(off&&e&&e.id){e.sal={type:'ctc',grp:off.grp,ctc:off.mctc,from:'offer'};if(mode()==='both')SALM.emp[e.id]='ctc';setTimeout(()=>{try{ctcModal(e.id)}catch(x){}},500)}}
  return r}}catch(e){console.warn('join hook',e)}

/* ---------- bulk upload of employees: three more columns at the end: Salary Type, Pay Group, Monthly CTC ---------- */
try{const _pb=ckBulkParse;ckBulkParse=function(text,m){
  const lines=String(text||'').replace(/\r/g,'').split('\n').filter(x=>x.trim());if(!lines.length||m==='upd'||mode()==='level')return _pb(text,m);
  const sep=lines[0].includes('\t')?'\t':',', hdr=lines[0].split(sep).map(x=>x.trim().toLowerCase());
  const ix={type:hdr.indexOf('salary type'),grp:hdr.indexOf('pay group'),ctc:hdr.indexOf('monthly ctc')}, cuts=Object.values(ix).filter(i=>i>=0);
  if(!cuts.length)return _pb(text,m);
  const cut=Math.min(...cuts), extra={};
  const trimmed=lines.map(l=>l.split(sep).slice(0,cut).join(sep)).join('\n');
  lines.slice(1).forEach((l,i)=>{const c=l.split(sep).map(x=>x.trim());extra[i+2]={type:ix.type>=0?c[ix.type]:'',grp:ix.grp>=0?c[ix.grp]:'',ctc:ix.ctc>=0?c[ix.ctc]:''}});
  const res=_pb(trimmed,m);if(res.fatal)return res;
  res.ok=res.ok.filter(o=>{const x=extra[o.row]||{}, ty=mode()==='ctc'?'ctc':(/pay|ctc/i.test(x.type||'')?'ctc':'level');
    if(ty!=='ctc'){if(mode()==='both'&&!/^(level|grid|level grid)?$/i.test(x.type||''))return !!res.bad.push({row:o.row,msg:L('Salary Type must be Level or Pay Group','Salary Type Level या Pay Group हो')});return true}
    const g=pgActive().find(z=>z.name.toLowerCase()===String(x.grp||'').trim().toLowerCase()), ctc=Math.round(+String(x.ctc||'').replace(/,/g,'')||0);
    if(!g){res.bad.push({row:o.row,msg:L('Pay group not found: ','पे ग्रुप नहीं मिला: ')+(x.grp||'—')});return false}
    if(!(ctc>0)){res.bad.push({row:o.row,msg:L('Monthly CTC is needed','मासिक CTC चाहिए')});return false}
    o.sal={type:'ctc',grp:g.id,ctc,from:'bulk'};return true});
  res.bad.sort((a,b)=>a.row-b.row);return res}}catch(e){console.warn('bulk parse hook',e)}
try{const _tp=ckTplRows;ckTplRows=function(){const r=_tp();if(mode()==='level')return r;const g=pgActive()[0];return r.map((row,i)=>i===0?[...row,'Salary Type','Pay Group','Monthly CTC']:[...row,mode()==='ctc'?'':'Pay Group',g?g.name:'',g?'25000':''])}}catch(e){}
/* a person made by the bulk upload on the Pay Group way: remember the type; the Inbox task then opens the salary dialog with the group and the CTC */
try{const _r2=render;render=function(){try{DATA.emps.forEach(e=>{if(e.sal&&e.sal.type==='ctc'&&!e.salSeen){e.salSeen=1;if(mode()==='both')SALM.emp[e.id]='ctc'}})}catch(x){}return _r2.apply(this,arguments)}}catch(e){}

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
