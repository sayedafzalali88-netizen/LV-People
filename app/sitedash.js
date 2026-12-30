/* Clients & Sites › Dashboard: attendance of the guards, client and site wise, for one day */
(function(){try{
const X=window.clX;if(!X||!window.slCalc){console.warn('sitedash: clientlive/sitebill not loaded');return}
const CL=X.CL, SD={d:'',br:'',cl:'',fo:'',q:'',open:{},mo:{},init:false};
const T0=()=>TODAY_S, e_=s=>esc(String(s==null?'':s));
const r1=n=>Math.round(n*10)/10;
const kind=c=>c==='P'||c==='HD'?'pres':c==='A'?'abs':(!c||c==='-')?'none':'off';
const cache={};
function stat(c,d){const mk=d.slice(0,7), key=c.id+'|'+d+'|'+(CLDUTY.length)+'|'+(CLMAP.length);if(cache.k===key.length&&cache[key])return cache[key];
 let K;try{K=slCalc(c,mk)}catch(e){K=null}
 const out={sites:[],tot:{str:0,pres:0,abs:0,off:0,none:0,rel:0,short:0}};if(!K)return out;
 const j=K.dates.indexOf(d);
 slSitesOf(c).forEach(s=>{const sl=K.slots.filter(x=>+x.site===+s.id&&x.a<=d&&d<=x.b);if(!sl.length&&j<0)return;
  let str=0,v=0,rl=0,sh=0;sl.forEach(x=>{const y=x.day[d]||{v:0,r:0,x:0};str+=x.str;v+=y.v;rl+=y.r+y.x;sh+=Math.max(0,x.str-y.v-y.r)});
  const guards=K.rows.filter(r=>+r.site===+s.id).map(r=>({e:r.e,post:r.post,code:(j>=0&&r.cells[j]&&r.cells[j].on)?r.cells[j].code:null,man:j>=0&&r.cells[j]&&r.cells[j].man})).filter(g=>g.code!==null);
  const n={pres:0,abs:0,off:0,none:0};guards.forEach(g=>n[kind(g.code)]++);
  const o={s,str,pres:r1(v),abs:n.abs,off:n.off,none:n.none,rel:rl,short:r1(sh),guards};out.sites.push(o);
  ['str','pres','abs','off','none','rel','short'].forEach(k=>out.tot[k]=r1(out.tot[k]+o[k]))});
 return out}
/* man-days of a month up to a day: expected (posts x days) and done (guards present + relief) */
function mdays(c,d){const mk=d.slice(0,7);let K;try{K=slCalc(c,mk)}catch(e){K=null}const o={full:0,till:0,cur:0,posts:0,sites:[]};if(!K)return o;
 slSitesOf(c).forEach(s=>{const sl=K.slots.filter(x=>+x.site===+s.id);if(!sl.length)return;const q={s,full:0,till:0,cur:0,posts:0};
  sl.forEach(x=>{q.full+=x.str*x.bdays}); /* K.dates stops at today, so the whole month comes from the days the slot runs */
  K.dates.forEach(dt=>{sl.forEach(x=>{if(x.a<=dt&&dt<=x.b){if(dt<=d){q.till+=x.str;const y=x.day[dt]||{v:0,r:0};q.cur+=y.v+y.r}if(dt===d)q.posts+=x.str}})});
  ['full','till','cur'].forEach(k=>q[k]=r1(q[k]));o.sites.push(q);['full','till','cur','posts'].forEach(k=>o[k]=r1(o[k]+q[k]))});return o}
const live=()=>X.my().filter(c=>c.active!==false);
const foName=c=>{const e=DATA.emps.find(x=>+x.id===+c.fo);return e?e.name:''};
function view(){
 const today=T0();if(!SD.d||SD.d>today)SD.d=today;
 let cs=live();const brs=[...new Set(cs.map(c=>String(c.branch)))],fos=[...new Set(cs.map(c=>+c.fo).filter(Boolean))];
 const all=cs;
 cs=cs.filter(c=>(!SD.br||String(c.branch)===SD.br)&&(!SD.cl||+c.id===+SD.cl)&&(!SD.fo||+c.fo===+SD.fo)&&(!SD.q||((c.name||'')+' '+slSitesOf(c).map(s=>s.name).join(' ')).toLowerCase().includes(SD.q.toLowerCase())));
 const rows=cs.map(c=>({c,st:stat(c,SD.d)})).filter(x=>x.st.sites.length);
 const T={str:0,pres:0,abs:0,off:0,none:0,rel:0,short:0};rows.forEach(x=>Object.keys(T).forEach(k=>T[k]=r1(T[k]+x.st.tot[k])));
 const pc=(a,b)=>b?Math.round(a/b*100):0;
 const MD=rows.map(x=>({c:x.c,m:mdays(x.c,SD.d)})), M=MD.reduce((a,x)=>{['full','till','cur','posts'].forEach(k=>a[k]+=x.m[k]);return a},{full:0,till:0,cur:0,posts:0});
 const tile=(l,v,sub,col)=>`<div class="card" style="padding:10px 14px;margin:0"><small style="color:var(--muted)">${l}</small><b style="display:block;font-size:24px;line-height:1.2;${col?'color:'+col:''}">${v}</b>${sub?`<small style="color:var(--muted)">${sub}</small>`:''}</div>`;
 const bar=p=>`<span style="display:block;height:8px;background:var(--line);border-radius:4px;overflow:hidden;min-width:70px"><i style="display:block;height:100%;width:${Math.min(100,p)}%;background:${p>=90?'var(--teal,#0f766e)':p>=75?'#e0a000':'var(--bad,#b42318)'}"></i></span>`;
 const chips=o=>`<span class="pill p-ok">${L('Present','हाज़िर')} ${o.pres}</span> <span class="pill ${o.abs?'p-bad':''}">${L('Absent','गैरहाज़िर')} ${o.abs}</span> <span class="pill ${o.off?'p-warn':''}">${L('Leave/off','छुट्टी/ऑफ़')} ${o.off}</span>${o.none?` <span class="pill">${L('Not marked','दर्ज नहीं')} ${o.none}</span>`:''}${o.rel?` <span class="pill p-teal">${L('Relief/extra','रिलीफ़/एक्स्ट्रा')} ${o.rel}</span>`:''}${o.short?` <span class="pill p-warn">${L('Short','कम')} ${o.short}</span>`:''}`;
 const sel=(k,l,opts)=>`<select class="inp" data-sdf="${k}" style="max-width:190px"><option value="">${l}</option>${opts.map(([v,n])=>`<option value="${e_(v)}" ${String(SD[k])===String(v)?'selected':''}>${e_(n)}</option>`).join('')}</select>`;
 return `<div class="page-h"><div><h1>${L('Clients & Sites','क्लाइंट और साइट')}</h1><p>${L('Attendance of the guards, client and site wise','गार्ड की हाज़िरी, क्लाइंट और साइट के हिसाब से')}</p></div></div>${tabs('att')}
 <div class="tools" style="gap:8px;flex-wrap:wrap"><input class="inp" type="date" data-sdf="d" value="${SD.d}" max="${today}" style="max-width:160px">${sel('br',L('All branches','सभी ब्रांच'),brs.map(b=>[b,(()=>{try{return nm('branches',b)}catch(x){return b}})()]))}${sel('cl',L('All clients','सभी क्लाइंट'),all.map(c=>[c.id,c.name]))}${sel('fo',L('All field officers','सभी फ़ील्ड ऑफ़िसर'),fos.map(f=>[f,(DATA.emps.find(e=>+e.id===f)||{}).name||f]))}<input class="inp" id="sdq" placeholder="${L('Search client or site','क्लाइंट या साइट खोजें')}" value="${e_(SD.q)}" style="max-width:220px"></div>
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(9em,1fr));gap:10px;margin:12px 0">${tile(L('Man-days','मैन-डेज़')+' · '+SD.d.slice(5,7)+'/'+SD.d.slice(2,4),(()=>{return r1(M.cur)+' <span style="font-size:13px;color:var(--muted)">/ '+r1(M.till)+'</span>'})(),pc(M.cur,M.till)+'% '+L('of expected till today','आज तक की अपेक्षा का'),pc(M.cur,M.till)>=90?'var(--teal,#0f766e)':pc(M.cur,M.till)>=75?'#b77700':'var(--bad,#b42318)')}${tile(L('Strength','स्वीकृत'),T.str)}${tile(L('Present','हाज़िर'),T.pres,pc(T.pres,T.str)+'%','var(--teal,#0f766e)')}${tile(L('Absent','गैरहाज़िर'),T.abs,'',T.abs?'var(--bad,#b42318)':'')}${tile(L('Leave / week off','छुट्टी / ऑफ़'),T.off,'',T.off?'#b7791f':'')}${tile(L('Posts short','कम पोस्ट'),T.short,T.rel?`${L('relief/extra','रिलीफ़/एक्स्ट्रा')} ${T.rel}`:'')}</div>
 ${MD.length?`<div class="card" style="padding:12px 14px;margin-bottom:10px;overflow:auto"><h3 style="margin:0 0 8px">${L('Man-days this month, client wise','इस महीने के मैन-डेज़, क्लाइंट के हिसाब से')}</h3><table class="tbl"><thead><tr><th>${L('Client','क्लाइंट')}</th><th>${L('Branch','ब्रांच')}</th><th style="text-align:right">${L('Posts','पोस्ट')}</th><th style="text-align:right">${L('Expected (month)','अपेक्षित (महीना)')}</th><th style="text-align:right">${L('Expected till today','अपेक्षित आज तक')}</th><th style="text-align:right">${L('Current (done)','अब तक हुए')}</th><th style="min-width:150px">${L('Done vs expected','हुए / अपेक्षित')}</th><th style="text-align:right">${L('Short by','कम')}</th></tr></thead><tbody>${MD.map(({c,m})=>{const p=pc(m.cur,m.till),op=SD.mo[c.id],br=(()=>{try{return nm('branches',c.branch)}catch(x){return ''}})();
  const row=(nm_,q,sub)=>{const p2=pc(q.cur,q.till);return `<tr ${sub?'style="background:var(--bg,#f6f8f8)"':`data-sdm="${c.id}" style="cursor:pointer"`}><td>${sub?'&nbsp;&nbsp;&nbsp;↳ ':(op?'▾ ':'▸ ')}<b>${e_(nm_)}</b></td><td>${sub?'':e_(br)}</td><td style="text-align:right">${q.posts}</td><td style="text-align:right">${q.full}</td><td style="text-align:right">${q.till}</td><td style="text-align:right"><b>${q.cur}</b></td><td>${bar(p2)} <small>${p2}%</small></td><td style="text-align:right">${r1(Math.max(0,q.till-q.cur))}</td></tr>`};
  return row(c.name,m,false)+(op?m.sites.map(q=>row(q.s.name||L('Main site','मुख्य साइट'),q,true)).join(''):'')}).join('')}<tr style="font-weight:700"><td>${L('Total','कुल')}</td><td></td><td style="text-align:right">${r1(M.posts)}</td><td style="text-align:right">${r1(M.full)}</td><td style="text-align:right">${r1(M.till)}</td><td style="text-align:right">${r1(M.cur)}</td><td>${bar(pc(M.cur,M.till))} <small>${pc(M.cur,M.till)}%</small></td><td style="text-align:right">${r1(Math.max(0,M.till-M.cur))}</td></tr></tbody></table><small style="color:var(--muted)">${L('Expected = posts x days. Done = guards present + relief on the post. Follows the date, branch and client above.','अपेक्षित = पोस्ट x दिन। हुए = हाज़िर गार्ड + रिलीफ़। ऊपर की तारीख़, ब्रांच और क्लाइंट के हिसाब से।')}</small></div>`:''}
 ${rows.map(({c,st})=>{const o=st.tot,p=pc(o.pres,o.str),op=SD.open[c.id];
  return `<div class="card" style="padding:10px 14px;margin-bottom:8px"><div data-sdc="${c.id}" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;cursor:pointer"><span>${op?'▾':'▸'}</span><span style="flex:1;min-width:10em"><b>${e_(c.name)}</b><small style="display:block;color:var(--muted)">${e_((()=>{try{return nm('branches',c.branch)}catch(x){return ''}})())}${foName(c)?' · '+L('FO','FO')+' '+e_(foName(c)):''}</small></span><span style="min-width:90px"><b>${o.pres}</b> / ${o.str} <small>(${p}%)</small>${bar(p)}</span><span style="flex:2;min-width:14em">${chips(o)}</span></div>
  ${op?st.sites.map(x=>{const q=pc(x.pres,x.str);return `<div data-sds="${c.id}:${x.s.id}" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:8px 0 8px 26px;border-top:1px solid var(--line);cursor:pointer"><span style="flex:1;min-width:9em">${e_(x.s.name||L('Main site','मुख्य साइट'))}</span><span style="min-width:90px">${x.pres} / ${x.str}${bar(q)}</span><span style="flex:2;min-width:14em">${chips(x)}</span></div>`}).join(''):''}</div>`}).join('')||`<div class="card" style="text-align:center;color:var(--muted)">${L('No client with mapped guards for this day','इस दिन कोई क्लाइंट नहीं जिसमें गार्ड मैप हों')}</div>`}`}
function tabs(on){return `<div class="tabs" style="margin-bottom:12px"><button data-sdtab="att" class="${on==='att'?'on':''}">${L('Dashboard','डैशबोर्ड')}</button><button data-sdtab="dash" class="${on==='dash'?'on':''}">${L('Clients','क्लाइंट')}</button></div>`}
const _pf=X.page;
const pg=function(){if(state.sdtab){CL.v=state.sdtab;state.sdtab=null;SD.init=true}if(!SD.init){SD.init=true;if(CL.v==='dash')CL.v='att'}
 if(CL.v==='att')return view();const h=_pf.apply(this,arguments);if(CL.v==='dash'){const d=document.createElement('div');d.innerHTML=h;const ph=d.querySelector('.page-h');if(ph){ph.insertAdjacentHTML('afterend',tabs('dash'));return d.innerHTML}return tabs('dash')+h}return h};
window.sdCur=()=>{const v=state.sdtab||CL.v;return v==='att'?'att':'dash'};PAGEFN.clientlive=pg;{const _ph=placeholder;placeholder=function(P){return P==='clientlive'?pg():_ph(P)}}
/* guards of a site */
function guards(cid,sid){const c=live().find(x=>+x.id===+cid);if(!c)return;const st=stat(c,SD.d),x=st.sites.find(z=>+z.s.id===+sid);if(!x)return;
 const lbl={pres:[L('Present','हाज़िर'),'p-ok'],abs:[L('Absent','गैरहाज़िर'),'p-bad'],off:[L('Leave/off','छुट्टी/ऑफ़'),'p-warn'],none:[L('Not marked','दर्ज नहीं'),'']};
 const can=window.slCanSite?slCanSite(c,x.s):false;
 const list=x.guards.slice().sort((a,b)=>({abs:0,none:1,off:2,pres:3}[kind(a.code)])-({abs:0,none:1,off:2,pres:3}[kind(b.code)]));
 openModal(`<h3>${e_(c.name)} · ${e_(x.s.name||'')}</h3><p style="color:var(--muted);font-size:13px">${fmtY(SD.d)} · ${L('Present','हाज़िर')} ${x.pres} / ${x.str}</p>
 ${list.map(g=>{const k=kind(g.code),m=g.e.mobile;let tin='';try{const r=dayRec(g.e.id,SD.d);tin=(r&&r.in)||''}catch(x){}return `<div style="display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line);flex-wrap:wrap"><span style="flex:1;min-width:9em"><b>${e_(g.e.name)}</b><small style="display:block;color:var(--muted)">${e_(g.e.code||'')}${g.post?' · '+e_(g.post):''}</small></span><span class="pill ${lbl[k][1]}">${lbl[k][0]}${g.code&&k==='off'?' · '+e_(g.code):''}</span>${tin&&(k==='pres'||k==='none')?`<small style="color:var(--muted)">${L('In','इन')} ${e_(tin)}</small>`:''}${k==='abs'&&can&&m?`<a class="btn btn-o btn-s" href="tel:${e_(m)}">${L('Call','कॉल')}</a>`:''}</div>`}).join('')||`<small style="color:var(--muted)">${L('No guard mapped','कोई गार्ड मैप नहीं')}</small>`}
 ${x.rel?`<p style="font-size:12px;color:var(--muted)">${L('Relief / extra duties today','आज रिलीफ़ / एक्स्ट्रा ड्यूटी')}: ${x.rel}</p>`:''}
 <div class="acts"><button type="button" class="btn btn-o" data-close>${L('Close','बंद')}</button>${can?`<button type="button" class="btn btn-p" data-sdopen="${c.id}">${L('Open attendance (arrange relief)','अटेंडेंस खोलें (रिलीफ़)')}</button>`:''}</div>`,(f,close)=>close());
 const b=document.querySelector('.modal-bg');b.querySelectorAll('[data-close]').forEach(z=>z.onclick=()=>b.remove());
 b.querySelectorAll('[data-sdopen]').forEach(z=>z.onclick=()=>{b.remove();CL.v='view';CL.cid=+z.dataset.sdopen;CL.tab='att';render()})}
document.addEventListener('click',ev=>{if(state.page!=='clientlive')return;const t=ev.target.closest&&ev.target.closest('[data-sdtab],[data-sdc],[data-sds],[data-sdm]');if(!t)return;ev.stopPropagation();ev.preventDefault();
 if(t.dataset.sdtab){CL.v=t.dataset.sdtab;return render()}
 if(t.dataset.sdm){SD.mo[t.dataset.sdm]=!SD.mo[t.dataset.sdm];return render()}
 if(t.dataset.sdc){SD.open[t.dataset.sdc]=!SD.open[t.dataset.sdc];return render()}
 const p=t.dataset.sds.split(':');guards(p[0],p[1])},true);
document.addEventListener('change',ev=>{const s=ev.target.closest&&ev.target.closest('[data-sdf]');if(!s||state.page!=='clientlive')return;SD[s.dataset.sdf]=s.value;render()});
document.addEventListener('input',ev=>{if(ev.target.id!=='sdq'||state.page!=='clientlive')return;SD.q=ev.target.value;render();const n=document.getElementById('sdq');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}});
}catch(e){console.error('sitedash',e)}})();
