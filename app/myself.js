/* =====================================================================================
   My Space = Employee 360 of me. The same tabs as the Employee 360 that HR opens for anyone,
   locked to the person himself, without the HR-only tabs (Counselling, Exit, History).
   Each tab shows the 360 data and the buttons to do the work (apply leave, open payslip...).
   What is not part of an employee's record (notice board, polls, tickets...) is in "Company & help".
   ===================================================================================== */
(function(){try{
const L_=(a,b)=>L(a,b), esc_=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TABS=[
 ['ov','Overview','सारांश',e=>ckOv(e).replace(/^\s*<div class="grid g4"[\s\S]*?(?=<div class="grid g2">)/,'').replace(/Waiting on this employee/g,'Waiting on you').replace(/इस कर्मचारी पर बाकी/g,'आप पर बाकी'),[]],
 ['prof','Profile','प्रोफ़ाइल',null,[]],
 ['doc','Documents','दस्तावेज़',e=>ckDoc(e),[]],
 ['att','Attendance','हाज़िरी',null,[]],
 ['sal','Salary','सैलरी',null,[]],
 ['adv','Advance','एडवांस',null,[]],
 ['lv','Leave','छुट्टी',null,[]],
 ['exp','Expense','एक्सपेंस',null,[]],
 ['ast','Assets','एसेट',null,[]],
 ['train','Training','ट्रेनिंग',null,[]],
 ['let','Letters','पत्र',null,[]],
 ['perf','Performance','परफ़ॉर्मेंस',null,[]],
 ['req','My requests','मेरी माँगें',null,[]],
 ['more','Company & help','कंपनी और मदद',null,[]]
];
const SECTAB={time:'att',pay:'sal',work:'more',learn:'train',help:'more',co:'more',me:'prof',other:'more'};
const used=new Set();TABS.forEach(t=>t[4].forEach(([k,p,tv])=>used.add(p+'|'+tv)));

/* a tab that opens the module's own "my" screen right here, not in the module */
const SUB={att:[['attendance','atab','mine','My attendance','मेरी हाज़िरी'],['attreq','artab','mine','Attendance requests','हाज़िरी अनुरोध'],['locreq','','','Location requests','लोकेशन अनुरोध']],
 sal:[['payroll','paytab','mine','My payslip','मेरी पे-स्लिप'],['payroll','paytab','tax','My tax','मेरा टैक्स'],['payroll','paytab','earned','Salary earned','अर्जित सैलरी']],
 adv:[['payroll','paytab','adv','Salary advance','सैलरी एडवांस']],
 exp:[['expense','xtab','rep','Expense claims','एक्सपेंस क्लेम'],['expense','xtab','adv','Expense advances','एक्सपेंस एडवांस'],['expense','xtab','trip','Travel','यात्रा']],
 ast:[['myasset','matab','mine','My assets','मेरे एसेट'],['myasset','matab','req','Asset requests','एसेट माँगें']],
 train:[['training','tngrp','tmine','My training','मेरी ट्रेनिंग'],['library','libtab','mine','Library','लाइब्रेरी']],
 prof:[['profile','','','My profile','मेरी प्रोफ़ाइल']],
 perf:[['pms','pmtab','mine','My KPIs','मेरे KPI'],['pms','pmtab','mycareer','My career growth','मेरी करियर ग्रोथ']],
 let:[['engage','egtab','letters','Letters and orders','पत्र और आदेश']],
 req:[['myreq','','','My requests','मेरी माँगें']],
 lv:[['leave','ltab','mine','My leaves','मेरी छुट्टियाँ'],['leave','ltab','short','Short leave','शॉर्ट लीव'],['leave','ltab','encash','Encash leave','छुट्टी नकदीकरण'],['leave','ltab','hol','Holidays','छुट्टियों की सूची']]};
Object.values(SUB).forEach(l=>l.forEach(x=>used.add(x[0]+'|'+x[2])));used.add('myasset|');used.add('library|');
const PF={attendance:()=>attendancePage(),leave:()=>leavePage()};
const subOk=([p,tk,tv])=>{try{if(!can(p,'V'))return false;if(!tv||p==='attendance')return true;const ss=navSections(p);return !ss.length||ss.some(x=>x.tv===tv)}catch(e){return false}};
/* the module screen is drawn as the person's own screen (as an employee sees it), so HR and Admin see only their own rows here, not everybody's */
const asSelf=fn=>{if(state.role==='employee')return fn();const r=state.role, id=me(), old=MYEMP.employee;MYEMP.employee=id;state.role='employee';try{return fn()}finally{state.role=r;MYEMP.employee=old}};
let INL=0;
function inline(k){INL++;try{return inline0(k)}finally{INL--}}
function inline0(k){const list=SUB[k].filter(subOk);if(!list.length)return `<div class="card empty"><p>${L_('Nothing to show yet.','अभी दिखाने को कुछ नहीं।')}</p></div>`;
  const cur=list.find(x=>x[0]+'|'+x[2]===state['s360_'+k])||list[0];
  if(cur[1])state[cur[1]]=cur[2];
  let h='';try{h=asSelf(PF[cur[0]]||PAGEFN[cur[0]])}catch(x){h=`<div class="card empty">${L_('Could not load this tab.','यह टैब नहीं खुल सका।')}</div>`}
  return `${list.length>1?`<div class="seg s360-seg" style="margin:0 0 12px;flex-wrap:wrap">${list.map(x=>`<button type="button" data-s360="${k}|${x[0]}|${x[2]}" class="${x===cur?'on':''}">${L_(x[3],x[4])}</button>`).join('')}</div>`:''}<div class="s360-mod">${h}</div>`}
const findIt=(sec,p,tv)=>{const s=(window.msSecs?msSecs():[]).find(x=>x.k===sec);return s&&s.items.find(i=>i.p===p&&i.tv===tv)};
const bar=links=>{const bs=links.map(([k,p,tv])=>{const it=findIt(k,p,tv);return it?`<button type="button" class="btn btn-o btn-s" data-msgo="${esc_(k)}|${esc_(p)}|${esc_(tv)}">${esc_(it.label)} →</button>`:''}).join('');return bs?`<div class="tools" style="margin:0 0 12px;flex-wrap:wrap;gap:8px"><small style="color:var(--muted)">${L_('Do it','काम करें')}:</small>${bs}</div>`:''};
const more=()=>{const names={work:['My work','मेरा काम'],help:['Help','मदद'],co:['Company','कंपनी'],other:['Other','और']};
  const all=(window.msSecs?msSecs():[]).filter(s=>['work','help','co','other'].includes(s.k)).map(s=>({s,items:s.items.filter(i=>!used.has(i.p+'|'+i.tv))})).filter(x=>x.items.length);
  return all.length?`<div class="ms-secs">${all.map(({s,items})=>`<div class="card ms-sec"><h3>${esc_(L_(...(names[s.k]||s.n)))}<small>${items.length}</small></h3><ul>${items.map(it=>`<li data-msgo="${esc_(s.k)}|${esc_(it.p)}|${esc_(it.tv)}"><span>${esc_(it.label)}</span>${it.mod&&it.mod!==it.label?`<small>${esc_(it.mod)}</small>`:''}</li>`).join('')}</ul></div>`).join('')}</div>`:`<div class="card empty"><p>${L_('Nothing to show yet.','अभी दिखाने को कुछ नहीं।')}</p></div>`};
function self(){const e=empById(me());if(!e)return null;
  if(state.msSec){state.mst=SECTAB[state.msSec]||'ov';state.msSec=null}
  const t0=TABS.some(x=>x[0]===state.mst)?state.mst:'ov', T=TABS.find(x=>x[0]===t0), nm=(e.name||'').split(' ')[0], st=ckStat(e), mg=e.mgr?nm_(+e.mgr):'—';
  let body;try{body=SUB[t0]?inline(t0):t0==='sal'?`<div class="card"><p style="color:var(--muted);margin:0">${L_('Your payslips, tax and salary earned open from the buttons above.','आपकी पे-स्लिप, टैक्स और कमाई ऊपर के बटन से खुलती है।')}</p></div>`:t0==='more'?more():T[3](e)}catch(x){body=`<div class="card empty">${L_('Could not load this tab.','यह टैब नहीं खुल सका।')}</div>`}
  return `<div class="page-h"><div><h1>${L_('Employee 360','एम्प्लॉई 360')}</h1><p>${L_('Everything about you, in one place. It opens right here.','आपके बारे में सब कुछ, एक जगह। यहीं खुलता है।')}</p></div></div>
 <div class="card" style="margin-bottom:12px"><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div class="av" style="width:48px;height:48px;font-size:20px">${esc_((e.name||'?')[0])}</div><div style="flex:1;min-width:200px"><h3 style="margin:0">${esc_(e.name)} <small style="color:var(--muted)">${esc_(e.code||'')}</small></h3><small style="color:var(--muted)">${esc_(nm_x('desigs',e.desig))} · ${esc_(nm_x('depts',e.dept))} · ${esc_(nm_x('branches',e.branch))} · ${L_('Manager','मैनेजर')}: ${esc_(mg)} · ${L_('Joined','जॉइन')} ${fmtY(e.doj)}</small></div><span class="pill ${st[0]}">${st[1]}</span>${can('cockpit','V')?`<button type="button" class="btn btn-o btn-s" data-s360other>${L_('See another employee','दूसरे कर्मचारी को देखें')} →</button>`:''}</div></div>
 ${t0==='ov'&&window.msTilesHTML?msTilesHTML():''}
 <div class="tabs" style="margin-top:0;flex-wrap:wrap">${TABS.map(x=>`<button type="button" data-mst="${x[0]}" class="${t0===x[0]?'on':''}">${L_(x[1],x[2])}</button>`).join('')}</div>${bar(T[4])}${body}`}
const nm_x=(a,id)=>{try{return nm(a,id)}catch(e){return ''}};
const _ph=placeholder;placeholder=function(P){if(P==='myspace'){const h=self();if(h!=null)return h}return _ph.apply(this,arguments)};
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-mst]');if(!b||!b.closest('#main')||state.page!=='myspace')return;state.mst=b.dataset.mst;render();scrollTo(0,0)});

/* names: the page "myspace" is Employee 360 (me), the page "mywork" is My Space (my work) */
Object.assign(T.en,{myspace:'Employee 360',mywork:'My Space'});Object.assign(T.hi,{myspace:'एम्प्लॉई 360',mywork:'मेरी जगह'});
window.msSide=function(){return[]};
{const g=NAVMODS[0];if(g&&g.ids.includes('mywork')&&g.ids.includes('myspace')){g.ids.splice(g.ids.indexOf('mywork'),1);g.ids.splice(g.ids.indexOf('myspace')+1,0,'mywork')}}
window.hasWork=function(){return state.role!=='platform'};
const _ph2=placeholder;placeholder=function(P){const h=_ph2.apply(this,arguments);return P==='mywork'?h.replace(/<h1>[^<]*<\/h1><p>[^<]*<\/p>/,`<h1>${L_('My Space','मेरी जगह')}</h1><p>${L_('Your work: every module you have, with the work waiting there. Your own attendance, leave and pay are in Employee 360.','आपका काम: आपके हर मॉड्यूल और वहाँ बाकी काम। आपकी अपनी हाज़िरी, छुट्टी और वेतन Employee 360 में।')}</p>`):h};
/* the search of other employees (old Employee 360) is opened from the button, not from the menu */
let NB=0;const _mp=modPageOn;modPageOn=function(p){if(NB&&p==='cockpit')return false;return _mp.apply(this,arguments)};
const _nh=navHTML;navHTML=function(){NB++;try{return _nh.apply(this,arguments)}finally{NB--}};
const _ck=cockpitPage;cockpitPage=function(){return `<button type="button" class="back" data-s360me>← ${L_('My Employee 360','मेरा एम्प्लॉई 360')}</button>`+_ck()};
/* after drawing: the module screen shown inside a tab loses its own title and tabs */
const _r=render;render=function(){const r=_r.apply(this,arguments);try{if(state.page==='myspace')document.querySelectorAll('#main .s360-mod').forEach(m=>{[...m.children].forEach(c=>{if(c.matches('.tabs,.ms-crumb,.bc'))c.remove();else if(c.matches('.page-h')){const h=c.querySelector('h1');const d=h&&h.closest('.page-h > *');if(d)d.remove();if(!c.querySelector('button,a,select,input'))c.remove();else c.style.justifyContent='flex-end'}})})}catch(e){}return r};
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-s360],[data-s360other],[data-s360me]');if(!b||!b.closest('#main'))return;
  if('s360other' in b.dataset){state.page='cockpit';state.cktab='home';state.ckemp=0;render();scrollTo(0,0);return}
  if('s360me' in b.dataset){state.page='myspace';render();scrollTo(0,0);return}
  const [k,p,tv]=b.dataset.s360.split('|');state['s360_'+k]=p+'|'+tv;render()});
