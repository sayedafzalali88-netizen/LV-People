/* Bank details: pending work in the Inbox, changes from Employee 360 > Profile > Bank. No separate Bank page. */
(function(){try{
const meN=()=>USERS[state.role].name;
const canB=()=>canManage()||can('payroll','E');
const verList=()=>Object.keys(BANK).filter(k=>BANK[k].pend&&BANK[k].pend.by!==meN()).map(Number);
const miss=()=>DATA.emps.filter(e=>e.active&&e.status==='Working'&&!BANK[e.id]).map(e=>e.id);
INBOX_SRC.push((id,out)=>{if(!canB())return;
 const v=verList(),m=miss();
 if(v.length)ibAdd(out,{kind:'bank',title:L('Bank details waiting to verify','बैंक विवरण सत्यापन के इंतज़ार में')+' ('+v.length+')',subject:id,page:'payroll',tab:'bk-ver'});
 if(m.length)ibAdd(out,{kind:'bank',title:L('Bank details missing','बैंक विवरण नहीं है')+' ('+m.length+')',subject:id,page:'payroll',tab:'bk-miss'})});
const bankVerify=id=>{const x=BANK[id];if(!x||!x.pend)return;if(x.pend.by===meN())return toast(L('Another person must verify this','इसे कोई और सत्यापित करे'));const e=empById(id);
 Object.assign(x,{holder:x.pend.holder,bank:x.pend.bank,acc:x.pend.acc,ifsc:x.pend.ifsc,ver:x.ver+1,st:'Verified',by:x.pend.by,verBy:meN()});Object.assign(e,{bank:x.bank,acc:x.acc,ifsc:x.ifsc});x.pend=null;x.hist.push({at:TODAY_S,by:meN(),act:'Verified'});audit('Bank details','Verified',e.name,'v'+x.ver);toast(t('saved'))};
const bankReject=(id,why)=>{const x=BANK[id];if(!x||!x.pend)return;const by=x.pend.by;x.hist.push({at:TODAY_S,by:meN(),act:'Change rejected',note:why});x.pend=null;if(!x.ver)delete BANK[id];audit('Bank details','Rejected',empById(id).name,why)};
const reopenAfter=(fn,mode)=>{const before=new Set([...document.querySelectorAll('.modal-bg')]);fn();const nb=[...document.querySelectorAll('.modal-bg')].find(b=>!before.has(b));if(!nb)return;
 const mo=new MutationObserver(()=>{if(!document.body.contains(nb)){mo.disconnect();setTimeout(()=>bankWork(mode),50)}});mo.observe(document.body,{childList:true})};
window.bankWork=function(mode){
 const ids=mode==='miss'?miss():verList();
 const bg=openModal(`<h3>${mode==='miss'?L('Bank details missing','बैंक विवरण नहीं है'):L('Bank details waiting to verify','बैंक विवरण सत्यापन के इंतज़ार में')} (${ids.length})</h3>
  <p style="margin:0 0 6px;color:var(--muted);font-size:13px">${mode==='miss'?L('These employees have no bank account. Their salary is held until it is added and verified by another person.','इन कर्मचारियों का बैंक खाता नहीं है। जोड़ने और दूसरे व्यक्ति के सत्यापन तक सैलरी रुकी है।'):L('Entered by someone else. You can verify or reject. The person who entered it cannot verify.','किसी और ने भरा है। आप सत्यापित या अस्वीकार कर सकते हैं। भरने वाला खुद सत्यापित नहीं कर सकता।')}</p>
  <div style="max-height:52vh;overflow:auto"><table class="tbl"><thead><tr><th>${t('employees')}</th><th>${mode==='miss'?'':L('New details','नया विवरण')}</th><th>${mode==='miss'?'':L('Entered by','किसने भरा')}</th><th></th></tr></thead><tbody>${ids.map(id=>{const p=(BANK[id]||{}).pend;return `<tr><td>${esc(nm_(id))}</td><td>${p?esc(p.bank)+' '+maskAcc(p.acc):'—'}</td><td>${p?esc(p.by)+' · '+fmtS(p.at):'—'}</td><td style="text-align:right;white-space:nowrap">${mode==='miss'?`<button type="button" class="btn btn-p btn-s" data-bwadd="${id}">${L('Add bank','बैंक जोड़ें')}</button>`:`<button type="button" class="btn btn-p btn-s" data-bwok="${id}">${L('Verify','सत्यापित करें')}</button> <button type="button" class="btn btn-o btn-s" data-bwno="${id}">${L('Reject','अस्वीकार')}</button>`}</td></tr>`}).join('')||`<tr><td colspan="4" style="text-align:center;color:var(--muted);padding:16px">${L('Nothing pending','कुछ बाकी नहीं')}</td></tr>`}</tbody></table></div>
  <div class="acts"><button type="button" class="btn btn-o" data-close>${t('close')||'Close'}</button></div>`,()=>{});
 bg.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>bg.remove());
 bg.querySelectorAll('[data-bwok]').forEach(b=>b.onclick=()=>{bankVerify(+b.dataset.bwok);bg.remove();render();bankWork(mode)});
 bg.querySelectorAll('[data-bwno]').forEach(b=>b.onclick=()=>{const id=+b.dataset.bwno;bg.remove();reopenAfter(()=>openModal(`<h3>${L('Reject bank details','बैंक विवरण अस्वीकार')} · ${esc(nm_(id))}</h3><label>${L('Reason (required)','कारण (ज़रूरी)')}</label><input class="inp" name="why"><div id="me" style="color:var(--bad);font-size:12px;margin-top:6px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${L('Reject','अस्वीकार')}</button></div>`,(f,close,bg2)=>{const w=f.querySelector('[name=why]').value.trim();if(!w)return bg2.querySelector('#me').textContent=t('e_req');bankReject(id,w);close();render()}),mode)});
 bg.querySelectorAll('[data-bwadd]').forEach(b=>b.onclick=()=>{const id=+b.dataset.bwadd;bg.remove();reopenAfter(()=>bankModal(id),mode)});
};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ibgo^="payroll:bk-"]');if(!b)return;e.stopPropagation();e.preventDefault();bankWork(b.dataset.ibgo.split('bk-')[1])},true);
/* Employee 360 > Profile > Bank: Show / Change / History / Verify */
const _ppb=profilePage;
profilePage=function(id,fl){const h=_ppb(id,fl);try{const eid=id||MYEMP[state.role];if(state.ptab!=='bankd'||(state.view&&state.view.type==='edit'))return h;const own=eid===MYEMP[state.role],b=BANK[eid],E=canB();
 if(!E&&!own)return h;
 const st=!b?`<span class="pill p-bad">${L('Missing','नहीं है')}</span>`:b.pend?`<span class="pill p-warn">${L('Change waiting to verify','बदलाव सत्यापन के इंतज़ार में')}</span>`:`<span class="pill p-ok">${L('Verified','सत्यापित')}</span>`;
 return h+`<div class="card" style="margin-top:12px"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>${L('Bank account record','बैंक खाता रिकॉर्ड')}</b> ${st}<span style="flex:1"></span>${b&&E?`<button class="btn btn-o btn-s" data-bpshow="${eid}">${L('Show full number','पूरा नंबर देखें')}</button>`:''}${E?`<button class="btn btn-p btn-s" data-bpedit="${eid}">${b?L('Change','बदलें'):L('Add','जोड़ें')}</button>`:''}${b?`<button class="btn btn-o btn-s" data-bphist="${eid}">${L('History','इतिहास')}</button>`:''}${b&&b.pend&&E&&b.pend.by!==meN()?`<button class="btn btn-p btn-s" data-bpver="${eid}">${L('Verify','सत्यापित करें')}</button>`:''}</div>
  <div class="kv" style="margin-top:8px">${b?`<div><small>${L('Holder','धारक')}</small><b>${esc(b.holder)}</b></div><div><small>${L('Bank','बैंक')}</small><b>${esc(b.bank)}</b></div><div><small>${L('Account','खाता')}</small><b>${maskAcc(b.acc)}</b></div><div><small>IFSC</small><b>${esc(b.ifsc)}</b></div>`:`<small>${L('No bank account yet. Salary stays held until it is added and verified.','अभी बैंक खाता नहीं। जोड़ने और सत्यापन तक सैलरी रुकी रहेगी।')}</small>`}</div>
  ${b&&b.pend?`<p style="font-size:13px;color:var(--muted)">${L('Waiting to verify','सत्यापन बाकी')}: ${esc(b.pend.bank)} ${maskAcc(b.pend.acc)} · ${esc(b.pend.by)}. ${L('Salary is held until another person verifies it.','दूसरे व्यक्ति के सत्यापन तक सैलरी रुकी है।')}</p>`:''}</div>`}catch(x){console.warn('bank card',x);return h}};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-bpshow],[data-bpedit],[data-bphist],[data-bpver]');if(!b)return;e.preventDefault();e.stopPropagation();
 if(b.dataset.bpshow){const x=BANK[b.dataset.bpshow];audit('Bank details','Viewed in full',empById(b.dataset.bpshow).name,'');listModal(esc(empById(b.dataset.bpshow).name),[esc(x.holder),esc(x.bank),`<b>${esc(x.acc)}</b>`,esc(x.ifsc)])}
 else if(b.dataset.bpedit)bankModal(+b.dataset.bpedit);
 else if(b.dataset.bphist){const x=BANK[b.dataset.bphist];listModal(esc(empById(b.dataset.bphist).name)+' · '+L('Bank history','बैंक इतिहास'),(x.hist||[]).slice().reverse().map(h=>`${fmtS(h.at)} · ${esc(h.by)} · ${esc(h.act)}${h.note?' · '+esc(h.note):''}`))}
 else if(b.dataset.bpver){bankVerify(+b.dataset.bpver);render()}},true);
}catch(e){console.error('bank inbox',e)}})();
