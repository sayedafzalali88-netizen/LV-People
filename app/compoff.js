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
  const sync=()=>{const sc0=bg.querySelector('[name=sc]:checked').value;bg.querySelector('[name=br]').disabled=sc0!=='br';bg.querySelector('[name=emp]').disabled=sc0!=='emp';const v=Object.fromEntries(new FormData(bg.querySelector('form')));bg.querySelector('[data-pgo]').textContent=L('Process','प्रोसेस')+` (${pick(v).length})`};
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

/* Payroll: unprocess in every step, in the reverse order of processing */
(function(){
const nextM=mk=>{const d=new Date(+mk.slice(0,4),+mk.slice(5,7),1);return d.getFullYear()+'-'+pad(d.getMonth()+1)};
const PS=mk=>(PAY||[]).filter(p=>p.cat==='payroll'&&p.mk===mk);
const moved=p=>['Payment Pending','Partially Paid','Paid'].includes(p.status);
const cnt=o=>o?Object.keys(o).length:0;
const LINE={arr:['ATTC-'],inc:['INC-'],alw:['ALW-']};
const OTK={otprev:x=>x.kind==='OT'&&(x.arr||x.mk<x.postMk),otnow:x=>x.kind==='OT'&&!x.arr,off:x=>x.kind!=='OT'};
const posted=(k,mk)=>OTL.filter(x=>x.postMk===mk&&x.posted&&(k==='otprev'?(x.kind==='OT'&&(x.arr||x.mk<mk)):k==='otnow'?(x.kind==='OT'&&!x.arr&&x.mk===mk):x.kind!=='OT'));
const lines=(k,mk)=>ADJ.filter(x=>x.mk===mk&&x.ref&&LINE[k].some(pf=>x.ref.startsWith(pf)));
const TITLE={arr:()=>L('Attendance correction (amount)','हाज़िरी करेक्शन (रकम)'),inc:()=>L('Salary revision arrear','वेतन संशोधन एरियर'),alw:()=>L('Attendance allowance','हाज़िरी भत्ता'),otprev:()=>L('Overtime of earlier months (amount)','पिछले महीनों का ओवरटाइम'),otnow:()=>L('Overtime of this month (amount)','इस महीने का ओवरटाइम'),off:()=>L('Weekly off / holiday extra pay (amount)','अवकाश / छुट्टी का एक्स्ट्रा पे'),run:()=>L('Process salary','सैलरी प्रोसेस'),verify:()=>L('Verify salary','सैलरी वेरिफ़ाई'),publish:()=>L('Publish salary (payslips)','सैलरी पब्लिश')};

const _ps=pslState;
pslState=function(mk){const S=_ps.apply(this,arguments);try{if(!S.E)return S;
  S.steps.forEach(st=>{const k=st.k;let has=false,lbl=L('Unprocess','अनप्रोसेस');
    if(LINE[k])has=lines(k,mk).length>0;
    else if(OTK[k])has=posted(k,mk).length>0;
    else if(k==='run')has=S.locked&&S.ran.length>0;
    else if(k==='verify'){has=S.ran.some(e=>salVer(mk,e.id));lbl=L('Unverify','अनवेरिफ़ाई')}
    else if(k==='publish')has=S.ran.some(e=>isPub(e.id,mk));
    if(has)Object.assign(st,{cfg2:lbl,cfg2k:'unp-'+k})})}catch(e){console.warn('payroll unprocess',e)}return S};

function blockWhy(k,mk){const w=[];const nx=nextM(mk);
  if(['arr','inc','alw','otprev','otnow','off','run'].includes(k)&&PAYRUN[nx]&&PAYRUN[nx]!=='draft')w.push(L(`${mkP(nx)} salary is processed → first unprocess ${mkP(nx)}`,`${mkP(nx)} की सैलरी प्रोसेस है → पहले ${mkP(nx)} अनप्रोसेस करें`));
  if(['arr','inc','alw','otprev','otnow','off'].includes(k)&&(PAYRUN[mk]||'draft')!=='draft')w.push(L('The salary of this month is processed → first unprocess "Process salary"','इस महीने की सैलरी प्रोसेस है → पहले "सैलरी प्रोसेस" अनप्रोसेस करें'));
  if(k==='run'){if(cnt(PUB[mk]))w.push(L('Payslips are published → first unpublish (Publish salary step)','पे-स्लिप प्रकाशित हैं → पहले पब्लिश वाले स्टेप में वापस लें'));
    if(cnt(PVER[mk]))w.push(L('Salary is verified → first unverify (Verify salary step)','सैलरी वेरिफ़ाई है → पहले वेरिफ़ाई वाले स्टेप में अनवेरिफ़ाई करें'));
    const m=PS(mk).filter(moved).length;if(m)w.push(m+L(' employee(s) have salary released (bank file / UTR): cannot unprocess',' कर्मचारियों की सैलरी रिलीज़ (बैंक फ़ाइल / UTR): अनप्रोसेस नहीं हो सकता'))}
  return w}
const warnModal=(title,w)=>openModal(`<h3>${title}</h3><div style="background:var(--warn-bg,#fff4e5);border-left:3px solid var(--warn);padding:8px 10px;border-radius:6px;font-size:13px"><b>${L('Cannot unprocess now','अभी अनप्रोसेस नहीं हो सकता')}</b>${w.map(x=>`<div>• ${x}</div>`).join('')}</div><div class="acts"><button type="button" class="btn btn-o" data-close>${L('Close','बंद करें')}</button></div>`,(f,c)=>c());

function monthModal(k,mk,doIt,extra){const t0=mkP(mk)+' · '+TITLE[k]();
  openModal(`<h3>${t0} · ${L('Unprocess','अनप्रोसेस')}</h3>${extra||''}<div><label>${L('Reason (required)','कारण (ज़रूरी)')}</label><input class="inp" name="why"></div>
   <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p" style="background:var(--bad);border-color:var(--bad)">${L('Unprocess','अनप्रोसेस')}</button></div>`,
  (f,close)=>{const why=String(new FormData(f).get('why')||'').trim();if(!why)return toast(L('Write the reason','कारण लिखें'));doIt(why);close();render()})}

function scopeModal(k,mk,emps,doIt,note){const br=[...new Set(emps.map(e=>e.branch).filter(x=>x!=null))];
  const opt=(a,f)=>a.map(x=>`<option value="${x}">${esc(f(x))}</option>`).join('');
  openModal(`<h3>${mkP(mk)} · ${TITLE[k]()} · ${k==='verify'?L('Unverify','अनवेरिफ़ाई'):L('Unprocess','अनप्रोसेस')}</h3>
   <div style="display:flex;gap:16px;flex-wrap:wrap;margin:6px 0"><label style="font-weight:400"><input type="radio" name="sc" value="all" checked> ${L('All','सभी')} (${emps.length})</label><label style="font-weight:400"><input type="radio" name="sc" value="br"> ${L('Branch','शाखा')}</label><label style="font-weight:400"><input type="radio" name="sc" value="emp"> ${L('Employee','कर्मचारी')}</label></div>
   <div class="fgrid"><div><label>${L('Branch','शाखा')}</label><select class="inp" name="br">${opt(br,x=>nm('branches',x))}</select></div><div><label>${t('employees')}</label><select class="inp" name="emp">${opt(emps.map(e=>e.id),x=>nm_(x))}</select></div></div>
   <div style="margin-top:8px"><label>${L('Reason (required)','कारण (ज़रूरी)')}</label><input class="inp" name="why"></div><p style="font-size:12px;color:var(--muted)">${note||''}</p>
   <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p" style="background:var(--bad);border-color:var(--bad)" data-sgo></button></div>`,
  (f,close)=>{const v=Object.fromEntries(new FormData(f)), why=String(v.why||'').trim();if(!why)return toast(L('Write the reason','कारण लिखें'));
    const ids=pick(v);if(!ids.length)return toast(L('Nobody chosen','कोई नहीं चुना'));doIt(ids,why);close();render()});
  const bg=[...document.querySelectorAll('.modal-bg')].pop();if(!bg)return;
  function pick(v){return(v.sc==='all'?emps:v.sc==='br'?emps.filter(e=>String(e.branch)===String(v.br)):emps.filter(e=>e.id===+v.emp)).map(e=>e.id)}
  const sync=()=>{const sc0=bg.querySelector('[name=sc]:checked').value;bg.querySelector('[name=br]').disabled=sc0!=='br';bg.querySelector('[name=emp]').disabled=sc0!=='emp';const v=Object.fromEntries(new FormData(bg.querySelector('form')));bg.querySelector('[data-sgo]').textContent=(k==='verify'?L('Unverify','अनवेरिफ़ाई'):L('Unprocess','अनप्रोसेस'))+` (${pick(v).length})`};
  bg.querySelectorAll('[name=sc],[name=br],[name=emp]').forEach(i=>i.onchange=sync);sync()}

function pslUnp(k,mk){if(!can('payroll','E'))return toast(L('You do not have this right','यह अधिकार आपके पास नहीं'));
  const S=pslState(mk), t0=mkP(mk)+' · '+TITLE[k]()+' · '+L('Unprocess','अनप्रोसेस');
  if(k==='publish'){const em=S.ran.filter(e=>isPub(e.id,mk));if(!em.length)return toast(L('Nothing to unprocess','अनप्रोसेस करने को कुछ नहीं'));
    return scopeModal(k,mk,em,(ids,why)=>{ids.forEach(id=>{delete PUB[mk][id];PUBH.push({mk,emp:id,act:'Unpublished',at:TODAY_S,by:USERS[state.role].name,why});notify([id],`${L('Your payslip for','आपकी पे-स्लिप')} ${mkP(mk)} ${L('was withdrawn','वापस ली गई')}: ${why}`,{page:'payroll',tab:'mine'},'unpub'+mk+'-'+(++seq))});
      audit('Payslip','Unpublished',mkP(mk),`${ids.length} ${L('employee(s)','कर्मचारी')} · ${why}`);toast(ids.length+L(' payslip(s) withdrawn',' पे-स्लिप वापस'))},L('The employees are told that the payslip was withdrawn.','कर्मचारियों को बताया जाएगा कि पे-स्लिप वापस ली गई।'))}
  if(k==='verify'){const all=S.ran.filter(e=>salVer(mk,e.id));if(!all.length)return toast(L('Nothing to unprocess','अनप्रोसेस करने को कुछ नहीं'));
    const hold=e=>isPub(e.id,mk)||PS(mk).some(p=>p.emp===e.id&&moved(p)), em=all.filter(e=>!hold(e)), kept=all.length-em.length;
    if(!em.length)return warnModal(t0,[L('Payslips are published or salary is released for everyone → unpublish / release first','सबकी पे-स्लिप प्रकाशित है या सैलरी रिलीज़ है → पहले वापस लें')]);
    return scopeModal(k,mk,em,(ids,why)=>{ids.forEach(id=>{if(PVER[mk])delete PVER[mk][id]});audit('Salary','Unverified',mkP(mk),`${ids.length} ${L('employee(s)','कर्मचारी')} · ${why}`);toast(ids.length+L(' unverified',' अनवेरिफ़ाई'))},kept?kept+L(' employee(s) with a published payslip or released salary are not listed.',' कर्मचारी (पे-स्लिप प्रकाशित / सैलरी रिलीज़) सूची में नहीं।'):'')}
  const w=blockWhy(k,mk);if(w.length)return warnModal(t0,w);
  if(k==='run'){const n=S.ran.length;
    return monthModal(k,mk,why=>{PAYRUN[mk]='draft';delete SNAP[mk];delete POSTED[mk];
      for(let i=PAY.length-1;i>=0;i--){const p=PAY[i];if(p.cat==='payroll'&&p.mk===mk)PAY.splice(i,1)}
      ADV.forEach(a=>{if(a.ledger&&a.ledger[mk]){delete a.ledger[mk];if(a.status==='Closed'&&a.hist&&a.hist.length&&a.hist[a.hist.length-1].act==='Fully recovered'){a.status='Disbursed';delete a.closedOn;a.hist.pop()}}});
      audit('Payroll','Unprocessed',mkP(mk),`${n} ${L('employee(s)','कर्मचारी')} · ${why}`);toast(L('Salary unprocessed','सैलरी अनप्रोसेस हुई'))},
     `<p style="font-size:13px;color:var(--muted)">${n} ${L('employee(s): the salary sheet and the payment records of this month are removed and the month goes back to Draft. The payroll run is for the whole month, so it cannot be done for one branch or one person.','कर्मचारी: इस महीने की सैलरी शीट और पेमेंट रिकॉर्ड हटेंगे और महीना Draft में लौटेगा। पेरोल पूरे महीने का चलता है, इसलिए एक शाखा या एक व्यक्ति का अलग अनप्रोसेस नहीं।')}</p>`)}
  if(LINE[k]){const ls=lines(k,mk);return monthModal(k,mk,why=>{ls.forEach(x=>{if(k==='arr'&&x.atr){const a=ATTARR.find(y=>y.id===x.atr);if(a&&a.status==='Sent')a.status='Ready'}const i=ADJ.indexOf(x);if(i>=0)ADJ.splice(i,1)});
      audit('Payroll',TITLE[k]()+' unprocessed',mkP(mk),`${ls.length} ${L('line(s)','एंट्री')} · ${why}`);toast(ls.length+L(' line(s) removed',' एंट्री हटीं'))},
     `<p style="font-size:13px;color:var(--muted)">${ls.length} ${L('line(s) are removed (also from the approval); you can Calculate again.','एंट्री हटेंगी (मंज़ूरी से भी); दोबारा Calculate कर सकते हैं।')}</p>`)}
  if(OTK[k]){const ls=posted(k,mk);return monthModal(k,mk,why=>{ls.forEach(x=>{x.posted=false;delete x.amt;delete x.postMk});audit('Overtime',TITLE[k]()+' unprocessed',mkP(mk),`${ls.length} ${L('line(s)','लाइन')} · ${why}`);toast(ls.length+L(' line(s) unprocessed',' लाइनें अनप्रोसेस'))},
     `<p style="font-size:13px;color:var(--muted)">${ls.length} ${L('approved line(s) go back to "Approved, ready"; process them again here.','मंज़ूर लाइनें "मंज़ूर, तैयार" में लौटेंगी; यहीं दोबारा प्रोसेस करें।')}</p>`)}}
window.pslUnp=pslUnp;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pslcfg^="unp-"]');if(!b)return;e.stopPropagation();e.preventDefault();window.pslUnp(b.dataset.pslcfg.slice(4),state.paym)},true);
})();

