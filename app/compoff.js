/* Comp-off on its own, Step 3 for extra pay only.
   - Rule: for a weekly off and for a holiday the company gives either comp-off or extra pay.
   - Comp-off: work on such a day is found the next day without any button and goes to the reporting manager, then HR (WF-016);
     once approved it is added to the leave balance (compCredit, with the lapse days of the rule).
   - Extra pay: Step 3 Calculate first opens the list; HR unticks what is not given and sends the rest for approval. */
(function(){
const kOf=k=>k==='WO'?'wo':'hol';
window.offMode=k=>{offDef();const p=OFFPAY[kOf(k)]||{};return p.comp?'comp':p.pay?'pay':'none'};
const anyMode=m=>offMode('WO')===m||offMode('HOL')===m;
const realToday=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};

/* finds comp-off days up to yesterday in this month and the month before (while their payroll is open) and sends them */
function compAuto(){try{
  if(typeof can!=='function'||!can('timeoffice','E')||!DATA||!DATA.emps||!DATA.emps.length||!anyMode('comp'))return 0;
  const cm=curMk(), today=realToday();let n=0;
  [apPrev(cm,1),cm].forEach(mk=>{if((PAYRUN[mk]||'draft')!=='draft'||!PMON[mk]&&mk!==cm)return;
    window.OT_KF=k=>k!=='OT'&&offMode(k)==='comp';window.OT_UPTO=today;
    try{withMonth(mk,()=>otScan(mk,'off'))}catch(e){console.warn('comp-off scan',e)}finally{window.OT_KF=null;window.OT_UPTO=null}
    n+=otSend(mk,0,x=>x.kind!=='OT'&&x.comp>0&&!(x.days>0),L('Comp-off','कंप-ऑफ़'))});
  return n}catch(e){console.warn('comp-off',e);return 0}}
window.compAuto=compAuto;
let last=0;
setInterval(()=>{try{const app=document.getElementById('app');if(!app||app.classList.contains('hidden'))return;
  if(Date.now()-last<30*60000)return;last=Date.now();
  if(compAuto()&&!document.querySelector('.modal-bg'))render()}catch(e){}},15000);

/* where a comp-off line waits */
const instOf=x=>WFI.find(w=>w&&w.payload&&w.payload.b===x.batch&&w.payload.emp===x.emp);
const atRm=x=>{const w=instOf(x);return !w||(w.step||0)<=0};

const _as=apState;
apState=function(mk){const S=_as.apply(this,arguments);try{
  const i=S.steps.findIndex(s=>s.k==='off');if(i<0)return S;const st=S.steps[i];
  const off=OTL.filter(x=>x.mk===mk&&x.kind!=='OT'), co=off.filter(x=>x.comp>0&&!(x.days>0)), py=off.filter(x=>!(x.comp>0&&!(x.days>0)));
  const ia=co.filter(x=>x.status==='In approval');
  const coCounts=[[L('Found','मिले'),co.length,''],[L('With the manager','मैनेजर के पास'),ia.filter(atRm).length,''],[L('With HR','HR के पास'),ia.filter(x=>!atRm(x)).length,''],[L('Added to leave','छुट्टी में जुड़े'),co.filter(x=>x.status==='Approved').length,'ok'],[L('Rejected','अस्वीकृत'),co.filter(x=>x.status==='Rejected').length,'']];
  if(!anyMode('pay')){
    Object.assign(st,{title:L('Comp-off (weekly off / holiday work)','कंप-ऑफ़ (अवकाश / छुट्टी पर काम)'),counts:coCounts,done:true,btn:null,
      note:L('Runs on its own: manager → HR → leave balance.','अपने आप: मैनेजर → HR → छुट्टी बैलेंस।')+(st.note?' '+st.note:'')});
    return S}
  const c=!S.locked?apSafe(()=>{window.OT_KF=k=>k!=='OT'&&offMode(k)==='pay';try{return withMonth(mk,()=>otScan(mk,'off',true))}finally{window.OT_KF=null}}):0;
  const o=py.filter(x=>x.status==='Open').length, ip=py.filter(x=>x.status==='In approval').length;
  Object.assign(st,{title:L('Weekly off / holiday work — Extra pay','अवकाश / छुट्टी पर काम — एक्स्ट्रा पे'),
    counts:[[L('Ready to find','निकालने को तैयार'),c,''],[L('To send for approval','मंज़ूरी के लिए भेजना'),o,''],[L('In approval','मंज़ूरी में'),ip,''],[L('Approved','मंज़ूर'),py.filter(x=>x.status==='Approved').length,'ok']],
    done:!c&&!o&&!ip,
    btn:c?{label:L('Calculate','निकालें')+' ('+c+')',act:'off'}:o?{label:L('Send for approval','मंज़ूरी के लिए भेजें')+' ('+o+')',act:'offsend'}:null,
    note:anyMode('comp')?L('Comp-off days run on their own (manager, then HR).','कंप-ऑफ़ के दिन अपने आप चलते हैं (मैनेजर, फिर HR)।'):(st.note||'')});
 }catch(e){console.warn('step 3',e)}return S};

/* Step 6: unprocess all, a branch or one employee. Not while the month's payroll is run, nor while the next month is processed */
const _as2=apState;
apState=function(mk){const S=_as2.apply(this,arguments);try{const st=S.steps.find(s=>s.k==='att');if(st&&S.P&&S.E&&Object.keys(S.P.rows||{}).length)Object.assign(st,{cfg2:L('Unprocess','अनप्रोसेस'),cfg2k:'unp'})}catch(e){}return S};
const nextMk=mk=>{const d=new Date(+mk.slice(0,4),+mk.slice(5,7),1);return d.getFullYear()+'-'+pad(d.getMonth()+1)};
function unpModal(mk){const P=ATTP[mk];if(!P)return toast(L('Not processed','प्रोसेस नहीं'));
  const nx=nextMk(mk), NP=ATTP[nx], run=(PAYRUN[mk]||'draft')!=='draft', all=Object.keys(P.rows||{}).map(Number);
  const nxAll=!!NP&&Object.keys(NP.rows||{}).length>0;
  if(run){openModal(`<h3>${mkP(mk)} · ${L('Attendance unprocess','हाज़िरी अनप्रोसेस')}</h3>
    <div style="background:var(--warn-bg,#fff4e5);border-left:3px solid var(--warn);padding:8px 10px;border-radius:6px;font-size:13px"><b>${L('Cannot unprocess','अनप्रोसेस नहीं हो सकता')}</b>
    ${run?`<div>• ${L(`The payroll of ${mkP(mk)} is already run → first unlock it in Payroll › ${mkP(mk)}`,`${mkP(mk)} का पेरोल चल चुका है → पहले Payroll › ${mkP(mk)} में अनलॉक करें`)}</div>`:''}
    ${nxAll?`<div>• ${L(`The attendance of ${mkP(nx)} is processed → first unprocess ${mkP(nx)}`,`${mkP(nx)} की हाज़िरी प्रोसेस है → पहले ${mkP(nx)} अनप्रोसेस करें`)}</div>`:''}</div>
    <div class="acts"><button type="button" class="btn btn-o" data-close>${L('Close','बंद करें')}</button></div>`,(f,c)=>c());return}
  const br=[...new Set(all.map(id=>(empById(id)||{}).branch).filter(x=>x!=null))];
  const opt=(a,f)=>a.map(x=>`<option value="${x}">${esc(f(x))}</option>`).join('');
  openModal(`<h3>${mkP(mk)} · ${L('Attendance unprocess','हाज़िरी अनप्रोसेस')}</h3>
   <div style="display:flex;gap:16px;flex-wrap:wrap;margin:6px 0"><label style="font-weight:400"><input type="radio" name="sc" value="all" checked> ${L('All employees','सभी कर्मचारी')} (${all.length})</label><label style="font-weight:400"><input type="radio" name="sc" value="br"> ${L('Branch','शाखा')}</label><label style="font-weight:400"><input type="radio" name="sc" value="emp"> ${L('Employee','कर्मचारी')}</label></div>
   ${nxAll?`<div style="font-size:12.5px;color:var(--warn);margin:4px 0">${L(`${mkP(nx)} is processed: anyone processed there is kept. Unprocess ${mkP(nx)} first for them.`,`${mkP(nx)} प्रोसेस है: वहाँ प्रोसेस हुए लोग नहीं हटेंगे। उनके लिए पहले ${mkP(nx)} अनप्रोसेस करें।`)}</div>`:''}
   <div class="fgrid"><div><label>${L('Branch','शाखा')}</label><select class="inp" name="br">${opt(br,x=>nm('branches',x))}</select></div><div><label>${t('employees')}</label><select class="inp" name="emp">${opt(all,x=>nm_(x)+' ('+((empById(x)||{}).code||'')+')')}</select></div></div>
   <div style="margin-top:8px"><label>${L('Reason (required)','कारण (ज़रूरी)')}</label><input class="inp" name="why" required></div>
   <p style="font-size:12px;color:var(--muted)">${L('They become "Not processed". Process them again in this step. The audit keeps who did it and why.','उनका स्टेटस "प्रोसेस नहीं" हो जाएगा। इसी स्टेप में दोबारा प्रोसेस करें। ऑडिट में कौन और क्यों दर्ज रहेगा।')}</p>
   <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p" style="background:var(--bad);border-color:var(--bad)" data-unpgo>${L('Unprocess','अनप्रोसेस')}</button></div>`,
  (f,close)=>{const v=Object.fromEntries(new FormData(f));const why=String(v.why||'').trim();if(!why)return toast(L('Write the reason','कारण लिखें'));
    let ids=v.sc==='br'?all.filter(id=>String((empById(id)||{}).branch)===String(v.br)):v.sc==='emp'?[+v.emp]:all.slice();
    const stop=NP?ids.filter(id=>NP.rows&&NP.rows[id]):[];ids=ids.filter(id=>!stop.includes(id));
    if(!ids.length)return toast(L(`Already processed in ${mkP(nx)}: unprocess that month first`,`${mkP(nx)} में प्रोसेस है: पहले वह महीना अनप्रोसेस करें`));
    const P2=ATTP[mk];ids.forEach(id=>delete P2.rows[id]);
    const left=Object.keys(P2.rows).length;if(!left)delete ATTP[mk];
    const sc=v.sc==='br'?L('Branch ','शाखा ')+nm('branches',v.br)+` (${ids.length})`:v.sc==='emp'?nm_(ids[0]):L('All','सभी')+` (${ids.length})`;
    audit('Attendance','Unprocessed',mkP(mk),`${sc} · ${why}`+(stop.length?` · ${stop.length} ${L('kept (processed in','रुके (प्रोसेस')} ${mkP(nx)})`:''));
    close();toast(ids.length+L(' employee(s) unprocessed',' कर्मचारी अनप्रोसेस हुए')+(stop.length?' · '+stop.length+L(' kept: processed in ',' रुके: प्रोसेस ')+mkP(nx):''));render()});
  const bg=[...document.querySelectorAll('.modal-bg')].pop();if(!bg)return;
  const sync=()=>{const sc=bg.querySelector('[name=sc]:checked').value;bg.querySelector('[name=br]').disabled=sc!=='br';bg.querySelector('[name=emp]').disabled=sc!=='emp';
    const n=sc==='all'?all.length:sc==='emp'?1:all.filter(id=>String((empById(id)||{}).branch)===bg.querySelector('[name=br]').value).length;bg.querySelector('[data-unpgo]').textContent=L('Unprocess','अनप्रोसेस')+` (${n})`};
  bg.querySelectorAll('[name=sc],[name=br]').forEach(i=>i.onchange=sync);sync()}
window.unpModal=unpModal;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-apcfg^="unp"]');if(!b)return;e.stopPropagation();e.preventDefault();const k=b.dataset.apcfg, mk=state.apM||realMk();
  if(k==='unp')unpModal(mk);else if(k==='unp-arr')arrUnp(mk);else lineUnp(k.slice(4),mk)},true);

