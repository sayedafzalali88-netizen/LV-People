/* =====================================================================================
   My Space: everything about me from every module on one page.
   Tiles on top (today's attendance, leave balance, last payslip, my KPIs, open tickets,
   running requests), then the "my" sections of each module, grouped by kind of work.
   An item opens the module's own screen; a strip at the top leads back to My Space.
   A plain employee's menu shows only Home and My Space (sidebar code in index.html: sbEnhance).
   ===================================================================================== */
(function(){
/* the items: [page, tab value ('' = the page itself), English, Hindi, open the page when it has no tabs for this person] */
const MS_SECS=[
 {k:'time',n:['Attendance & leave','हाज़िरी और छुट्टी'],items:[
  ['attendance','mine','My attendance','मेरी हाज़िरी',1],['attreq','mine','Attendance requests','हाज़िरी अनुरोध',1],['locreq','','Location requests','लोकेशन अनुरोध'],
  ['leave','mine','My leaves','मेरी छुट्टियाँ'],['leave','short','Short leave','शॉर्ट लीव'],['leave','encash','Encash leave','छुट्टी नकदीकरण'],['leave','hol','Holidays','छुट्टियों की सूची']]},
 {k:'pay',n:['Pay','वेतन'],items:[
  ['payroll','mine','My payslip','मेरी पे-स्लिप'],['payroll','tax','My tax','मेरा टैक्स'],['payroll','earned','Salary earned','अर्जित सैलरी'],['payroll','adv','Salary advance','सैलरी एडवांस'],
  ['expense','rep','Expense claims','एक्सपेंस क्लेम'],['expense','adv','Expense advances','एक्सपेंस एडवांस'],['expense','trip','Travel','यात्रा']]},
 {k:'work',n:['Work & performance','काम और परफ़ॉर्मेंस'],items:[
  ['pms','mine','My KPIs','मेरे KPI'],['pms','mycareer','My career growth','मेरी करियर ग्रोथ'],
  ['decision','dmy','My tasks','मेरे काम'],['decision','dstore','Store work','स्टोर का काम'],['decision','dmaint','Maintenance and checks','मेंटेनेंस और जाँच'],['decision','dmeet','Meetings and decisions','मीटिंग और फ़ैसले'],['decision','dscorg','Scoring and history','स्कोरिंग और इतिहास'],
  ['sales','fo','My field work','मेरा फ़ील्ड वर्क'],['recruit','int','Interviews','इंटरव्यू']]},
 {k:'learn',n:['Learning','सीखना'],items:[
  ['training','tmine','My training','मेरी ट्रेनिंग',1],['library','','Library','लाइब्रेरी']]},
 {k:'help',n:['Requests & help','माँगें और मदद'],items:[
  ['myreq','','My requests','मेरी माँगें'],['myasset','mine','My assets','मेरे एसेट',1],['myasset','req','Asset requests','एसेट माँगें'],
  ['support','mine','My tickets','मेरे टिकट'],['support','raise','Raise a ticket','टिकट बनाएँ'],['support','track','Track a request','अनुरोध ट्रैक करें'],['support','kb','Knowledge base','नॉलेज बेस'],['support','fb','Feedback & rating','फ़ीडबैक और रेटिंग']]},
 {k:'co',n:['Company','कंपनी'],items:[
  ['engage','board','Notice board','नोटिस बोर्ड'],['engage','polls','Polls','पोल'],['engage','letters','Letters and orders','पत्र और आदेश'],['engage','survey','Surveys','सर्वे'],['engage','recog','Recognition','सराहना'],
  ['openpos','','Open Positions','खुली वैकेंसी'],['rewards','vote','Vote','वोट'],['rewards','hof','Hall of Fame','हॉल ऑफ़ फ़ेम'],['recruit','refer','Refer a candidate','उम्मीदवार रेफ़र करें'],['pms','survey','KPI surveys and polls','KPI सर्वे और पोल'],['pms','recog','Recognition','सम्मान']]},
 {k:'me',n:['Profile','प्रोफ़ाइल'],items:[['profile','','My profile','मेरी प्रोफ़ाइल']]}
];
const OTHER={k:'other',n:['Other work','और काम']};
/* pages that are not "my" work: they stay on the menu (Home) or are My Space itself */
const SKIP=['dashboard','inbox','reports','cockpit','analytics','myspace','mywork','setupck','team'];
const esc_=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* where an item opens for this person, or null when the module is off or the person may not see it */
function find(p,tv,pg){try{if(!can(p,'V'))return null;const secs=navSections(p);if(!tv)return{p,tk:'',tv:''};
  const s=secs.find(x=>x.tv===tv);if(s)return{p,tk:s.tk,tv:s.tv};return pg&&!secs.length?{p,tk:'',tv:''}:null}catch(e){return null}}
/* the sections with the items this person can open; for a plain employee, whatever else he can open goes to "Other work" */
function secs(){const out=[], used={};
  MS_SECS.forEach(s=>{const items=[];s.items.forEach(([p,tv,en,hi,pg])=>{const f=find(p,tv,pg);if(!f)return;used[p+'|'+f.tv]=1;if(!f.tv)used[p+'|*']=1;if(!items.some(x=>x.p===f.p&&x.tv===f.tv))items.push({...f,label:L(en,hi),mod:t(p)})});if(items.length)out.push({k:s.k,n:s.n,items})});
  if(state.role==='employee'){const items=[];
    const cs=window.csMapped&&csMapped();NAV.forEach(n=>{const p=n.id;if(SKIP.includes(p)||used[p+'|*']||(cs&&(window.CSP||[]).includes(p)))return;let ok=false;try{ok=can(p,'V')}catch(e){}if(!ok)return;
      const ss=navSections(p);if(!ss.length){if(!Object.keys(used).some(k=>k.startsWith(p+'|')))items.push({p,tk:'',tv:'',label:t(p),mod:''});return}
      ss.forEach(s=>{if(!used[p+'|'+s.tv])items.push({p,tk:s.tk,tv:s.tv,label:s.label,mod:t(p)})})});
    if(items.length)out.push({k:OTHER.k,n:OTHER.n,items})}
  return out}
function go(it,sec){state.page=it.p;resetViews();if(it.tk)state[it.tk]=it.tv;state.msSec=null;state.msFrom={p:it.p,tk:it.tk,tv:it.tv,sec,label:it.label};try{closeSb()}catch(e){}render();scrollTo(0,0)}

/* ---------- the tiles ---------- */
const hm=v=>{if(v==null||v==='')return'';if(typeof v==='number'){const h=Math.floor(v/60),m=Math.round(v%60);return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')}return String(v).slice(0,5)};
const ST={P:['Present','उपस्थित'],A:['Absent','अनुपस्थित'],L:['On leave','छुट्टी पर'],H:['Holiday','छुट्टी का दिन'],W:['Week off','साप्ताहिक छुट्टी'],WO:['Week off','साप्ताहिक छुट्टी'],HD:['Half day','आधा दिन'],N:['No punch yet','अभी पंच नहीं'],F:['Not joined yet','अभी जॉइन नहीं']};
const MON=mk=>{try{return new Date(mk+'-01T00:00:00').toLocaleDateString(lang==='hi'?'hi-IN':'en-IN',{month:'short',year:'numeric'})}catch(e){return mk}};
function tiles(){const id=me(), out=[], add=(p,tv,k,v,s,warn,extra)=>{const f=find(p,tv,1);if(f)out.push({f,k,v,s,warn,extra})};
  try{const r=dayRec(id,TODAY_D)||{}, a=ATT[id+'|'+TODAY_S]||{}, i=hm(r.in||a.in), o=hm(r.out||a.out);
    add('attendance','mine',L("Today's attendance",'आज की हाज़िरी'),i?L('In ','इन ')+i:L(...(ST[r.st]||[r.st||'—',r.st||'—'])),o?L('Out ','आउट ')+o:i?L('Out not punched yet','आउट अभी नहीं'):fmtS(TODAY_S),!i&&r.st==='A')}catch(e){}
  try{const b=leaveBalance(id), ks=Object.keys(b).filter(k=>!b[k].na&&!b[k].unl&&b[k].tot>0);if(ks.length)add('leave','mine',L('Leave balance','छुट्टी बाकी'),ks.slice(0,2).map(k=>k+' '+b[k].avail).join(' · '),ks.slice(2,4).map(k=>k+' '+b[k].avail).join(' · ')||L('Available now','अभी उपलब्ध'))}catch(e){}
  try{const mk=Object.keys(PMON).sort().reverse().find(k=>PAYRUN[k]!=='draft'&&isPub(id,k));if(mk){const c=calc(empById(id),mk);add('payroll','mine',L('Last payslip','आख़िरी पे-स्लिप'),inr(c.net),MON(mk)+' · '+L('net','नेट'),false,{paym:mk})}}catch(e){}
  try{const ms=monthState(id,CUR_P), cur=KFS[id+'|'+CUR_P], pct=cur?cur.pct:ms&&ms.ready?ms.pct:null;add('pms','mine',L('My KPIs','मेरे KPI'),pct!=null?Math.round(pct)+'%':L('In progress','चल रहा है'),L('This month','इस महीने'))}catch(e){}
  try{const open=SUPT.filter(x=>(x.by===id||x.raisedBy===id)&&!/closed|resolved|cancel/i.test(x.status||''));add('support','mine',L('Open tickets','खुले टिकट'),String(open.length),open[0]?String(open[0].subject||'')+' · '+open[0].status:L('Nothing open','कुछ खुला नहीं'),open.length>0)}catch(e){}
  try{const x=window.opTile&&opTile();if(x)add('openpos','',x.k,x.v,x.s)}catch(e){}
  try{const run=mrRows(id).filter(r=>!/approved|paid|settled|completed|done|disbursed|rejected|cancel|withdrawn|expired|stopped/i.test(r.st));add('myreq','',L('My requests','मेरी माँगें'),run.length?run.length+' '+L('running','चालू'):L('None running','कोई चालू नहीं'),run.slice(0,2).map(r=>r.what||r.type).join(', ')||L('All settled','सब निपट गईं'),run.length>0)}catch(e){}
  return out}

/* ---------- the page ---------- */
let TILE=[];
function page(){const all=secs(), e=empById(me())||{}, cur=state.msSec&&all.find(s=>s.k===state.msSec);
  if(state.msSec&&!cur)state.msSec=null;
  const item=(it,s)=>`<li data-msgo="${esc_(s.k)}|${esc_(it.p)}|${esc_(it.tv)}" data-mstext="${esc_((it.label+' '+it.mod).toLowerCase())}"><span>${esc_(it.label)}</span>${it.mod&&it.mod!==it.label?`<small>${esc_(it.mod)}</small>`:''}</li>`;
  if(cur)return `<div class="ms-crumb"><a data-mshome>${L('My Space','मेरी जगह')}</a> › ${esc_(L(...cur.n))}</div><div class="page-h"><div><h1>${esc_(L(...cur.n))}</h1></div></div>
   <div class="ms-big">${cur.items.map(it=>`<button type="button" class="card" data-msgo="${esc_(cur.k)}|${esc_(it.p)}|${esc_(it.tv)}"><b>${esc_(it.label)}</b>${it.mod&&it.mod!==it.label?`<small>${esc_(it.mod)}</small>`:''}</button>`).join('')}</div>`;
  TILE=tiles();
  const nm=(e.name||'').split(' ')[0];
  return `<div class="page-h"><div><h1>${nm?L('Namaste, ','नमस्ते, ')+esc_(nm):L('My Space','मेरी जगह')}</h1><p>${L('Everything about you from every module, in one place.','हर मॉड्यूल से आपका सब कुछ, एक जगह।')}${e.code?' · '+esc_(e.code):''} · ${fmtS(TODAY_S)}</p></div>
   <input type="search" class="inp ms-find" id="msFind" autocomplete="off" placeholder="${L('Search in My Space','My Space में खोजें')}"></div>
   ${TILE.length?`<div class="ms-tiles">${TILE.map((x,i)=>`<button type="button" class="ms-tile${x.warn?' w':''}" data-mstile="${i}"><span class="k">${esc_(x.k)}</span><span class="v">${esc_(x.v)}</span><span class="s">${esc_(x.s)}</span></button>`).join('')}</div>`:''}
   <div class="ms-secs">${all.map(s=>`<div class="card ms-sec" data-mssec="${esc_(s.k)}"><h3><a data-msopen="${esc_(s.k)}">${esc_(L(...s.n))}</a><small>${s.items.length}</small></h3><ul>${s.items.map(it=>item(it,s)).join('')}</ul></div>`).join('')||`<div class="card empty"><p>${L('Nothing to show yet.','अभी दिखाने को कुछ नहीं।')}</p></div>`}</div>
   <p class="ms-none" id="msNone" hidden>${L('Nothing found.','कुछ नहीं मिला।')}</p>`}

window.msSecs=secs;window.msTilesHTML=function(){TILE=tiles();return TILE.length?`<div class="ms-tiles">${TILE.map((x,i)=>`<button type="button" class="ms-tile${x.warn?' w':''}" data-mstile="${i}"><span class="k">${esc_(x.k)}</span><span class="v">${esc_(x.v)}</span><span class="s">${esc_(x.s)}</span></button>`).join('')}</div>`:''};
/* the extra rows of the left menu under My Space: one per section */
window.msSide=function(){if(!can('myspace','V'))return[];const from0=state.msFrom&&state.msFrom.p===state.page&&state.msFrom.sec!=='@work'?state.msFrom:null;
  /* manager, HR, admin and an employee with modules of his own: My Space is one row; a plain employee also gets its sections */
  if(state.role!=='employee'||(window.myMods&&myMods().length)){const mn=document.querySelector('#nav button[data-p="myspace"]');if(mn){if(from0)mn.classList.add('on');mn.addEventListener('click',()=>{state.msSec=null},true)}return[]}
  const all=secs(), out=[], from=from0;
  const main=document.querySelector('#nav button[data-p="myspace"]');if(main){if(state.page==='myspace'&&state.msSec)main.classList.remove('on');if(from)main.classList.add('on');main.addEventListener('click',()=>{state.msSec=null},true)}
  all.forEach(s=>{const b=document.createElement('button');b.type='button';b.className='sub ms-sb'+((state.page==='myspace'&&state.msSec===s.k)||(from&&from.sec===s.k)?' on':'');b.dataset.p='myspace';b.dataset.tk='msSec';b.dataset.tv=s.k;b.innerHTML=`<span>${esc_(L(...s.n))}</span>`;
    b.onclick=()=>{state.page='myspace';state.msSec=s.k;state.msFrom=null;try{closeSb()}catch(e){}render();scrollTo(0,0)};out.push(b)});
  if(main&&from&&all.some(s=>s.k===from.sec))main.classList.remove('on');return out};

/* ---------- register the page ---------- */
try{
  PAGES.push('myspace');Object.keys(RIGHTS).forEach(r=>RIGHTS[r].myspace=r==='platform'?[]:['V']);
  NAV.push({id:'myspace',ic:'M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2zM9 22V12h6v10',roles:[],day:'—',built:true});
  {const g=NAVMODS[0];if(g&&!g.ids.includes('myspace')){const i=g.ids.indexOf('inbox');g.ids.splice(i<0?0:i+1,0,'myspace')}}
  SB_PG.myspace='home';
  Object.assign(T.en,{myspace:'My Space'});Object.assign(T.hi,{myspace:'मेरी जगह'});
  const st=document.createElement('style');st.textContent=`
.ms-find{max-width:280px;font-size:15px}
.ms-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:16px}
@media(min-width:1500px){.ms-tiles{grid-template-columns:repeat(6,minmax(0,1fr))}}
.ms-tile{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:12px;padding:12px 14px;cursor:pointer;font:inherit;min-width:0}
.ms-tile:hover{border-color:var(--teal)}
.ms-tile .k{font-size:12.5px;color:var(--muted);font-weight:600}
.ms-tile .v{font-size:22px;font-weight:700;letter-spacing:-.02em;line-height:1.2;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.ms-tile .s{font-size:12.5px;color:var(--muted);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ms-tile.w{background:var(--gold-l);border-color:transparent}
.ms-secs{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}
.ms-sec{padding:12px 14px;margin:0}
.ms-sec h3{font-size:15px;margin:0 0 6px;display:flex;justify-content:space-between;gap:8px}
.ms-sec h3 a{cursor:pointer;color:inherit}.ms-sec h3 a:hover{color:var(--teal)}
.ms-sec h3 small{color:var(--muted);font-weight:500;font-size:12px}
.ms-sec ul{list-style:none;margin:0;padding:0}
.ms-sec li{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 6px;border-top:1px solid var(--line);cursor:pointer;border-radius:6px}
.ms-sec li:first-child{border-top:0}
.ms-sec li:hover{background:var(--teal-l)}
.ms-sec li small{color:var(--muted);font-size:11.5px;white-space:nowrap}
.ms-big{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
.ms-big button{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;cursor:pointer;font:inherit;color:var(--text);margin:0}
.ms-big button:hover{border-color:var(--teal)}
.ms-big small{color:var(--muted);font-size:12px}
.ms-crumb{font-size:13px;color:var(--muted);margin:0 0 8px}
.ms-crumb a{color:var(--teal);font-weight:600;cursor:pointer}
.ms-none{color:var(--muted);margin-top:12px}
@media(max-width:600px){.ms-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}.ms-tile .v{font-size:18px}.ms-find{max-width:none;width:100%}}`;document.head.appendChild(st);
}catch(e){console.error('my space',e)}
try{const _ph=placeholder;placeholder=function(P){return P==='myspace'?page():_ph.apply(this,arguments)}}catch(e){}

/* the strip at the top of a module screen opened from My Space, and the module's own tabs for a plain employee (his menu does not list them) */
try{const _r=render;render=function(){if(state.msFrom&&state.page!==state.msFrom.p)state.msFrom=null;if(state.page!=='myspace')state.msSec=null;
  const r=_r.apply(this,arguments);
  try{const m=document.getElementById('main');if(m&&state.page!=='myspace'){
    if(state.role==='employee'){const t0=m.querySelector('.page-h + .tabs');if(t0)t0.style.display=''}
    const f=state.msFrom;if(f&&f.sec==='@work'&&!m.querySelector('.ms-crumb')){const d=document.createElement('div');d.className='ms-crumb';d.innerHTML=`<a data-nwhome>${L('My work','मेरा काम')}</a> › ${esc_(f.secName||'')} › ${esc_(f.label)}`;const bc=m.querySelector(':scope > .bc');if(bc)bc.replaceWith(d);else{const ph=m.querySelector('.page-h');if(ph)ph.parentNode.insertBefore(d,ph);else m.insertBefore(d,m.firstChild)}}
    else if(f&&!m.querySelector('.ms-crumb')){const s=MS_SECS.find(x=>x.k===f.sec)||(f.sec===OTHER.k?OTHER:null), d=document.createElement('div');d.className='ms-crumb';
      d.innerHTML=`<a data-mshome>${L('My Space','मेरी जगह')}</a>${s?` › <a data-msopen="${esc_(s.k)}">${esc_(L(...s.n))}</a>`:''} › ${esc_(f.label)}`;const bc=m.querySelector(':scope > .bc');if(bc){bc.replaceWith(d)}else{const ph=m.querySelector('.page-h');if(ph)ph.parentNode.insertBefore(d,ph);else m.insertBefore(d,m.firstChild)}}}}catch(e){}
  return r}}catch(e){}

document.addEventListener('click',ev=>{const b=ev.target.closest('[data-msgo],[data-mstile],[data-mshome],[data-msopen]');if(!b||!b.closest('#main'))return;const d=b.dataset;
  if('mshome' in d){state.page='myspace';state.msSec=null;state.msFrom=null;render();scrollTo(0,0);return}
  if(d.msopen){state.page='myspace';state.msSec=d.msopen;state.msFrom=null;render();scrollTo(0,0);return}
  if(d.mstile!=null){const x=TILE[+d.mstile];if(!x)return;const sec=(MS_SECS.find(s=>s.items.some(i=>i[0]===x.f.p))||OTHER).k;const it={...x.f,label:x.k};if(x.extra&&x.extra.paym)state.paym=x.extra.paym;go(it,sec);return}
  if(d.msgo){const [k,p,tv]=d.msgo.split('|'), s=secs().find(z=>z.k===k), it=s&&s.items.find(z=>z.p===p&&z.tv===tv);if(it)go(it,k)}});
document.addEventListener('input',ev=>{if(ev.target.id!=='msFind'||state.page!=='myspace')return;const q=ev.target.value.trim().toLowerCase();let any=false;
  document.querySelectorAll('#main .ms-sec').forEach(c=>{let n=0;c.querySelectorAll('li').forEach(li=>{const ok=!q||li.dataset.mstext.includes(q)||c.querySelector('h3').textContent.toLowerCase().includes(q);li.hidden=!ok;if(ok)n++});c.hidden=!n;if(n)any=true});
  const t0=document.querySelector('#main .ms-tiles');if(t0)t0.hidden=!!q;const no=document.getElementById('msNone');if(no)no.hidden=any});
})();
