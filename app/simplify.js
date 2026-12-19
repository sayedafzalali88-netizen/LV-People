/* =====================================================================================
   One place for one job (Step 2 of making the ERP simple, docs/discussion/mockup-simplify.html)
   1. Import center: every Excel import of the ERP is on one page, in tabs:
      Organization (was Core Setting › Organization › Import from Excel), Employees and data (was Cockpit › Imports),
      Machine punches (was Core Setting › Integration › Punch log and import) and KPI reports (the old Import center).
      It sits in the Administration menu. The screens are the same functions as before; only their place changes.
   2. The setup of a module is only in Core Setting:
      Training › Setup (once) (course categories, course rights, review templates) → Core Setting › Training setup,
      Recruitment › Recruiters → Core Setting › Recruitment setup,
      the Templates group is split: Induction → Training setup; Daily work, Alteration, Stock audit → My Assignment setup;
      Exit interview → Exit setup; Greetings → Notifications.
   ===================================================================================== */
(function(){
const div=h=>{const d=document.createElement('div');d.innerHTML=h;return d};

/* ---------- 1. Import center ---------- */
const _ip=importPage;
function kpiHTML(){const d=div(_ip());const h=d.querySelector('.page-h');if(h)h.remove();return d.innerHTML}
function empHTML(){const d=div(ckImports());
  /* the cards that only linked to other import screens are gone: those screens are tabs of this page now */
  const g=d.querySelector('[data-ckimp]');if(g){const box=g.closest('.grid');if(box)box.remove();else g.closest('.card').remove()}
  for(const c of [...d.children]){if(c.tagName!=='P')break;c.remove()}
  return d.innerHTML}
const TABS=[
 ['org','Organization','संगठन',()=>can('settings','V'),()=>window.orgImpTab()],
 ['emp','Employees and data','कर्मचारी और डेटा',()=>can('ck_imp','V'),empHTML],
 ['punch','Machine punches','मशीन पंच',()=>can('settings','V')&&modOn('timeoffice'),()=>blogTab()],
 ['kpi','KPI reports','KPI रिपोर्ट',()=>can('import','V')&&modOn('pms'),kpiHTML]];
const imTabs=()=>TABS.filter(x=>{try{return x[3]()}catch(e){return false}});
importPage=function(){const T=imTabs();
  if(!T.length)return `<div class="card empty"><p style="color:var(--muted)">${L('You do not have access to any import. Ask HR or Admin.','आपको किसी इम्पोर्ट का अधिकार नहीं है। HR या Admin से कहें।')}</p></div>`;
  const tab=T.find(x=>x[0]===state.imhub)||T[0];state.imhub=tab[0];
  return `<div class="page-h"><div><h1>${t('import')}</h1><p>${L('Every Excel import of the ERP in one place. Each file is checked row by row before anything is saved.','ERP के सारे Excel इम्पोर्ट एक जगह। कुछ भी सेव होने से पहले फ़ाइल की हर लाइन जाँची जाती है।')}</p></div></div>
   <div class="tabs">${T.map(x=>`<button data-imhub="${x[0]}" class="${x===tab?'on':''}">${L(x[1],x[2])}</button>`).join('')}</div>`+tab[4]()};
try{TABKEY.import='imhub'}catch(e){}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-imhub]');if(!b||!b.closest('#main'))return;state.imhub=b.dataset.imhub;render()});
/* the side menu and "My work" show the tabs */
try{const _ns=navSections;navSections=function(P){if(P!=='import')return _ns(P);const T=imTabs();return T.length>1?T.map(x=>({tk:'imhub',tv:x[0],label:L(x[1],x[2])})):[]}}catch(e){}
/* the page opens for whoever has any of the imports */
try{const _can=can;can=function(p,a){if(p==='import'&&a==='V'&&!_can('import','V'))return TABS.slice(0,3).some(x=>{try{return x[3]()}catch(e){return false}});return _can.apply(this,arguments)}}catch(e){}
/* the menu: Import center sits in Administration, not in PMS */
try{NAVMODS.forEach(g=>{const i=g.ids.indexOf('import');if(i>=0)g.ids.splice(i,1)});const ad=NAVMODS.find(g=>g.ids.includes('settings'));if(ad)ad.ids.splice(ad.ids.indexOf('settings')+1,0,'import');SB_PG.import='admin'}catch(e){console.warn('import menu',e)}

/* the old places are gone */
try{const og=SGR.find(g=>g.id==='org');if(og)og.tabs=og.tabs.filter(k=>k!=='orgimp')}catch(e){}
try{const ig=SGR.find(g=>g.id==='intg');if(ig)ig.tabs=ig.tabs.filter(k=>k!=='blog')}catch(e){}

/* ---------- 2. Each module's setup only in Core Setting ---------- */
try{
  const G=id=>SGR.find(g=>g.id===id);
  const tn=G('tnset');if(tn)tn.tabs=['tnsetup','tnccat','tnlr','tnrtpl','induction'];
  const rc=G('rcset');if(rc)rc.tabs=['rcrecr',...rc.tabs.filter(k=>k!=='rcrecr')];
  const tp=G('tpl');if(tp)SGR.splice(SGR.indexOf(tp),1);
  SGR.push({id:'dcset',en:'My Assignment setup',hi:'मेरा असाइनमेंट सेटअप',tabs:['daily','alt','stk']});
  SGR.push({id:'exset',en:'Exit setup',hi:'एक्ज़िट सेटअप',tabs:['xtpl']});
  const nt=G('notif');if(nt&&!nt.tabs.includes('wtpl'))nt.tabs.push('wtpl');
  Object.assign(NEWT,{tnsetup:['General','सामान्य'],tnccat:['Course categories','कोर्स कैटेगरी'],tnlr:['Course rights','कोर्स के अधिकार'],tnrtpl:['Review templates','रिव्यू टेम्पलेट'],
    induction:['Induction template','इंडक्शन टेम्पलेट'],rcrecr:['Recruiters','रिक्रूटर']});
  const _st=settingsTabOn;settingsTabOn=function(k){
    if(k==='tnccat')return modOn('training')&&canBase()&&can('learnmgr','V')&&_st.apply(this,arguments);
    if(k==='tnlr')return modOn('training')&&state.role==='admin'&&_st.apply(this,arguments);
    if(k==='tnrtpl')return modOn('training')&&canManage()&&_st.apply(this,arguments);
    if(k==='rcrecr')return modOn('recruit')&&canManage()&&_st.apply(this,arguments);
    return _st.apply(this,arguments)};
  /* Admin and HR find these in Core Setting now; a person given only a training profile keeps the review templates in Training */
  const _tt=trainingTabs;trainingTabs=function(){const a=_tt.apply(this,arguments);return canBase()?a.filter(k=>!['ccat','lrights','rtpl'].includes(k)):a};
  const _rt=recruitTabs;recruitTabs=function(){const a=_rt.apply(this,arguments);return canManage()?a.filter(k=>k!=='recr'):a};
}catch(e){console.warn('setup move',e)}

/* a short link from the module page to its setup (Training, CRM, Stock and the others already have one) */
const LINKS={recruit:['rcset','rcrecr'],decision:['dcset','daily'],exits:['exset','xtpl']};
const _r=render;render=function(){const r=_r.apply(this,arguments);
  try{const m=$('#main'), k=LINKS[state.page];
    if(m&&k&&can('settings','V')&&!m.querySelector('#setMoved')){
      m.insertAdjacentHTML('afterbegin',`<div id="setMoved" style="background:var(--teal-l,#eaf5f2);border-radius:10px;padding:8px 14px;font-size:13px;margin-bottom:10px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span>${L('The setup of this module is in Core Setting.','इस मॉड्यूल का सेटअप Core Setting में है।')}</span><a href="#" id="setMovedGo" style="font-weight:600">${L('Open setup','सेटअप खोलें')} →</a></div>`);
      m.querySelector('#setMovedGo').onclick=e=>{e.preventDefault();state.page='settings';state.sgrp=k[0];state.sgSeen=k[0];state.stab=k[1];render()}}}catch(e){}
  return r};
})();