/* the tiles on top open their tab here, not the module */
const TT={attendance:'att',leave:'lv',payroll:'sal',pms:'perf'};
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-mstile]');if(!b||state.page!=='myspace'||!b.closest('#main'))return;
  const k=(b.querySelector('.k')||{}).textContent||'';const tile=[...document.querySelectorAll('#main [data-mstile]')].indexOf(b);
  const map=[[/attendance|हाज़िरी/i,'att'],[/leave|छुट्टी/i,'lv'],[/payslip|पे-स्लिप/i,'sal'],[/KPI/i,'perf'],[/requests|माँग/i,'req']].find(x=>x[0].test(k));
  if(map){ev.stopImmediatePropagation();ev.preventDefault();state.mst=map[1];render();scrollTo(0,0)}},true);

/* ---- the "my" tabs leave the modules: they are only in Employee 360 ---- */
const PERS0={leave:['ltab',['mine','short','encash','hol'],'lv'],attreq:['artab',['mine'],'att'],payroll:['paytab',['mine','tax','earned'],'sal'],pms:['pmtab',['mine','mycareer'],'perf']};
const emp0=()=>state.role==='employee';
const PERS1={expense:()=>['xtab',['rep','adv',...(xSeeAll()?[]:['trip']),...(emp0()&&!xMyTasks().length?['appr']:[])],'exp'],training:()=>['tngrp',['tmine'],'train'],library:()=>['libtab',['mine'],'train'],engage:()=>['egtab',emp0()&&!can('eg_let','A')?['letters']:[],'let']};
const pers=P=>PERS0[P]||(PERS1[P]&&PERS1[P]());
const WHOLE={attendance:()=>['att','attendance|mine'],myreq:()=>['req','myreq|'],myasset:()=>['ast','myasset|'+(state.matab||'mine')],profile:()=>['prof','profile|']};
const _ns=navSections;navSections=function(P){const r=_ns.apply(this,arguments);const ps=!INL&&pers(P);if(!ps||!ps[1].length)return r;const l=ps[1];return r.filter(x=>!l.includes(x.tv))};
try{const _rg=regModal;regModal=function(pre){if(state.page==='myspace'){arNew('REG',pre?ds(pre):'');return}return _rg.apply(this,arguments)}}catch(e){}
const to360=(tab,sub)=>{state.page='myspace';state.mst=tab;state['s360_'+tab]=sub;state.msFrom=null};
const _r0=render;render=function(){try{if(!INL&&state.role!=='platform'&&can('myspace','V')){const P=state.page;
   if(WHOLE[P]){const [t,sv]=WHOLE[P]();to360(t,sv)}
   else if(pers(P)&&pers(P)[1].length){const [tk,l,t]=pers(P), ss=_ns(P), cur=state[tk]!=null&&ss.some(x=>x.tv===state[tk])?state[tk]:(ss[0]||{}).tv;if(!ss.length){to360(t,P+'|'+l[0])}else if(l.includes(cur)){const rest=ss.filter(x=>!l.includes(x.tv));if(rest.length)state[tk]=rest[0].tv;else to360(t,P+'|'+cur)}else if(state[tk]!==cur)state[tk]=cur}}}catch(e){}
  const r=_r0.apply(this,arguments);
  try{const P=state.page;const ps=pers(P);if(ps){const [tk,l]=ps;l.forEach(v=>document.querySelectorAll(`#main [data-${tk}="${v}"]`).forEach(b=>{if(!b.closest('.s360-mod'))b.remove()}))}}catch(e){}
  return r};
/* HR keeps the Travel tab for the all-trips table only; their own trips are in Employee 360 */
try{const _xt=xTripTab;xTripTab=function(){const h=_xt.apply(this,arguments);if(INL||!xSeeAll())return h;const d=document.createElement('div');d.innerHTML=h;const c=[...d.querySelectorAll('.card')].pop();return c?c.outerHTML:h}}catch(e){}
}catch(e){console.error('myself',e)}})();