/* Payroll Step 1 list: fix a missing statutory assignment or bank detail from the list itself */
(function(){try{
let reopen=0;
document.addEventListener('click',e=>{
  if(e.target.closest&&e.target.closest('[data-close]')&&!e.target.closest('[data-pslfix]')){reopen=0;return}
  const b=e.target.closest&&e.target.closest('[data-pslfix]');if(!b)return;e.preventDefault();e.stopPropagation();
  const [k,id,mk,vw]=b.dataset.pslfix.split(':'), emp=+id, bg=b.closest('.modal-bg'), view=vw||'chk';
  if(k==='bkv'){const x=BANK[emp];if(!x||!x.pend)return;if(x.pend.by===USERS[state.role].name)return toast(L('Another person must verify this','इसे कोई और सत्यापित करे'));
    const ee=empById(emp);Object.assign(x,{holder:x.pend.holder,bank:x.pend.bank,acc:x.pend.acc,ifsc:x.pend.ifsc,ver:x.ver+1,st:'Verified',by:x.pend.by,verBy:USERS[state.role].name});Object.assign(ee,{bank:x.bank,acc:x.acc,ifsc:x.ifsc});x.pend=null;
    x.hist.push({at:TODAY_S,by:USERS[state.role].name,act:'Verified'});audit('Bank details','Verified',ee.name,'v'+x.ver);toast(t('saved'));if(bg)bg.remove();render();setTimeout(()=>pslView(view,mk),0);return}
  if(bg)bg.remove();reopen={mk,view};
  if(k==='stat')stasgModal(emp);else if(k==='bank')bankModal(emp)},true);
const _r=render;render=function(){const r=_r.apply(this,arguments);if(reopen){const m=reopen;reopen=0;setTimeout(()=>{try{pslView(m.view,m.mk)}catch(e){}},0)}return r};
}catch(e){console.error('pslfix',e)}})();

