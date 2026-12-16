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
      note:L('Runs on its own: the day after the work it goes to the reporting manager, then HR, then into the leave balance.','अपने आप चलता है: काम के अगले दिन रिपोर्टिंग मैनेजर, फिर HR, फिर छुट्टी के बैलेंस में।')+(st.note?' '+st.note:'')});
    return S}
  const c=S.P&&!S.locked?apSafe(()=>{window.OT_KF=k=>k!=='OT'&&offMode(k)==='pay';try{return withMonth(mk,()=>otScan(mk,'off',true))}finally{window.OT_KF=null}}):0;
  const o=py.filter(x=>x.status==='Open').length, ip=py.filter(x=>x.status==='In approval').length;
  Object.assign(st,{title:L('Weekly off / holiday work — Extra pay','अवकाश / छुट्टी पर काम — एक्स्ट्रा पे'),
    counts:[[L('Ready to find','निकालने को तैयार'),c,''],[L('To send for approval','मंज़ूरी के लिए भेजना'),o,''],[L('In approval','मंज़ूरी में'),ip,''],[L('Approved','मंज़ूर'),py.filter(x=>x.status==='Approved').length,'ok']],
    done:!!S.P&&!c&&!o&&!ip,
    btn:!S.P?{label:L('Calculate','निकालें'),act:'off',dis:true,why:L('Do Step 2 first','पहले स्टेप 2 करें')}:c?{label:L('Calculate','निकालें')+' ('+c+')',act:'off'}:o?{label:L('Send for approval','मंज़ूरी के लिए भेजें')+' ('+o+')',act:'offsend'}:null,
    note:anyMode('comp')?L('Comp-off days run on their own (manager, then HR).','कंप-ऑफ़ के दिन अपने आप चलते हैं (मैनेजर, फिर HR)।'):(st.note||'')});
 }catch(e){console.warn('step 3',e)}return S};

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
    if(!ATTP[mk])return toast(L('Do Step 2 first','पहले स्टेप 2 करें'));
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
