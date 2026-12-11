/* =====================================================================================
   Open Positions (My Space › Company › Open Positions)
   Every employee sees the open vacancies of Recruitment: post, branch, openings, level,
   salary range and JD. From a vacancy they can refer someone (the Recruitment referral form)
   or say "I'm interested" (an internal application; HR gets it as a candidate, source "Internal",
   and the reporting manager is told).
   Settings: Core Setting › Recruitment setup › Open Positions (module switch, bell notice for a
   new vacancy, internal applications and minimum service, referral bonus, salary range, and
   per vacancy: show to employees, salary range).
   Referral bonus: when a referred candidate has joined and served the set days, HR gets a
   "Referral bonus due" item here; on approval it goes to the referrer's payroll as an addition.
   Stores: OPS (settings), OPINT (internal applications, written by employees), OPBON (bonus, HR).
   ===================================================================================== */
(function(){
const DEF={on:true,notice:true,apply:true,minMon:6,bonus:2000,bDays:90,sal:true};
window.OPS=window.OPS||{};window.OPINT=window.OPINT||[];window.OPBON=window.OPBON||[];
const ops=()=>Object.assign({},DEF,OPS);
const rc=()=>{try{return RC}catch(e){return null}};const dataE=()=>{try{return DATA.emps||[]}catch(e){return []}};
const esc_=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const meId=()=>{try{return +me()}catch(e){return 0}};
const isHR=()=>{try{return canBase()}catch(e){return state.role==='admin'||state.role==='hr'}};
const rcOk=()=>{if(isHR())return true;try{return apSp('recruit','manage')||apSp('recruit','approve')}catch(e){return false}};
const rcOn=()=>{try{return modOn('recruit')}catch(e){return true}};
const emp=id=>{try{return empById(+id)}catch(e){return null}};
const dnm=(k,id)=>{try{return nm(k,id)}catch(e){return '-'}};
const post=v=>dnm('desigs',v.desig), br=v=>dnm('branches',v.branch);
const today=()=>{try{return TODAY_S}catch(e){return new Date().toISOString().slice(0,10)}};
const add=(s,n)=>{try{return addD(s,n)}catch(e){return s}};
const day=s=>{try{return fmtS(s)}catch(e){return s||''}};
const vacs=()=>((rc()||{}).vac||[]).filter(v=>v.status==='Open');
const shown=()=>vacs().filter(v=>!v.opHide);
const isNew=v=>v.opened&&v.opened>=add(today(),-7);
const mineInt=()=>OPINT.filter(o=>+o.emp===meId());
const applied=v=>mineInt().find(o=>+o.vac===+v.id);
const months=(a,b)=>{if(!a)return 0;const x=new Date(a+'T00:00:00'), y=new Date(b+'T00:00:00');return (y.getFullYear()-x.getFullYear())*12+(y.getMonth()-x.getMonth())-(y.getDate()<x.getDate()?1:0)};

/* a notice sent by an employee to someone else: the sender is marked (poster), so the live sync saves it (it only saves an employee's own records) */
window.notifyAs=function(to,title,opener,key){const n=TASKS.length;notify(to,title,opener,key);const m=meId();if(m)TASKS.slice(n).forEach(t=>{t.poster=m})};
/* salary range for a vacancy: what HR typed on the vacancy, else the salary structure of the post from the vacancy's level to the next level */
function salRange(v){
  if(+v.opMin||+v.opMax){const a=+v.opMin||+v.opMax, b=+v.opMax||a;return [Math.min(a,b),Math.max(a,b),'hr']}
  try{const st0=SSTR[v.desig];if(!st0)return null;const st=ssAt(st0,curMk()), lo=+v.lvl||1;
    const lvls=Object.keys(st.lv||{}).map(Number).filter(n=>st.lv[n]).sort((a,b)=>a-b), hi=lvls.find(n=>n>lo)||lo;
    const a=splitFor(v.desig,lo,0), b=splitFor(v.desig,hi,0);if(!a||!a.total)return null;
    return [Math.round(a.total),Math.round(b&&b.total?b.total:a.total),'auto']}catch(e){return null}}
const rupee=n=>{try{return inr(n)}catch(e){return '₹'+n}};
const salText=v=>{const r=salRange(v);if(!r)return L('Salary: as per discussion','सैलरी: बातचीत से तय');return (r[0]===r[1]?rupee(r[0]):rupee(r[0])+' – '+rupee(r[1]))+' '+L('a month','प्रति माह')};

/* can this person say "I'm interested" for this vacancy? returns '' or the reason why not */
function whyNot(v){const o=ops(), e=emp(meId());
  if(!o.apply)return L('Internal applications are off','अंदरूनी आवेदन बंद हैं');
  if(!e)return L('Only employees can apply','सिर्फ़ कर्मचारी आवेदन कर सकते हैं');
  if(applied(v))return L('You have applied','आपने आवेदन कर दिया है');
  if(+e.desig===+v.desig&&+e.branch===+v.branch)return L('This is your own post and branch','यह आपका ही पद और शाखा है');
  const m=months(e.doj,today());if(+o.minMon>0&&m<+o.minMon)return L(`Needs ${o.minMon} months in the company (you have ${Math.max(0,m)})`,`कंपनी में ${o.minMon} महीने चाहिए (आपके ${Math.max(0,m)})`);
  return ''}

/* ---------- HR side: internal applications become candidates, new vacancies are announced, referral bonus falls due ---------- */
function sweep(){
  const RC=rc();if(!isHR()||!RC||!Array.isArray(RC.vac)||!Array.isArray(RC.cand))return 0;
  const key=today()+'|'+RC.vac.length+'|'+RC.cand.length+'|'+OPINT.filter(o=>!o.cand).length+'|'+OPBON.length+'|'+dataE().length;
  if(sweep.k===key)return 0;sweep.k=key;let n=0;const o=ops();
  OPINT.filter(x=>!x.cand).forEach(x=>{const v=(RC.vac||[]).find(z=>+z.id===+x.vac), e=emp(x.emp);if(!v||!e)return;
    const c={id:++seq,name:e.name,mobile:e.mobile||'',email:e.email||'',source:'Internal',refBy:0,intEmp:e.id,edu:'',edu2:'',resume:'',resumeData:'',resumeName:'',vac:v.id,recruiter:v.recruiter,created:x.at||today(),stage:'Applied',stageAt:x.at||today(),hist:[{at:x.at||today(),from:'',to:'Applied',by:e.id,note:x.note||''}],reason:''};
    RC.cand.push(c);x.cand=c.id;n++;try{audit('Recruitment','Internal candidate added',e.name,vacName(v))}catch(err){}});
  if(o.on&&rcOn()){const all=dataE().filter(e=>e.active).map(e=>e.id);
    vacs().forEach(v=>{if(v.opAnn)return;
      if(v.opHide||!o.notice||!isNew(v)){if(!isNew(v))v.opAnn='old';return}
      notify(all,`${L('New opening','नई वैकेंसी')}: ${post(v)} · ${br(v)} (${+v.positions||1})`,{page:'openpos'},'OPV'+v.id);v.opAnn=today();n++})}
  if(+o.bonus>0)RC.cand.filter(c=>c.source==='Referral'&&+c.refBy&&+c.empId&&c.stage==='Joined').forEach(c=>{
    if(OPBON.some(b=>+b.cand===+c.id))return;const e=emp(c.empId), r=emp(c.refBy);if(!e||!e.active||!r||!r.active)return;
    const due=add(e.doj||c.stageAt||today(),+o.bDays||0);if(due>today())return;
    OPBON.push({id:++seq,cand:c.id,ref:r.id,emp:e.id,amount:+o.bonus,days:+o.bDays||0,due,st:'Due',at:today()});
    notify([hrId()],`${L('Referral bonus due','रेफ़रल बोनस देय')}: ${r.name} ${L('referred','ने सुझाया')} ${e.name}`,{page:'openpos'},'OPB'+c.id);n++});
  return n}
window.opSweep=sweep;
try{SCHEDJOBS.push(['Open Positions: internal applications, new vacancy notice, referral bonus','खुली वैकेंसी: अंदरूनी आवेदन, नई वैकेंसी की सूचना, रेफ़रल बोनस',()=>{sweep.k='';return sweep()}])}catch(e){}

/* ---------- the page ---------- */
const S={q:'',br:''};
function card(v,hr){const ap=applied(v), why=whyNot(v), pos=+v.positions||1, jd=v.jd||{};
  const pill=v.opHide?`<span class="op-pill op-hid">${L('Hidden from employees','कर्मचारियों से छिपी')}</span>`:ap?`<span class="op-pill op-mine">${L('You applied','आपने आवेदन किया')}</span>`:isNew(v)?`<span class="op-pill op-new">${L('New','नई')}</span>`:'';
  return `<div class="card op-job" data-optext="${esc_((post(v)+' '+br(v)).toLowerCase())}" data-opbrid="${esc_(v.branch)}">
   <div class="op-top"><h3>${esc_(post(v))}</h3>${pill}</div>
   <div class="op-meta"><span><b>${esc_(br(v))}</b></span><span><b>${pos}</b> ${pos>1?L('openings','जगह'):L('opening','जगह')}</span><span>${L('Level','लेवल')} L${esc_(v.lvl||1)}</span><span>${L('Opened','खुली')} ${esc_(day(v.opened))}</span></div>
   ${ops().sal?`<div class="op-sal">${esc_(salText(v))}</div>`:''}
   ${jd.purpose?`<p class="op-jd">${esc_(jd.purpose)}</p>`:''}
   <div class="op-acts"><button type="button" class="btn btn-o btn-s" data-opjd="${v.id}">${L('View JD','JD देखें')}</button><button type="button" class="btn btn-p btn-s" data-opref="${v.id}">${L('Refer someone','किसी को सुझाएँ')}</button>${ops().apply&&!ap?`<button type="button" class="btn btn-s op-gold" data-opint="${v.id}" ${why?`disabled title="${esc_(why)}"`:''}>${L("I'm interested",'मुझे रुचि है')}</button>`:''}
   ${hr?`<button type="button" class="btn btn-o btn-s" data-ophide="${v.id}">${v.opHide?L('Show to employees','कर्मचारियों को दिखाएँ'):L('Hide','छिपाएँ')}</button>`:''}</div>
   ${ops().apply&&!ap&&why&&!/applied|आवेदन कर दिया/.test(why)?`<small class="op-why">${esc_(why)}</small>`:''}</div>`}
function bonusCard(){const due=OPBON.filter(b=>b.st==='Due');if(!isHR()||!due.length)return '';
  return `<div class="card op-bon"><h3>${L('Referral bonus to approve','मंज़ूरी के लिए रेफ़रल बोनस')} <small>${due.length}</small></h3><div class="tw"><table class="tbl"><thead><tr><th>${L('Referred by','किसने सुझाया')}</th><th>${L('New joiner','नया कर्मचारी')}</th><th>${L('Joined','जॉइन')}</th><th>${L('Amount','राशि')}</th><th></th></tr></thead><tbody>${due.map(b=>{const r=emp(b.ref)||{}, e=emp(b.emp)||{};
   return `<tr><td><b>${esc_(r.name||'-')}</b></td><td>${esc_(e.name||'-')}</td><td style="white-space:nowrap">${esc_(day(e.doj))} · ${b.days} ${L('days done','दिन पूरे')}</td><td style="white-space:nowrap">${esc_(rupee(b.amount))}</td><td style="white-space:nowrap"><button type="button" class="btn btn-p btn-s" data-opbok="${b.id}">${L('Approve','मंज़ूर')}</button> <button type="button" class="btn btn-o btn-s" data-opbno="${b.id}">${L('Reject','अस्वीकार')}</button></td></tr>`}).join('')}</tbody></table></div>
   <p class="op-note">${L('On approval the amount goes to the referrer\'s salary as an addition ("Referral bonus") in the open payroll month.','मंज़ूरी पर राशि सुझाने वाले की सैलरी में "Referral bonus" जोड़ के रूप में खुले पेरोल महीने में जाती है।')}</p></div>`}
function mineHTML(){const id=meId(), C=(rc()||{}).cand||[], vn=x=>{const v=((rc()||{}).vac||[]).find(z=>+z.id===+x);return v?post(v)+' · '+br(v):'-'};
  const stg=c=>c?esc_(c.stage):L('Sent to HR','HR को भेजा');
  const rows=[...C.filter(c=>+c.refBy===id&&c.source==='Referral').map(c=>({who:c.name,vac:vn(c.vac),type:L('Referral','रेफ़रल'),st:stg(c),b:OPBON.find(b=>+b.cand===+c.id)})),
    ...mineInt().map(o=>({who:L('Me','मैं'),vac:vn(o.vac),type:L("I'm interested",'मुझे रुचि है'),st:stg(C.find(c=>+c.id===+o.cand))}))];
  if(!rows.length)return '';
  const bon=b=>!b?'':b.st==='Approved'?` · ${L('bonus','बोनस')} ${esc_(rupee(b.amount))} ${L('approved','मंज़ूर')}`:b.st==='Due'?` · ${L('bonus due','बोनस देय')}`:` · ${L('bonus not given','बोनस नहीं दिया')}`;
  return `<div class="card tw op-mine-t"><h3>${L('My referrals and applications','मेरे रेफ़रल और आवेदन')}</h3><table class="tbl"><thead><tr><th>${L('Person','व्यक्ति')}</th><th>${L('Post','पद')}</th><th>${L('Type','प्रकार')}</th><th>${L('Stage','स्थिति')}</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc_(r.who)}</b></td><td>${esc_(r.vac)}</td><td>${r.type}</td><td>${r.st}${bon(r.b)}</td></tr>`).join('')}</tbody></table></div>`}
function page(){sweep();const o=ops(), hr=rcOk(), list=hr?vacs():shown(), brs=[...new Set(list.map(v=>v.branch))];
  const bonus=+o.bonus>0?`<div class="op-tip">${L(`Referral bonus ${rupee(o.bonus)}: paid with salary when the person you refer joins and completes ${o.bDays} days.`,`रेफ़रल बोनस ${rupee(o.bonus)}: आपका सुझाया व्यक्ति जॉइन करके ${o.bDays} दिन पूरे करे तो सैलरी के साथ।`)}</div>`:'';
  return `<div class="page-h"><div><h1>${L('Open Positions','खुली वैकेंसी')}</h1><p>${L('Open vacancies in the company. Refer someone you know, or apply yourself.','कंपनी की खुली वैकेंसी। किसी जानने वाले को सुझाएँ, या खुद आवेदन करें।')}</p></div>${can('settings','V')?`<button type="button" class="btn btn-o btn-s" data-opset>${L('Settings','सेटिंग')}</button>`:''}</div>
   ${bonusCard()}${bonus}
   ${list.length?`<div class="op-tools"><input type="search" class="inp" id="opQ" autocomplete="off" placeholder="${L('Search post or branch','पद या शाखा खोजें')}" value="${esc_(S.q)}">${brs.length>1?`<div class="op-chips"><button type="button" class="op-chip${S.br?'':' on'}" data-opbr="">${L('All','सभी')} (${list.length})</button>${brs.map(b=>`<button type="button" class="op-chip${String(S.br)===String(b)?' on':''}" data-opbr="${esc_(b)}">${esc_(dnm('branches',b))}</button>`).join('')}</div>`:''}</div>
   <div class="op-jobs" id="opJobs">${list.map(v=>card(v,hr)).join('')}</div><p class="op-none" id="opNone" hidden>${L('No open position matches.','कोई खुली वैकेंसी नहीं मिली।')}</p>`
   :`<div class="card op-empty">${L('There is no open position right now. New vacancies show here as soon as HR opens them.','अभी कोई खुली वैकेंसी नहीं है। HR के खोलते ही नई वैकेंसी यहाँ दिखेगी।')}</div>`}
   ${mineHTML()}`}
function filter(){const m=document.getElementById('opJobs');if(!m)return;const q=S.q.trim().toLowerCase();let any=false;
  m.querySelectorAll('.op-job').forEach(c=>{const ok=(!q||c.dataset.optext.includes(q))&&(!S.br||c.dataset.opbrid===String(S.br));c.hidden=!ok;if(ok)any=true});
  const n=document.getElementById('opNone');if(n)n.hidden=any}

/* ---------- actions ---------- */
function jdModal(v){const j=v.jd||{}, li=a=>(a||[]).map(x=>`<li>${esc_(x)}</li>`).join('');
  openModal(`<h3>${esc_(post(v))} · ${esc_(br(v))}</h3>${ops().sal?`<p class="op-sal">${esc_(salText(v))}</p>`:''}
   ${j.purpose?`<label>${L('Purpose','उद्देश्य')}</label><p style="margin:2px 0 8px">${esc_(j.purpose)}</p>`:''}
   ${(j.resp||[]).length?`<label>${L('What the work is','काम क्या है')}</label><ul style="margin:2px 0 8px;padding-left:18px">${li(j.resp)}</ul>`:''}
   ${j.edu?`<label>${L('Education','शिक्षा')}</label><p style="margin:2px 0 8px">${esc_(j.edu)}</p>`:''}${j.exp?`<label>${L('Experience','अनुभव')}</label><p style="margin:2px 0 8px">${esc_(j.exp)}</p>`:''}${j.skills?`<label>${L('Skills','कौशल')}</label><p style="margin:2px 0 8px">${esc_(j.skills)}</p>`:''}
   ${!j.purpose&&!(j.resp||[]).length?`<p style="color:var(--muted)">${L('HR has not written the JD for this post yet.','HR ने इस पद का JD अभी नहीं लिखा है।')}</p>`:''}
   <div class="acts"><button type="button" class="btn btn-o" data-close>${L('Close','बंद करें')}</button></div>`,(f,close)=>close())}
function referModal(v){if(typeof rcCandModal!=='function')return toast(L('Referral is not available','रेफ़रल उपलब्ध नहीं'));
  rcCandModal(true);const s=document.querySelector('.modal-bg:last-of-type [name=vac]');
  if(s){if(!rcOk())[...s.options].forEach(op=>{const x=((rc()||{}).vac||[]).find(z=>String(z.id)===op.value);if(x&&x.opHide)op.remove()});s.value=String(v.id)}}
function intModal(v){const why=whyNot(v);if(why)return toast(why);const e=emp(meId());
  openModal(`<h3>${L("I'm interested",'मुझे रुचि है')}: ${esc_(post(v))} · ${esc_(br(v))}</h3>
   <p style="font-size:13px;color:var(--muted);margin:4px 0 8px">${L('Your application goes to HR as an internal candidate. Your reporting manager is told.','आपका आवेदन अंदरूनी उम्मीदवार के रूप में HR को जाएगा। आपके रिपोर्टिंग मैनेजर को बताया जाएगा।')}</p>
   <label>${L('Why this post? (optional)','यह पद क्यों? (वैकल्पिक)')}</label><textarea class="inp" name="note" rows="3" maxlength="400"></textarea><div id="opIe" style="color:var(--bad);font-size:12px;margin-top:6px"></div>
   <div class="acts"><button type="button" class="btn btn-o" data-close>${L('Cancel','रद्द करें')}</button><button class="btn btn-p">${L('Send to HR','HR को भेजें')}</button></div>`,
  (f,close,bg)=>{const w=whyNot(v);if(w)return bg.querySelector('#opIe').textContent=w;const note=(f.note.value||'').trim();
    const x={id:++seq,vac:v.id,emp:e.id,at:today(),note,cand:0};OPINT.push(x);
    notifyAs([v.recruiter,hrId()],`${L('Internal application','अंदरूनी आवेदन')}: ${e.name} · ${post(v)} · ${br(v)}`,{page:'recruit',tab:'cand'},'OPI'+x.id);
    if(+e.mgr)notifyAs([+e.mgr],`${e.name} ${L('applied for','ने आवेदन किया')} ${post(v)} · ${br(v)}`,{page:'openpos'},'OPM'+x.id);
    try{audit('Recruitment','Internal application',e.name,post(v)+' · '+br(v))}catch(err){}
    sweep.k='';sweep();close();toast(L('Sent to HR','HR को भेजा गया'));render()})}
function bonusOk(b){const r=emp(b.ref)||{}, e=emp(b.emp)||{};let mk='';try{mk=encPayMk()}catch(err){try{mk=curMk()}catch(z){}}
  let no='';try{no=sysNo('ADJ',ADJ.length+1)}catch(err){}
  ADJ.push({id:++seq,no,emp:r.id,mk,type:'A',head:'Referral bonus',amount:+b.amount,forMk:mk,reason:`${L('Referral bonus','रेफ़रल बोनस')}: ${e.name||''} ${L('completed','ने पूरे किए')} ${b.days} ${L('days','दिन')}`,ref:'OPB-'+b.id,by:'Open Positions',byId:meId(),at:today(),status:'Approved',apr:(USERS[state.role]||{}).name||''});
  Object.assign(b,{st:'Approved',mk,okBy:meId(),okAt:today()});
  notify([r.id],`${L('Referral bonus approved','रेफ़रल बोनस मंज़ूर')}: ${rupee(b.amount)} (${e.name||''}) · ${L('with the salary of','सैलरी के साथ')} ${mk}`,{page:'openpos'},'OPBA'+b.id);
  try{audit('Payroll','Referral bonus approved',r.name||'',rupee(b.amount)+' · '+mk)}catch(err){}
  toast(L('Approved. Added to payroll.','मंज़ूर। पेरोल में जुड़ गया।'));render()}
function bonusNo(b){openModal(`<h3>${L('Reject referral bonus','रेफ़रल बोनस अस्वीकार')}</h3><label>${L('Reason','कारण')}</label><input class="inp" name="r" maxlength="200"><div id="opBe" style="color:var(--bad);font-size:12px;margin-top:6px"></div>
  <div class="acts"><button type="button" class="btn btn-o" data-close>${L('Cancel','रद्द करें')}</button><button class="btn btn-p">${L('Reject','अस्वीकार')}</button></div>`,
  (f,close,bg)=>{const r=(f.r.value||'').trim();if(!r)return bg.querySelector('#opBe').textContent=L('Write the reason','कारण लिखें');
    Object.assign(b,{st:'Rejected',why:r,okBy:meId(),okAt:today()});const p=emp(b.ref)||{};
    notify([p.id],`${L('Referral bonus not given','रेफ़रल बोनस नहीं दिया गया')}: ${r}`,{page:'openpos'},'OPBR'+b.id);
    try{audit('Payroll','Referral bonus rejected',p.name||'',r)}catch(err){}close();render()})}

document.addEventListener('click',ev=>{const b=ev.target.closest('[data-opjd],[data-opref],[data-opint],[data-ophide],[data-opbr],[data-opbok],[data-opbno],[data-opset]');if(!b||!b.closest('#main'))return;const d=b.dataset;
  const V=id=>((rc()||{}).vac||[]).find(v=>String(v.id)===String(id));
  if(d.opjd){const v=V(d.opjd);if(v)jdModal(v);return}
  if(d.opref){const v=V(d.opref);if(v)referModal(v);return}
  if(d.opint){const v=V(d.opint);if(v)intModal(v);return}
  if(d.ophide){if(!rcOk())return;const v=V(d.ophide);if(!v)return;v.opHide=!v.opHide;try{audit('Recruitment',v.opHide?'Hidden from Open Positions':'Shown in Open Positions',v.no||'',post(v)+' · '+br(v))}catch(e){}render();return}
  if('opbr' in d){S.br=d.opbr;document.querySelectorAll('[data-opbr]').forEach(x=>x.classList.toggle('on',x===b));filter();return}
  if(d.opbok){if(!isHR())return;const x=OPBON.find(z=>String(z.id)===d.opbok);if(x&&x.st==='Due')bonusOk(x);return}
  if(d.opbno){if(!isHR())return;const x=OPBON.find(z=>String(z.id)===d.opbno);if(x&&x.st==='Due')bonusNo(x);return}
  if('opset' in d){state.page='settings';state.sgrp='rcset';state.sgSeen='rcset';state.stab='opset';render();scrollTo(0,0)}});
document.addEventListener('input',ev=>{if(ev.target.id!=='opQ')return;S.q=ev.target.value;filter()});

/* ---------- Core Setting › Recruitment setup › Open Positions ---------- */
function setTab(){const o=ops(), E=can('settings','E')||can('settings','A')||isHR(), dis=E?'':'disabled';
  const sw=(k,en,hi,hen,hhi)=>`<label class="op-sw"><input type="checkbox" name="${k}" ${o[k]?'checked':''} ${dis}><span><b>${L(en,hi)}</b><small>${L(hen,hhi)}</small></span></label>`;
  const V=vacs();
  return `<p style="color:var(--muted);font-size:13px;margin:6px 0 12px">${L('Open vacancies of Recruitment show to every employee in My Space › Open Positions. Choose here what they see and can do.','भर्ती की खुली वैकेंसी हर कर्मचारी को My Space › खुली वैकेंसी में दिखती हैं। यहाँ तय करें कि वे क्या देखें और क्या करें।')}</p>
   <form id="opSetF"><div class="card"><div class="op-sws">
    ${sw('on','Show Open Positions in My Space','My Space में खुली वैकेंसी दिखाएँ','Off: nobody sees the page.','बंद: पेज किसी को नहीं दिखेगा।')}
    ${sw('notice','Bell notice when a new vacancy opens','नई वैकेंसी पर घंटी की सूचना','Goes to every active employee, once per vacancy.','हर सक्रिय कर्मचारी को, हर वैकेंसी पर एक बार।')}
    ${sw('apply','Employees can say "I\'m interested"','कर्मचारी "मुझे रुचि है" कह सकें','HR gets an internal candidate; the reporting manager is told.','HR को अंदरूनी उम्मीदवार मिलता है; रिपोर्टिंग मैनेजर को बताया जाता है।')}
    ${sw('sal','Show the salary range','सैलरी रेंज दिखाएँ','From the salary structure of the post (vacancy level to next level), or what you type on a vacancy below.','पद के सैलरी स्ट्रक्चर से (वैकेंसी लेवल से अगले लेवल तक), या नीचे वैकेंसी पर लिखी रेंज।')}
   </div><div class="fgrid" style="margin-top:12px">
    <div><label>${L('Minimum service to apply (months)','आवेदन के लिए कम से कम सेवा (महीने)')}</label><input class="inp" type="number" min="0" step="1" name="minMon" value="${esc_(o.minMon)}" ${dis}></div>
    <div><label>${L('Referral bonus (₹, 0 = no bonus)','रेफ़रल बोनस (₹, 0 = बोनस नहीं)')}</label><input class="inp" type="number" min="0" step="1" name="bonus" value="${esc_(o.bonus)}" ${dis}></div>
    <div><label>${L('Bonus after days of the new joiner\'s service','नए कर्मचारी की कितने दिन की सेवा के बाद बोनस')}</label><input class="inp" type="number" min="0" step="1" name="bDays" value="${esc_(o.bDays)}" ${dis}></div>
   </div></div>
   <h3 style="margin:18px 0 6px">${L('Open vacancies','खुली वैकेंसी')} <small style="color:var(--muted);font-weight:500">${V.length}</small></h3>
   ${V.length?`<div class="card tw"><table class="tbl"><thead><tr><th>${L('Vacancy','वैकेंसी')}</th><th>${L('Openings','जगह')}</th><th>${L('Salary range a month (blank = from structure)','मासिक सैलरी रेंज (खाली = स्ट्रक्चर से)')}</th><th>${L('Show to employees','कर्मचारियों को दिखाएँ')}</th></tr></thead><tbody>${V.map(v=>{const r=salRange(v);
     return `<tr><td><b>${esc_(post(v))} · ${esc_(br(v))}</b><br><small style="color:var(--muted)">${esc_(v.no||'')}</small></td><td>${+v.positions||1}</td><td style="white-space:nowrap"><input class="inp" type="number" min="0" name="mn${v.id}" value="${esc_(v.opMin||'')}" placeholder="${r&&r[2]==='auto'?r[0]:L('From','से')}" style="width:100px" ${dis}> – <input class="inp" type="number" min="0" name="mx${v.id}" value="${esc_(v.opMax||'')}" placeholder="${r&&r[2]==='auto'?r[1]:L('To','तक')}" style="width:100px" ${dis}></td><td><input type="checkbox" name="sh${v.id}" ${v.opHide?'':'checked'} ${dis}></td></tr>`}).join('')}</tbody></table></div>`:`<p style="color:var(--muted)">${L('No open vacancy right now.','अभी कोई खुली वैकेंसी नहीं।')}</p>`}
   ${E?`<div class="acts" style="justify-content:flex-start;margin-top:12px"><button type="button" class="btn btn-p" data-opsave>${L('Save','सेव करें')}</button><span id="opSetE" style="color:var(--bad);font-size:13px;align-self:center"></span></div>`:''}</form>`}
document.addEventListener('click',ev=>{if(!ev.target.closest('[data-opsave]'))return;const F=document.getElementById('opSetF');if(!F)return;
  const g=n=>F.querySelector(`[name="${n}"]`), num=n=>{const x=g(n);return x?Math.max(0,Math.round(+x.value||0)):0};
  const nw={on:g('on').checked,notice:g('notice').checked,apply:g('apply').checked,sal:g('sal').checked,minMon:num('minMon'),bonus:num('bonus'),bDays:num('bDays')};
  const bad=vacs().find(v=>{const a=num('mn'+v.id), b=num('mx'+v.id);return a&&b&&b<a});
  if(bad){const e=document.getElementById('opSetE');if(e)e.textContent=L('In a salary range the "to" amount is below the "from" amount: ','सैलरी रेंज में "तक" राशि "से" से कम है: ')+post(bad)+' · '+br(bad);return}
  const old=JSON.stringify(ops());Object.keys(OPS).forEach(k=>delete OPS[k]);Object.assign(OPS,nw);
  vacs().forEach(v=>{v.opMin=num('mn'+v.id)||0;v.opMax=num('mx'+v.id)||0;const sh=g('sh'+v.id);if(sh)v.opHide=!sh.checked});
  try{audit('Recruitment','Open Positions settings','',old+' → '+JSON.stringify(nw))}catch(e){}
  toast(L('Saved','सेव हो गया'));render()});

/* ---------- My Space tile ---------- */
window.opTile=function(){try{if(!can('openpos','V'))return null;const l=shown(), n=l.filter(isNew).length;
  return {k:L('Open Positions','खुली वैकेंसी'),v:String(l.length),s:l.length?(n?n+' '+L('new this week','इस हफ़्ते नई'):post(l[0])+' · '+br(l[0])):L('None right now','अभी कोई नहीं')}}catch(e){return null}};

/* ---------- register ---------- */
try{
  Object.assign(T.en,{openpos:'Open Positions'});Object.assign(T.hi,{openpos:'खुली वैकेंसी'});
  PAGES.push('openpos');Object.keys(RIGHTS).forEach(r=>RIGHTS[r].openpos=r==='platform'?[]:['V']);
  NAV.push({id:'openpos',ic:'M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2zM16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2',roles:[],day:'—',built:true});
  PAGEFN.openpos=()=>page();
  PAGEMOD.openpos='recruit';{const m=MODS.find(x=>x.id==='recruit');if(m&&!m.pages.includes('openpos'))m.pages.push('openpos')}
  if(!SOURCES.includes('Internal'))SOURCES.push('Internal');
  try{if(ADJHEADS&&ADJHEADS.A&&!ADJHEADS.A.some(h=>h[0]==='Referral bonus'))ADJHEADS.A.push(['Referral bonus','रेफ़रल बोनस'])}catch(e){}
}catch(e){console.warn('openpos register',e)}
try{const _ph=placeholder;placeholder=function(P){return P==='openpos'?page():_ph.apply(this,arguments)}}catch(e){}
try{const _mp=modPageOn;modPageOn=function(p){if(p==='openpos'&&!ops().on)return false;return _mp.apply(this,arguments)}}catch(e){}
try{CONFIG.push('OPS')}catch(e){}
try{['OPINT','OPBON'].forEach(n=>{if(!DATASTORES.includes(n))DATASTORES.push(n)});if(!EMPSTORES.includes('OPINT'))EMPSTORES.push('OPINT')}catch(e){}
try{
  SGR.push({id:'rcset',en:'Recruitment setup',hi:'भर्ती सेटअप',tabs:['opset']});NEWT.opset=['Open Positions','खुली वैकेंसी'];
  const _st=settingsTabOn;settingsTabOn=function(k){return k==='opset'?rcOn()&&_st.apply(this,arguments):_st.apply(this,arguments)};
  const _sp=settingsPage;settingsPage=function(){try{curSG()}catch(e){}
    if(state.sgrp==='rcset'&&state.stab==='opset')return `<div class="page-h"><div><h1>${t('settings')}</h1><p>${L('Recruitment setup › Open Positions','भर्ती सेटअप › खुली वैकेंसी')}</p></div></div>`+setTab();
    return _sp.apply(this,arguments)};
}catch(e){console.warn('openpos settings',e)}
/* HR: run the sweep whenever the app draws (it only works when something changed) */
try{const _r=render;render=function(){try{if(isHR())sweep()}catch(e){}return _r.apply(this,arguments)}}catch(e){}

const st=document.createElement('style');st.textContent=`
#nav button[data-p="openpos"]{display:none!important}
.op-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}
.op-tools .inp{max-width:280px}
.op-chips{display:flex;flex-wrap:wrap;gap:6px}
.op-chip{font-size:12px;padding:5px 11px;border-radius:99px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}
.op-chip.on{background:var(--teal);border-color:var(--teal);color:#fff}
.op-jobs{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.op-job{display:flex;flex-direction:column;gap:8px;padding:16px}
.op-top{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}
.op-top h3{margin:0;font-size:16px}
.op-pill{font-size:11px;font-weight:700;padding:3px 9px;border-radius:99px;white-space:nowrap}
.op-new{background:var(--gold-l,#fbf3d6);color:#7a5d00}
.op-mine{background:var(--teal-l,#e3f0ed);color:var(--teal)}
.op-hid{background:#f3e3e1;color:#9b2c1f}
.op-meta{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12.5px;color:var(--muted)}
.op-meta b{color:var(--ink)}
.op-sal{font-weight:700;font-size:14px;color:var(--teal)}
.op-jd{margin:0;font-size:13px;color:var(--muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.op-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto}
.op-gold{background:var(--gold,#c9a227);border-color:var(--gold,#c9a227);color:#1c1600}
.op-gold[disabled]{opacity:.45;cursor:not-allowed}
.op-why{color:var(--muted);font-size:12px}
.op-tip{background:var(--gold-l,#fbf3d6);border-radius:10px;padding:8px 14px;font-size:13px;margin-bottom:12px}
.op-bon{margin-bottom:14px}.op-bon h3 small{color:var(--muted);font-weight:500}
.op-note{font-size:12px;color:var(--muted);margin:8px 0 0}
.op-mine-t{margin-top:16px}.op-mine-t h3{padding:16px 16px 4px;margin:0}
.op-empty{color:var(--muted);text-align:center;padding:28px}
.op-none{color:var(--muted)}
.op-sws{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px}
.op-sw{display:flex;gap:10px;align-items:flex-start;cursor:pointer}
.op-sw input{margin-top:3px;width:18px;height:18px;flex:none}
.op-sw small{display:block;color:var(--muted);font-size:12px}
@media(max-width:600px){.op-jobs{grid-template-columns:minmax(0,1fr)}.op-tools .inp{max-width:none;width:100%}}`;document.head.appendChild(st);
})();
