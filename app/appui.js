/* Phone app layout (screens up to 760 px wide: the Android app and phone browsers).
   Bottom bar, slim top bar, a Home that answers "what do I do now", tables shown as cards.
   The laptop ERP is not touched: everything below applies only at phone width. */
(function(){
'use strict';
const mq=window.matchMedia('(max-width:760px)');
const css=`
@media(max-width:760px){
 body.mhrph .grid{gap:8px!important}
 body.mhrph .grid.g4{grid-template-columns:repeat(2,minmax(0,1fr))}
 body.mhrph .card.kpi{display:grid;grid-template-columns:32px minmax(0,1fr);grid-template-areas:"i n" "i l" "d d";column-gap:10px;row-gap:0;align-items:center;padding:8px 10px;border-radius:12px}
 body.mhrph .card.kpi .ico{grid-area:i;width:32px;height:32px;margin:0;border-radius:9px}
 body.mhrph .card.kpi .ico svg{width:17px;height:17px}
 body.mhrph .card.kpi .n{grid-area:n;font-size:19px;line-height:1.15;margin:0}
 body.mhrph .card.kpi .l{grid-area:l;font-size:11.5px;line-height:1.2}
 body.mhrph .card.kpi .d{grid-area:d;font-size:11px;margin-top:3px}
 body.mhrph header .role-sw,body.mhrph header [data-lang-seg],body.mhrph #guideBtn,body.mhrph #setupBtn,body.mhrph header .me,body.mhrph #logout{display:none!important}
 body.mhrph header .ic:not(#bell):not(#menuBtn){display:none!important}
 body.mhrph #sb{padding-bottom:96px;overflow-y:auto}
 body.mhrph main{padding:12px 12px 92px}
 body.mhrph header{padding:8px 12px;gap:8px;min-height:52px}
 #mhrttl{font-weight:700;font-size:17px;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 body.mhrph header .sp{display:none}
 /* the two bars of the phone: the company's theme colour (green in our own theme), the open page in the theme's accent (gold) */
 body.mhrph,#mhrbn{--bar:linear-gradient(120deg,color-mix(in srgb,var(--sb-bg,#0b3b3a) 72%,var(--teal,#0f766e)),color-mix(in srgb,var(--sb-bg,#0b3b3a) 12%,var(--teal,#0f766e)))}
 body.mhrph header{background:var(--bar);border-bottom:0;color:#fff;box-shadow:0 2px 10px rgba(8,43,42,.22)}
 body.mhrph header .ic{color:#fff;background:none}
 #mhrttl{display:flex;align-items:center;gap:10px}#mhrttl svg{width:26px;height:30px;flex:none}#mhrttl b{line-height:1.1;font-size:18px}#mhrttl small{display:block;font-size:11px;font-weight:500;color:#F2D67C;margin-top:2px}
 #mhrttl .tx{overflow:hidden;text-overflow:ellipsis;min-width:0}
 #mhrbn{position:fixed;left:0;right:0;bottom:0;z-index:10;background:var(--bar);display:flex;padding:6px 4px calc(6px + env(safe-area-inset-bottom,0px));box-shadow:0 -2px 12px rgba(8,43,42,.22)}
 #mhrbn button{flex:1;min-width:0;border:0;border-radius:0;background:none;color:#D5E9E6;font:600 11.5px system-ui,sans-serif;padding:2px 1px;min-height:50px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;position:relative}
 #mhrbn button .pl{display:flex;align-items:center;justify-content:center;width:52px;height:30px;border-radius:16px;transition:background .15s}
 #mhrbn button .tl{white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
 #mhrbn button svg{width:22px;height:22px}
 #mhrbn button.on{color:#fff;background:none}#mhrbn button.on .pl{background:var(--bar-on,#F0CB5B);color:var(--bar-ont,#1F2A12)}
 #mhrbn .bdg{position:absolute;top:-2px;left:calc(50% + 6px);background:#c81e1e;color:#fff;border-radius:10px;font-size:10px;font-weight:700;padding:1px 5px}
 body.mhrph .ps-fab{bottom:calc(86px + env(safe-area-inset-bottom,0px))}
 /* the end of every page scrolls clear of the round HR Assistant button, so it never covers Submit / Save */
 body.mhrph #main::after{content:'';display:block;height:72px}
 body.mhrph .ps-win{left:8px;right:8px;width:auto;bottom:calc(86px + env(safe-area-inset-bottom,0px));height:calc(100dvh - 170px)}
 #mhrmore{display:none}
 body.mhrph #mhrmore{display:block;margin:12px;padding:10px;border-top:1px solid rgba(255,255,255,.22);color:#E3F0EE}
 #mhrmore button,#mhrmore select{display:block;width:100%;text-align:left;border:0;background:none;padding:12px 6px;font-size:15px;color:inherit;min-height:48px}
 #mhrmore button.out{color:#FFB0A8;font-weight:600}
 #mhrhome .big{display:block;width:100%;border:0;border-radius:14px;padding:16px;font-size:18px;font-weight:700;color:#fff;background:#0f766e;margin:10px 0}
 #mhrhome .big.out{background:#b45309}
 #mhrhome .t2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}
 #mhrhome .tile{border:0;background:var(--card,#fff);border-radius:14px;padding:14px 8px;font-weight:600;font-size:14px;box-shadow:0 1px 3px #0001;color:inherit;min-height:56px;display:flex;flex-direction:column;align-items:center;gap:6px}
 #mhrhome .tile svg{width:26px;height:26px;color:var(--teal,#0f766e)}
 #mhrhome h4{margin:16px 2px 8px;font-size:13px;color:var(--muted,#667)}
 #mhrhome .t3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
 #mhrhome .t3 .tile{padding:12px 4px;font-size:12.5px;line-height:1.25;min-height:82px;justify-content:flex-start;overflow-wrap:anywhere}
 #mhrhome .tile.all{background:none;box-shadow:none;border:1.5px dashed var(--teal,#0f766e);color:var(--teal,#0f766e)}
 #mhrhome .mhn{display:flex;justify-content:space-between;align-items:center;width:100%;border:0;margin:10px 0;font:inherit;color:inherit;text-align:left;min-height:48px}
 #mhrhome .mhl{margin:10px 0 0}#mhrhome .mhl small{color:var(--muted,#667)}#mhrhome .mhb{display:flex;text-align:center;margin-top:6px}#mhrhome .mhb div{flex:1}#mhrhome .mhb b{display:block;font-size:20px;color:var(--teal,#0f766e)}
 #mhrhome details{margin-top:12px}#mhrhome summary{font-weight:700;font-size:15px;padding:12px;background:var(--card,#fff);border-radius:12px;cursor:pointer}
 /* tables as cards */
 body.mhrph table.mhrc{display:block;border:0}body.mhrph table.mhrc thead{display:none}body.mhrph table.mhrc tbody{display:block}
 body.mhrph table.mhrc tr{display:block;background:var(--card,#fff);border-radius:12px;padding:8px 12px;margin:0 0 10px;box-shadow:0 1px 3px #0001;border:0}
 body.mhrph table.mhrc td{display:flex;justify-content:space-between;gap:12px;border:0!important;padding:5px 0;text-align:right!important;font-size:14px}
 body.mhrph table.mhrc td::before{content:attr(data-l);color:var(--muted,#667);font-size:12px;text-align:left;flex:0 0 38%}
 body.mhrph table.mhrc td:empty{display:none}
 body.mhrph table.mhrc td:first-child{font-weight:700;font-size:15px;justify-content:flex-start}body.mhrph table.mhrc td:first-child::before{display:none}
 body.mhrph table.mhrc td:nth-child(n+5):not(:last-child):not(.phs){display:none}
 body.mhrph .tools,body.mhrph .filters{display:none}body.mhrph .tools.mhropen,body.mhrph .filters.mhropen{display:flex;flex-wrap:wrap}
 .mhrflt{display:none}body.mhrph .mhrflt{display:inline-flex;margin:0 0 10px;border:1px solid var(--line,#ccd);background:var(--card,#fff);border-radius:10px;padding:10px 14px;font-weight:600;min-height:44px;align-items:center}
}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const ico={home:'M3 12l9-9 9 9M5 10v10h14V10',inbox:'M22 12h-6l-2 3h-4l-2-3H2M5.5 5.1L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.5-6.9A2 2 0 0016.8 4H7.2a2 2 0 00-1.7 1.1z',me:'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8',team:'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8M23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8',req:'M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11',more:'M4 6h16M4 12h16M4 18h16',leave:'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2',pay:'M6 3h12M6 8h12M6 3h4a5 5 0 010 10H6l8 8',help:'M3 14v-2a9 9 0 0118 0v2M3 14h3v5H3zM18 14h3v5h-3zM18 19a3 3 0 01-3 3h-2',att:'M12 8v4l3 3M21 12a9 9 0 11-18 0 9 9 0 0118 0'};
const svg=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const Lx=(a,b)=>typeof L==='function'?L(a,b):a;
function midItem(){
  const r=state.role;
  if(r==='employee')return {p:'profile',ic:ico.me,l:Lx('My 360','मेरा 360')};
  if(r==='manager')return {p:'team',ic:ico.team,l:Lx('Team','टीम')};
  let e=true;try{e=can('employees','V')}catch(_){}
  if(!e)return {p:'profile',ic:ico.me,l:Lx('My 360','मेरा 360')};
  return {p:'employees',ic:ico.team,l:Lx('People','लोग')};
}
function inboxN(){const tg=document.querySelector('#nav [data-p=inbox] .tag');return tg?parseInt(tg.textContent,10)||0:0}
function bar(){
  let b=document.getElementById('mhrbn');
  const on=document.body.classList.contains('mhrph');
  if(!on){if(b)b.remove();return}
  const mid=midItem();
  const items=[{p:'dashboard',ic:ico.home,l:Lx('Home','होम')},{p:'inbox',ic:ico.inbox,l:Lx('Inbox','इनबॉक्स'),n:inboxN()},mid,{p:'myreq',ic:ico.req,l:Lx('Requests','माँगें')},{p:'__more',ic:ico.more,l:Lx('More','और')}];
  /* Employee 360 opens as its own page; any page that is not on the bar belongs to More */
  const pg=state.page==='myspace'&&mid.p==='profile'?'profile':state.page, onP=items.some(i=>i.p===pg)?pg:'__more';
  const html=items.map(i=>`<button data-bn="${i.p}" class="${onP===i.p?'on':''}"${onP===i.p?' aria-current="page"':''}><span class="pl">${svg(i.ic)}</span>${i.n?`<span class="bdg">${i.n>99?'99+':i.n}</span>`:''}<span class="tl">${i.l}</span></button>`).join('');
  if(!b){b=document.createElement('nav');b.id='mhrbn';document.body.appendChild(b);b.onclick=e=>{const x=e.target.closest('[data-bn]');if(!x)return;const p=x.dataset.bn;if(p==='__more'){openSb();return}state.page=p;try{resetViews()}catch(_){}render();window.scrollTo(0,0)}}
  if(b.dataset.h!==html){b.innerHTML=html;b.dataset.h=html}
}
function titleBar(){
  const h=document.querySelector('header');if(!h)return;let t=document.getElementById('mhrttl');
  if(!t){t=document.createElement('span');t.id='mhrttl';const sp=h.querySelector('.sp');h.insertBefore(t,sp||null)}
  const ph=document.querySelector('#main .page-h h1');
  if(state.page==='dashboard'){if(t.dataset.h!=='1'){t.dataset.h='1';t.innerHTML='<svg viewBox="6 1 28 38" aria-hidden="true"><ellipse cx="20" cy="18" rx="12.5" ry="15" fill="rgba(255,255,255,.12)" stroke="#F2CF63" stroke-width="3"/><path d="M13.5 24l5-6 3.5 3.5 6-8" fill="none" stroke="#F2CF63" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 33v5" stroke="#F2CF63" stroke-width="3" stroke-linecap="round"/></svg><b>Mirror-HR<small>Grow with Clarity</small></b>'}return}
  t.dataset.h='';t.innerHTML='<span class="tx"></span>';t.firstChild.textContent=state.page==='one'?'Mirror One':(ph?ph.textContent:state.page);
}
function more(){
  const sb=document.getElementById('sb');if(!sb)return;
  let m=document.getElementById('mhrmore');if(m)m.remove();
  m=document.createElement('div');m.id='mhrmore';
  const seg=document.querySelector('[data-lang-seg] button:not(.on)');
  m.innerHTML=(seg?`<button data-mm="lang">${Lx('Language','भाषा')}: ${seg.textContent.trim()}</button>`:'')
   +(document.getElementById('roleSel')&&!(window.LIVE&&LIVE.on)?`<button data-mm="role">${Lx('Switch role (demo)','रोल बदलें (डेमो)')}</button>`:'')
   +`<button data-mm="guide">${Lx('User guide','यूज़र गाइड')}</button><button data-mm="out" class="out">${Lx('Sign out','साइन आउट')}</button>`;
  m.onclick=e=>{const b=e.target.closest('[data-mm]');if(!b)return;const k=b.dataset.mm;
    if(k==='lang'){const s=document.querySelector('[data-lang-seg] button:not(.on)');if(s)s.click()}
    else if(k==='guide'){const g=document.getElementById('guideBtn');if(g)g.click();closeSb()}
    else if(k==='out'){const o=document.getElementById('logout');if(o)o.click()}
    else if(k==='role'){const r=document.getElementById('roleSel');const o=['admin','hr','manager','employee'];const n=o[(o.indexOf(r.value)+1)%4];r.value=n;r.dispatchEvent(new Event('change'));closeSb()}};
  sb.appendChild(m);
}
/* ---------- Home boxes ----------
   "My modules": only the modules this person has access to (can() = role right or access profile, and the module is on for the company).
   A plain employee can open some pages only for his own things (attendance, payslip...): those are in "For me", never in "My modules". */
const canV=p=>{try{return can(p,'V')}catch(_){return false}};
const HSKIP=['dashboard','inbox','cockpit','analytics','myspace','mywork','setupck','profile','myasset','myreq','team','openpos','attendance','attreq','locreq','support','settings','licensing','policies'];
const HORD={work:['employees','timeoffice','payroll','clientlive','recruit','reports','sales','surveil'],field:['sales','surveil','clientlive','employees','timeoffice','payroll','recruit']};
/* rights on a page beyond one's own data, given by an access profile or by name */
function given(p){try{const g=SRC.aprof.length&&apIdx().pages[p];if(g&&g.acts.has('V')&&g.scopes.some(x=>x.scope!=='self'))return true;return state.role==='employee'&&!!AP_GIVEN[p]&&AP_GIVEN[p]('V')}catch(_){return false}}
const OWNP=['payroll','expense','library','leave','training','pms','crm','recruit','decision','engage','rewards'];
function mods(){const r=state.role;if(r==='platform')return [];
  const base=p=>((RIGHTS[r]||{})[p]||[]);
  const ok=p=>{if(HSKIP.includes(p)||p==='reports'||!canV(p))return false;
    if(r==='admin'||r==='hr')return p!=='leave';
    if(r==='manager')return p!=='leave'&&(given(p)||!OWNP.includes(p)||base(p).some(a=>a!=='V'&&!(a==='A'&&((RIGHTS.employee||{})[p]||[]).includes('A'))));
    return given(p)||(!((RIGHTS.employee||{})[p]||[]).includes('V')&&!OWNP.includes(p))};
  const ids=NAV.map(n=>n.id).filter(ok), ord=r==='admin'||r==='hr'?HORD.work:HORD.field;
  if(ids.length&&canV('reports'))ids.push('reports');
  const at=p=>{const i=ord.indexOf(p);return i<0?50:i};
  return ids.map((p,i)=>[p,i]).sort((a,b)=>at(a[0])-at(b[0])||a[1]-b[1]).map(x=>x[0])}
const modL=p=>p==='timeoffice'?Lx('Attendance','हाज़िरी'):t(p);
const modI=p=>p==='payroll'?ico.pay:p==='timeoffice'?ico.att:p==='employees'?ico.team:((NAV.find(n=>n.id===p)||{}).ic||ico.req);
/* own leave, attendance and payslip open in Employee 360 of oneself: it shows only one's own rows, also to Admin and HR */
const MINE={leave:'lv',attendance:'att',payroll:'sal'};
function lvCard(id){try{const b=leaveBalance(id), ks=Object.keys(b).filter(k=>!b[k].na&&!b[k].unl&&b[k].tot>0).slice(0,3);if(!ks.length||!canV('leave'))return '';
  return `<div class="card mhl"><small>${Lx('My leave balance','मेरी बची छुट्टियाँ')}</small><div class="mhb">${ks.map(k=>`<div><b>${b[k].avail}</b><small>${esc((LT[k]&&LT[k].m&&LT[k].m.name)||k)}</small></div>`).join('')}</div></div>`}catch(_){return ''}}
function holCard(id){try{const h=(window.myHolis?myHolis(id,TODAY_S):HOLI).filter(x=>x[0]>TODAY_S).sort((a,b)=>a[0]<b[0]?-1:1)[0];if(!h)return '';
  return `<div class="card mhl"><small>${Lx('Next holiday','अगली छुट्टी')}</small><br><b style="font-size:16px">${esc(h[1])} · ${new Date(h[0]+'T00:00:00').toLocaleDateString(lang==='hi'?'hi-IN':'en-IN',{weekday:'short',day:'numeric',month:'short'})}</b></div>`}catch(_){return ''}}
function home(){
  const main=document.getElementById('main');if(!main||state.page!=='dashboard'||main.querySelector('#mhrhome'))return;
  const me_=(typeof me==='function')?me():0, e=(typeof empById==='function'&&me_)?empById(me_):null;
  const nm=((USERS[state.role]||{}).name||'').split(' ')[0]||'';
  const inT=state.checkedIn,outT=state.checkedOut;
  const st=outT?Lx('Out at ','आउट ')+outT:inT?Lx('In at ','इन ')+inT:Lx('Not punched in yet','अभी पंच इन नहीं');
  const btn=outT?'':inT?`<button class="big out" data-mh="out">${Lx('Punch Out','पंच आउट')}</button>`:`<button class="big" data-mh="in">${Lx('Punch In','पंच इन')}</button>`;
  const T=(p,ic,l,x)=>`<button class="tile${x?' '+x:''}" data-mhg="${p}">${svg(ic)}<span>${l}</span></button>`;
  let team='';
  if(state.role==='manager'){try{const tm=reportees(me_);const pr=tm.filter(x=>TODAY[x.id]&&TODAY[x.id].in).length;team=`<div class="card" style="margin:10px 0"><b>${Lx('My team today','मेरी टीम आज')}</b><div style="display:flex;gap:10px;margin-top:8px"><div style="flex:1;text-align:center"><b style="font-size:22px">${pr}</b><br><small>${Lx('Present','उपस्थित')}</small></div><div style="flex:1;text-align:center"><b style="font-size:22px">${tm.length-pr}</b><br><small>${Lx('Not in yet','अभी नहीं आए')}</small></div></div></div>`}catch(_){}}
  const n=inboxN();
  const need=n?`<button class="card mhn" data-mhg="inbox"><b>${Lx('Needs your attention','आपका ध्यान चाहिए')}</b><span class="pill p-bad">${n}</span></button>`:'';
  const ms=mods();
  const modT=ms.length?`<h4>${Lx('My modules','मेरे मॉड्यूल')}</h4><div class="t3">${ms.slice(0,6).map(p=>T(p,modI(p),esc(modL(p)))).join('')}${T('one','M6 3h12l4 6-10 12L2 9zM2 9h20M12 21L8 9l4-6 4 6z','Mirror One','all')}</div>`:'';
  const my=[['leave',ico.leave,Lx('Apply leave','छुट्टी लगाएँ'),1],['attendance',ico.att,Lx('My attendance','मेरी हाज़िरी'),1],['payroll',ico.pay,Lx('My payslip','मेरी पे-स्लिप'),1],
    ...(ms.length?[]:[['myreq',ico.req,Lx('New request','नई माँग')],['myspace',ico.me,Lx('Employee 360','एम्प्लॉई 360')],['support',ico.help,Lx('Support','सहायता')]])].filter(x=>canV(x[0]));
  const forMe=my.length?`<h4>${Lx('For me','मेरे लिए')}</h4><div class="t3">${my.map(x=>T(x[3]&&canV('myspace')?'@'+x[0]:x[0],x[1],x[2])).join('')}</div>`:'';
  const extra=ms.length?'':lvCard(me_)+holCard(me_);
  const wrap=document.createElement('div');wrap.id='mhrhome';
  wrap.innerHTML=`<div style="font-size:12px;color:var(--muted)">${new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'short'})}</div><div style="font-size:22px;font-weight:700">${Lx('Hi','नमस्ते')}${nm?', '+nm:''}</div>
   <div class="card" style="margin:10px 0"><b>${Lx('Today','आज')}</b><div style="font-size:20px;font-weight:700;margin-top:4px">${st}</div></div>${btn}${window.puHomeBox?puHomeBox():''}${need}${team}${modT}${forMe}${extra}`;
  const det=document.createElement('details');det.innerHTML=`<summary>${Lx('More on this page','इस पेज पर और')}</summary>`;
  /* the tracking line stays in sight at the top, not inside the closed part */
  const trk=main.querySelector('#trkbar');if(trk)trk.remove();
  while(main.firstChild)det.appendChild(main.firstChild);
  wrap.appendChild(det);if(trk)main.appendChild(trk);main.appendChild(wrap);
  wrap.onclick=e=>{const b=e.target.closest('[data-mh],[data-mhg]');if(!b)return;
    if(b.dataset.mh==='in'){if(typeof gpsModal==='function')gpsModal()}
    else if(b.dataset.mh==='out'){state.checkedOut=nowStr();toast(t('toast_out'));render()}
    else if(b.dataset.mhg==='__menu')openSb();
    else{const g=b.dataset.mhg, m=g[0]==='@'?g.slice(1):'';state.page=m?'myspace':g;try{resetViews()}catch(_){}if(m){state.msSec=null;state.mst=MINE[m];state['s360_'+MINE[m]]=m+'|mine'}else if(g==='myspace'){state.msSec=null;state.mst='ov'}render();window.scrollTo(0,0)}};
}
function cards(){
  document.querySelectorAll('#main table').forEach(tb=>{
    if(tb.classList.contains('mhrc')||tb.closest('.nocard'))return;
    const hs=[...tb.querySelectorAll('thead th')].map(x=>x.textContent.trim());if(!hs.length)return;
    tb.querySelectorAll('tbody tr').forEach(tr=>{[...tr.children].forEach((td,i)=>{if(td.tagName==='TD'&&!td.hasAttribute('colspan'))td.setAttribute('data-l',hs[i]||'')})});
    tb.classList.add('mhrc');
  });
  document.querySelectorAll('#main .tools').forEach(tl=>{
    if(tl.dataset.mf)return;tl.dataset.mf='1';
    const b=document.createElement('button');b.type='button';b.className='mhrflt';b.textContent=Lx('Filter','फ़िल्टर');b.onclick=()=>tl.classList.toggle('mhropen');tl.parentNode.insertBefore(b,tl);
  });
}
function apply(){
  const app=document.getElementById('app');
  const on=mq.matches&&app&&!app.classList.contains('hidden');
  document.body.classList.toggle('mhrph',!!on);
  if(!on){bar();return}
  try{titleBar();bar();more();home();cards()}catch(e){console.warn('appui',e)}
}
const _r=window.render;
if(typeof _r==='function'){window.render=render=function(){const r=_r.apply(this,arguments);try{apply()}catch(e){}return r}}
mq.addEventListener&&mq.addEventListener('change',apply);
setInterval(()=>{const m=document.getElementById('main');if(document.body.classList.contains('mhrph')&&m&&!m.querySelector('table.mhrc')&&m.querySelector('table'))try{cards()}catch(e){}},1500);
})();