/* =====================================================================================
   Step 3
   a. Surveys and Recognition were PMS tabs and also cards on Engagement: now they are tabs of Engagement only.
      The second, older poll list inside PMS › Surveys & polls is gone; Engagement › Polls is the one poll list.
   b. Analytics is a tab of the Dashboard, not its own menu item. Cockpit is "Employee 360": search an employee and
      the profile change requests. Its Actions (same as My work and the search box) and Insights (same as the Inbox and Analytics) are gone.
   c. The summary screens of Recruitment, Training (division participation) and Library are on the Reports page, above
      the module's reports, not as a tab of the module.
   d. Clearer names: Late-entry window, Close PMS month, Holiday names, Holiday calendar.
   ===================================================================================== */
(function(){
const div=h=>{const d=document.createElement('div');d.innerHTML=h;return d};
const noHead=h=>{const d=div(h);const p=d.querySelector('.page-h');if(p)p.remove();return d.innerHTML};

/* ---------- a. Engagement ---------- */
function survHTML(){const h=pmSurvey(), k='<div class="tools"><h3 style="margin:0">'+t('pl_t'), i=h.indexOf(k);return i<0?h:h.slice(0,i)}
const egTabs=()=>[['board','Notice board','नोटिस बोर्ड',()=>`<div class="tools" style="justify-content:flex-end;margin-bottom:6px"><button class="btn btn-o btn-s" data-egwish>🎂 ${L('Birthdays and anniversaries','जन्मदिन और वर्षगांठ')}</button></div>`+egBoard()],
 ['polls','Polls','पोल',egPolls],['survey','Surveys','सर्वे',survHTML],['recog','Recognition','सराहना',()=>pmRecog()],['letters','Letters and orders','पत्र और आदेश',ltTab]]
 .filter(x=>!['survey','recog'].includes(x[0])||can('pms','V'));
engagePage=function(){const T=egTabs(), tab=T.find(x=>x[0]===state.egtab)||T[0];state.egtab=tab[0];
  return `<div class="page-h"><div><h1>${t('engage')}</h1><p>${L('Notices, polls, surveys, recognition and letters: everything that keeps employees informed and involved.','नोटिस, पोल, सर्वे, सराहना और पत्र: वह सब जो कर्मचारियों को जानकारी और जुड़ाव देता है।')}</p></div></div><div class="tabs">${T.map(x=>`<button data-egtab="${x[0]}" class="${x===tab?'on':''}">${L(x[1],x[2])}</button>`).join('')}</div>${tab[3]()}`};
try{const _ns=navSections;navSections=function(P){if(P!=='engage')return _ns(P);const T=egTabs();return T.length>1?T.map(x=>({tk:'egtab',tv:x[0],label:L(x[1],x[2])})):[]}}catch(e){}
try{const _pt=pmsTabs;pmsTabs=function(){return _pt.apply(this,arguments).filter(x=>x!=='survey'&&x!=='recog')}}catch(e){}
/* the old poll list of PMS no longer makes Inbox tasks */
try{const _iv=ibVirtual;ibVirtual=function(){const a=_iv.apply(this,arguments);return Array.isArray(a)?a.filter(x=>!(x.kind==='poll'&&x.page==='pms')):a}}catch(e){}

/* ---------- b. Analytics on the Dashboard; Cockpit is Employee 360 ---------- */
const anOk=()=>{try{return can('analytics','V')&&modPageOn('analytics')}catch(e){return false}};
const _db=dashboard;dashboard=function(){if(!anOk())return _db.apply(this,arguments);
  const isA=state.dtab==='an';let h;if(isA){const c=state.dtab;state.dtab=undefined;try{h=_db.apply(this,arguments)}finally{state.dtab=c}}else h=_db.apply(this,arguments);
  const d=div(h);let strip=d.querySelector('.tabs');
  if(!strip){strip=document.createElement('div');strip.className='tabs';strip.innerHTML=`<button data-dtab="home">${L('Today','आज')}</button>`;const ph=d.querySelector('.page-h');if(ph)ph.after(strip);else d.prepend(strip)}
  if(isA)strip.querySelectorAll('.on').forEach(b=>b.classList.remove('on'));
  strip.insertAdjacentHTML('beforeend',`<button data-dtab="an" class="${isA?'on':''}">${L('Analytics','एनालिटिक्स')}</button>`);
  if(isA){while(strip.nextSibling)strip.nextSibling.remove();strip.insertAdjacentHTML('afterend',`<div class="dash-an">${noHead(analyticsPage())}</div>`)}
  return d.innerHTML};
try{NAVMODS.forEach(g=>{const i=g.ids.indexOf('analytics');if(i>=0)g.ids.splice(i,1)})}catch(e){}
{const st=document.createElement('style');st.textContent='#nav button[data-p="analytics"]{display:none!important}';document.head.appendChild(st)}
Object.assign(T.en,{cockpit:'Employee 360'});Object.assign(T.hi,{cockpit:'कर्मचारी 360'});

/* ---------- c. module summaries on the Reports page ---------- */
const DASH={recruit:[()=>canManage(),()=>rcRep(),'Recruitment summary','भर्ती का सारांश'],
 training:[()=>canManage()||state.role==='manager',()=>tnDiv(),'Division participation','डिवीज़न भागीदारी'],
 library:[()=>canManage(),()=>libReport(),'Documents summary','दस्तावेज़ों का सारांश']};
const rOk=m=>{try{return rptCan(m,'v')&&modPageOn(m)}catch(e){return false}};
const _rp=reportsPage;reportsPage=function(){const h=_rp.apply(this,arguments);let mod;try{const mods=rptMods();mod=mods.some(m=>m[0]===state.rptMod)?state.rptMod:(mods[0]||[])[0]}catch(e){}
  const x=DASH[mod];if(!x||state.rptId||!x[0]())return h;let body='';try{body=x[1]()}catch(e){return h}
  return h.replace('<div id="rptBox">',`<div class="rpt-sum" style="margin-bottom:16px"><h3 style="margin:4px 0 10px">${L(x[2],x[3])}</h3>${body}</div><div id="rptBox">`)};
try{const _rt=recruitTabs;recruitTabs=function(){const a=_rt.apply(this,arguments);return rOk('recruit')&&DASH.recruit[0]()?a.filter(k=>k!=='rep'):a}}catch(e){}
try{const _tt=trainingTabs;trainingTabs=function(){const a=_tt.apply(this,arguments);return rOk('training')&&DASH.training[0]()?a.filter(k=>k!=='div'):a}}catch(e){}
window.libHideReport=()=>rOk('library')&&DASH.library[0]();

/* ---------- d. clearer names ---------- */
Object.assign(NEWT,{close:['Late-entry window','देर से एंट्री की खिड़की'],hbank:['Holiday names','छुट्टियों के नाम'],hcal:['Holiday calendar','छुट्टियों का कैलेंडर']});
Object.assign(T.en,{pm_close:'Close PMS month'});Object.assign(T.hi,{pm_close:'PMS महीना बंद करें'});

/* old places open the new ones */
const _r=render;render=function(){
  if(state.page==='pms'&&['survey','recog'].includes(state.pmtab)){state.page='engage';state.egtab=state.pmtab;state.pmtab=pmsTabs()[0]}
  if(state.page==='analytics'){state.page='dashboard';state.dtab='an'}
  if(state.page==='cockpit'&&['act','ins','imp'].includes(state.cktab))state.cktab='home';
  const r=_r.apply(this,arguments);
  /* Workforce › Organization structure: where to change it */
  try{const m=$('#main');if(state.page==='workforce'&&state.wftab==='org'&&can('settings','V')&&m&&!m.querySelector('#orgEdit')){const h=m.querySelector('.tabs');if(h)h.insertAdjacentHTML('afterend',`<div id="orgEdit" style="background:var(--teal-l,#eaf5f2);border-radius:10px;padding:8px 14px;font-size:13px;margin:0 0 10px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span>${L('Functions, departments, branches and designations are added or changed in Core Setting › Organization.','फ़ंक्शन, विभाग, शाखा और पद Core Setting › Organization में जोड़े या बदले जाते हैं।')}</span><a href="#" id="orgEditGo" style="font-weight:600">${L('Open','खोलें')} →</a></div>`);const g=m.querySelector('#orgEditGo');if(g)g.onclick=e=>{e.preventDefault();state.page='settings';state.sgrp='org';state.sgSeen='org';state.stab='general';render()}}}catch(e){}
  return r};
})();

