/* Payslip store: when a payslip is published, a frozen copy is saved per employee (store PSLIP, key "<emp>|<month>").
   An employee reads only their own published copy; the company salary data is not needed in their browser.
   HR also gets old published months saved here once (migration), and any unpublish hides the copy from the employee. */
(function(){
const PSLIP={};window.PSLIP=PSLIP;
try{if(!DATASTORES.includes('PSLIP'))DATASTORES.push('PSLIP');if(!EMPSTORES.includes('PSLIP'))EMPSTORES.push('PSLIP')}catch(e){}
const kf=(id,mk)=>id+'|'+mk, clone=o=>JSON.parse(JSON.stringify(o));
const hr=()=>state.role==='admin'||state.role==='hr';
function freeze(e,mk,v){let c;try{c=clone(calc(e,mk))}catch(x){return null}
 return{emp:e.id,mk,v:v||1,pub:true,at:TODAY_S,by:USERS[state.role].name,c,
  h:{name:e.name,code:e.code,desig:e.desig,dept:e.dept,branch:e.branch,pan:e.pan||'',uan:e.uan||'',acc:e.acc||''},
  org:{org:ORGS.org,address:ORGS.address}}}
/* HR browser: keep PSLIP in step with PUB (publish, unpublish, republish, old months) */
let sig='';
function sweep(){if(!hr()||typeof PUB!=='object')return;
 const s=Object.keys(PUB).map(m=>m+':'+Object.keys(PUB[m]||{}).length).join(',')+'|'+Object.keys(PSLIP).length+'|'+PUBH.length;if(s===sig)return;
 try{let n=0;
  Object.keys(PUB).forEach(mk=>{if(!PMON[mk]||(PAYRUN[mk]||'draft')==='draft')return;Object.keys(PUB[mk]||{}).forEach(id=>{const e=empById(+id);if(!e)return;const k=kf(+id,mk), r=PSLIP[k];
   if(!r){const f=freeze(e,mk,1);if(f){PSLIP[k]=f;n++}}else if(!r.pub){const f=freeze(e,mk,(r.v||1)+1);if(f){PSLIP[k]=f;n++}}})});
  Object.keys(PSLIP).forEach(k=>{const r=PSLIP[k];if(r.pub&&!(PUB[r.mk]&&PUB[r.mk][r.emp])){r.pub=false;r.hidden=TODAY_S;n++}});
  if(n)audit('Payslip','Saved copies updated',String(n),'');
 }catch(x){console.error('pslip',x)}
 sig=Object.keys(PUB).map(m=>m+':'+Object.keys(PUB[m]||{}).length).join(',')+'|'+Object.keys(PSLIP).length+'|'+PUBH.length}
const _r=render;render=function(){try{sweep()}catch(x){}return _r.apply(this,arguments)};
/* show a frozen payslip with the normal payslip layout */
function psHTML(r){const e={id:r.emp,...r.h}, _c=calc, _o=[ORGS.org,ORGS.address];calc=()=>r.c;try{ORGS.org=r.org.org;ORGS.address=r.org.address;return payslipHTML(e,r.mk)}finally{calc=_c;ORGS.org=_o[0];ORGS.address=_o[1]}}
const _ms=mySlip;
mySlip=function(){const mk=state.paym;
 if(state.payview&&state.payview!==me()){try{audit('Payslip','Viewed',nmE(state.payview),mkP(mk))}catch(x){}return _ms()}
 const r=PSLIP[kf(me(),mk)];
 if(r&&r.pub)return `<div style="margin-bottom:12px"><button class="btn btn-p btn-s" data-print>⬇ ${t('download')}</button> <small style="color:var(--muted)">${L('Published','प्रकाशित')} ${fmtS(r.at)}${r.v>1?' · '+L('revised v','संशोधित v')+r.v:''}</small></div>${psHTML(r)}`;
 if(!hr())return `<div class="card empty"><p style="color:var(--muted)">${L('Your payslip for this month has not been published yet. HR will publish it.','इस महीने की आपकी पे-स्लिप अभी प्रकाशित नहीं हुई। HR इसे प्रकाशित करेगा।')}</p></div>`;
 return _ms()};
})();
