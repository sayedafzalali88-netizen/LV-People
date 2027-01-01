/* =====================================================================================
   Fewer clicks: Recent screens at the top of the menu, a search box in the header that
   understands everyday Hinglish words, and the "Mera kaam" (My work) page: every module the
   person has, each screen one click away, with the count of work waiting there.
   The short menu itself (My modules, no groups for 8 or fewer modules) is in sbEnhance (index.html).
   ===================================================================================== */
(function(){
const esc_=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* pages that are not module work: Home rows and My Space */
const SKIP=['dashboard','inbox','reports','cockpit','analytics','myspace','mywork','setupck','profile','myasset','team','openpos','one'];
/* the Team page is for people who have someone reporting to them (directly or below) */
window.hasTeam=function(){try{const id=me();return !!id&&teamIds(id).size>0}catch(e){return false}};
const canV=p=>{try{return can(p,'V')}catch(e){return false}};
/* Clients & Sites in Home, under Reports, for everybody who has it (Admin, HR, manager, or an employee named as field officer / given it by an access profile).
   It is the main work of whoever has it, so it is not hidden in the Business group. */
const CSP=['sales','clientlive'];
window.CSP=CSP;
window.csMapped=function(){try{return state.role!=='platform'&&CSP.some(canV)}catch(e){return false}};

/* a plain employee's own modules: pages he can open that a plain employee does not get by default (an access profile, or work given by name) */
window.myMods=function(){if(state.role!=='employee')return[];const cs=csMapped();return NAV.map(n=>n.id).filter(p=>!SKIP.includes(p)&&!(cs&&CSP.includes(p))&&canV(p)&&!((RIGHTS.employee||{})[p]||[]).includes('V'))};
/* whether "Mera kaam" has anything: every role but a plain employee with no module of his own */
window.hasWork=function(){if(state.role==='platform')return false;return state.role!=='employee'||myMods().length>0};

/* ---------- work waiting, from the Inbox, by page and tab ---------- */
let PEND=null;
function pend(){if(PEND)return PEND;const c={};try{const add=(p,tb)=>{if(!p)return;c[p]=(c[p]||0)+1;if(tb)c[p+'|'+tb]=(c[p+'|'+tb]||0)+1};
  ibVirtual().forEach(x=>{if(x.status==='Pending'||x.status==null)add(x.page,x.tab)});ibStored().forEach(t=>{if(t.status==='Pending'&&t.opener)add(t.opener.page,t.opener.tab)})}catch(e){}return PEND=c}

/* ---------- the module cards of "Mera kaam" ---------- */
/* a plain employee: every module he can open except the ones that are only about himself (those are in Employee 360) */
const SELF=['attendance','attreq','locreq','leave','payroll','expense','training','library','pms','myasset','myreq','profile'];
function cards(){const mine=state.role==='employee'?NAV.map(n=>n.id).filter(p=>canV(p)&&!SELF.includes(p)):null, out=[], used=new Set(), cs=csMapped();
  NAVMODS.forEach(g=>{let ids=g.ids.filter(p=>!SKIP.includes(p)&&!(cs&&CSP.includes(p))&&canV(p)&&(!mine||mine.includes(p)));ids.forEach(p=>used.add(p));if(!ids.length)return;
    const multi=!g.h&&g.ids.length>1;(multi?ids.map(p=>[p]):[ids]).forEach(pp=>{const title=g.h&&!multi?L(g.h[0],g.h[1]):t(pp[0]), items=[];
      pp.forEach(p=>{const ss=navSections(p);if(ss.length)ss.forEach(s=>items.push({p,tk:s.tk,tv:s.tv,label:s.label,sub:pp.length>1&&t(p)!==title?t(p):'',n:pend()[p+'|'+s.tv]||0}));else items.push({p,tk:'',tv:'',label:t(p),sub:'',n:0})});
      out.push({key:pp.join('+'),title,grp:SB_PG[pp[0]]||'biz',items,n:pp.reduce((a,p)=>a+(pend()[p]||0),0)})})});
  NAV.forEach(n=>{const p=n.id;if(used.has(p)||SKIP.includes(p)||(cs&&CSP.includes(p))||!canV(p)||(mine&&!mine.includes(p)))return;const ss=navSections(p);
    out.push({key:p,title:t(p),grp:SB_PG[p]||'biz',items:ss.length?ss.map(s=>({p,tk:s.tk,tv:s.tv,label:s.label,sub:'',n:pend()[p+'|'+s.tv]||0})):[{p,tk:'',tv:'',label:t(p),sub:'',n:0}],n:pend()[p]||0})});
  return out}
window.nwPend=pend;window.nwCards=cards;
window.myWorkCount=()=>{try{return hasWork()?cards().reduce((a,c)=>a+c.n,0):0}catch(e){return 0}};

let CARDS=[];
/* each menu group's colour, a little deeper so white icons read on it */
const GC={people:'#1f9e8c',time:'#e08a2c',perf:'#7d5fd1',biz:'#d4685a',admin:'#4f86c6',home:'#1f9e8c',me:'#5f8f87'};
const ini=x=>{const w=String(x||'').split(/[\s&/,-]+/).filter(z=>/^[A-Za-z\u0900-\u097F]/.test(z));return (w.length>1?w[0][0]+w[1][0]:(w[0]||'?').slice(0,1)).toUpperCase()};
const icOf=c=>{try{const n=NAV.find(y=>y.id===c.items[0].p);return n?svg(n.ic):''}catch(e){return''}};
function page(){CARDS=cards();const ord=['people','time','perf','biz','admin','home','me'];
  const groups=ord.map(k=>[k,CARDS.filter(c=>c.grp===k)]).filter(x=>x[1].length);
  const gname=k=>{const g=SB_G[k];if(k==='people'&&state.role==='manager')return L('My Team','मेरी टीम');return g?L(g.n[0],g.n[1]):k};
  return `<div class="page-h"><div><h1>${L('My work','मेरा काम')}</h1><p>${L('Every module you have, each screen one click away. The numbers are work waiting in your Inbox.','आपके हर मॉड्यूल की हर स्क्रीन एक क्लिक पर। संख्या = आपके Inbox में बाकी काम।')}</p></div>
   <input type="search" class="inp nw-find" id="nwFind" autocomplete="off" placeholder="${L('Search on this page','इस पेज में खोजें')}"></div>
   ${groups.length?groups.map(([k,list])=>`<div class="nw-grp" data-nwg style="--c:${GC[k]||GC.biz}"><i></i>${esc_(gname(k))}</div><div class="nw-cards">${list.map(c=>`<div class="card nw-card" data-nwcard style="--c:${GC[c.grp]||GC.biz}"><div class="nw-hd"><span class="nw-ic">${icOf(c)}</span><b>${esc_(c.title)}</b>${c.n?`<span class="nw-n">${c.n} ${L('waiting','बाकी')}</span>`:''}</div><div class="nw-tiles">${c.items.map((it,ii)=>`<button type="button" class="nw-t" data-nwgo="${CARDS.indexOf(c)}|${ii}" data-nwt="${esc_((c.title+' '+it.label+' '+it.sub).toLowerCase())}"><i>${esc_(ini(it.label))}</i><span>${esc_(it.label)}</span>${it.sub?`<small>${esc_(it.sub)}</small>`:''}${it.n?`<span class="nw-c">${it.n}</span>`:''}</button>`).join('')}</div></div>`).join('')}</div>`).join('')
   :`<div class="card empty"><p>${L('No module is given to you yet. Your own things are in My Space.','अभी आपको कोई मॉड्यूल नहीं दिया गया। आपकी अपनी चीज़ें My Space में हैं।')}</p></div>`}
   <p class="nw-none" id="nwNone" hidden>${L('Nothing found.','कुछ नहीं मिला।')}</p>`}

/* ---------- Recent screens ---------- */
const RKEY=()=>'hrs_recent_'+state.role+'_'+(function(){try{return me()||0}catch(e){return 0}})();
const getR=()=>{try{return JSON.parse(localStorage.getItem(RKEY())||'[]')}catch(e){return[]}};
const setR=a=>{try{localStorage.setItem(RKEY(),JSON.stringify(a))}catch(e){}};
function modName(p){const g=NAVMODS.find(x=>x.ids.includes(p)&&x.h);return g?L(g.h[0],g.h[1]):t(p)}
function remember(){const P=state.page;if(SKIP.includes(P)||state.role==='platform'||!canV(P))return;let tk='',tv='',label=t(P),mod='';
  try{const ss=navSections(P);if(ss.length){tk=ss[0].tk;tv=navCur(P,ss);const s=ss.find(x=>x.tv===tv);if(s){label=s.label;mod=modName(P)}}}catch(e){}
  let a=getR();if(a[0]&&a[0].p===P&&a[0].tv===tv)return;a=a.filter(x=>!(x.p===P&&x.tv===tv));a.unshift({p:P,tk,tv,label,mod});setR(a.slice(0,5))}
window.sbRecent=function(){const a=getR().filter(x=>canV(x.p));if(!a.length)return null;const d=document.createElement('div');d.className='nav-recent';
  const cur=x=>{if(state.page!==x.p)return false;try{const ss=navSections(x.p);return !ss.length||navCur(x.p,ss)===x.tv}catch(e){return false}};
  d.innerHTML=`<div class="nav-grp" style="cursor:default"><span><i style="background:#7FD1C4"></i>${L('Recent','हाल में खोले')}</span></div>`+a.map((x,i)=>`<button type="button" data-ri="${i}" class="nav-rc${cur(x)?' on':''}" title="${esc_(x.label+(x.mod?' · '+x.mod:''))}"><span class="l">${esc_(x.label)}</span>${x.mod?`<small>${esc_(x.mod)}</small>`:''}</button>`).join('');
  d.querySelectorAll('[data-ri]').forEach(b=>b.onclick=()=>{const x=a[+b.dataset.ri];sbGo(x.p,x.tk,x.tv)});return d};

/* ---------- search: everyday words ---------- */
const SYN={chhutti:'leave holiday off',chutti:'leave holiday off',avkash:'leave',leave:'chhutti',hazri:'attendance punch',haziri:'attendance punch',attendance:'hazri',punch:'attendance',
  salary:'payroll payslip pay',tankhwah:'payroll payslip salary pay',tankha:'payroll payslip salary pay',vetan:'payroll payslip salary pay',payslip:'pay slip payroll',slip:'payslip',pagar:'payroll salary',
  manzoor:'approval approve',manjoor:'approval approve',approve:'approval',sweekriti:'approval',
  guard:'client live mapping strength',tainaati:'mapping deploy client',naukri:'recruit candidate requisition job',bharti:'recruit candidate requisition',interview:'recruit interview',
  karmchari:'employee staff',staff:'employee',kaam:'task assignment',task:'assignment decision',shikayat:'complaint ticket support',complaint:'ticket support crm',ticket:'support',
  udhaar:'advance',advance:'advance',kharcha:'expense claim',kharch:'expense claim',bill:'expense claim invoice',yatra:'travel trip',training:'course',seekhna:'training course',
  kpi:'pms kpi',review:'evaluation pms',naya:'new',client:'client',visit:'field visit sales',stock:'stock ageing',maal:'stock',
  niyam:'policy',policy:'policy',chitthi:'letter',patra:'letter',notice:'notice board',suchna:'notice',setting:'settings core',adhikar:'access rights profile'};
const norm=s=>String(s||'').toLowerCase();
function wordOk(w,hay){if(hay.includes(w))return true;const s=SYN[w];return !!s&&s.split(' ').some(x=>hay.includes(x))}
try{const _sr=sbRows;sbRows=function(q){q=norm(q).trim();if(!q)return _sr(q);const words=q.split(/\s+/).filter(Boolean), all=_sr('');
  const hit=all.filter(r=>{const hay=norm(r.label+' '+r.mod+' '+(r.p||''));return words.every(w=>wordOk(w,hay))});
  const score=r=>{const l=norm(r.label);return (words.some(w=>l.startsWith(w))?0:words.every(w=>l.includes(w))?1:2)};
  return hit.map((r,i)=>[score(r),i,r]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2])}}catch(e){console.warn('search words',e)}

/* the box in the header opens the search window with what was typed */
function headerBox(){const h=document.querySelector('header');if(!h||document.getElementById('hdrSearch'))return;const sp=h.querySelector('.sp');
  const d=document.createElement('div');d.id='hdrSearch';d.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"></circle><path d="M21 21l-4.3-4.3"></path></svg><input type="search" autocomplete="off" aria-label="Search"><kbd>Ctrl K</kbd>`;
  if(sp)sp.replaceWith(d);else h.insertBefore(d,h.children[1]||null);
  const inp=d.querySelector('input'), open=v=>{if(state.role==='platform')return;sbPalette();const pi=document.getElementById('sbPalIn');if(pi){pi.value=v||'';pi.dispatchEvent(new Event('input'))}inp.value='';inp.blur()};
  inp.addEventListener('focus',()=>open(''));inp.addEventListener('keydown',e=>{if(e.key.length===1){e.preventDefault();open(e.key)}})}
function headerText(){const i=document.querySelector('#hdrSearch input');if(i)i.placeholder=L('What to open? e.g. leave approve, payslip, guard map','क्या खोलना है? जैसे: छुट्टी मंज़ूर, पे-स्लिप, गार्ड मैप');const d=document.getElementById('hdrSearch');if(d)d.style.display=state.role==='platform'||!document.getElementById('nav')?'none':''}

/* ---------- register ---------- */
try{
  PAGES.push('mywork');Object.keys(RIGHTS).forEach(r=>RIGHTS[r].mywork=r==='platform'?[]:['V']);
  NAV.push({id:'mywork',ic:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',roles:[],day:'—',built:true});
  {const g=NAVMODS[0];if(g&&!g.ids.includes('mywork')){const i=g.ids.indexOf('inbox');g.ids.splice(i<0?0:i+1,0,'mywork')}}
  /* Team sits in Home, right under Reports */
  {const g=NAVMODS[0];if(g&&g.ids.includes('team')&&g.ids.includes('reports')){g.ids.splice(g.ids.indexOf('team'),1);g.ids.splice(g.ids.indexOf('reports')+1,0,'team')}}
  SB_PG.team='home';
  /* an employee-role person with people reporting to them also gets the Team page */
  try{AP_GIVEN.team=a=>a==='V'&&window.hasTeam()}catch(e){}
  SB_PG.mywork='home';SB_PG.myreq='home';SB_G.mods={n:['My modules','मेरे मॉड्यूल'],c:'#E9C54A'};
  if(!SB_ORDER.includes('mods'))SB_ORDER.splice(SB_ORDER.indexOf('me')+1,0,'mods');if(!SB_ORDER_EMP.includes('mods'))SB_ORDER_EMP.splice(SB_ORDER_EMP.indexOf('me')+1,0,'mods');
  Object.assign(T.en,{mywork:'My work'});Object.assign(T.hi,{mywork:'मेरा काम'});
  const st=document.createElement('style');st.textContent=`
#hdrSearch{flex:1;max-width:520px;position:relative;display:flex;align-items:center;margin-right:auto}
#hdrSearch input{width:100%;font:inherit;font-size:15px;padding:8px 64px 8px 36px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--text);cursor:text}
#hdrSearch svg{position:absolute;left:11px;width:16px;height:16px;color:var(--muted);pointer-events:none}
#hdrSearch kbd{position:absolute;right:9px;font-size:11px;color:var(--muted);border:1px solid var(--line);border-radius:5px;padding:0 5px;background:var(--card);pointer-events:none}
@media(min-width:761px){#sbSearch{display:none!important}}
/* on a phone the header has no room: the search box stays at the top of the menu */
@media(max-width:760px){#hdrSearch{display:none!important}}
nav .nav-recent .nav-rc{display:flex;align-items:center;gap:8px;width:100%}
nav .nav-recent .nav-rc .l{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left}
nav .nav-recent .nav-rc small{font-size:10.5px;opacity:.65;white-space:nowrap;max-width:45%;overflow:hidden;text-overflow:ellipsis}
.nw-find{max-width:260px;font-size:15px}
.nw-grp{font-size:12px;color:var(--muted);font-weight:700;margin:18px 0 8px;text-transform:uppercase;letter-spacing:.04em;display:flex;align-items:center;gap:8px}
.nw-grp i{width:10px;height:10px;border-radius:3px;background:var(--c)}
.nw-grp:first-of-type{margin-top:0}
.nw-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px}
#main .card.nw-card{padding:0;margin:0;border-radius:14px;overflow:hidden;display:flex;flex-direction:column}
.nw-hd{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid var(--line)}
.nw-hd b{font-size:15.5px;flex:1;color:var(--text)}
.nw-ic{width:32px;height:32px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;flex:none;background:var(--c);color:#fff}
.nw-ic svg{width:17px;height:17px}
.nw-n{font-size:11.5px;font-weight:700;background:var(--gold-l);color:var(--warn,#8a5d00);border-radius:99px;padding:1px 8px;white-space:nowrap}
.nw-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:12px}
.nw-t{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:5px;font:inherit;font-size:13px;font-weight:600;text-align:left;padding:10px;border-radius:10px;border:1px solid var(--line);background:color-mix(in srgb,var(--c) 6%,var(--card));color:var(--text);cursor:pointer;min-height:70px;transition:transform .15s,box-shadow .15s,border-color .15s}
.nw-t:hover,.nw-t:focus-visible{border-color:var(--c);box-shadow:0 4px 12px color-mix(in srgb,var(--c) 25%,transparent);transform:translateY(-1px);outline:none}
.nw-t i{width:24px;height:24px;border-radius:7px;background:color-mix(in srgb,var(--c) 22%,var(--card));color:var(--c);display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:11px;font-weight:800}
.nw-t small{color:var(--muted);font-size:11px;font-weight:500}
.nw-t .nw-c{position:absolute;top:8px;right:8px;font-size:11px;font-weight:700;background:#c0392b;color:#fff;border-radius:99px;padding:0 6px}
.nw-t[hidden]{display:none}
.nw-none{color:var(--muted);margin-top:12px}
@media (prefers-reduced-motion:reduce){.nw-t{transition:none}}
@media(max-width:600px){.nw-find{max-width:none;width:100%}}`;document.head.appendChild(st);
}catch(e){console.error('my work',e)}
try{const _ph=placeholder;placeholder=function(P){return P==='mywork'?page():_ph.apply(this,arguments)}}catch(e){}

try{const _r=render;render=function(){PEND=null;try{remember()}catch(e){}
  /* a screen opened from "Mera kaam" keeps the way back at the top, like My Space */
  const r=_r.apply(this,arguments);
  try{headerBox();headerText()}catch(e){}
  try{if(state.msFrom&&state.msFrom.sec==='@work'&&state.msFrom.p===state.page){const b=document.querySelector('#nav button[data-p="mywork"]');if(b)b.classList.add('on')}}catch(e){}
  try{const b=document.querySelector('#nav button[data-p="mywork"]');if(b&&!b.querySelector('.tag')){const n=myWorkCount();if(n)b.insertAdjacentHTML('beforeend',`<span class="tag" style="background:var(--gold);color:#2B2200">${n}</span>`)}}catch(e){}
  return r}}catch(e){}

document.addEventListener('click',ev=>{const h=ev.target.closest('[data-nwhome]');if(h&&h.closest('#main')){state.page='mywork';state.msFrom=null;render();scrollTo(0,0);return}
  const b=ev.target.closest('[data-nwgo]');if(!b||!b.closest('#main'))return;const [ci,ii]=b.dataset.nwgo.split('|').map(Number), c=CARDS[ci], it=c&&c.items[ii];if(!it)return;
  state.page=it.p;resetViews();if(it.tk)state[it.tk]=it.tv;state.msSec=null;state.msFrom={p:it.p,tk:it.tk,tv:it.tv,sec:'@work',secName:c.title,label:it.label};try{closeSb()}catch(e){}render();scrollTo(0,0)});
document.addEventListener('input',ev=>{if(ev.target.id!=='nwFind')return;const q=ev.target.value.trim().toLowerCase();let any=false;
  document.querySelectorAll('#main [data-nwcard]').forEach(c=>{let n=0;c.querySelectorAll('[data-nwgo]').forEach(li=>{const ok=!q||li.dataset.nwt.includes(q);li.hidden=!ok;if(ok)n++});c.hidden=!n;if(n)any=true});
  document.querySelectorAll('#main [data-nwg]').forEach(g=>{const n=g.nextElementSibling;g.hidden=!!n&&![...n.children].some(c=>!c.hidden)});
  const no=document.getElementById('nwNone');if(no)no.hidden=any});
})();