/* opening a View list first pulls what other people changed on the server, so an approval done in another login shows at once */
(function(){try{
const fresh=fn=>function(){const a=arguments, self=this, go=()=>fn.apply(self,a);
  try{if(window.LIVE&&LIVE.on&&LIVE.quickPull&&!LIVE.platform){LIVE.quickT=0;let done=0;const once=()=>{if(!done){done=1;go()}};Promise.resolve(LIVE.quickPull()).then(once,once);setTimeout(once,3000);return}}catch(e){}
  return go()};
pslView=fresh(pslView);apView=fresh(apView);
}catch(e){console.error('fresh view',e)}})();

/* moving to another page or tab pulls what others changed (about 2 seconds), and the open page refreshes itself every 20 seconds */
(function(){try{
const pull=()=>{try{if(window.LIVE&&LIVE.on&&LIVE.quickPull&&!LIVE.platform){LIVE.quickT=0;LIVE.quickPull()}}catch(e){}};
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#nav button,#nav a,.tabs button,[data-p],[data-mst],[data-ibc],[data-ibg],[data-ltab],[data-paytab],[data-ibgo]');if(t)setTimeout(pull,300)},true);
setInterval(()=>{if(!document.hidden&&!document.querySelector('.modal-bg'))pull()},20000);
}catch(e){console.error('nav pull',e)}})();