/* steps 2, 4, 5: comp-off / extra pay, overtime, overtime arrear */
const LF={off:mk=>x=>x.mk===mk&&x.kind!=='OT'&&!x.arr,ot:mk=>x=>x.mk===mk&&x.kind==='OT'&&!x.arr,otarr:mk=>x=>x.arr&&x.pmk===mk};
const LT={off:()=>L('Comp-off / weekly off and holiday work','कंप-ऑफ़ / अवकाश और छुट्टी पर काम'),ot:()=>L('Overtime','ओवरटाइम'),otarr:()=>L('Overtime arrear','ओवरटाइम एरियर')};
const live=x=>['Open','In approval','Approved'].includes(x.status);
const paidOut=x=>x.status==='Approved'&&(x.kind==='OT'||x.days>0)&&(PAYRUN[x.postMk||x.pmk||x.mk]||'draft')!=='draft';
const stTxt=x=>x.status==='Open'?L('Not sent','भेजा नहीं'):x.status==='Approved'?(x.credited?L('Added to leave','छुट्टी में जुड़ा'):L('Approved','मंज़ूर')):atRm(x)?L('With the manager','मैनेजर के पास'):L('With HR','HR के पास');
function lineUnp(k,mk){if(!LF[k])return;if(!can('timeoffice','E'))return toast(L('You do not have this right','यह अधिकार आपके पास नहीं'));
  const ls=OTL.filter(LF[k](mk)).filter(live);if(!ls.length)return toast(L('Nothing to unprocess','अनप्रोसेस करने को कुछ नहीं'));
  const by={};ls.forEach(x=>{(by[x.emp]=by[x.emp]||[]).push(x)});const emps=Object.keys(by).map(Number).sort((a,b)=>nm_(a)<nm_(b)?-1:1);
  const row=id=>{const a=by[id], bad=a.some(paidOut), sts=[...new Set(a.map(stTxt))].join(', ');
    return `<tr${bad?' style="opacity:.55"':''}><td><input type="checkbox" name="e" value="${id}" ${bad?'disabled':'checked'}></td><td>${apN(id)}</td><td>${a.map(x=>fmtS(x.date)).join(', ')}</td><td>${bad?`<span class="pill p-bad">${L('In salary: unlock Payroll first','सैलरी में: पहले Payroll अनलॉक करें')}</span>`:esc(sts)}</td></tr>`};
  openModal(`<h3>${mkP(mk)} · ${LT[k]()} · ${L('Unprocess','अनप्रोसेस')}</h3>
   <div style="max-height:44vh;overflow:auto"><table class="tbl"><thead><tr><th><input type="checkbox" data-uall checked></th><th>${t('employees')}</th><th>${L('Days','दिन')}</th><th>${t('status')}</th></tr></thead><tbody>${emps.map(row).join('')}</tbody></table></div>
   <div style="margin:10px 0 4px"><label>${L('After this','उसके बाद')}</label>
    <label style="font-weight:400;display:block"><input type="radio" name="m" value="no" checked> <b>${L('Not to be given','नहीं देना')}</b> — ${L('these days do not come again','ये दिन दोबारा नहीं आएँगे')}</label>
    <label style="font-weight:400;display:block"><input type="radio" name="m" value="again"> <b>${L('Find again later','दोबारा निकालना है')}</b> — ${L('they come again at the next Calculate (or the next comp-off check)','अगली बार Calculate (या कंप-ऑफ़ की अगली जाँच) में फिर आएँगे')}</label></div>
   <div><label>${L('Reason (required)','कारण (ज़रूरी)')}</label><input class="inp" name="why"></div>
   <p style="font-size:12px;color:var(--muted)">${L('Approvals still open are cancelled and leave the Inbox. A comp-off already added to leave is taken back from the leave balance.','जो मंज़ूरी चल रही है वह रद्द होकर इनबॉक्स से हट जाएगी। छुट्टी में जुड़ा कंप-ऑफ़ बैलेंस से वापस कटेगा।')}</p>
   <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p" style="background:var(--bad);border-color:var(--bad)" data-ugo>${L('Unprocess','अनप्रोसेस')}</button></div>`,
  (f,close)=>{const fd=new FormData(f), why=String(fd.get('why')||'').trim(), m=fd.get('m'), sel=fd.getAll('e').map(Number).filter(id=>!by[id].some(paidOut));
    if(!why)return toast(L('Write the reason','कारण लिखें'));if(!sel.length)return toast(L('Choose at least one','कम से कम एक चुनें'));
    let nd=0, back=0;const lines=sel.flatMap(id=>by[id]), ids=new Set(lines.map(x=>x.id));
    [...new Set(lines.map(x=>x.batch).filter(Boolean))].forEach(b=>{const w=WFI.find(i=>i&&i.payload&&i.payload.b===b);if(w&&w.status==='Running')wfCancel(w)});
    lines.forEach(x=>{for(let i=LADJ.length-1;i>=0;i--)if(LADJ[i]&&LADJ[i].otl===x.id){back+=+LADJ[i].days||0;LADJ.splice(i,1)}nd++;
      if(m==='no'){x.status='Cancelled';x.note=why;x.credited=false}});
    if(m==='again')for(let i=OTL.length-1;i>=0;i--)if(ids.has(OTL[i].id))OTL.splice(i,1);
    audit(LT[k](),'Unprocessed',mkP(mk),`${sel.length} ${L('employee(s)','कर्मचारी')} · ${nd} ${L('day(s)','दिन')} · ${m==='no'?L('not to be given','नहीं देना'):L('find again','दोबारा निकालना')}${back?` · ${back} ${L('comp-off day(s) taken back','कंप-ऑफ़ दिन वापस')}`:''} · ${why}`);
    close();toast(`${sel.length} ${L('employee(s) unprocessed','कर्मचारी अनप्रोसेस हुए')}`);render()});
  const bg=[...document.querySelectorAll('.modal-bg')].pop();if(!bg)return;
  const upd=()=>{const c=[...bg.querySelectorAll('input[name=e]:checked')].map(i=>+i.value);bg.querySelector('[data-ugo]').textContent=`${L('Unprocess','अनप्रोसेस')} (${c.length} ${L('employee(s)','कर्मचारी')} · ${c.reduce((s,id)=>s+by[id].length,0)} ${L('day(s)','दिन')})`};
  bg.querySelectorAll('input[name=e]').forEach(i=>i.onchange=upd);bg.querySelector('[data-uall]').onchange=e=>{bg.querySelectorAll('input[name=e]:not(:disabled)').forEach(i=>i.checked=e.target.checked);upd()};upd()}
