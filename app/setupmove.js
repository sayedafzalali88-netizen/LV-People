/* ================= Phase 2: the setup screens of the modules move to Core Setting =================
   Training (Setup), CRM (Setup), Marketing (Setup), Stock (Weights and actions, Reviewer mapping), Rewards (Setup),
   PMS (KPI master, Formula and mapping, Data sources, Career, Career and salary structure) and Assets (Types).
   The screens are the same functions as before; only their place changes. Each module keeps a link to its setup.
   Daily work (lists, tasks, assign, evaluation) stays in the module. Training's Question bank and Templates stay in Training. */
(function(){
const GRP=[
 {id:'tnset',en:'Training setup',hi:'ट्रेनिंग सेटअप',tabs:['tnsetup']},
 {id:'crset',en:'CRM setup',hi:'CRM सेटअप',tabs:['crsetup']},
 {id:'mkset',en:'Marketing setup',hi:'मार्केटिंग सेटअप',tabs:['mksetup']},
 {id:'stset',en:'Stock setup',hi:'स्टॉक सेटअप',tabs:['stkw','stkmap']},
 {id:'rwset',en:'Rewards setup',hi:'रिवॉर्ड्स सेटअप',tabs:['rwsetup']},
 {id:'pmset',en:'PMS setup',hi:'PMS सेटअप',tabs:['pmmaster','pmformula','pmdsr','pmcareer','pmcframe']},
 {id:'astset',en:'Assets setup',hi:'एसेट सेटअप',tabs:['astmst']}];
const MOVED=GRP.flatMap(g=>g.tabs);
SGR.push(...GRP);
Object.assign(NEWT,{
 tnsetup:['Setup','सेटअप'], crsetup:['Setup','सेटअप'], mksetup:['Setup','सेटअप'],
 stkw:['Weights and actions','वेट और एक्शन'], stkmap:['Reviewer mapping','रिव्यूअर मैपिंग'],
 rwsetup:['Setup','सेटअप'],
 pmmaster:['KPI master','KPI मास्टर'], pmformula:['Formula and mapping','फ़ॉर्मूला और मैपिंग'],
 pmdsr:['Data sources','डेटा स्रोत'], pmcareer:['Career','करियर'], pmcframe:['Career and salary structure','करियर और सैलरी स्ट्रक्चर'],
 astmst:['Types','प्रकार']});

/* the PMS side menu no longer lists the moved screens */
try{if(NAVSUB.pms)NAVSUB.pms=NAVSUB.pms.map(g=>[g[0],g[1],g[2].filter(x=>!['master','formula','dsr','career','cframe'].includes(x))]).filter(g=>g[2].length)}catch(e){}

/* where each module's setup is, for the link on the module page */
const LINKS={training:['tnset','tnsetup','Training setup','ट्रेनिंग सेटअप'],crm:['crset','crsetup','CRM setup','CRM सेटअप'],
 marketing:['mkset','mksetup','Marketing setup','मार्केटिंग सेटअप'],stock:['stset','stkw','Stock setup','स्टॉक सेटअप'],
 rewards:['rwset','rwsetup','Rewards setup','रिवॉर्ड्स सेटअप'],pms:['pmset','pmmaster','PMS setup','PMS सेटअप'],
 assets:['astset','astmst','Assets setup','एसेट सेटअप']};

/* a module's setup shows only when the company has that module (the licence): no Stock setup for a company without Stock */
const GMOD={tnset:'training',crset:'crm',mkset:'marketing',stset:'stock',rwset:'rewards',pmset:'pms',astset:'assets'};
const TMOD={};GRP.forEach(g=>g.tabs.forEach(t=>TMOD[t]=GMOD[g.id]));
try{const _sto=settingsTabOn;settingsTabOn=function(k){if(TMOD[k]&&!modOn(TMOD[k]))return false;return _sto.apply(this,arguments)}}catch(e){}
try{const _nsg=navSections;navSections=function(P){const r=_nsg.apply(this,arguments);if(P!=='settings'||!Array.isArray(r))return r;return r.filter(x=>!(x&&x.tk==='sgrp'&&GMOD[x.tv]&&!modOn(GMOD[x.tv])))}}catch(e){}
const _rSM=render;
render=function(){const r=_rSM.apply(this,arguments);
  try{const m=$('#main'), k=LINKS[state.page];
    if(m&&k&&can('settings','V')&&!m.querySelector('#setMoved')){
      m.insertAdjacentHTML('afterbegin',`<div id="setMoved" style="background:var(--teal-l,#eaf5f2);border-radius:10px;padding:8px 14px;font-size:13px;margin-bottom:10px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span>${L('The setup of this module is in Core Setting.','इस मॉड्यूल का सेटअप Core Setting में है।')}</span><a href="#" id="setMovedGo" style="color:var(--teal,#0f766e);font-weight:600">${L('Open '+k[2],k[3]+' खोलें')} ›</a></div>`);
      m.querySelector('#setMovedGo').onclick=e=>{e.preventDefault();state.page='settings';state.sgrp=k[0];state.sgSeen=k[0];state.stab=k[1];render()};
    }}catch(e){}
  return r};
})();
