/* Manpower plan gate for the employee bulk upload:
   1) no active plan: the upload is locked until a plan exists (or is built from the file, with confirmation)
   2) a file that takes any branch + designation above its plan is rejected whole
   3) a "Raise requisition" button on plan rows with a shortage */
(function(){
const MPG={skip:false,build:null};
const hasPlan=()=>SRC.plan.some(r=>(r.status||'Active')==='Active');
const nmB=id=>nm('branches',id), nmD=id=>nm('desigs',id);
const planOf=(b,d)=>SRC.plan.filter(r=>(r.status||'Active')==='Active'&&r.branch==b&&r.desig==d).reduce((s,r)=>s+r.required,0);
const nowOf=(b,d)=>DATA.emps.filter(e=>e.active&&e.branch==b&&e.desig==d).length;
const canPlan=()=>can('workforce','A');
/* groups of new employees in a parsed file */
function groups(r){const g={};(r.ok||[]).forEach(x=>{const k=x.branch+'|'+x.desig;(g[k]=g[k]||{b:+x.branch,d:+x.desig,n:0,rows:[],x:x}).n++;g[k].rows.push(x.row)});return Object.values(g)}
const _pb=ckBulkParse;
ckBulkParse=function(text,mode){
 if(MPG.skip)return _pb(text,mode);
 if(!hasPlan())return{fatal:L('Upload is locked: there is no manpower plan yet. Set the plan first, or build it from this file.','अपलोड बंद है: अभी कोई मैनपावर प्लान नहीं है। पहले प्लान बनाएँ, या इसी फ़ाइल से बनाएँ।'),gate:true};
 const r=_pb(text,mode);if(r.fatal)return r;
 const over=groups(r).map(g=>({...g,plan:planOf(g.b,g.d),now:nowOf(g.b,g.d)})).filter(g=>g.now+g.n>g.plan);
 if(over.length){r.over=over;r.rejected=r.ok.length+(r.upd||[]).length;r.ok=[];r.upd=[];r.same=r.same||[]}
 return r};
/* preview: banner and the table of groups over the plan */
const _pv=ckPrevHTML;
ckPrevHTML=function(r){
 if(r&&r.gate)return `<div class="card" style="margin-top:12px;border-left:4px solid var(--bad)"><b style="color:var(--bad)">${esc(r.fatal)}</b><div class="acts" style="margin-top:8px"><button class="btn btn-p btn-s" data-mpgoplan>${L('Go to Manpower plan','मैनपावर प्लान पर जाएँ')}</button>${canPlan()?`<button class="btn btn-o btn-s" data-mpbuild>${L('Build plan from my file','मेरी फ़ाइल से प्लान बनाएँ')}</button>`:''}</div></div>`;
 let h=_pv(r);
 if(r&&r.over)h=`<div class="card" style="margin-top:12px;border-left:4px solid var(--bad)"><b style="color:var(--bad)">${L('Upload rejected. Nothing was saved.','अपलोड रद्द। कुछ सेव नहीं हुआ।')}</b> ${L('These groups go above the manpower plan:','ये समूह मैनपावर प्लान से ऊपर जाते हैं:')}
  <div class="tw"><table class="tbl"><thead><tr><th>${L('Branch','शाखा')}</th><th>${t('desig')}</th><th>${L('Plan','प्लान')}</th><th>${L('Now','अभी')}</th><th>${L('In file','फ़ाइल में')}</th><th>${L('Over by','ज़्यादा')}</th><th>${L('Rows','पंक्तियाँ')}</th></tr></thead><tbody>${r.over.map(g=>`<tr><td>${esc(nmB(g.b))}</td><td>${esc(nmD(g.d))}</td><td>${g.plan}</td><td>${g.now}</td><td>${g.n}</td><td><span class="pill p-bad">+${g.now+g.n-g.plan}</span></td><td style="font-size:12px">${g.rows.slice(0,8).join(', ')}${g.rows.length>8?'…':''}</td></tr>`).join('')}</tbody></table></div>
  <p style="font-size:12px;color:var(--muted);margin:6px 0 0">${L('Correct the file, or raise the plan first (HR / Admin).','फ़ाइल सुधारें, या पहले प्लान बढ़ाएँ (HR / Admin)।')}</p>
  <div class="acts"><button class="btn btn-o btn-s" data-mpgoplan>${L('Edit plan','प्लान बदलें')}</button><button class="btn btn-o btn-s" data-mpoverdl>${L('Download error list','गलती की सूची')}</button></div></div>`+h;
 return h};
/* locked banner on the Import screen even before a file is checked */
const _ci=ckImports;
ckImports=function(){const h=_ci();if(hasPlan())return h;
 return `<div class="card" style="margin-bottom:12px;border-left:4px solid var(--bad)"><b style="color:var(--bad)">🔒 ${L('Employee upload is locked','कर्मचारी अपलोड बंद है')}</b><p style="font-size:13px;margin:4px 0 8px">${L('Set the manpower plan first, so the uploaded people match it. Or check your file and build the plan from it.','पहले मैनपावर प्लान बनाएँ ताकि अपलोड हुए लोग उससे मिलें। या अपनी फ़ाइल जाँचें और उसी से प्लान बनाएँ।')}</p><button class="btn btn-p btn-s" data-mpgoplan>${L('Go to Manpower plan','मैनपावर प्लान पर जाएँ')}</button> ${canPlan()?`<button class="btn btn-o btn-s" data-mpbuild>${L('Build plan from my file','मेरी फ़ाइल से प्लान बनाएँ')}</button>`:''}</div>`+h};
/* build the plan from the file */
function buildModal(){
 if(!canPlan())return toast(L('Only HR or Admin can build the plan','सिर्फ़ HR या Admin प्लान बना सकते हैं'));
 if(!CKB.text.trim())return toast(L('First choose or paste the employee file','पहले कर्मचारी फ़ाइल चुनें या पेस्ट करें'));
 MPG.skip=true;let r;try{r=ckBulkParse(CKB.text,'new')}finally{MPG.skip=false}
 if(r.fatal)return toast(r.fatal);
 const gs=groups(r).sort((a,b)=>nmB(a.b).localeCompare(nmB(b.b)));
 if(!gs.length)return toast(L('No valid new rows in the file','फ़ाइल में कोई सही नई पंक्ति नहीं'));
 const keys=g=>({branch:g.b,func:+g.x.func,dept:+g.x.dept,division:+g.x.division,subdiv:+g.x.subdiv,desig:g.d});
 const todo=gs.map(g=>{const ex=SRC.plan.find(x=>(x.status||'Active')==='Active'&&x.branch==g.b&&x.desig==g.d);return{g,ex,need:Math.max(g.n+nowOf(g.b,g.d),ex?ex.required:0)}});
 openModal(`<h3>${L('Build manpower plan from the file','फ़ाइल से मैनपावर प्लान बनाएँ')}</h3><p style="font-size:13px;color:var(--muted)">${L('Nothing is imported now. Plan = people already working + people in the file, for each branch and designation. Rows already in the plan are only raised, never lowered.','अभी कुछ इम्पोर्ट नहीं होगा। प्लान = पहले से काम कर रहे लोग + फ़ाइल के लोग, हर शाखा और पद के लिए। प्लान की मौजूदा पंक्ति सिर्फ़ बढ़ती है, घटती नहीं।')}</p>
 <div class="tw"><table class="tbl"><thead><tr><th>${L('Branch','शाखा')}</th><th>${t('desig')}</th><th>${L('Now','अभी')}</th><th>${L('In file','फ़ाइल में')}</th><th>${L('Plan','प्लान')}</th><th></th></tr></thead><tbody>${todo.map(o=>`<tr><td>${esc(nmB(o.g.b))}</td><td>${esc(nmD(o.g.d))}</td><td>${nowOf(o.g.b,o.g.d)}</td><td>${o.g.n}</td><td><b>${o.need}</b></td><td style="font-size:12px;color:var(--muted)">${o.ex?(o.ex.required>=o.need?L('no change','कोई बदलाव नहीं'):L('raised from ','बढ़ेगा, पहले ')+o.ex.required):L('new row','नई पंक्ति')}</td></tr>`).join('')}</tbody></table></div>
 ${r.bad.length?`<p style="font-size:12px;color:var(--bad);margin:6px 0 0">${r.bad.length} ${L('rows with errors are left out (fix them and check the file again).','गलती वाली पंक्तियाँ छोड़ी गई हैं (सुधारकर फ़ाइल फिर जाँचें)।')}</p>`:''}
 <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${L('Confirm as plan','प्लान के रूप में पक्का करें')}</button></div>`,
 (f,close)=>{let a=0,u=0;todo.forEach(o=>{if(o.ex){if(o.need>o.ex.required){o.ex.hist.push({at:TODAY_S,by:USERS[state.role].name,act:'Built from import',note:`required ${o.ex.required}→${o.need}`});o.ex.required=o.need;u++}return}
   const k=keys(o.g);SRC.plan.push({id:++seq,no:sysNo('MPM',SRC.plan.length+1),...k,required:o.need,lvl:1,effective:TODAY_S,status:'Active',hist:[{at:TODAY_S,by:USERS[state.role].name,act:'Built from import',note:`required ${o.need}`}]});a++});
   audit('Manpower plan','Built from import file',`${a} added, ${u} raised`,'');close();toast(`${L('Plan saved','प्लान सेव हुआ')}: ${a} ${L('new rows','नई पंक्तियाँ')}, ${u} ${L('raised','बढ़ीं')}`);CKB.res=null;render()})}
/* raise requisition from a plan row with shortage */
const _wp=wfPlan;
wfPlan=function(){let h=_wp();const live=planRows();
 return h.replace(/<button class="btn btn-o btn-s" data-mphist="(\d+)">/g,(m,id)=>{const p=live.find(x=>x.id==id);if(!p)return m;let extra='';
  try{if(can('recruit','A')||can('recruit','E')){const need=planNeed(p), open=reqOpenPos(p.branch,p.desig);
   if(need>0)extra=`<button class="btn btn-p btn-s" data-mpreq="${id}">${L('Raise requisition','माँग करें')}</button> `;
   else if(open>0)extra=`<span class="pill p-teal">${L('Req open','माँग खुली')} · ${open}</span> `}}catch(x){}
  return extra+m})};
document.addEventListener('click',ev=>{const t_=ev.target.closest&&ev.target.closest('[data-mpgoplan],[data-mpbuild],[data-mpreq],[data-mpoverdl]');if(!t_)return;
 if(t_.dataset.mpgoplan!==undefined){ev.preventDefault();state.page='settings';state.stab='mpplan';render()}
 else if(t_.dataset.mpbuild!==undefined){ev.preventDefault();buildModal()}
 else if(t_.dataset.mpreq!==undefined){ev.preventDefault();rcReqModal(+t_.dataset.mpreq)}
 else if(t_.dataset.mpoverdl!==undefined){const r=CKB.res;if(r&&r.over)csvDl('upload-over-plan.csv',[['Branch','Designation','Plan','Now','In file','Over by','Rows'],...r.over.map(g=>[nmB(g.b),nmD(g.d),g.plan,g.now,g.n,g.now+g.n-g.plan,g.rows.join(' ')])])}},true);
/* Core Setting > Organization > Manpower plan (the same plan rows as Recruitment > Manpower plan) */
NEWT.mpplan=['Manpower plan','मैनपावर प्लान'];
{const og=SGR.find(g=>g.id==='org');if(og&&!og.tabs.includes('mpplan')){const i=og.tabs.indexOf('desigs');og.tabs.splice(i<0?og.tabs.length:i+1,0,'mpplan')}}
window.mpPlanTab=function(){
 const bar=`<div class="card" style="margin-bottom:12px"><b>${L('Order of setup','सेटअप का क्रम')}:</b> ${L('1. Organization structure','1. ऑर्गनाइज़ेशन स्ट्रक्चर')} → <b>${L('2. Manpower plan (here)','2. मैनपावर प्लान (यहाँ)')}</b> → ${L('3. Employee upload','3. कर्मचारी अपलोड')}
  <p style="font-size:12.5px;color:var(--muted);margin:6px 0">${hasPlan()?L('The employee upload is open. A file that takes any branch and designation above its plan is rejected.','कर्मचारी अपलोड खुला है। जो फ़ाइल किसी शाखा और पद को प्लान से ऊपर ले जाए वह रद्द होती है।'):L('The employee upload is locked until there is a plan. Add rows here, or build the plan from your employee file.','प्लान बनने तक कर्मचारी अपलोड बंद है। यहाँ पंक्तियाँ जोड़ें, या अपनी कर्मचारी फ़ाइल से प्लान बनाएँ।')}</p>
  ${canPlan()?`<label class="btn btn-o btn-s" style="margin:0;cursor:pointer">${L('Build plan from employee file','कर्मचारी फ़ाइल से प्लान बनाएँ')}<input type="file" id="mpbf" accept=".csv,.txt" style="display:none"></label>`:''}</div>`;
 return bar+wfPlan()};
document.addEventListener('change',ev=>{const fi=ev.target;if(!fi||fi.id!=='mpbf')return;const f=fi.files[0];if(!f)return;f.text().then(x=>{CKB.text=x;CKB.file=f.name;buildModal()})},true);
})();