window.lineUnp=lineUnp;

/* step 3: attendance correction noted in days, only while not yet sent to salary */
function arrUnp(mk){if(!can('timeoffice','E'))return toast(L('You do not have this right','यह अधिकार आपके पास नहीं'));
  const ls=ATTARR.filter(x=>x.cmk===mk&&x.status!=='Rejected');if(!ls.length)return toast(L('Nothing to unprocess','अनप्रोसेस करने को कुछ नहीं'));
  const ok=x=>x.status==='Ready';
  openModal(`<h3>${mkP(mk)} · ${L('Attendance correction · Unprocess','हाज़िरी करेक्शन · अनप्रोसेस')}</h3>
   <div style="max-height:44vh;overflow:auto"><table class="tbl"><thead><tr><th></th><th>${t('employees')}</th><th>${L('Month corrected','सुधरा महीना')}</th><th>${L('Days','दिन')}</th><th>${t('status')}</th></tr></thead><tbody>${ls.map(x=>`<tr${ok(x)?'':' style="opacity:.55"'}><td><input type="checkbox" name="a" value="${x.id}" ${ok(x)?'checked':'disabled'}></td><td>${apN(x.emp)}</td><td>${mkP(x.forMk)}</td><td>${(x.days>0?'+':'')+x.days}</td><td>${ok(x)?L('Calculated','निकाला गया'):`<span class="pill p-bad">${x.status==='Paid'?L('Paid in salary','सैलरी में गया'):L('Sent to salary approval','सैलरी मंज़ूरी में भेजा')}</span>`}</td></tr>`).join('')}</tbody></table></div>
   <div style="margin-top:8px"><label>${L('Reason (required)','कारण (ज़रूरी)')}</label><input class="inp" name="why"></div>
   <p style="font-size:12px;color:var(--muted)">${L('The entry is removed and the earlier month is set back, so it can be calculated again.','एंट्री हटेगी और पिछला महीना पहले जैसा होगा, ताकि दोबारा निकाला जा सके।')}</p>
   <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p" style="background:var(--bad);border-color:var(--bad)">${L('Unprocess','अनप्रोसेस')}</button></div>`,
  (f,close)=>{const fd=new FormData(f), why=String(fd.get('why')||'').trim(), sel=new Set(fd.getAll('a').map(Number));if(!why)return toast(L('Write the reason','कारण लिखें'));if(!sel.size)return toast(L('Choose at least one','कम से कम एक चुनें'));
    for(let i=ATTARR.length-1;i>=0;i--){const x=ATTARR[i];if(!sel.has(x.id)||!ok(x))continue;const r=ATTP[x.forMk]&&ATTP[x.forMk].rows&&ATTP[x.forMk].rows[x.emp];if(r&&x.acct&&x.acct.from!=null)r.acct=x.acct.from;ATTARR.splice(i,1)}
    audit('Attendance correction','Unprocessed',mkP(mk),`${sel.size} ${L('entry(ies)','एंट्री')} · ${why}`);close();toast(sel.size+L(' unprocessed',' अनप्रोसेस हुईं'));render()})}
