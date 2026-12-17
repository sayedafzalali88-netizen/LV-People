/* Attendance requests and location requests have no pages of their own.
   Raise them from My Requests (which also keeps the history and who has it now); approve them in the Inbox.
   Old links to the two pages land on My Requests. */
attreqPage=function(){return myreqPage()};
locreqPage=function(){return myreqPage()};
/* an Inbox item of an attendance request opens the request window itself */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ibgo^="attreq:ar-"]');if(!b)return;
  e.stopPropagation();e.preventDefault();const id=+b.dataset.ibgo.split('ar-')[1];if(AR.some(a=>a.id===id))arModal(id)},true);
/* the two pages are not listed in any menu */
{const H=p=>p==='attreq'||p==='locreq'||p==='leave';let NB2=0;
 const _m=modPageOn;modPageOn=function(p){if(NB2&&H(p))return false;return _m.apply(this,arguments)};
 const _h=navHTML;navHTML=function(){NB2++;try{return _h.apply(this,arguments)}finally{NB2--}};
 const _l=navListed;navListed=function(P){return H(P)?false:_l(P)}}

/* ---- leave: an Inbox leave item opens the approval window itself (the Approvals tab of the Leave page is gone) ---- */
function leaveDecideModal(id){
  const l=LEAVES.find(x=>x.id===id);if(!l)return;const e=empById(l.emp), b=leaveBalance(l.emp)[l.type]||{};
  const bg=openModal(`<h3>${L('Leave','छुट्टी')} · ${esc(e.name)}</h3><p style="color:var(--muted);font-size:13px">${t(LT[l.type].k)} · ${fmtS(l.from)}${l.to!==l.from?' – '+fmtS(l.to):''} · ${l.days} ${L('day(s)','दिन')}</p>
   <p style="font-size:13px">${L('Reason','कारण')}: ${esc(l.reason||'—')}</p>${b.avail!=null?`<p style="font-size:12px;color:var(--muted)">${L('Balance after this request','इस माँग के बाद बैलेंस')}: ${b.avail}</p>`:''}
   <label>${L('Comment (needed to reject)','टिप्पणी (अस्वीकार के लिए ज़रूरी)')}</label><input class="inp" id="lvc"><div id="me" style="color:var(--bad);font-size:12px;margin-top:6px"></div>
   <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button type="button" class="btn btn-o btn-d" data-lvd="0">${L('Reject','अस्वीकार करें')}</button><button type="button" class="btn btn-p" data-lvd="1">${L('Approve','मंज़ूर करें')}</button></div>`,(f,c)=>c());
  bg.querySelectorAll('[data-lvd]').forEach(x=>x.onclick=()=>{const ok=x.dataset.lvd==='1', c=bg.querySelector('#lvc').value.trim();
    if(!ok&&!c)return bg.querySelector('#me').textContent=t('cr_remark_req');if(l.st!=='pending'){bg.remove();return render()}
    decide('L'+l.id,ok);notify([l.emp],`${L('Your leave','आपकी छुट्टी')} ${fmtS(l.from)}: ${ok?L('approved','मंज़ूर'):L('rejected','अस्वीकृत')}${c?' ('+c+')':''}`,{page:'myreq'},'lvd'+l.id);
    audit('Leave',ok?'Approved':'Rejected',e.name,`${l.type} ${l.from}${c?' · '+c:''}`);bg.remove();toast(t('saved'));render()})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ibgo^="leave:lv-"]');if(!b)return;
  e.stopPropagation();e.preventDefault();leaveDecideModal(+b.dataset.ibgo.split('lv-')[1])},true);

function regDecideModal(id){
  const r=REGS.find(x=>x.id===id);if(!r)return;const e=empById(r.emp);
  const bg=openModal(`<h3>${L('Regularization','रेगुलराइज़ेशन')} · ${esc(e.name)}</h3><p style="font-size:13px">${fmtS(r.date)} · ${esc(r.in||'')} – ${esc(r.out||'')}</p><p style="font-size:13px">${L('Reason','कारण')}: ${esc(r.reason||'—')}</p>
   <label>${L('Comment (needed to reject)','टिप्पणी (अस्वीकार के लिए ज़रूरी)')}</label><input class="inp" id="rgc"><div id="me" style="color:var(--bad);font-size:12px;margin-top:6px"></div>
   <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button type="button" class="btn btn-o btn-d" data-rgd="0">${L('Reject','अस्वीकार करें')}</button><button type="button" class="btn btn-p" data-rgd="1">${L('Approve','मंज़ूर करें')}</button></div>`,(f,c)=>c());
  bg.querySelectorAll('[data-rgd]').forEach(x=>x.onclick=()=>{const ok=x.dataset.rgd==='1', c=bg.querySelector('#rgc').value.trim();if(!ok&&!c)return bg.querySelector('#me').textContent=t('cr_remark_req');
    if(r.st==='pending'){decide('R'+r.id,ok);notify([r.emp],`${L('Your regularization','आपका रेगुलराइज़ेशन')} ${fmtS(r.date)}: ${ok?L('approved','मंज़ूर'):L('rejected','अस्वीकृत')}${c?' ('+c+')':''}`,{page:'myreq'},'rgd'+r.id)}
    audit('Regularization',ok?'Approved':'Rejected',e.name,r.date);bg.remove();toast(t('saved'));render()})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ibgo^="leave:rg-"]');if(!b)return;
  e.stopPropagation();e.preventDefault();regDecideModal(+b.dataset.ibgo.split('rg-')[1])},true);
