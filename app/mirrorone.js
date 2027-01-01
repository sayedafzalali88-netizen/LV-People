/* =====================================================================================
   Mirror One: one tab in the left menu, under Clients & Sites, in place of the module groups.
   It opens one page with every module the person's menu would have listed, as phone-app icons.
   sbEnhance (index.html) hands over the menu blocks it has already checked for access (oneTake), so nothing
   new can be opened from here. The pages that only the old My Space page listed (a plain employee's tasks, polls,
   votes) come from nwCards (nav2.js); My Space itself is out of the menu and an old link to it opens this page.
   ===================================================================================== */
(function(){
const esc_=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const GEM='M6 3h12l4 6-10 12L2 9zM2 9h20M12 21L8 9l4-6 4 6z', RUPEE='M6 4h12M6 9h12M6 4h4a5 5 0 010 9H6l8 8', SLIDE='M4 6h10M18 6h2M4 12h2M10 12h10M4 18h8M16 18h4M14 4v4M8 10v4M14 16v4';
/* colours of an icon: light end, deep end (white reads on both) */
const CO={team:['#27a79a','#0a6e78'],recruit:['#2f9fc0','#0b5f8f'],workforce:['#2fa873','#0b6a55'],engage:['#2b9fae','#0e5a80'],rewards:['#64a838','#22703a'],timeoffice:['#e07f34','#b03a14'],payroll:['#cf962d','#9a4d0c'],expense:['#e36f57','#a92a3e'],attreq:['#d98a3a','#9c4a12'],
 pms:['#9a70f1','#5b34c4'],decision:['#7d7ff3','#3c40bb'],training:['#bd63e0','#7a2bab'],analytics:['#5c8fd8','#3550a8'],assets:['#e4648e','#a3235f'],library:['#da6191','#8a2a86'],openpos:['#e66f68','#a62749'],crm:['#e0718f','#99305f'],marketing:['#d868b0','#862a80'],stock:['#c9814f','#84412a'],bizdata:['#d9735c','#93333a'],
 settings:['#5a91e5','#2450a8'],import:['#48a3dc','#1d5c9e'],licensing:['#6a86d8','#37459c'],policies:['#4f9ad0','#27588f'],trkmon:['#3fa3b8','#1b5f7d'],clientlive:['#27a79a','#0a6e78'],sales:['#3a9f8a','#0f6a5c']};
const CG={people:CO.workforce,time:CO.timeoffice,perf:CO.pms,biz:CO.assets,admin:CO.settings};
const ORD=['people','time','perf','biz','admin'];
const GOF={team:'people',openpos:'people',trkmon:'admin',policies:'admin',licensing:'admin'};
const canV=p=>{try{return can(p,'V')}catch(e){return false}};
/* pages that hold only the person's own things when they have no other section: they open in Employee 360, so they need no icon here */
const OWN=['leave','attreq','payroll','pms','expense','training','library'];
const own360=p=>OWN.includes(p)&&!secs(p).length;
const secs=p=>{try{return navSections(p)}catch(e){return[]}};
let ONE=null;
const pageOf=el=>el.dataset.p||(el.dataset.first||'').split('|')[0];
const clean=s=>String(s||'').replace(/[›▸▾]/g,'').replace(/\s*\d+\s*$/,'').trim();

/* called while the menu is drawn: takes the module blocks out of the menu and puts one tab in their place */
window.oneTake=function(blocks){ONE=null;if(state.role==='platform')return;
  const mine=blocks.filter(x=>{if(x.hide||x.cs||!x.els[0]||x.els[0].classList.contains('nav-me'))return false;const p=pageOf(x.els[0]);return p==='team'||(p!=='analytics'&&!['home','me'].includes(x.g))});
  /* Analytics is a tab of the Dashboard now: its old menu row only led there */
  const an=blocks.filter(x=>x.els[0]&&pageOf(x.els[0])==='analytics');
  let mods=[];mine.forEach(x=>{const el=x.els[0], k=el.dataset.ng, G=k?NAVMODS.find(g=>(g.h?g.h[0]:g.ids[0])===k):null, ps=(G?G.ids:[pageOf(el)]).filter(p=>canV(p)&&!own360(p)), title=clean(el.textContent);
    /* Administration is a heading, not a module: each of its pages is one icon */
    (G&&G.h&&G.h[0]==='Administration'?ps.map(p=>[[p],t(p)]):[[ps,title]]).forEach(([pp,tt])=>{if(pp.length)mods.push({key:pp.join('+'),pages:pp,title:tt,grp:GOF[pp[0]]||SB_PG[pp[0]]||'biz'})})});
  mods.forEach(m=>{if(!ORD.includes(m.grp))m.grp='biz'});
  /* what the old My Space page also listed, so that nothing is left without a way to it */
  try{const have=new Set(mods.flatMap(m=>m.pages));
    /* three modules or fewer given by the menu (a guard's Daily Surveillance): they stay straight in the menu */
    if(mods.length<=3){mods=[];mine.length=0}
    /* the pages under Clients & Sites have their own row in the menu */
    blocks.filter(x=>x.cs&&!x.hide).forEach(x=>{const k=x.els[0].dataset.ng, G=k&&NAVMODS.find(g=>(g.h?g.h[0]:g.ids[0])===k);(G?G.ids:[pageOf(x.els[0])]).forEach(p=>have.add(p))});
    const HOME=['support','reports','myreq','myspace','dashboard','inbox'], to=mods.find(m=>m.pages.includes('timeoffice')), extra=[];
    nwCards().forEach(c=>{const ps=[...new Set(c.items.map(i=>i.p))].filter(p=>!have.has(p)&&!own360(p)&&!HOME.includes(p)&&!(window.csMapped&&csMapped()&&(window.CSP||[]).includes(p)));if(!ps.length)return;
      if(to&&ps.every(p=>['attreq','locreq','attendance','leave'].includes(p))){to.pages=to.pages.concat(ps);to.key=to.pages.join('+');ps.forEach(p=>have.add(p));return}
      ps.forEach(p=>have.add(p));extra.push({key:ps.join('+'),pages:ps,title:c.title,grp:GOF[ps[0]]||SB_PG[ps[0]]||'biz'})});
    if(!have.has('openpos')&&canV('openpos')&&state.role==='employee')extra.push({key:'openpos',pages:['openpos'],title:t('openpos'),grp:'people'});
    extra.forEach(m=>{if(!ORD.includes(m.grp))m.grp='biz';mods.push(m)})}catch(e){console.warn('mirror one list',e)}
  {const i=blocks.findIndex(x=>x.els[0]&&pageOf(x.els[0])==='mywork');if(i>=0){blocks[i].els.forEach(el=>el.remove());blocks.splice(i,1)}}
  if(!mods.length)return;
  ONE=mods;mine.concat(an).forEach(x=>{x.hide=true});
  const cur=mods.find(m=>m.pages.includes(state.page)), from=state.msFrom&&state.msFrom.p===state.page, b=document.createElement('button');
  b.type='button';b.id='oneTab';b.className=(state.page==='one'||(cur&&!from))?'on':'';
  b.innerHTML=`${svg(GEM)}<span>Mirror One<small>${cur?esc_(cur.title):mods.length+' '+L('modules','मॉड्यूल')}</small></span>${(n=>n?`<i class="tag" title="${n} ${L('waiting','बाकी')}">${n>999?'999+':n}</i>`:'')(mods.reduce((a,m)=>a+waitOf(m),0))}<em>›</em>`;
  b.onclick=()=>sbGo('one');blocks.push({g:'home',els:[b],i:9999,one:true});
  /* after the last row of Home, before the other parts of the menu */
  blocks.sort((p,q)=>(p.g==='home'?0:1)-(q.g==='home'?0:1))};

const itemsOf=m=>{const out=[];m.pages.forEach(p=>{const ss=secs(p), P=window.nwPend?nwPend():{};if(ss.length)ss.forEach(s=>out.push({p,tk:s.tk,tv:s.tv,label:s.label,n:P[p+'|'+s.tv]||0}));else out.push({p,tk:'',tv:'',label:t(p),n:P[p]||0})});return out};
const waitOf=m=>{try{const P=nwPend();return m.pages.reduce((a,p)=>a+(P[p]||0),0)}catch(e){return 0}};
const icOf=m=>m.pages[0]==='payroll'?RUPEE:m.pages[0]==='settings'?SLIDE:((NAV.find(n=>n.id===m.pages[0])||{}).ic||GEM);
const coOf=m=>CO[m.pages[0]]||(m.pages.includes('workforce')?CO.workforce:CG[m.grp]);
const tile=m=>{const [a,z]=coOf(m), n=waitOf(m);return `<button type="button" class="one-t" data-onego="${esc_(m.key)}" data-onef="${esc_((m.title+' '+itemsOf(m).map(i=>i.label).join(' ')).toLowerCase())}" style="--a:${a};--z:${z}"><span class="one-ic">${svg(icOf(m))}</span><b>${esc_(m.title)}</b>${n?`<i title="${n} ${L('waiting','बाकी')}">${n>99?'99+':n}</i>`:''}</button>`};
const groups=()=>ORD.map(k=>{const l=ONE.filter(m=>m.grp===k);if(!l.length)return'';const g=SB_G[k];return `<section class="one-g"><h3>${k==='admin'?L('Administration','प्रशासन'):esc_(L(g.n[0],g.n[1]))}</h3><div class="one-r">${l.map(tile).join('')}</div></section>`}).join('');
const recent=()=>{try{return JSON.parse(localStorage.getItem('hrs_recent_'+state.role+'_'+(me()||0))||'[]').filter(x=>canV(x.p)).slice(0,4)}catch(e){return[]}};
function page(){if(!ONE)return `<div class="page-h"><div><h1>Mirror One</h1></div></div><div class="card empty"><p>${L('Your modules are in the menu on the left.','आपके मॉड्यूल बाईं ओर के मेन्यू में हैं।')}</p></div>`;
  const r=recent();return `<div class="one-p"><div class="one-h"><h1>Mirror One</h1><input type="search" class="inp" id="oneFind" autocomplete="off" placeholder="${L('Find a module or a page','मॉड्यूल या पेज खोजें')}"></div>
   ${r.length?`<div class="one-rc"><span>${L('Recently opened','हाल में खोले')}</span>${r.map((x,i)=>`<button type="button" data-onerc="${i}">${esc_(x.label)}${x.mod&&x.mod!==x.label?`<small>${esc_(x.mod)}</small>`:''}</button>`).join('')}</div>`:''}
   <div id="oneHits" hidden></div><div class="one-gs">${groups()}</div><p id="oneNone" class="muted" hidden>${L('Nothing found.','कुछ नहीं मिला।')}</p></div>`}

/* ---------- the list of a module's pages, when the mouse rests on its icon ---------- */
let pop=null,tm=null;
const hidePop=()=>{clearTimeout(tm);if(pop)pop.remove();pop=null};
function showPop(el){hidePop();const m=ONE&&ONE.find(x=>x.key===el.dataset.onego);if(!m)return;const it=itemsOf(m);if(it.length<2)return;
  pop=document.createElement('div');pop.className='one-pop';pop.innerHTML=it.map((x,i)=>`<button type="button" data-i="${i}">${esc_(x.label)}${x.n?`<i>${x.n}</i>`:''}</button>`).join('');document.body.appendChild(pop);
  const r=el.getBoundingClientRect(), w=pop.offsetWidth, h=Math.min(pop.offsetHeight,innerHeight-16);
  /* below the icon; where there is no room, beside it, so it never covers the icon */
  if(r.bottom+h+8<=innerHeight){pop.style.left=Math.max(8,Math.min(r.left+r.width/2-w/2,innerWidth-w-8))+'px';pop.style.top=(r.bottom+2)+'px'}
  else{pop.style.left=(r.right+w+8<=innerWidth?r.right:r.left-w)+'px';pop.style.top=Math.max(8,Math.min(r.top,innerHeight-h-8))+'px'}
  pop.onmouseenter=()=>clearTimeout(tm);pop.onmouseleave=()=>{tm=setTimeout(hidePop,180)};
  pop.querySelectorAll('button').forEach(b=>b.onclick=()=>{const x=it[+b.dataset.i];open(x)})}
const open=x=>{hidePop();closeSw();state.msFrom=null;sbGo(x.p,x.tk,x.tv);scrollTo(0,0)};
function bindTiles(root){const hov=matchMedia('(min-width:761px) and (hover:hover)').matches;
  root.querySelectorAll('[data-onego]').forEach(b=>{b.onclick=()=>{const m=ONE.find(x=>x.key===b.dataset.onego);if(m)open(itemsOf(m)[0])};
    if(hov){b.onmouseenter=()=>{clearTimeout(tm);tm=setTimeout(()=>showPop(b),220)};b.onmouseleave=()=>{clearTimeout(tm);tm=setTimeout(hidePop,180)}}})}

/* ---------- Switch module: the same icons over the open page ---------- */
let sw=null;const closeSw=()=>{if(sw)sw.remove();sw=null};
function openSw(){closeSw();sw=document.createElement('div');sw.className='one-sw';sw.innerHTML=`<div class="one-box" role="dialog" aria-modal="true" aria-label="Mirror One"><div class="one-h"><h1>Mirror One</h1><button type="button" class="btn btn-o" data-x>${L('Close','बंद करें')}</button></div><div class="one-gs">${groups()}</div></div>`;
  document.body.appendChild(sw);sw.onclick=e=>{if(e.target===sw||e.target.closest('[data-x]')){hidePop();closeSw()}};bindTiles(sw);sw.querySelector('[data-x]').focus()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){hidePop();closeSw()}});