window.arrUnp=arrUnp;
const _as3=apState;
apState=function(mk){const S=_as3.apply(this,arguments);try{if(!S.E)return S;S.steps.forEach(st=>{
  if(LF[st.k]&&OTL.some(x=>LF[st.k](mk)(x)&&live(x)))Object.assign(st,{cfg2:L('Unprocess','अनप्रोसेस'),cfg2k:'unp-'+st.k});
  if(st.k==='arr'&&ATTARR.some(x=>x.cmk===mk&&x.status==='Ready'))Object.assign(st,{cfg2:L('Unprocess','अनप्रोसेस'),cfg2k:'unp-arr'})})}catch(e){}return S};

/* extra pay: the list opens first */
function payPick(mk,fresh){
  const rows=OTL.filter(x=>x.mk===mk&&x.kind!=='OT'&&x.status==='Open'&&!(x.comp>0&&!(x.days>0))).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:apN(a.emp)<apN(b.emp)?-1:1);
  if(!rows.length)return toast(L('Nothing found','कुछ नहीं मिला'));
  const amt=x=>{try{return otAmt(x)}catch(e){return 0}}, ty={WO:L('Weekly off','साप्ताहिक अवकाश'),HOL:L('Holiday','छुट्टी')};
  openModal(`<h3>${mkP(mk)} · ${L('Extra pay for','एक्स्ट्रा पे:')} ${rows.length} ${L('day(s)','दिन')}</h3>
   <p style="font-size:13px;color:var(--muted)">${L('Untick what is not to be given. Unticked days are marked "Not given" and are not found again. The amount goes into salary only after approval (manager, then HR).','जो नहीं देना उसे हटा दें। हटाए गए दिन "नहीं दिया" हो जाएँगे और दोबारा नहीं आएँगे। रकम मंज़ूरी (मैनेजर, फिर HR) के बाद ही सैलरी में जुड़ेगी।')}</p>
   <div style="max-height:52vh;overflow:auto"><table class="tbl"><thead><tr><th><input type="checkbox" data-ppall checked></th><th>${t('employees')}</th><th>${L('Date','तारीख़')}</th><th>${L('Type','प्रकार')}</th><th>${L('In – out','आना – जाना')}</th><th style="text-align:right">${L('Extra days','एक्स्ट्रा दिन')}</th><th style="text-align:right">${L('Amount','रकम')}</th></tr></thead>
   <tbody>${rows.map(x=>`<tr><td><input type="checkbox" name="c" value="${x.id}" data-amt="${amt(x)}" data-d="${+x.days||0}" checked></td><td>${apN(x.emp)}</td><td>${fmtS(x.date)}</td><td><span class="pill ${x.kind==='HOL'?'p-ok':'p-warn'}">${ty[x.kind]||x.kind}</span></td><td>${esc(x.in||'')} – ${esc(x.out||'')}</td><td style="text-align:right">${+x.days||0}</td><td style="text-align:right">${inr(amt(x))}</td></tr>`).join('')}</tbody></table></div>
   <p style="font-weight:600;margin:8px 0" data-pptot></p>
   <div class="acts"><button type="button" class="btn btn-o" data-close data-ppcx>${t('cancel')}</button><button class="btn btn-p">${L('Send for approval (manager, then HR)','मंज़ूरी के लिए भेजें (मैनेजर, फिर HR)')}</button></div>`,
  (f,close)=>{const on=new Set(new FormData(f).getAll('c').map(Number));let no=0;
    rows.forEach(x=>{if(!on.has(x.id)){x.status='Rejected';x.note=L('Not given (HR)','नहीं दिया (HR)');no++}});
    const n=on.size?otSend(mk,0,x=>on.has(x.id)):0;if(no)audit('Overtime','Extra pay not given',mkP(mk),`${no} day(s)`);
    close();toast(n+L(' employee(s) sent for approval (Inbox)',' कर्मचारियों को मंज़ूरी के लिए भेजा (इनबॉक्स)'));render()});
  const bg=[...document.querySelectorAll('.modal-bg')].pop();if(!bg)return;
  const tot=()=>{const c=[...bg.querySelectorAll('input[name=c]:checked')], emp=new Set(c.map(i=>OTL.find(x=>x.id===+i.value).emp));
    bg.querySelector('[data-pptot]').textContent=`${L('Chosen','चुने')} ${c.length} · ${emp.size} ${L('employee(s)','कर्मचारी')} · ${c.reduce((s,i)=>s+(+i.dataset.d||0),0)} ${L('extra day(s)','एक्स्ट्रा दिन')} · ${inr(c.reduce((s,i)=>s+(+i.dataset.amt||0),0))}`};
  bg.querySelectorAll('input[name=c]').forEach(i=>i.onchange=tot);
  bg.querySelector('[data-ppall]').onchange=e=>{bg.querySelectorAll('input[name=c]').forEach(i=>i.checked=e.target.checked);tot()};
  bg.querySelector('[data-ppcx]').addEventListener('click',()=>{if(fresh&&fresh.size){for(let i=OTL.length-1;i>=0;i--)if(fresh.has(OTL[i].id))OTL.splice(i,1)}render()});
  tot()}
