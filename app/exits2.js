/* Exits: resignation and exit interview work from the Inbox; the page is only "Exit reasons" */
(function(){try{
Object.assign(T.en,{exits:'Exit reasons'});Object.assign(T.hi,{exits:'एक्ज़िट कारण'});
const E=()=>can('exits','E');
/* Inbox: withdrawal asked */
INBOX_SRC.push((id,out)=>{if(!modOn('requests')||!E())return;
 XRES.filter(r=>r.wd&&r.wd.st==='Pending').forEach(r=>ibAdd(out,{kind:'xt',title:`${L('Withdrawal asked','वापसी माँगी')}: ${nm_(r.emp)} · ${r.no}${r.wd.why?' · '+r.wd.why:''}`,subject:r.emp,page:'exits',tab:'xw-'+r.id}))});
function wdDecide(id,ok){const r=XRES.find(x=>x.id==id);if(!r||!r.wd||r.wd.st!=='Pending')return;
 r.wd.st=ok?'Allowed':'Refused';if(ok){r.status='Withdrawn';empById(r.emp).lwd='';XIT.filter(x=>x.emp===r.emp&&x.status==='Pending').forEach(x=>{x.status='Cancelled'})}
 r.hist.push({at:TODAY_S,by:nm_(me()),act:ok?'Withdrawal allowed':'Withdrawal refused'});
 try{notify([r.emp],`${L('Your withdrawal request was','आपकी वापसी की माँग')} ${ok?L('allowed','मंज़ूर'):L('refused','अस्वीकृत')}`,{page:'myreq'},'XT|wdr'+r.id)}catch(x){}
 audit('Resignation','Withdrawal '+(ok?'allowed':'refused'),nm_(r.emp),'');toast(t('saved'));render()}
function wdModal(id){const r=XRES.find(x=>x.id==id);if(!r)return;
 openModal(`<h3>${L('Withdrawal asked','वापसी माँगी')} · ${r.no} · ${esc(nm_(r.emp))}</h3><div class="card" style="font-size:13px;padding:8px 10px">${esc(r.reason)}<br><small style="color:var(--muted)">${L('Last working day','आख़िरी कार्य दिवस')}: ${r.lwd?fmtS(r.lwd):'—'}</small></div><p style="font-size:13px">${L('Reason to withdraw','वापस लेने का कारण')}: <b>${esc((r.wd&&r.wd.why)||'—')}</b></p><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button type="button" class="btn btn-o btn-d" data-wd="0">${L('Refuse','मना')}</button><button type="button" class="btn btn-p" data-wd="1">${L('Allow withdrawal','वापसी मंज़ूर')}</button></div>`,()=>{});
 const b=document.querySelector('.modal-bg');b.querySelectorAll('[data-close]').forEach(x=>x.onclick=()=>b.remove());b.querySelectorAll('[data-wd]').forEach(x=>x.onclick=()=>{b.remove();wdDecide(id,x.dataset.wd==='1')})}
/* last working day */
function lwdModal(id){const r=XRES.find(x=>x.id==id);if(!r||r.status!=='Approved')return;
 openModal(`<h3>${L('Last working day','आख़िरी कार्य दिवस')} · ${r.no}</h3><label>${t('date')}</label><input class="inp" type="date" name="d" value="${r.lwd}" min="${TODAY_S}"><label>${L('Remark','टिप्पणी')}</label><input class="inp" name="m"><div id="me" style="color:var(--bad);font-size:12px;margin-top:8px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${t('save')}</button></div>`,
 (f,c,bg)=>{const v=Object.fromEntries(new FormData(f));if(!v.d||v.d<TODAY_S)return bg.querySelector('#me').textContent=L('Choose a date from today','आज या उसके बाद की तारीख़ चुनें');
  r.hist.push({at:TODAY_S,by:nm_(me()),act:`Last working day ${r.lwd} → ${v.d}`,note:v.m});r.lwd=v.d;empById(r.emp).lwd=v.d;XIT.filter(x=>x.emp===r.emp&&x.status==='Pending').forEach(x=>{x.due=v.d});audit('Resignation','Last day changed',nm_(r.emp),v.d);c();toast(t('saved'));render()});
 const b=document.querySelector('.modal-bg');b.querySelectorAll('[data-close]').forEach(x=>x.onclick=()=>b.remove())}
document.addEventListener('click',ev=>{let b=ev.target.closest&&ev.target.closest('[data-ibgo^="exits:xi-"],[data-ibgo^="exits:xw-"]');
 if(b){ev.stopPropagation();ev.preventDefault();const t_=b.dataset.ibgo.split(':')[1];if(t_.startsWith('xi-')){const p=t_.slice(3).split('-');return xitFill(+p[0],p[1])}return wdModal(+t_.slice(3))}
 b=ev.target.closest&&ev.target.closest('[data-xlwd]');if(b){ev.stopPropagation();ev.preventDefault();lwdModal(b.dataset.xlwd)}},true);
/* Employee 360 (Job tab): the running exit of the person, with Change last day */
const _pp=profilePage;profilePage=function(id,fl){const h=_pp(id,fl);try{const eid=id||MYEMP[state.role];if(state.ptab!=='job'||(state.view&&state.view.type==='edit')||!E())return h;
 const r=XRES.filter(x=>x.emp===eid&&['Pending Approval','Approved'].includes(x.status)).pop();if(!r)return h;
 return h+`<div class="card" style="margin-top:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>${L('Exit','एक्ज़िट')}</b><span class="pill p-warn">${r.no} · ${esc(r.status)}</span><small style="color:var(--muted)">${esc(r.reason)}${r.lwd?' · '+L('last day','आख़िरी दिन')+' '+fmtS(r.lwd):''}</small><span style="flex:1"></span>${r.status==='Approved'?`<button type="button" class="btn btn-o btn-s" data-xlwd="${r.id}">${L('Change last day','आख़िरी दिन बदलें')}</button>`:''}</div>`}catch(x){return h}};
/* the page */
exitsPage=function(){const hd=`<div class="page-h"><div><h1>${t('exits')}</h1><p>${L('Why people leave and how the exits went. Resignations and exit interviews are worked from the Inbox.','लोग क्यों छोड़ते हैं और एक्ज़िट कैसी रही। इस्तीफ़े और एक्ज़िट इंटरव्यू Inbox से होते हैं।')}</p></div></div>`;
 return hd+(E()?xInsTab():`<div class="card empty">${L('Your exit interview tasks are in the Inbox.','आपके एक्ज़िट इंटरव्यू के टास्क Inbox में हैं।')}</div>`)};
/* register for HR */
rp('x_reg','exits','Resignation and exit register','इस्तीफ़ा और एक्ज़िट रजिस्टर','none','A',()=>({cols:[L('No','नंबर'),L('Name','नाम'),L('Reason','कारण'),L('Asked','माँगा'),L('Last working day','आख़िरी कार्य दिवस'),L('Resignation','इस्तीफ़ा'),L('Exit interview','एक्ज़िट इंटरव्यू')],
 rows:XRES.slice().sort((a,b)=>b.id-a.id).map(r=>{const e=empById(r.emp)||{},x=XIT.filter(k=>k.emp===r.emp).pop();return[r.no,e.name||'',r.reason||'',r.proposed||'',r.lwd||'',r.status,x?x.status:'—']})}));
}catch(e){console.error('exits2',e)}})();