addEventListener('scroll',hidePop,{passive:true});

function bindPage(){const m=document.getElementById('main');bindTiles(m);const r=recent();m.querySelectorAll('[data-onerc]').forEach(b=>b.onclick=()=>open(r[+b.dataset.onerc]));
  const f=m.querySelector('#oneFind');if(!f)return;f.oninput=()=>{hidePop();const q=f.value.trim().toLowerCase(), H=m.querySelector('#oneHits');let any=false;
    m.querySelectorAll('.one-gs [data-onego]').forEach(b=>{b.hidden=!!q&&!b.dataset.onef.includes(q);if(!b.hidden)any=true});m.querySelectorAll('.one-g').forEach(g=>{g.hidden=![...g.querySelectorAll('[data-onego]')].some(b=>!b.hidden)});
    /* the pages whose own name matches, one press away */
    const hits=q?ONE.flatMap(x=>itemsOf(x).filter(i=>i.label.toLowerCase().includes(q)&&i.label!==x.title).map(i=>({...i,mod:x.title}))).slice(0,8):[];
    H.hidden=!hits.length;H.className='one-rc';H.innerHTML=hits.map((x,i)=>`<button type="button" data-h="${i}">${esc_(x.label)}<small>${esc_(x.mod)}</small></button>`).join('');H.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>open(hits[+b.dataset.h]));
    m.querySelector('#oneNone').hidden=any||!!hits.length};
  f.onkeydown=e=>{if(e.key==='Enter'){const b=m.querySelector('#oneHits [data-h]')||m.querySelector('.one-gs [data-onego]:not([hidden])');if(f.value.trim()&&b)b.click()}}}