window.payPick=payPick;

const _ad=apDo;
apDo=function(k,mk){
  if((k==='off'||k==='offsend')&&anyMode('pay')){
    if(!can('timeoffice','E'))return toast(L('You do not have this right','यह अधिकार आपके पास नहीं'));
    const before=new Set(OTL.map(x=>x.id));
    if(k==='off'){window.OT_KF=k2=>k2!=='OT'&&offMode(k2)==='pay';try{withMonth(mk,()=>otScan(mk,'off'))}finally{window.OT_KF=null}}
    return payPick(mk,new Set(OTL.filter(x=>!before.has(x.id)).map(x=>x.id)))}
  if((k==='off'||k==='offsend')&&!anyMode('pay'))return toast(L('Comp-off runs on its own. Nothing to calculate here.','कंप-ऑफ़ अपने आप चलता है। यहाँ कुछ निकालना नहीं।'));
  return _ad.apply(this,arguments)};

/* the rule: one choice for each kind of day */
apCfgModal=function(){offDef();const o=OFFPAY, rd=(n,v,on,lb)=>`<label style="display:flex;gap:8px;font-weight:400;margin:3px 0"><input type="radio" name="${n}" value="${v}" ${on?'checked':''}> ${lb}</label>`;
  const row=(n,p,ttl,ex)=>`<b style="display:block;margin-top:10px">${ttl}</b>${rd(n,'comp',p.comp,L('Comp-off: goes to the reporting manager, then HR, then into the leave balance','कंप-ऑफ़: रिपोर्टिंग मैनेजर, फिर HR, फिर छुट्टी के बैलेंस में'))}${rd(n,'pay',!p.comp&&p.pay,L('Extra pay: calculated in Step 3 (days as in SLA: ','एक्स्ट्रा पे: स्टेप 3 में निकलेगा (दिन SLA के: ')+ex+')')}${rd(n,'none',!p.comp&&!p.pay,L('Nothing','कुछ नहीं'))}`;
  openModal(`<h3>${L('Work on a weekly off or holiday','अवकाश या छुट्टी पर काम का नियम')}</h3><p style="font-size:13px;color:var(--muted)">${L('When someone works a full or half day on a weekly off or holiday (hours as in SLA-035), choose what the company gives: comp-off OR extra pay.','जब कोई साप्ताहिक अवकाश या छुट्टी पर पूरा या आधा दिन काम करे (घंटे SLA-035 के), तो कंपनी क्या देती है: कंप-ऑफ़ या एक्स्ट्रा पे।')}</p>
   ${row('wo',o.wo,L('Work on a weekly off','साप्ताहिक अवकाश पर काम'),SLA.extraWO)}${row('hol',o.hol,L('Work on a holiday','छुट्टी पर काम'),SLA.extraHol)}
   <div class="fgrid" style="margin-top:10px"><div><label>${L('Comp-off lapses after (days from the work day, 0 = never)','कंप-ऑफ़ इतने दिन बाद ख़त्म (काम के दिन से, 0 = कभी नहीं)')}</label><input class="inp" type="number" min="0" name="ex" value="${o.expiry}"></div><div><label>${L('Overtime arrear: how many earlier months','ओवरटाइम एरियर: कितने पिछले महीने')}</label><input class="inp" type="number" min="1" max="6" name="am" value="${o.arrMonths}"></div></div>
   <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${t('save')}</button></div>`,
  (f,close)=>{const v=Object.fromEntries(new FormData(f));OFFPAY.wo={comp:v.wo==='comp',pay:v.wo==='pay'};OFFPAY.hol={comp:v.hol==='comp',pay:v.hol==='pay'};OFFPAY.expiry=Math.max(0,+v.ex||0);OFFPAY.arrMonths=Math.min(6,Math.max(1,+v.am||1));
    audit('Attendance rule','Weekly off / holiday work','',`weekly off ${v.wo} · holiday ${v.hol} · expiry ${OFFPAY.expiry}`);close();toast(t('saved'));last=0;render()})};
})();

