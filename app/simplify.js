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
 ['kpi','KPI reports','KPI रिपोर्ट',()=>can('import','V'),kpiHTML]];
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
