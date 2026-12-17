/* Onboarding and KYC: steps are set up in Core Setting, every open step is its own Inbox task, no separate page */
(function(){try{
const OWN={master:'hr',kyc:'hr',salary:'payroll',statutory:'payroll',kpi:'manager',manager:'hr',shift:'hr',letter:'hr'};
const OWL={hr:['HR','HR'],payroll:['Payroll','पेरोल'],manager:['Reporting manager','रिपोर्टिंग मैनेजर']};
CHKO.forEach(i=>{if(!i.owner)i.owner=OWN[i.check]||'hr'});
try{if(!CONFIG.includes('CHKO'))CONFIG.push('CHKO')}catch(e){console.error('onb sync',e)}
/* KYC counts the bank as done when the bank record is verified (the Bank card in Profile) */
const _kyc=onbCheck.kyc;onbCheck.kyc=e=>KYCI.every(([i])=>i==='bank'?(bankOk(e.id)||kycOf(e.id).bank.st==='Verified'):kycOf(e.id)[i].st==='Verified');
/* the page goes: Workforce keeps its other tabs */
{const i=WFT.findIndex(x=>x[0]==='onb');if(i>=0)WFT.splice(i,1)}
{const _w=workforcePage;workforcePage=function(){if(state.wftab==='onb')state.wftab='org';return _w.apply(this,arguments)}}
/* setup */
NEWT.onbset=['Onboarding steps','ऑनबोर्डिंग स्टेप'];
if(!SGR.some(g=>g.id==='onbg')){const i=SGR.findIndex(g=>g.id==='pay');SGR.splice(i<0?SGR.length:i+1,0,{id:'onbg',en:'Onboarding',hi:'ऑनबोर्डिंग',tabs:['onbset']})}
window.onbSetTab=function(){const E=can('workforce','E');
 return `<div class="tools"><span style="color:var(--muted);font-size:13px">${L('When an employee is added, every open step below becomes a task in the Inbox of its owner. A step is ticked by the system when the real data is there. Deadline = joining date + the days below.','कर्मचारी जुड़ते ही नीचे का हर खुला स्टेप उसके ओनर के इनबॉक्स में टास्क बनता है। असली डेटा आने पर सिस्टम खुद टिक करता है। अंतिम तारीख़ = जॉइनिंग + नीचे के दिन।')}</span></div>
 <div class="card tw" style="margin-bottom:16px"><div style="display:flex;align-items:center;gap:10px;padding:16px 18px 0"><h3 style="margin:0">${L('Onboarding steps','ऑनबोर्डिंग स्टेप')}</h3><div style="flex:1"></div>${can('workforce','A')?`<button class="btn btn-o btn-s" data-cknew2>+ ${t('add')}</button>`:''}</div>
 <table class="tbl"><thead><tr><th>#</th><th>${L('Step','स्टेप')}</th><th>${L('System check','सिस्टम जाँच')}</th><th>${L('Owner','ओनर')}</th><th>${t('status')}</th><th></th></tr></thead><tbody>${CHKO.map((i,n)=>`<tr style="${i.active?'':'opacity:.55'}"><td>${n+1}</td><td>${esc(i.name)}</td><td style="font-size:12px;color:var(--muted)">${i.check}</td><td>${E?`<select class="inp" data-onbown="${i.id}" style="min-width:140px">${Object.keys(OWL).map(k=>`<option value="${k}" ${i.owner===k?'selected':''}>${L(...OWL[k])}</option>`).join('')}</select>`:L(...OWL[i.owner||'hr'])}</td><td><span class="pill ${i.active?'p-ok':'p-bad'}">${i.active?t('active'):t('inactive_i')}</span></td><td style="text-align:right;white-space:nowrap">${E?`<button class="btn btn-o btn-s" data-ck2ed="${i.id}">${t('edit')}</button> <button class="btn btn-o btn-s ${i.active?'btn-d':''}" data-ck2tog="${i.id}">${i.active?t('inactivate'):t('activate')}</button>`:''}</td></tr>`).join('')}</tbody></table></div>
 <div class="card" style="padding:14px 18px"><b>${L('Deadline','अंतिम तारीख़')}</b>: ${SLA.onbDays} ${L('days from joining','दिन जॉइनिंग से')} ${E?`<button class="btn btn-o btn-s" data-onbdays>${t('edit')}</button>`:''}
 <div style="margin-top:8px;font-size:13px;color:var(--muted)">${L('KYC step needs','KYC स्टेप में चाहिए')}: ${KYCI.map(([i,en,hi])=>L(en,hi)).join(', ')}. ${L('The person who submits a document cannot verify it.','जो जमा करे वह खुद सत्यापित नहीं कर सकता।')}</div></div>`};
document.addEventListener('change',e=>{const s=e.target.closest&&e.target.closest('[data-onbown]');if(!s||!can('workforce','E'))return;const i=CHKO.find(x=>x.id==s.dataset.onbown);if(!i)return;audit('Onboarding checklist','Owner',i.name,`${i.owner} → ${s.value}`);i.owner=s.value;toast(t('saved'))});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-onbdays]');if(!b)return;
 openModal(`<h3>${L('Onboarding deadline','ऑनबोर्डिंग की अंतिम तारीख़')}</h3><label>${L('Days from joining','जॉइनिंग से दिन')}</label><input class="inp" type="number" name="d" min="1" max="90" value="${SLA.onbDays}"><div id="me" style="color:var(--bad);font-size:12px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${t('save')}</button></div>`,
  (f,close,bg)=>{const d=Math.round(+f.querySelector('[name=d]').value);if(!(d>=1&&d<=90))return bg.querySelector('#me').textContent=L('1 to 90 days','1 से 90 दिन');audit('Onboarding checklist','Deadline days',String(SLA.onbDays),String(d));SLA.onbDays=d;close();toast(t('saved'));render()});
 const m=document.querySelector('.modal-bg');m.querySelectorAll('[data-close]').forEach(x=>x.onclick=()=>m.remove())},true);