/* Support Hub sits in Home, right under My Space */
try{SB_PG.support='home';const g=NAVMODS[0];if(g){const i=g.ids.indexOf('support');if(i>=0)g.ids.splice(i,1);const m=g.ids.indexOf('myspace');g.ids.splice(m<0?g.ids.length:m+1,0,'support')}}catch(e){console.warn('support menu',e)}

/* smaller side menu */
{const st=document.createElement('style');st.textContent='nav button{font-size:13px;padding-top:7px;padding-bottom:7px;gap:10px}nav button.sub{font-size:12.5px;padding-top:6px;padding-bottom:6px}nav .nav-grp{font-size:10px;padding-top:12px}nav .nav-h.sbm .chip{width:20px;height:20px}';document.head.appendChild(st)}

/* a more compact page: smaller text, boxes, fields and rows, so a screen shows more without scrolling */
{const st=document.createElement('style');st.textContent=`
body{font-size:13px}
main{padding:16px 18px}
.page-h{margin-bottom:12px}
.page-h h1{font-size:20px}
.card{padding:14px}
.inp{padding:7px 10px;font-size:13px}
.btn{padding:7px 13px;font-size:13px}
.btn-s{padding:4px 10px}
.tabs button{padding:7px 12px;font-size:13px}
.tbl th{padding:8px 10px;font-size:11.5px}
.tbl td{padding:8px 10px}
#main label{font-size:12.5px}
#main .tabs{margin-bottom:10px}
#main .grid>.card[data-ckmod],#main .grid>.card[data-ckpage]{padding:8px 10px;display:flex;align-items:center;justify-content:center;gap:8px}
#main .grid>.card[data-ckmod] svg,#main .grid>.card[data-ckpage] svg{width:18px;height:18px;flex:none}
#main .grid>.card[data-ckmod]>div,#main .grid>.card[data-ckpage]>div{margin-top:0!important;font-size:12.5px!important}`;document.head.appendChild(st)}

