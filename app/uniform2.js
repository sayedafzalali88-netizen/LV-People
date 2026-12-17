/* Uniform and ID card: issue tasks in the Inbox, replacement requests, record stays in the register */
(function(){try{
const IT={'Uniform':['Uniform','यूनिफ़ॉर्म'],'ID Card':['ID card','ID कार्ड'],'Both':['Uniform and ID card','यूनिफ़ॉर्म और ID कार्ड']};
const il=k=>L(...(IT[k]||[k,k]));
KINDL.uni=['Uniform & ID','यूनिफ़ॉर्म और ID'];IBKIND.uni=['do','Issue it','जारी करें','Issue','जारी करें'];
IBK.Hire+=' uni';IBKM.uni='Hire';
/* tasks */
INBOX_SRC.push((id,out)=>{if(!canManage())return;
 DATA.emps.filter(e=>e.active&&onbJoiners().some(j=>j.id===e.id)).forEach(e=>{if(uniDone(e))return;let d=false;try{d=onbStatus(e).done}catch(x){}if(!d)return;
  const r=uniRow(e)||{};ibAdd(out,{kind:'uni',title:`${L('Issue uniform and ID card','यूनिफ़ॉर्म और ID कार्ड दें')} · ${e.name}${r.uniform?' ('+L('ID card left','ID कार्ड बाकी')+')':r.idcard?' ('+L('uniform left','यूनिफ़ॉर्म बाकी')+')':''}`,subject:e.id,page:'workforce',tab:'uni-'+e.id})});
 UREQ.filter(q=>q.st==='Open').forEach(q=>ibAdd(out,{kind:'uni',title:`${L('Replacement','बदलना')}: ${il(q.item)} · ${nm_(q.emp)} · ${q.kind}`,subject:q.emp,page:'workforce',tab:'unr-'+q.id}))});
/* first issue */
function issueNew(eid){const e=empById(eid),r=uniRow(e)||{};
 openModal(`<h3>${esc(e.name)} · ${L('Uniform & ID card','यूनिफ़ॉर्म और ID कार्ड')}</h3>
 <label>${L('Uniform issued on','यूनिफ़ॉर्म कब दी')}</label><input class="inp" type="date" name="u" value="${r.uniform||''}" max="${TODAY_S}">
 <label>${L('Size or set (optional)','साइज़ या सेट (वैकल्पिक)')}</label><input class="inp" name="sz" value="${esc(r.size||'')}">
 <label>${L('ID card issued on','ID कार्ड कब दिया')}</label><input class="inp" type="date" name="i" value="${r.idcard||''}" max="${TODAY_S}">
 <p style="font-size:12px;color:var(--muted)">${L('Fill only what was given. The task stays until both are given.','जो दिया वही भरें। दोनों देने तक टास्क रहेगा।')}</p><div id="me" style="color:var(--bad);font-size:12px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${t('save')}</button></div>`,
 (f,close,bg)=>{const u=f.querySelector('[name=u]').value,i=f.querySelector('[name=i]').value,sz=f.querySelector('[name=sz]').value.trim();
  if(!u&&!i)return bg.querySelector('#me').textContent=L('Enter at least one date','कम से कम एक तारीख़ भरें');
  let row=uniRow(e);if(!row){row={id:++seq,emp:eid,uniform:'',idcard:''};SRC.uniform.push(row)}
  if(u)row.uniform=u;if(i)row.idcard=i;if(sz)row.size=sz;row.by=nm_(me());
  audit('Uniform & ID card','Issued',e.name,`${u?'uniform '+u:''} ${i?'ID '+i:''}`.trim());close();toast(t('saved'));render()});
 const b=document.querySelector('.modal-bg');b.querySelectorAll('[data-close]').forEach(x=>x.onclick=()=>b.remove())}
/* replacement: issue and reject */
function issueReq(qid){const q=UREQ.find(x=>x.id==qid);if(!q||q.st!=='Open')return;
 openModal(`<h3>${il(q.item)} · ${nmE(q.emp)}</h3><p style="font-size:13px;color:var(--muted)">${q.kind}${q.note?' · '+esc(q.note):''}</p><label>${L('Issued on','कब दिया')}</label><input class="inp" type="date" name="d" value="${TODAY_S}" max="${TODAY_S}"><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${L('Issue','दें')}</button></div>`,
 (f,close)=>{const d=f.querySelector('[name=d]').value||TODAY_S;Object.assign(q,{st:'Done',doneAt:d,doneBy:nm_(me())});audit('Uniform & ID card','Replacement issued',nmE(q.emp),q.item+' '+q.kind);
  try{notify([q.emp],`${L('Issued','दिया गया')}: ${il(q.item)}`,{page:'myspace'},'unr'+q.id)}catch(x){}close();toast(t('saved'));render()});
 const b=document.querySelector('.modal-bg');b.querySelectorAll('[data-close]').forEach(x=>x.onclick=()=>b.remove())}
function rejReq(qid){const q=UREQ.find(x=>x.id==qid);if(!q||q.st!=='Open')return;
 openModal(`<h3>${L('Reject','अस्वीकार')} · ${il(q.item)} · ${nmE(q.emp)}</h3><label>${L('Reason','कारण')} *</label><input class="inp" name="r"><div id="me" style="color:var(--bad);font-size:12px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${L('Reject','अस्वीकार')}</button></div>`,
 (f,close,bg)=>{const r=f.querySelector('[name=r]').value.trim();if(!r)return bg.querySelector('#me').textContent=t('e_req');Object.assign(q,{st:'Rejected',doneAt:TODAY_S,doneBy:nm_(me()),note2:r});audit('Uniform & ID card','Replacement rejected',nmE(q.emp),r);
  try{notify([q.emp],`${L('Not approved','मंज़ूर नहीं')}: ${il(q.item)} · ${r}`,{page:'myspace'},'unr'+q.id)}catch(x){}close();toast(t('saved'));render()});
 const b=document.querySelector('.modal-bg');b.querySelectorAll('[data-close]').forEach(x=>x.onclick=()=>b.remove())}
/* request */
window.uniRequest=function(eid){const e=empById(eid);
 openModal(`<h3>${L('Request uniform / ID card','यूनिफ़ॉर्म / ID कार्ड माँगें')} · ${esc(e.name)}</h3><label>${L('Item','चीज़')}</label><select class="inp" name="i">${Object.keys(IT).map(k=>`<option value="${k}">${il(k)}</option>`).join('')}</select>
 <label>${L('Reason','कारण')}</label><select class="inp" name="k">${[['Damaged','खराब हुआ'],['Lost','खो गया'],['Size change','साइज़ बदलना'],['Worn out','घिस गया']].map(([a,b])=>`<option value="${a}">${L(a,b)}</option>`).join('')}</select>
 <label>${L('Note (optional)','नोट (वैकल्पिक)')}</label><input class="inp" name="n"><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${L('Send request','अनुरोध भेजें')}</button></div>`,
 (f,close)=>{const v=Object.fromEntries(new FormData(f));if(UREQ.some(q=>q.emp===eid&&q.st==='Open'&&q.item===v.i))return toast(L('A request for this is already open','इसका अनुरोध पहले से खुला है'));
  UREQ.push({id:++seq,emp:eid,item:v.i,kind:v.k,note:(v.n||'').trim(),date:TODAY_S,st:'Open',by:me()});audit('Uniform & ID card','Request',e.name,v.i+' '+v.k);
  try{notify([hrId()],`${L('Replacement request','बदलने का अनुरोध')}: ${il(v.i)} · ${e.name}`,{page:'workforce',tab:'uniform'},'unq'+Date.now())}catch(x){}close();toast(L('Request sent to HR','अनुरोध HR को गया'));render()});
 const b=document.querySelector('.modal-bg');b.querySelectorAll('[data-close]').forEach(x=>x.onclick=()=>b.remove())};
window.uniIssueNew=issueNew;
document.addEventListener('click',e=>{let b=e.target.closest&&e.target.closest('[data-ibgo^="workforce:uni-"],[data-ibgo^="workforce:unr-"]');
 if(b){e.stopPropagation();e.preventDefault();const t_=b.dataset.ibgo.split(':')[1];return t_.startsWith('uni-')?issueNew(+t_.slice(4)):issueReq(+t_.slice(4))}
 b=e.target.closest&&e.target.closest('[data-ureqdone],[data-ureqrej],[data-unreq]');if(!b)return;e.stopPropagation();e.preventDefault();
 if(b.dataset.ureqdone)return issueReq(b.dataset.ureqdone);if(b.dataset.ureqrej)return rejReq(b.dataset.ureqrej);uniRequest(+b.dataset.unreq)},true);
/* the register's own Mark issued button also takes the size */
/* profile (Job tab): request button for me, or for my team member, or for HR */
const _pp=profilePage;profilePage=function(id,fl){const h=_pp(id,fl);try{const eid=id||MYEMP[state.role];if(state.ptab!=='job'||(state.view&&state.view.type==='edit'))return h;const e=empById(eid);if(!e||!e.active)return h;
 if(!(eid===me()||canManage()||e.mgr===me()))return h;const r=uniRow(e)||{};
 return h+`<div class="card" style="margin-top:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>${L('Uniform & ID card','यूनिफ़ॉर्म और ID कार्ड')}</b><span class="pill ${r.uniform?'p-ok':'p-warn'}">${L('Uniform','यूनिफ़ॉर्म')} ${r.uniform?fmtS(r.uniform):L('not yet','अभी नहीं')}</span><span class="pill ${r.idcard?'p-ok':'p-warn'}">ID ${r.idcard?fmtS(r.idcard):L('not yet','अभी नहीं')}</span><span style="flex:1"></span><button type="button" class="btn btn-o btn-s" data-unreq="${eid}">${L('Request replacement','बदलने की माँग')}</button></div>`}catch(x){return h}};
}catch(e){console.error('uniform2',e)}})();