/* one Inbox task per open step */
const mine=(i,e,id)=>i.owner==='manager'?(e.mgr===id||(!e.mgr&&canManage())):canManage();
INBOX_SRC.push((id,out)=>{onbJoiners().forEach(e=>{const s=onbStatus(e);if(s.done)return;const n=s.items.length;
 s.items.forEach((i,k)=>{if(s.o[i.check]||['salary','statutory'].includes(i.check)||!mine(i,e,id))return;
  ibAdd(out,{kind:'onb',title:`${L('Onboarding','ऑनबोर्डिंग')} · ${e.name} · ${L('step','स्टेप')} ${k+1}/${n}: ${i.name}`,subject:e.id,page:'workforce',tab:'onbs-'+e.id+'-'+i.check,due:s.dl})})})});
/* the step window */
const SEND={master:1};
window.onbStep=function(eid,c){const e=empById(eid);if(!e)return;const s=onbStatus(e),it=s.items.find(x=>x.check===c)||{name:c},k=kycOf(eid),n=s.items.findIndex(x=>x.check===c)+1;
 let body='';
 if(c==='kyc'){const me_=USERS[state.role].name;
  body=KYCI.map(([i,en,hi])=>{const x=k[i],bk=i==='bank',st=bk?(bankOk(eid)?'Verified':BANK[eid]?'Submitted':'Pending'):x.st;
   const act=bk?`<button type="button" class="btn btn-o btn-s" data-onbbank="${eid}">${BANK[eid]?L('Open bank record','बैंक रिकॉर्ड खोलें'):L('Add bank','बैंक जोड़ें')}</button>`
    :`${st!=='Verified'?`<span data-kycrow="${i}" style="display:inline-block"><span data-kycst hidden></span><span data-kycname hidden></span><input type="file" accept="image/*,.pdf" data-kycfile="${i}" data-kycid="${eid}" style="font-size:12px;max-width:190px"></span>`:''}${st==='Submitted'&&x.subBy!==me_&&canManage()?` <button type="button" class="btn btn-p btn-s" data-onbver="${i}">${L('Verify','सत्यापित करें')}</button>`:''}`;
   return `<div class="row" style="display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line,#eee);flex-wrap:wrap"><span style="flex:1">${L(en,hi)}${x.doc&&!bk?`<small style="display:block;color:var(--muted)">${esc(x.doc)} · ${esc(x.subBy)}</small>`:''}</span><span class="pill ${st==='Verified'?'p-ok':st==='Submitted'?'p-warn':'p-bad'}">${st}</span>${act}</div>`}).join('')+`<p style="font-size:12px;color:var(--muted)">${L('A file is saved when you choose it. Someone else must verify it, that task goes to their Inbox.','फ़ाइल चुनते ही सेव होती है। उसे कोई और सत्यापित करे, वह टास्क उसके इनबॉक्स में जाएगा।')}</p>`}
 else body=`<p style="font-size:13px">${L('This step is done on its own screen. The task goes away when the system finds the data.','यह स्टेप अपनी स्क्रीन पर होता है। डेटा मिलते ही टास्क हट जाता है।')}</p><div class="acts" style="justify-content:flex-start"><button type="button" class="btn btn-p" data-onbopen="${c}">${L('Open','खोलें')}</button></div>`;
 openModal(`<h3>${esc(e.name)} · ${esc(it.name)}</h3><p style="color:var(--muted);font-size:13px">${L('Step','स्टेप')} ${n}/${s.items.length} · ${L('Deadline','अंतिम तारीख़')} ${fmtY(s.dl)}</p>${body}<div class="acts"><button type="button" class="btn btn-o" data-close>${L('Close','बंद')}</button></div>`,(f,close)=>close());
 const bg=document.querySelector('.modal-bg'),again=()=>{bg.remove();render();onbStep(eid,c)};
 bg.querySelectorAll('[data-close]').forEach(x=>x.onclick=()=>bg.remove());
 bg.querySelectorAll('[data-kycfile]').forEach(inp=>inp.onchange=()=>{kycUpload(inp);setTimeout(again,400)});
 bg.querySelectorAll('[data-onbver]').forEach(b=>b.onclick=()=>{const i=b.dataset.onbver;if(k[i].subBy===USERS[state.role].name)return toast(L('Another person must verify this document','यह दस्तावेज़ कोई और सत्यापित करे'));Object.assign(k[i],{st:'Verified',verBy:USERS[state.role].name,verAt:TODAY_S});audit('KYC','Verified',`${e.name} ${i}`,'');again()});
 bg.querySelectorAll('[data-onbbank]').forEach(b=>b.onclick=()=>{bg.remove();state.page='employees';state.view={type:'view',id:eid};state.ptab='bankd';render()});
 bg.querySelectorAll('[data-onbopen]').forEach(b=>b.onclick=()=>onbGo(b.dataset.onbopen,eid))};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ibgo^="workforce:onbs-"]');if(!b)return;e.stopPropagation();e.preventDefault();const p=b.dataset.ibgo.split('onbs-')[1].split('-');onbStep(+p[0],p[1])},true);
/* Employee 360: a small card for HR */
const _pp=profilePage;profilePage=function(id,fl){const h=_pp(id,fl);try{const eid=id||MYEMP[state.role];if(state.ptab!=='job'||(state.view&&state.view.type==='edit')||!canManage())return h;const e=empById(eid);if(!e||!onbJoiners().some(x=>x.id===eid))return h;const s=onbStatus(e),d=s.items.filter(i=>s.o[i.check]).length;
 return h+`<div class="card" style="margin-top:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>${L('Onboarding','ऑनबोर्डिंग')}</b><span class="pill ${s.done?'p-ok':s.late?'p-bad':'p-teal'}">${d}/${s.items.length}</span><small style="color:var(--muted)">${L('Deadline','अंतिम तारीख़')} ${fmtS(s.dl)}</small><span style="flex:1"></span><button type="button" class="btn btn-o btn-s" data-onbv="${eid}">${L('Details','विवरण')}</button></div>`}catch(x){return h}};
}catch(e){console.error('onboard2',e)}})();