/* The two notes at the top of each page (Live / Free trial) are badges in the header; the page title sits right under the header */
{const st=document.createElement('style');st.textContent=`
#liveNote,#trialBar{display:none!important}
#hdrSearch{min-width:170px}
#hdrBadges{display:flex;gap:6px;align-items:center;margin-right:8px;flex:none}
#hdrBadges button{font:inherit;font-size:11.5px;font-weight:600;border:0;border-radius:99px;padding:3px 10px;cursor:pointer;white-space:nowrap}
.page-h>div:first-child{display:flex;align-items:baseline;gap:4px 12px;flex-wrap:wrap}
.page-h>div:first-child p{margin:0;font-size:12.5px}
@media(max-width:760px){#hdrBadges{display:none}}`;document.head.appendChild(st)}
{const _r=render;render=function(){const r=_r.apply(this,arguments);
  try{
    const m=$('#main'),h=document.querySelector('header');
    /* the breadcrumb is not drawn when it only repeats the page title */
    const hideBc=()=>{const bc=m&&m.querySelector('.bc'),h1=m&&m.querySelector('.page-h h1');if(bc&&h1){const it=[...bc.querySelectorAll('.bc-i')].map(x=>(x.firstElementChild||x).textContent.trim());if(it.length<=2&&it[0]&&it[0]===h1.textContent.trim())bc.style.display='none'}};hideBc();setTimeout(hideBc,0);
    if(!h)return r;let box=document.getElementById('hdrBadges');if(!box){box=document.createElement('div');box.id='hdrBadges';h.insertBefore(box,h.children[1]||null)}
    const place=()=>{const s=document.getElementById('hdrSearch');if(s&&box.previousElementSibling!==s)s.after(box)};place();setTimeout(place,0)
    const b=[];const ln=document.getElementById('liveNote'),tb=document.getElementById('trialBar');
    if(ln){const ok=ln.style.color.indexOf('22, 101, 52')>=0||/^Live|^लाइव/.test(ln.textContent.replace(/^⚠ .*? · /,''));const bad=/^⚠/.test(ln.textContent);
      b.push({t:ok&&!bad?'● Live':(bad?'⚠ Not saved':'Sample data'),c:ok&&!bad?'#d6efe6;color:#17694f':'#fbe3c2;color:#8a4b0a',x:ln.textContent})}
    if(tb){const warn=/ended|खत्म|पूरा हुआ|day\(s\) left|दिन बाकी/.test(tb.textContent)&&!/setup is in progress|सेटअप चल रहा/.test(tb.textContent);
      b.push({t:/setup is in progress|सेटअप चल रहा/.test(tb.textContent)?L('Trial: setup in progress','ट्रायल: सेटअप चल रहा'):(/ended|पूरा हुआ/.test(tb.textContent)?L('Trial ended','ट्रायल पूरा'):tb.textContent.replace(/^[^:]*:\s*/,'').split('(')[0].trim()),c:warn?'#fde7c4;color:#7a4300':'#fff0c9;color:#7a5600',x:tb.textContent})}
    box.innerHTML=b.map((x,i)=>`<button type="button" data-hb="${i}" style="background:${x.c}" title="${esc(x.x)}">${esc(x.t)}</button>`).join('');
    box.querySelectorAll('[data-hb]').forEach(el=>el.onclick=()=>{try{openModal(`<h3>${esc(b[+el.dataset.hb].t)}</h3><p style="font-size:14px">${esc(b[+el.dataset.hb].x)}</p><div class="acts"><button type="button" class="btn btn-p" data-close>${t('close')||'OK'}</button></div>`)}catch(e){}})
  }catch(e){console.warn('header badges',e)}
  return r}}

/* ---- Time Office: only the module's own work. My attendance, my leave and my requests live in My Space; Team has its own menu row. ---- */
(function(){try{
  const OWN=['attendance','attreq','locreq','leave'];
  const hid=p=>p==='attendance'||(OWN.includes(p)&&!can('timeoffice','V'));
  let NB=0;const _mp2=modPageOn;modPageOn=function(p){if(NB&&OWN.includes(p)&&hid(p))return false;return _mp2.apply(this,arguments)};
  const _nh=navHTML;navHTML=function(){NB++;try{return _nh.apply(this,arguments)}finally{NB--}};
  const _nl=navListed;navListed=function(P){return OWN.includes(P)&&hid(P)?false:_nl(P)};
  const _ap=attendancePage;attendancePage=function(){state.atab='mine';return _ap().replace(/<div class="tabs"><button data-atab[\s\S]*?<\/div>/,'')};
}catch(e){console.log("TOERR",e.message)}})();