/* Payroll: who is held after the salary run, why, and the fix from the same list */
(function(){try{
window.pslHeldIds=mk=>{try{return PAYRUN[mk]&&PAYRUN[mk]!=='draft'?(HOLD[mk]||[]).filter(id=>!HOLDREL[mk+'|'+id]):[]}catch(e){return []}};
window.heldWhy=(e,mk)=>{const w=[];try{
  const r=ATTP[mk]&&ATTP[mk].rows[e.id];if(r&&r.held)w.push({k:'att',t:L('Attendance held','हाज़िरी रुकी'),d:r.why||L('Attendance is not settled','हाज़िरी तय नहीं')});
  if(!statAt(e,mk))w.push({k:'stat',t:L('Statutory not assigned','statutory असाइन नहीं'),d:L('No PF / ESIC / PT / TDS rule for this employee, so the salary cannot be worked out correctly.','इस कर्मचारी का PF / ESIC / PT / TDS नियम नहीं है, इसलिए सैलरी सही नहीं बन सकती।')});
  if(!bankOk(e.id)){const x=BANK[e.id];w.push({k:'bank',t:L('Bank not verified','बैंक सत्यापित नहीं'),d:x&&x.pend?L('Bank details are entered and wait for another person to verify them.','बैंक विवरण भरा है, कोई और सत्यापित करे।'):L('Bank details are not entered.','बैंक विवरण नहीं भरा।')})}
  if(autoOn('hold'))letterPend(e).forEach(l=>w.push({k:'letter',id:l.id,t:`${l.type} ${l.no}`,d:`${L('Sent','भेजा')} ${fmtS(l.date)}. ${L('The employee has not acknowledged it.','कर्मचारी ने पावती नहीं दी।')}`}));
  const sh=shRec(e.id,mk);if(sh&&!sh.auto)w.push({k:'manual',t:L('Salary hold','सैलरी होल्ड'),d:`${sh.reason||''}${sh.remark?' · '+sh.remark:''}`})}catch(x){}
  return w};
function heldModal(id,mk){const e=empById(id), w=heldWhy(e,mk), E=can('payroll','E');
  const b=(l,a)=>`<button type="button" class="btn btn-p btn-s" data-pslfix="${a}:${id}:${mk}:run">${l}</button>`;
  const act=x=>{if(!E)return '';
    if(x.k==='stat')return statPend(id)?apSt(L('Waiting for approval','मंज़ूरी का इंतज़ार'),'p-warn'):b(L('Assign statutory','statutory असाइन करें'),'stat');
    if(x.k==='bank'){const y=BANK[id];if(y&&y.pend)return y.pend.by===USERS[state.role].name?apSt(L('Another person must verify','कोई और सत्यापित करे'),'p-warn'):b(L('Verify bank','बैंक सत्यापित करें'),'bkv');return b(y?L('Update bank','बैंक अपडेट करें'):L('Add bank details','बैंक विवरण भरें'),'bank')}
    if(x.k==='letter')return `<button type="button" class="btn btn-p btn-s" data-heldack="${x.id}:${id}:${mk}">${L('Acknowledge for the employee','कर्मचारी की तरफ़ से पावती')}</button>`;
    if(x.k==='att')return `<button type="button" class="btn btn-o btn-s" data-heldgo="timeoffice">${L('Open Time Office','Time Office खोलें')}</button>`;
    return `<small style="color:var(--muted)">${L('Released from Payments › Held salary','Payments › Held salary से रिलीज़')}</small>`};
  let net='';try{net=inr(calc(e,mk).net)}catch(x){}
  openModal(`<h3>${esc(e.name)} · ${mkP(mk)} · ${L('salary held','सैलरी रुकी')}</h3>${net?`<p style="font-size:13px;color:var(--muted)">${L('Net pay','हाथ में')} ${net}. ${L('It is released the moment every reason below is cleared.','नीचे के हर कारण के ख़त्म होते ही यह रिलीज़ होती है।')}</p>`:''}
   ${w.map((x,i)=>`<div class="card" style="margin:8px 0;padding:10px 12px"><b>${i+1}. ${esc(x.t)}</b><div style="font-size:12.5px;color:var(--muted);margin:3px 0 7px">${esc(x.d||'')}</div>${act(x)}</div>`).join('')||`<p>${L('Nothing is holding this salary now. It is released on the next screen refresh.','अब कुछ नहीं रोक रहा। अगली स्क्रीन पर रिलीज़ हो जाएगी।')}</p>`}
   <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button></div>`,(f,c)=>c())}
function ackModal(lid,id,mk){const l=LETTERS.find(x=>x.id===lid);if(!l)return;
  const bg=openModal(`<h3>${L('Acknowledge for the employee','कर्मचारी की तरफ़ से पावती')}</h3><p style="font-size:13px">${esc(l.type)} ${esc(l.no)} · ${esc(empById(l.emp).name)}</p><label>${L('Reason (required, kept in the history)','कारण (ज़रूरी, इतिहास में रहेगा)')}</label><textarea class="inp" id="hack" rows="2"></textarea><div id="me" style="color:var(--bad);font-size:12px;margin-top:6px"></div>
   <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button type="button" class="btn btn-p" id="hackgo">${L('Acknowledge','पावती दें')}</button></div>`,(f,c)=>c());
  bg.querySelector('#hackgo').onclick=()=>{const r=bg.querySelector('#hack').value.trim();if(!r)return bg.querySelector('#me').textContent=t('cr_remark_req');
    l.ack=TODAY_S;l.ackFor={by:USERS[state.role].name,byId:me(),reason:r,at:TODAY_S};audit('Letters','Acknowledged on behalf',l.no,`${empById(l.emp).name} · ${r}`);bg.remove();toast(t('saved'));render();setTimeout(()=>pslView('run',mk),0)}}
document.addEventListener('click',e=>{const t_=e.target.closest&&e.target.closest('[data-pslheld],[data-heldack],[data-heldgo]');if(!t_)return;e.preventDefault();e.stopPropagation();
  if(t_.dataset.pslheld){const [id,mk]=t_.dataset.pslheld.split(':');const bg=t_.closest('.modal-bg');if(bg)bg.remove();heldModal(+id,mk);return}
  if(t_.dataset.heldack){const [l,id,mk]=t_.dataset.heldack.split(':');const bg=t_.closest('.modal-bg');if(bg)bg.remove();ackModal(+l,+id,mk);return}
  if(t_.dataset.heldgo){const bg=t_.closest('.modal-bg');if(bg)bg.remove();state.page=t_.dataset.heldgo;render()}},true);
}catch(e){console.error('held view',e)}})();
/* Verify salary: open a review window first (days, deductions, net per employee), then verify */
(function(){try{
const _pd=pslDo;
window.pslVerifyModal=function(mk){
 const E_=id=>esc(nm_(id)), S=pslState(mk), keys=Object.keys(PMON), pk=keys[keys.indexOf(mk)-1];
 const rows=S.ran.filter(e=>!salVer(mk,e.id)).map(e=>{const c=apSafe(()=>calc(e,mk),null),p=pk?apSafe(()=>calc(e,pk),null):null;return{e,c,d:c&&p?c.net-p.net:null}}).filter(r=>r.c);
 if(!rows.length)return toast(L('Nothing waiting to verify','वेरिफ़ाई के लिए कुछ बाकी नहीं'));
 const tn=rows.reduce((a,r)=>a+r.c.net,0), td=rows.reduce((a,r)=>a+r.c.ded,0);
 const ln=(l,v)=>v?`<tr><td>${l}</td><td class="r">${inr(v)}</td></tr>`:'';
 const br=r=>{const c=r.c;return `<table style="width:auto;min-width:420px"><tr><th colspan="2">${L('Earnings','कमाई')}</th></tr>${ln(t('basic'),c.basic)}${ln(t('hra'),c.hra)}${ln(t('special'),c.special)}${ln(L('Variable / others','वेरिएबल / अन्य'),(c.pgp||0)+(c.pli||0)+(c.oth||0)+(c.ret||0)+(c.inc||0)+(c.otA||0))}${ln(L('Additions','जोड़'),c.adjA)}<tr><th colspan="2">${L('Deductions','कटौती')}</th></tr>${ln('PF',c.pf)}${ln('ESIC',c.esi)}${ln('PT',c.pt)}${ln('TDS',c.tds)}${ln('LWF',c.lwf)}${ln(L('Advance','एडवांस'),c.adv)}${ln(L('Other deductions','अन्य कटौती'),c.adjD)}</table>`};
 const bg=openModal(`<h3>${L('Verify salary','सैलरी वेरिफ़ाई')} · ${mkP(mk)}</h3>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0"><span class="pill p-warn">${L('Waiting','बाकी')} ${rows.length}</span><span class="pill p-ok">${L('Total net','कुल नेट')} ${inr(tn)}</span><span class="pill p-warn">${L('Total deductions','कुल कटौती')} ${inr(td)}</span><input id="vq" placeholder="${L('Search employee','कर्मचारी खोजें')}" style="margin-left:auto;max-width:220px"></div>
  <div style="max-height:52vh;overflow:auto"><table class="tbl"><thead><tr><th><input type="checkbox" id="vall"></th><th>${t('employees')}</th><th>${L('Paid days','भुगतान दिन')}</th><th class="r">${L('Gross','ग्रॉस')}</th><th class="r">${L('Deductions','कटौती')}</th><th class="r">${L('Net take home','हाथ में')}</th><th>${L('vs last month','पिछले माह से')}</th><th></th></tr></thead><tbody>${rows.map(r=>`<tbody class="vr" data-n="${esc((r.e.name||'')+' '+(r.e.code||''))}"><tr><td><input type="checkbox" class="vc" value="${r.e.id}"></td><td>${E_(r.e.id)}</td><td>${r.c.paidDays} / ${r.c.days}</td><td class="r">${inr(r.c.gross)}</td><td class="r">${inr(r.c.ded)}</td><td class="r"><b>${inr(r.c.net)}</b></td><td>${r.d==null?'—':r.d===0?'<span class="pill p-ok">'+L('same','वही')+'</span>':'<span class="pill p-warn">'+(r.d>0?'+':'−')+inr(Math.abs(r.d))+'</span>'}</td><td><button type="button" class="btn btn-o vb" data-id="${r.e.id}">${L('Breakup','ब्रेकअप')}</button></td></tr><tr class="vd" data-id="${r.e.id}" style="display:none"><td></td><td colspan="7">${br(r)}</td></tr></tbody>`).join('')}</tbody></table></div>
  <label style="display:block;margin:10px 0"><input type="checkbox" id="vrev"> ${L('I have reviewed all employees','मैंने सभी कर्मचारी देख लिए हैं')}</label>
  <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button type="button" class="btn btn-p" id="vsel" disabled>${L('Verify selected','चुने हुए वेरिफ़ाई')} (0)</button><button type="button" class="btn btn-p" id="vallb" disabled>${L('Verify all','सब वेरिफ़ाई')} (${rows.length})</button></div>`,()=>{});
 bg.querySelector('.modal').style.maxWidth='min(1100px,96vw)';
 const q=s=>bg.querySelector(s), qa=s=>[...bg.querySelectorAll(s)];
 const upd=()=>{const n=qa('.vc:checked').length;q('#vsel').disabled=!n;q('#vsel').textContent=L('Verify selected','चुने हुए वेरिफ़ाई')+' ('+n+')';q('#vallb').disabled=!q('#vrev').checked};
 qa('.vc').forEach(c=>c.onchange=upd);q('#vrev').onchange=upd;
 q('#vall').onchange=e=>{qa('.vc').forEach(c=>{if(c.closest('.vr').style.display!=='none')c.checked=e.target.checked});upd()};
 qa('.vb').forEach(b=>b.onclick=()=>{const d=bg.querySelector('.vd[data-id="'+b.dataset.id+'"]');d.style.display=d.style.display==='none'?'':'none'});
 q('#vq').oninput=e=>{const v=e.target.value.toLowerCase();qa('.vr').forEach(r=>r.style.display=r.dataset.n.toLowerCase().includes(v)?'':'none')};
 const go=ids=>{if(!pslCanVerify())return toast(L('You are not authorised to verify','आप वेरिफ़ाई के लिए अधिकृत नहीं'));PVER[mk]=PVER[mk]||{};ids.forEach(id=>{if(!salVer(mk,id))PVER[mk][id]={at:TODAY_S,by:nm_(me())}});audit('Salary','Verified',mkP(mk),ids.length+' employee(s)');bg.remove();toast(ids.length+L(' employee(s) verified',' कर्मचारी वेरिफ़ाई हुए'));render()};
 q('#vsel').onclick=()=>go(qa('.vc:checked').map(c=>+c.value));
 q('#vallb').onclick=()=>go(rows.map(r=>r.e.id));
};
pslDo=function(k,mk){if(k==='verify'){if(!pslCanVerify())return toast(L('You are not authorised to verify','आप वेरिफ़ाई के लिए अधिकृत नहीं'));return pslVerifyModal(mk)}return _pd(k,mk)};
}catch(e){console.error('verify modal',e)}})();
/* Step 10 bank file: choose Salary / Final settlement / Both. Advances are not part of the salary bank file. */
(function(){try{
const _pd2=pslDo;
pslDo=function(k,mk){
 if(k==='bank'){
  if(!pslCanRelease())return toast(L('Only HR, Admin or Accounts can release','सिर्फ़ HR, Admin या Accounts रिलीज़ कर सकते हैं'));
  const ok=p=>p.status==='Approved'&&bankOk(p.emp)&&(p.cat!=='payroll'||(p.mk===mk&&(!salNeedVer(p.mk)||salVer(p.mk,p.emp))));
  const n=c=>PAY.filter(p=>p.cat===c&&ok(p)).length, ns=n('payroll'), nf=n('fs');
  if(!ns&&!nf)return toast(L('Nothing is ready for a bank file','बैंक फ़ाइल के लिए कुछ तैयार नहीं'));
  const opt=(v,l,c)=>`<label style="display:block;margin:6px 0;padding:8px 10px;border:1px solid var(--line,#d8dee3);border-radius:8px"><input type="radio" name="bc" value="${v}" ${c?'checked':''}> ${l}</label>`;
  const bg=openModal(`<h3>${L('Create bank file','बैंक फ़ाइल बनाएँ')} · ${mkP(mk)}</h3><p style="color:var(--muted);margin:0 0 6px">${L('Which payments go in this file?','इस फ़ाइल में कौन से भुगतान जाएँगे?')}</p>
   ${opt('both',L('Both','दोनों')+` (${ns+nf})`,1)}${opt('payroll',L('Salary only','सिर्फ़ सैलरी')+` (${ns})`,0)}${opt('fs',L('Final settlement only','सिर्फ़ फ़ाइनल सेटलमेंट')+` (${nf})`,0)}
   <small style="color:var(--muted)">${L('Advances are not here. They are paid from Payments, on their own.','एडवांस यहाँ नहीं हैं। वे Payments से अलग भुगतान होते हैं।')}</small>
   <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${L('Create file','फ़ाइल बनाएँ')}</button></div>`,(f,close)=>{
    const v=f.querySelector('input[name=bc]:checked').value;state.bfCats=v==='both'?['payroll','fs']:[v];state.payf=mk;close();bankFile()});
  bg.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>bg.remove());
  return}
 return _pd2(k,mk)};
}catch(e){console.error('bank scope',e)}})();
/* Step 10: Unrelease. Only salary still in a bank file with no UTR can be taken back. A UTR (or any paid amount) blocks it. */
(function(){try{
const PS=mk=>(PAY||[]).filter(p=>p.cat==='payroll'&&p.mk===mk&&['Payment Pending','Partially Paid','Paid'].includes(p.status));
const hasUtr=p=>!!(p.utr||(p.utrHist&&p.utrHist.length)||p.paid>0||p.status==='Paid'||p.status==='Partially Paid');
const _ps3=pslState;
pslState=function(mk){const S=_ps3.apply(this,arguments);try{const st=S.steps&&S.steps.find(s=>s.k==='release');if(st&&S.E&&PS(mk).length)Object.assign(st,{cfg2:L('Unrelease','अनरिलीज़'),cfg2k:'unp-release'})}catch(e){}return S};
const _pu=window.pslUnp;
window.pslUnp=pslUnp=function(k,mk){
 if(k!=='release')return _pu.apply(this,arguments);
 if(!can('payroll','E'))return toast(L('You do not have this right','यह अधिकार आपके पास नहीं'));
 if(!pslCanRelease())return toast(L('Only HR, Admin or Accounts can unrelease','सिर्फ़ HR, Admin या Accounts अनरिलीज़ कर सकते हैं'));
 const rows=PS(mk);if(!rows.length)return toast(L('Nothing to unrelease','अनरिलीज़ करने को कुछ नहीं'));
 const bg=openModal(`<h3>${mkP(mk)} · ${L('Unrelease salary','सैलरी अनरिलीज़')}</h3>
  <p style="margin:0 0 6px;color:var(--muted)">${L('Takes the salary back out of the bank file. Only salary with no UTR can be taken back.','सैलरी को बैंक फ़ाइल से वापस लेता है। सिर्फ़ वही सैलरी जिसका UTR नहीं डला।')}</p>
  <div style="max-height:46vh;overflow:auto"><table class="tbl"><thead><tr><th><input type="checkbox" id="ura"></th><th>${t('employees')}</th><th class="r">${L('Net pay','हाथ में')}</th><th>${L('Bank file','बैंक फ़ाइल')}</th><th>${t('status')}</th></tr></thead><tbody>${rows.map(p=>`<tr><td><input type="checkbox" class="urc" value="${p.id}"></td><td>${esc(nm_(p.emp))}</td><td class="r">${inr(p.amount)}</td><td>${esc(p.bf||'—')}</td><td>${hasUtr(p)?`<span class="pill p-ok">UTR ${esc(p.utr||'—')}</span>`:`<span class="pill p-warn">${L('UTR awaited','UTR बाकी')}</span>`}</td></tr>`).join('')}</tbody></table></div>
  <div id="ure" style="color:var(--bad,#b42318);font-size:13px;margin-top:6px"></div>
  <div style="margin-top:8px"><label>${L('Reason (required)','कारण (ज़रूरी)')}</label><input class="inp" name="why"></div>
  <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${L('Unrelease selected','चुने हुए अनरिलीज़')}</button></div>`,(f,close)=>{
   const ids=[...f.querySelectorAll('.urc:checked')].map(c=>+c.value), why=(f.querySelector('[name=why]').value||'').trim(), er=f.querySelector('#ure');
   if(!ids.length){er.textContent=L('Select at least one employee','कम से कम एक कर्मचारी चुनें');return}
   const sel=rows.filter(p=>ids.includes(p.id)), bad=sel.filter(hasUtr);
   if(bad.length){er.textContent=bad.map(p=>nm_(p.emp)+': '+L('UTR already registered','UTR पहले से दर्ज है')+(p.utr?' ('+p.utr+')':'')).join(' · ')+'. '+L('Cannot unrelease these. Uncheck them.','इन्हें अनरिलीज़ नहीं कर सकते। इनका टिक हटाएँ।');return}
   if(!why){er.textContent=t('e_req');return}
   sel.forEach(p=>{const bf=p.bf;p.status='Approved';p.bf='';p.method='';payHist(p,'Unreleased',(bf?bf+' · ':'')+why)});
   audit('Payment','Unreleased',mkP(mk),sel.length+' · '+why);close();toast(sel.length+L(' salary unreleased',' सैलरी अनरिलीज़ हुई'));render()});
 bg.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>bg.remove());
 bg.querySelector('#ura').onchange=e=>bg.querySelectorAll('.urc').forEach(c=>c.checked=e.target.checked);
};
}catch(e){console.error('unrelease',e)}})();
/* Payments page: "why not paid yet" column, held people listed, Record UTR as a pop-up (download pending list, fill UTR, upload) */
(function(){try{
window.payWhy=p=>{if(p.status==='Paid')return '';
 if(p.status==='Held')return L('Bank details not verified','बैंक विवरण सत्यापित नहीं');
 if(p.status==='Failed')return L('Payment failed. Bank side must be verified, then retry','भुगतान विफल। बैंक जाँच के बाद दोबारा');
 if(p.status==='Payment Pending')return L('In bank file ','बैंक फ़ाइल में ')+(p.bf||'')+' · '+L('UTR not recorded yet','UTR दर्ज नहीं');
 if(p.status==='Partially Paid')return L('Part paid, balance not paid','आंशिक भुगतान, बाकी नहीं');
 if(p.cat==='payroll'&&salNeedVer(p.mk)&&!salVer(p.mk,p.emp))return L('Salary not verified yet','सैलरी वेरिफ़ाई नहीं');
 return L('Not in a bank file yet','अभी बैंक फ़ाइल में नहीं')};
window.payHeldRows=(mk,cat)=>{if(cat&&cat!=='payroll')return '';let ids=[];try{ids=pslHeldIds(mk)}catch(e){}
 const have=new Set(PAY.filter(p=>p.cat==='payroll'&&p.mk===mk).map(p=>p.emp));
 return ids.filter(id=>!have.has(id)).map(id=>{const e=empById(id);if(!e)return '';const w=heldWhy(e,mk);
  return `<tr><td><b>${esc(nm_(id))}</b></td><td>${L('Salary','सैलरी')} ${monthLbl(mk)}</td><td>—</td><td>${inr(0)}</td><td>—</td><td><span class="pill p-bad">${L('Held','रुका हुआ')}</span></td><td style="font-size:12px;color:var(--muted)">${esc(w.map(x=>x.t).join(' · ')||L('Salary held','सैलरी होल्ड'))}</td><td>—</td><td></td></tr>`}).join('')};
const ok=(p,mk,cat)=>['Payment Pending','Approved'].includes(p.status)&&payOut(p)>0&&bankOk(p.emp)&&(p.cat!=='payroll'||(!salNeedVer(p.mk)||salVer(p.mk,p.emp)));
window.utrModal=function(){
 const mkOpts=Object.keys(PMON).filter(k=>PAY.some(p=>p.cat==='payroll'&&p.mk===k)||k===state.paym);
 const cur=state.payf||state.paym;
 const bg=openModal(`<h3>${L('Record UTR','UTR दर्ज करें')}</h3>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><div style="flex:1"><label>${L('Month','महीना')}</label><select class="inp" id="um">${mkOpts.map(k=>`<option value="${k}" ${k===cur?'selected':''}>${mkP(k)}</option>`).join('')}</select></div><div style="flex:1"><label>${L('For','किसलिए')}</label><select class="inp" id="uc"><option value="">${L('Salary + Final settlement','सैलरी + फ़ाइनल सेटलमेंट')}</option><option value="payroll">${L('Salary only','सिर्फ़ सैलरी')}</option><option value="fs">${L('Final settlement only','सिर्फ़ फ़ाइनल सेटलमेंट')}</option></select></div></div>
  <div class="card" style="margin:8px 0"><b>${L('1. Download the pending list','1. बाकी की लिस्ट डाउनलोड करें')}</b><br><small id="ucnt"></small><div style="margin-top:6px"><button type="button" class="btn btn-o btn-s" id="udl">${L('Download pending list','लिस्ट डाउनलोड')}</button></div></div>
  <div class="card" style="margin:8px 0"><b>${L('2. Fill the UTR column and upload it','2. UTR भरकर अपलोड करें')}</b><br><small>${L('Blank UTR rows are skipped. You can also type a UTR in the list below.','खाली UTR वाली लाइनें छूट जाएँगी। नीचे की लिस्ट में खुद भी UTR लिख सकते हैं।')}</small><div style="margin-top:6px"><input type="file" id="uf" accept=".csv,text/csv"> <small>${L('Date of payment','भुगतान की तारीख़')}: <input type="date" id="ud" value="${TODAY_S}" max="${TODAY_S}"></small></div></div>
  <div style="max-height:34vh;overflow:auto"><table class="tbl"><thead><tr><th>${t('employees')}</th><th>${L('For','किसलिए')}</th><th class="r">${L('Amount','राशि')}</th><th>UTR</th><th>${L('Check','जाँच')}</th></tr></thead><tbody id="ub"></tbody></table></div>
  <div id="ue" style="color:var(--bad,#b42318);font-size:13px;margin-top:6px"></div>
  <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p" id="us">${t('save')}</button></div>`,()=>{});
 bg.querySelector('.modal').style.maxWidth='min(900px,96vw)';
 bg.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>bg.remove());
 const q=s=>bg.querySelector(s);let rows=[];
 const load=()=>{const mk=q('#um').value,c=q('#uc').value;rows=PAY.filter(p=>(p.cat==='payroll'?p.mk===mk:p.cat==='fs')&&(!c||p.cat===c)&&ok(p)); rows.forEach(paySync);rows=rows.filter(p=>ok(p));
  q('#ucnt').textContent=rows.length+L(' payment(s) are waiting for a UTR',' भुगतान UTR का इंतज़ार कर रहे हैं');
  q('#ub').innerHTML=rows.map(p=>`<tr data-id="${p.id}"><td>${esc(nm_(p.emp))}</td><td>${p.cat==='payroll'?L('Salary','सैलरी'):L('Final settlement','फ़ाइनल सेटलमेंट')}</td><td class="r">${inr(payOut(p))}</td><td><input class="inp ui" style="min-width:150px"></td><td class="uk"></td></tr>`).join('')||`<tr><td colspan="5" style="color:var(--muted);text-align:center;padding:14px">${L('Nothing is waiting for a UTR','UTR के लिए कुछ बाकी नहीं')}</td></tr>`;
  q('#ub').querySelectorAll('.ui').forEach(i=>i.oninput=chk);chk()};
 const chk=()=>{const seen={};let bad=0,n=0;q('#ub').querySelectorAll('tr[data-id]').forEach(tr=>{const v=tr.querySelector('.ui').value.trim(),k=tr.querySelector('.uk'),id=+tr.dataset.id;
   if(!v){k.innerHTML='';return}n++;const l=v.toLowerCase(), dup=PAY.find(x=>x.id!==id&&x.utr&&x.utr.toLowerCase()===l);
   if(dup||seen[l]){bad++;k.innerHTML=`<span class="pill p-bad">${L('Duplicate UTR','UTR दोहराया')}</span>`}else{seen[l]=1;k.innerHTML=`<span class="pill p-ok">OK</span>`}});
  q('#us').textContent=t('save')+' ('+(n-bad)+')';q('#us').disabled=!(n-bad)||bad>0;q('#ue').textContent=bad?L('Fix the duplicate UTRs first','पहले दोहराए UTR ठीक करें'):''};
 q('#um').onchange=q('#uc').onchange=load;
 q('#udl').onclick=()=>{if(!rows.length)return toast(L('Nothing is waiting for a UTR','UTR के लिए कुछ बाकी नहीं'));const mk=q('#um').value;
  csvDl(`utr-pending-${mk}.csv`,[['Payment ID','Bank file','Employee code','Name','Account','IFSC','Amount','UTR'],...rows.map(p=>{const e=empById(p.emp),b=BANK[p.emp]||{};return [p.id,p.bf||'',e&&e.code||'',nm_(p.emp),b.acc||'',b.ifsc||'',payOut(p),'']})])};
 q('#uf').onchange=e=>{const f=e.target.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{const r=csvParse(String(rd.result).replace(/^﻿/,'')),h=(r[0]||[]).map(x=>x.toLowerCase()),ci=h.indexOf('payment id'),ui=h.indexOf('utr');
   if(ci<0||ui<0)return q('#ue').textContent=L('The file must have the columns "Payment ID" and "UTR". Use the downloaded list.','फ़ाइल में "Payment ID" और "UTR" कॉलम चाहिए। डाउनलोड की गई लिस्ट ही इस्तेमाल करें।');
   let hit=0,miss=0;r.slice(1).forEach(x=>{const tr=q('#ub').querySelector('tr[data-id="'+(+x[ci])+'"]');if(!tr){if((x[ui]||'').trim())miss++;return}if((x[ui]||'').trim()){tr.querySelector('.ui').value=x[ui].trim();hit++}});chk();
   if(miss)q('#ue').textContent=miss+L(' row(s) in the file are not in this list and were ignored',' लाइनें इस लिस्ट में नहीं थीं, छोड़ दी गईं')};rd.readAsText(f)};
 q('#us').onclick=()=>{const d=q('#ud').value;if(!d||d>TODAY_S)return q('#ue').textContent=L('Payment date is not valid','भुगतान की तारीख़ सही नहीं');let n=0;
  q('#ub').querySelectorAll('tr[data-id]').forEach(tr=>{const v=tr.querySelector('.ui').value.trim();if(!v)return;const p=PAY.find(x=>x.id===+tr.dataset.id);if(!p||!ok(p))return;const a=payOut(p);
   p.paid+=a;p.method='Bank file';p.utr=v;p.date=d;p.by=USERS[state.role].name;p.status=p.paid>=p.amount?'Paid':'Partially Paid';payHist(p,p.status,`${inr(a)} · UTR ${v}`);paySync(p);n++});
  if(!n)return q('#ue').textContent=L('Enter at least one UTR','कम से कम एक UTR डालें');audit('Payment','UTR recorded',mkP(q('#um').value),n+' payment(s)');bg.remove();toast(n+L(' UTR(s) saved',' UTR दर्ज हुए'));render()};
 load();
};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-utrpop]');if(!b)return;e.preventDefault();e.stopPropagation();if(!can('payroll','E'))return toast(L('You do not have this right','यह अधिकार आपके पास नहीं'));utrModal()},true);
}catch(e){console.error('utr pop',e)}})();
{const _pd4=pslDo;pslDo=function(k,mk){if(k==='pays'){if(!can('payroll','E'))return toast(L('You do not have this right','यह अधिकार आपके पास नहीं'));state.payf=mk;return utrModal()}return _pd4(k,mk)}}
/* Payroll state that was kept only in the browser: verified, published, salary snapshot, publish log. Now saved on the server, so every person sees the same. */
try{['PVER','PUB','PUBH','SNAP'].forEach(n=>{if(!DATASTORES.includes(n))DATASTORES.push(n)})}catch(e){console.error('payroll stores',e)}
/* Salary hold lives in Payments: "+ Hold a salary", manual holds as rows with Request release / Mark released / History. The separate Salary Hold tab is gone. */
(function(){try{
{const i=PAYT2.findIndex(x=>x[0]==='shold');if(i>=0)PAYT2.splice(i,1)}
{const _pr=payrollPage;payrollPage=function(){if(state.paytab==='shold')state.paytab='pays';return _pr()}}
const man=mk=>SHOLD.filter(r=>!r.auto&&r.status!=='Released'&&(r.mk===mk));
const _hr=window.payHeldRows;
window.payHeldRows=function(mk,cat){if(cat&&cat!=='payroll')return '';
 const ms=man(mk), mEmp=new Set(ms.map(r=>r.emp));
 const rowsM=ms.map(r=>{const req=r.status==='Release requested';
  const act=(r.status==='Held'&&canManage()?`<button class="btn btn-p btn-s" data-shreq="${r.id}">${L('Request release','रिलीज़ की माँग')}</button> `:'')+(req&&shCanRelease(r)?`<button class="btn btn-p btn-s" data-shrel="${r.id}">${L('Mark released','रिलीज़ दर्ज करें')}</button> `:'')+`<button class="btn btn-o btn-s" data-shhist="${r.id}">${L('History','इतिहास')}</button>`;
  return `<tr><td><b>${esc(nm_(r.emp))}</b></td><td>${L('Salary','सैलरी')} ${monthLbl(r.mk)}</td><td>${inr(r.amount||0)}</td><td>${inr(0)}</td><td>${inr(r.amount||0)}</td><td><span class="pill ${req?'p-warn':'p-bad'}">${req?L('Release requested','रिलीज़ की माँग'):L('Held','रुकी')}</span></td><td style="font-size:12px;color:var(--muted)">${L('Held by HR','HR ने रोकी')} · ${esc(shReasonL(r.reason))}${r.remark?': '+esc(r.remark):''} (${esc(r.no)})${req&&r.req?'<br>'+L('Asked by','माँगा')+' '+esc(r.req.by)+' · '+fmtS(r.req.at):''}</td><td>—</td><td style="text-align:right;white-space:nowrap">${act}</td></tr>`}).join('');
 let auto=_hr?_hr(mk,cat):'';
 /* drop the plain held rows of people that already have a manual hold row */
 if(mEmp.size)auto=auto.split('</tr>').filter(x=>x.trim()&&![...mEmp].some(id=>x.includes('<b>'+esc(nm_(id))+'</b>'))).map(x=>x+'</tr>').join('');
 return rowsM+auto};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-shnewp]');if(!b)return;e.preventDefault();e.stopPropagation();shHoldModal()},true);
const _pt=payTab;
payTab=function(){let h=_pt.apply(this,arguments);try{if(shCanHold())h=h.replace('<button class="btn btn-o" data-utrpop>','<button class="btn btn-o" data-shnewp>'+L('+ Hold a salary','+ सैलरी रोकें')+'</button> <button class="btn btn-o" data-utrpop>')}catch(x){}return h};
}catch(e){console.error('hold in payments',e)}})();
/* Payments: search box (name or code) so one person is found among thousands */
(function(){try{
const _pt2=payTab;
payTab=function(){let h=_pt2.apply(this,arguments);try{h=h.replace('<div class="card tw">','<div style="margin:0 0 8px"><input class="inp" id="paysq" placeholder="'+L('Search employee name or code','कर्मचारी का नाम या कोड खोजें')+'" value="'+esc(state.paysq||'')+'" style="max-width:340px"></div><div class="card tw">')}catch(x){}return h};
const apply=()=>{const i=document.getElementById('paysq');if(!i)return;const q=i.value.trim().toLowerCase();state.paysq=i.value;
 const names=new Set(q?DATA.emps.filter(e=>((e.name||'')+' '+(e.code||'')).toLowerCase().includes(q)).map(e=>(e.name||'').trim().toLowerCase()):[]);
 const rows=[...document.querySelectorAll('#main .card.tw tbody tr')];let n=0;
 rows.forEach(tr=>{const c=tr.querySelector('td');if(!c||tr.children.length<3)return;const nm=c.innerText.trim().toLowerCase();const show=!q||names.has(nm)||nm.includes(q);tr.style.display=show?'':'none';if(show)n++});
 let m=document.getElementById('paysqn');if(!m){m=document.createElement('small');m.id='paysqn';m.style.cssText='margin-left:10px;color:var(--muted)';i.parentNode.appendChild(m)}m.textContent=q?n+' '+L('found','मिले'):''};
document.addEventListener('input',e=>{if(e.target&&e.target.id==='paysq')apply()},true);
const _be=bindExtra;bindExtra=function(){_be();try{apply()}catch(x){}};
}catch(e){console.error('pay search',e)}})();
/* Payslips: the same search box */
(function(){try{
const _ps2=payslipsTab;
payslipsTab=function(){let h=_ps2.apply(this,arguments);try{h=h.replace('<div class="card tw">','<div style="margin:0 0 8px"><input class="inp" id="paysq2" placeholder="'+L('Search employee name or code','कर्मचारी का नाम या कोड खोजें')+'" value="'+esc(state.paysq2||'')+'" style="max-width:340px"> <small id="paysq2n" style="margin-left:10px;color:var(--muted)"></small></div><div class="card tw">')}catch(x){}return h};
const apply=()=>{const i=document.getElementById('paysq2');if(!i)return;const q=i.value.trim().toLowerCase();state.paysq2=i.value;
 const names=new Set(q?DATA.emps.filter(e=>((e.name||'')+' '+(e.code||'')).toLowerCase().includes(q)).map(e=>(e.name||'').trim().toLowerCase()):[]);let n=0;
 document.querySelectorAll('#main .card.tw tbody tr').forEach(tr=>{const c=tr.querySelector('td');if(!c||tr.children.length<3)return;const nm=c.innerText.trim().toLowerCase();const show=!q||names.has(nm)||nm.includes(q);tr.style.display=show?'':'none';if(show)n++});
 const m=document.getElementById('paysq2n');if(m)m.textContent=q?n+' '+L('found','मिले'):''};
document.addEventListener('input',e=>{if(e.target&&e.target.id==='paysq2')apply()},true);
const _be2=bindExtra;bindExtra=function(){_be2();try{apply()}catch(x){}};
}catch(e){console.error('slip search',e)}})();
/* Advance request: live hint under the EMI field (how many months the recovery takes) */
window.advHint=function(f){try{const h=f.querySelector('[data-advhint]');if(!h)return;const a=Math.round(+f.a.value),m=Math.round(+f.m.value),mx=(typeof ADVPOL!=='undefined'&&ADVPOL.maxMonths)||12;
 if(!(a>=1)){h.textContent=L('EMI is the rupees cut from salary each month.','EMI यानी हर महीने सैलरी से कटने वाले रुपये।');h.style.color='var(--muted)';return}
 const min=Math.ceil(a/mx);
 if(!(m>=1)){h.textContent=L('Least EMI for this amount: ','इस राशि की कम से कम EMI: ')+inr(min)+' ('+mx+L(' months)',' माह)');h.style.color='var(--muted)';return}
 const n=Math.ceil(a/m);
 if(n>mx){h.textContent=inr(m)+L(' per month: recovery takes ',' प्रति माह: वसूली में ')+n+L(' months. Too long, maximum is ',' माह लगेंगे। बहुत ज़्यादा, अधिकतम ')+mx+L('. Use at least ',' है। कम से कम ')+inr(min)+L(' per month.',' प्रति माह रखें।');h.style.color='var(--bad)'}
 else{h.textContent=inr(m)+L(' per month: recovery in ',' प्रति माह: वसूली ')+n+L(' month(s)',' माह में');h.style.color='var(--ok,#11683f)'}}catch(e){}};