try{Object.keys(RIGHTS).forEach(r=>{RIGHTS[r].one=r==='platform'?[]:['V']})}catch(e){console.error('mirror one',e)}
try{Object.assign(T.en,{one:'Mirror One'});Object.assign(T.hi,{one:'Mirror One'});const _ph=placeholder;placeholder=function(P){return P==='one'?'<div id="onePage"></div>':_ph.apply(this,arguments)}}catch(e){console.error('mirror one',e)}
try{const _r=render;render=function(){hidePop();closeSw();if(state.page==='mywork'){state.page='one';state.msFrom=null}const r=_r.apply(this,arguments);try{const m=document.getElementById('main');
  /* the menu is drawn after the page, so the icons are filled in here, when the list of modules is known */
  if(state.page==='one'){const d=m.querySelector('#onePage');if(d){d.outerHTML=page();bindPage();const tt=document.getElementById('mhrttl');if(tt)tt.textContent='Mirror One'}}
  else if(ONE){const c=ONE.find(x=>x.pages.includes(state.page));if(c){
    /* the menu no longer lists the pages of a module: its own tabs show on top of the page */
    if(state.page!=='settings'){const P=state.page, ss=secs(P), ph=m.querySelector('.page-h');let t0=m.querySelector('.page-h + .tabs');
      /* a module whose page draws no strip of its own (My Assignment, Training) gets one from its menu list */
      if(!t0&&ph&&ss.length>1){t0=document.createElement('div');t0.className='tabs one-tabs';const cur=navCur(P,ss);t0.innerHTML=ss.map((x,i)=>`<button type="button" class="${x.tv===cur?'on':''}" data-i="${i}">${esc_(x.label)}</button>`).join('');t0.querySelectorAll('button').forEach(b=>b.onclick=()=>{const x=ss[+b.dataset.i];sbGo(P,x.tk,x.tv)});ph.after(t0)}
      if(t0){t0.style.display='';const on=t0.querySelector('button.on');if(on&&on.offsetLeft+on.offsetWidth>t0.clientWidth)t0.scrollLeft=on.offsetLeft-40}}
    if(!m.querySelector('.ms-crumb')&&!m.querySelector('.one-bar')){const d=document.createElement('div');d.className='one-bar';d.innerHTML=`<span><a href="#" data-one>Mirror One</a> › ${esc_(c.title)}</span><button type="button" data-sw>${svg('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z')}${L('Switch module','मॉड्यूल बदलें')}</button>`;
      d.querySelector('[data-one]').onclick=e=>{e.preventDefault();sbGo('one');scrollTo(0,0)};d.querySelector('[data-sw]').onclick=openSw;m.insertBefore(d,m.firstChild)}}}
  }catch(e){console.warn('mirror one',e)}return r}}catch(e){console.error('mirror one',e)}