/* Step 6 process: all, a branch or one employee. Whoever is ready is processed; one person with a problem does not hold up everyone */
(function(){
const ready=(mk)=>{const C=apCheck(mk);const bad=new Set(C.noShift.map(e=>e.id));return {C,bad,es:C.es||attEmps(mk)}};
const _as4=apState;
apState=function(mk){const S=_as4.apply(this,arguments);try{const st=S.steps.find(s=>s.k==='att');if(!st||!S.E||S.locked)return S;
  const {C,bad}=ready(mk), left=S.es.filter(e=>!bad.has(e.id)&&(!S.P||!S.P.rows[e.id]||S.P.rows[e.id].held||S.P.stale));
  if(C.prevMiss||!left.length&&S.P)return S;
  if(left.length)st.btn={label:(S.P?L('Process','प्रोसेस'):L('Process','प्रोसेस'))+' ('+left.length+')',act:'proc'};
  if(bad.size)st.note=(st.note?st.note+' ':'')+bad.size+L(' employee(s) without a shift are left out until fixed.',' कर्मचारी बिना शिफ़्ट के: ठीक होने तक छूटेंगे।')}catch(e){console.warn('step 6',e)}return S};
function procModal(mk){const {C,bad,es}=ready(mk);if(C.prevMiss)return toast(L('Fix Step 1 first','पहले स्टेप 1 ठीक करें'));
  const P=ATTP[mk], ok=es.filter(e=>!bad.has(e.id)), br=[...new Set(ok.map(e=>e.branch).filter(x=>x!=null))];
  const st=e=>P&&P.rows[e.id]?(P.rows[e.id].held?L('Held','रुका'):L('Processed','प्रोसेस')):L('Not processed','प्रोसेस नहीं');
  const opt=(a,f)=>a.map(x=>`<option value="${x}">${esc(f(x))}</option>`).join('');
  const notYet=ok.filter(e=>!P||!P.rows[e.id]||P.rows[e.id].held);
  openModal(`<h3>${mkP(mk)} · ${L('Process attendance','हाज़िरी प्रोसेस')}</h3>
   <div style="display:flex;gap:16px;flex-wrap:wrap;margin:6px 0">
    <label style="font-weight:400"><input type="radio" name="sc" value="left" checked> ${L('Not yet processed','जो प्रोसेस नहीं हुए')} (${notYet.length})</label>
    <label style="font-weight:400"><input type="radio" name="sc" value="all"> ${L('All employees','सभी कर्मचारी')} (${ok.length})</label>
    <label style="font-weight:400"><input type="radio" name="sc" value="br"> ${L('Branch','शाखा')}</label>
    <label style="font-weight:400"><input type="radio" name="sc" value="emp"> ${L('Employee','कर्मचारी')}</label></div>
   <div class="fgrid"><div><label>${L('Branch','शाखा')}</label><select class="inp" name="br">${opt(br,x=>nm('branches',x))}</select></div><div><label>${t('employees')}</label><select class="inp" name="emp">${opt(ok.map(e=>e.id),x=>nm_(x)+' · '+st(empById(x)))}</select></div></div>
   ${bad.size?`<p style="font-size:12.5px;color:var(--warn)">${bad.size} ${L('employee(s) have no shift and are left out:','कर्मचारियों की शिफ़्ट नहीं, ये छूटेंगे:')} ${[...bad].map(id=>esc(nm_(id))).join(', ')}</p>`:''}
   <p style="font-size:12px;color:var(--muted)">${L('An employee with a pending request is processed as "Held". The payroll takes only processed employees, so the rest are not held up.','जिसकी माँग लंबित है वह "रुका" प्रोसेस होगा। पेरोल सिर्फ़ प्रोसेस हुए कर्मचारियों को लेता है, बाकी नहीं अटकते।')}</p>
   <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p" data-pgo>${L('Process','प्रोसेस')}</button></div>`,
  (f,close)=>{const v=Object.fromEntries(new FormData(f));const ids=pick(v);if(!ids.length)return toast(L('Nobody to process','प्रोसेस करने को कोई नहीं'));
    const r=procSome(mk,ids);if(r)return toast(r);close();toast(ids.length+L(' employee(s) processed',' कर्मचारी प्रोसेस हुए'));render()});
  const bg=[...document.querySelectorAll('.modal-bg')].pop();if(!bg)return;
  function pick(v){return v.sc==='left'?notYet.map(e=>e.id):v.sc==='all'?ok.map(e=>e.id):v.sc==='br'?ok.filter(e=>String(e.branch)===String(v.br)).map(e=>e.id):[+v.emp]}
  const sync=()=>{const v=Object.fromEntries(new FormData(bg.querySelector('form')));bg.querySelector('[name=br]').disabled=v.sc!=='br';bg.querySelector('[name=emp]').disabled=v.sc!=='emp';bg.querySelector('[data-pgo]').textContent=L('Process','प्रोसेस')+` (${pick(v).length})`};
  bg.querySelectorAll('[name=sc],[name=br],[name=emp]').forEach(i=>i.onchange=sync);sync()}
function procSome(mk,ids){if((PAYRUN[mk]||'draft')!=='draft')return L('Payroll of this month is already run.','इस महीने का पेरोल चल चुका।');
  return withMonth(mk,()=>{const old=ATTP[mk], all=attEmps(mk), set=new Set(ids);
    const P={...(old||{}),at:TODAY_S,by:USERS[state.role].name,v:old?old.v+1:1,rows:{...((old&&old.rows)||{})}};delete P.stale;delete P.seed;
    all.filter(e=>set.has(e.id)).forEach(e=>{P.rows[e.id]=attRow(e,mk)});ATTP[mk]=P;
    const done=ids.map(id=>P.rows[id]).filter(Boolean), held=done.filter(r=>r.held).length;
    audit('Attendance','Processed',mkP(mk),`${done.length-held} processed, ${held} held, v${P.v} · ${ids.length===all.length?L('all','सभी'):ids.length+L(' chosen',' चुने')}`);return ''})}
window.procModal=procModal;window.procSome=procSome;
const _ad2=apDo;
apDo=function(k,mk){if(k==='proc'&&(PAYRUN[mk]||'draft')==='draft'){if(!can('timeoffice','E'))return toast(L('You do not have this right','यह अधिकार आपके पास नहीं'));return procModal(mk)}return _ad2.apply(this,arguments)};
})();

/* Payroll: the month is chosen from a drop-down, as in Time Office */
monthSeg=function(){const ks=Object.keys(PMON).sort().reverse();
  return `<select class="inp" data-pmsel style="max-width:220px">${ks.map(k=>`<option value="${k}" ${state.paym===k?'selected':''}>${esc(t(PMON[k].k))}</option>`).join('')}</select>`};
document.addEventListener('change',e=>{const s=e.target.closest&&e.target.closest('[data-pmsel]');if(!s)return;state.paym=s.value;state.payview=null;render()});