const st=document.createElement('style');st.textContent=`
#nav #oneTab{margin-top:10px;padding:9px 12px;border-radius:12px;background:linear-gradient(120deg,#0f8a7f,#3568c4);color:#fff;font-weight:700;font-size:14px;gap:11px;width:100%}
#nav #oneTab span{flex:1;min-width:0}#nav #oneTab small{display:block;font-weight:500;font-size:11px;opacity:.9;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#nav #oneTab .tag{font-style:normal;background:#E9C54A;color:#2B2200;margin-left:0}#nav #oneTab em{font-style:normal;font-size:16px}
#nav #oneTab:hover{filter:brightness(1.08)}#nav #oneTab.on{box-shadow:0 0 0 2px #E9C54A}
.one-p{border-radius:16px;padding:18px 20px 22px;min-height:60vh;background:linear-gradient(135deg,color-mix(in srgb,#2f9fc0 11%,var(--card)),color-mix(in srgb,#8a63e8 10%,var(--card)) 60%,color-mix(in srgb,#e88a4a 11%,var(--card)))}
.one-h{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:12px}.one-h h1{margin:0;font-size:22px;flex:1}.one-h .inp{max-width:300px;margin:0}
.one-rc{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12.5px;color:var(--muted);margin-bottom:14px}.one-rc[hidden]{display:none}.one-rc button{font:inherit;font-weight:600;background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:18px;padding:6px 12px;cursor:pointer}.one-rc button:hover{border-color:var(--teal)}.one-rc small{font-weight:500;color:var(--muted);margin-left:6px}
.one-gs{display:flex;flex-wrap:wrap;gap:18px 56px}.one-g[hidden]{display:none}.one-g h3{margin:0 0 9px;font-size:12.5px;font-weight:700;color:var(--muted);text-align:left}.one-r{display:flex;flex-wrap:wrap;gap:12px 6px}
.one-t{position:relative;width:102px;padding:4px 2px;display:flex;flex-direction:column;align-items:center;gap:7px;background:none;border:0;cursor:pointer;color:var(--text);border-radius:12px}.one-t[hidden]{display:none}
.one-t b{font-size:12.5px;font-weight:600;line-height:1.2;text-align:center}
.one-ic{width:54px;height:54px;border-radius:16px;display:flex;align-items:center;justify-content:center;color:#fff;background:linear-gradient(160deg,var(--a),var(--z));box-shadow:0 5px 11px color-mix(in srgb,var(--z) 35%,transparent),inset 0 1px 0 rgba(255,255,255,.45);transition:transform .15s}.one-ic svg{width:24px;height:24px}
.one-t:hover .one-ic,.one-t:focus-visible .one-ic{transform:translateY(-2px) scale(1.06)}.one-t:focus-visible{outline:2px solid var(--teal);outline-offset:2px}
.one-t i{position:absolute;top:-2px;left:calc(50% + 14px);font-style:normal;font-size:11px;font-weight:800;line-height:1.2;background:#c81e1e;color:#fff;border:2px solid var(--card);border-radius:11px;padding:1px 6px}
.one-pop{position:fixed;z-index:95;min-width:200px;max-width:280px;max-height:calc(100vh - 16px);overflow:auto;background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:13px;box-shadow:0 12px 32px rgba(0,0,0,.24);padding:6px}
.one-pop button{display:flex;align-items:center;gap:8px;width:100%;text-align:left;font:inherit;font-size:13px;background:none;border:0;color:inherit;padding:8px 10px;border-radius:8px;cursor:pointer}.one-pop button:hover,.one-pop button:focus-visible{background:var(--teal-l);outline:none}.one-pop i{margin-left:auto;font-style:normal;font-size:11px;font-weight:700;background:#c81e1e;color:#fff;border-radius:9px;padding:0 6px}
.one-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12.5px;color:var(--muted);margin-bottom:10px}.one-bar a{color:var(--teal);font-weight:600;text-decoration:none}.one-bar a:hover{text-decoration:underline}
.one-bar button{display:inline-flex;align-items:center;gap:7px;font:inherit;font-weight:700;color:var(--teal);background:var(--card);border:1px solid var(--teal);border-radius:9px;padding:6px 11px;cursor:pointer;white-space:nowrap}.one-bar svg{width:14px;height:14px}
.one-sw{position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.42);display:flex;align-items:flex-start;justify-content:center;padding:7vh 14px;overflow:auto}.one-box{background:var(--card);color:var(--text);border-radius:18px;padding:18px 20px 22px;width:min(900px,100%);box-shadow:0 16px 50px rgba(0,0,0,.35)}
@media(max-width:760px){.one-p{padding:14px 12px 18px}.one-h .inp{max-width:none;width:100%}.one-gs{display:block}.one-g{margin-bottom:16px}.one-r{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 4px}.one-t{width:auto}.one-t b{font-size:11.5px;overflow-wrap:anywhere}.one-ic{width:50px;height:50px;border-radius:15px}.one-sw{padding:12px}.one-box{padding:14px 12px}}
@media(prefers-reduced-motion:reduce){.one-ic{transition:none}}`;document.head.appendChild(st);
})();
