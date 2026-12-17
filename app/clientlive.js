/* Client Live: the clients of a security service company and the people deployed at each.
   A client has a branch, a field officer and one or more sites. A site has posts (designation, strength, rate a month),
   its own field officer and supervisor if set, and the client's site head (a contact).
   An employee is mapped to a site of a client (and a post there) permanently or for a fixed period. One person, one site a day:
   a new mapping closes the old one the day before, except a fixed period over a permanent one,
   which only pauses it; when the fixed period ends the person goes back to the old client by itself.
   The field officer gets an Inbox notice 3 days before a fixed period ends, and again when it has ended.
   Attendance, billing and payments of each client are in sitebill.js. */
var CLCLI=[], CLMAP=[];
(function(){
try{const st=document.createElement('style');st.textContent='.clg{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(0,1fr);gap:14px;align-items:start}@media(max-width:900px){.clg{grid-template-columns:minmax(0,1fr)}}';document.head.appendChild(st)}catch(e){}
const T0=()=>TODAY_S, ad=(d,n)=>addD(d,n);
const dd=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
const fd=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||'');return m?`${m[3]}/${m[2]}/${m[1].slice(2)}`:'—'};
const rs=n=>'₹'+Math.round(+n||0).toLocaleString('en-IN');
const brName=id=>{try{return nm('branches',id)}catch(e){return '-'}};
const empOf=id=>DATA.emps.find(e=>+e.id===+id);
const cliOf=id=>CLCLI.find(c=>+c.id===+id);
/* TDS rate: older clients saved true (= 2%) */
const tdsOf=c=>c.tds===true?2:(+c.tds||0);window.clTdsOf=tdsOf;
/* the short code in the invoice number: set on the client, or the first letters of its name */
const clCode=c=>(c.code||String(c.name||'').split(/\s+/).filter(Boolean).map(w=>w[0]).join('').replace(/[^A-Za-z0-9]/g,'').slice(0,4)||'CL').toUpperCase();window.clCode=clCode;
/* ---------- sites: a client has one or more sites; a site has posts (designation, strength, rate a month).
   A client saved before sites has none: it reads as one "Main site" with its old strength and rate, and HR's next visit saves that site.
   A mapping (or a duty) with no site, or with a site that is not there, belongs to the first site; with no post, to the post of the person's designation, else the first post. ---------- */
const virt=c=>({id:0,name:'Main site',address:c.address||'',gps:null,fo:0,sup:0,head:{name:c.person||'',role:'',mobile:c.mobile||''},active:true,from:'',to:'',posts:[{id:0,desig:'',str:+c.str||0,rate:+c.rate||0}]});
const sitesOf=c=>!c?[]:Array.isArray(c.sl)&&c.sl.length?c.sl:[virt(c)];
const liveSites=c=>sitesOf(c).filter(s=>s.active!==false);
const siteOf=(c,id)=>{const ss=sitesOf(c);return ss.find(s=>id!=null&&id!==''&&+s.id===+id)||ss[0]};
const postsOf=s=>s&&s.posts&&s.posts.length?s.posts:[{id:0,desig:'',str:0,rate:0}];
const postOf=(s,m,e)=>{const ps=postsOf(s);return ps.find(p=>m&&m.post!=null&&m.post!==''&&+p.id===+m.post)||(e?ps.find(p=>p.desig!==''&&p.desig!=null&&String(p.desig)===String(e.desig)):null)||ps[0]};
const postName=p=>p&&p.desig!==''&&p.desig!=null?nm('desigs',p.desig):L('Guard','गार्ड');
const siteStr=s=>postsOf(s).reduce((a,p)=>a+(+p.str||0),0);
const strOf=c=>liveSites(c).reduce((a,s)=>a+siteStr(s),0);
const estOf=c=>liveSites(c).reduce((a,s)=>a+postsOf(s).reduce((b,p)=>b+(+p.str||0)*(+p.rate||0),0),0);
const siteFo=(c,s)=>+(s&&s.fo)||+c.fo||0;
/* save the "Main site" of an old client, and keep the client's own strength, rate and site count in step with its sites */
function materialize(c){if(Array.isArray(c.sl)&&c.sl.length)return c.sl;const v=virt(c);
  c.sl=[{...v,id:++seq,from:'',posts:[{id:++seq,desig:'',str:+c.str||0,rate:+c.rate||0}]}];return c.sl}
function syncCli(c){const ss=liveSites(c), ps=ss.flatMap(postsOf), st=strOf(c);c.str=st;c.sites=Math.max(1,ss.length);
  c.rate=ps.length===1?+ps[0].rate||0:st?Math.round(estOf(c)/st):0}
Object.assign(window,{clSites:sitesOf,clLiveSites:liveSites,clSiteOf:siteOf,clPostOf:postOf,clPostName:postName,clPosts:postsOf,clSiteFo:siteFo,clStrOf:strOf});
/* ---------- the mapping rules ---------- */
const mEnd=m=>[m.to,m.end].filter(Boolean).sort()[0]||'';
const paused=(m,d)=>CLMAP.some(x=>+x.back===+m.id&&x.from<=d&&(!mEnd(x)||d<=mEnd(x)));
const mOn=(m,d)=>m.from<=d&&(!mEnd(m)||d<=mEnd(m))&&!paused(m,d);
const mapsOn=(cid,d)=>CLMAP.filter(m=>+m.cl===+cid&&mOn(m,d||T0()));
const curMap=(eid,d)=>CLMAP.find(m=>+m.emp===+eid&&mOn(m,d||T0()));
/* still running or starting later: the list on the client page */
const openMaps=cid=>CLMAP.filter(m=>+m.cl===+cid&&(!mEnd(m)||mEnd(m)>=T0())).sort((a,b)=>a.from<b.from?-1:1);
window.clMapsOn=mapsOn;window.clCurMap=curMap;window.clMapEnd=mEnd;
/* ---------- who sees what ---------- */
const meId=()=>{try{return +me()}catch(e){return 0}};
const isHR=()=>{try{return canBase()}catch(e){return state.role==='admin'||state.role==='hr'}};
const myBranch=()=>{const e=empOf(meId());return e?e.branch:null};
/* the field officer of a site (when it has its own) sees the client and works on that site only */
const siteFoMe=c=>(Array.isArray(c.sl)?c.sl:[]).some(s=>+s.fo&&+s.fo===meId());
const seeCli=c=>isHR()||+c.fo===meId()||siteFoMe(c)||(state.role==='manager'&&c.active!==false&&String(c.branch)===String(myBranch()));
const myClients=()=>CLCLI.filter(seeCli);
const canAll=c=>isHR()||+c.fo===meId()||(state.role==='manager'&&String(c.branch)===String(myBranch()));
const canMap=c=>canAll(c)||siteFoMe(c);
const canSite=(c,s)=>!!c&&(canAll(c)||(!!s&&!!+s.fo&&+s.fo===meId()));
window.clSeeCli=seeCli;window.clCanMap=canMap;window.clIsHR=isHR;window.clCanSite=canSite;
window.clCanWrite=(n,d)=>{const c=n==='CLMAP'?cliOf(d&&d.cl):null;return !!c&&canSite(c,siteOf(c,d.site))};
/* ---------- notices to the field officer, and the end of a fixed period ---------- */
function sweep(){const t=T0();if(sweep.day===t&&sweep.n===CLMAP.length)return;sweep.day=t;sweep.n=CLMAP.length;
  CLMAP.forEach(m=>{if(m.type!=='F'||!m.to||m.end)return;const c=cliOf(m.cl), e=empOf(m.emp), fo=c&&siteFo(c,siteOf(c,m.site));if(!c||!e||!fo)return;const left=dd(t,m.to);
    if(left>=0&&left<=3)notify([fo],`${L('Fixed mapping ends','तय अवधि की मैपिंग ख़त्म होगी')} ${fd(m.to)}: ${e.name} · ${c.name}. ${L('Extend or end it.','बढ़ाएँ या ख़त्म करें।')}`,{page:'clientlive'},'CLE3|'+m.id);
    if(left<0){const b=m.back&&CLMAP.find(x=>+x.id===+m.back), bc=b&&!b.end&&cliOf(b.cl);
      notify([fo],`${L('Fixed mapping ended','तय अवधि की मैपिंग ख़त्म हुई')} ${fd(m.to)}: ${e.name} · ${c.name}${bc?'. '+L('Back to','वापस')+' '+bc.name:''}`,{page:'clientlive'},'CLEND|'+m.id)}})}
/* ---------- state ---------- */
const CL={v:'dash',cid:null,q:'',br:'',eq:'',pick:null,pt:'P',un:null,ext:null,tab:'sites',fs:null,ms:null,mp:null}
try{window.viewReset(CL)}catch(e){};window.clState=CL;
/* ---------- dashboard ---------- */
/* people mapped on a day, site by site and post by post */
function fill(c,d){const out={};sitesOf(c).forEach(s=>{out[s.id]={s,n:0,posts:{}};postsOf(s).forEach(p=>out[s.id].posts[p.id]={p,n:0})});
  mapsOn(c.id,d||T0()).forEach(m=>{const s=siteOf(c,m.site), p=postOf(s,m,empOf(m.emp)), o=out[s.id];if(!o)return;o.n++;if(o.posts[p.id])o.posts[p.id].n++});return out}
/* short and extra are counted post by post on each site, so an extra guard at one site does not hide a short one at another; people on a closed site are extra */
function gapOf(c,sid){let sh=0,ex=0;Object.values(fill(c)).forEach(x=>{if(sid!=null&&+x.s.id!==+sid)return;if(x.s.active===false){ex+=x.n;return}Object.values(x.posts).forEach(q=>{const v=q.n-(+q.p.str||0);if(v<0)sh-=v;else ex+=v})});return{sh,ex}}
function gapPill(g){return (g.sh?`<span class="pill p-bad">${g.sh} ${L('short','कम')}</span>`:'')+(g.ex?` <span class="pill p-warn">${g.ex} ${L('extra','ज़्यादा')}</span>`:'')||`<span class="pill p-ok">${L('Full','पूरा')}</span>`}
function haal(c){return gapPill(gapOf(c))}
function dashHTML(){const cs=myClients().filter(c=>c.active!==false), td=T0();
  const tot=cs.reduce((a,c)=>a+strOf(c),0), mp=cs.reduce((a,c)=>a+mapsOn(c.id).length,0), nSites=cs.reduce((a,c)=>a+liveSites(c).length,0), gp={};cs.forEach(c=>gp[c.id]=gapOf(c));
  const short=cs.filter(c=>gp[c.id].sh).length, over=cs.filter(c=>gp[c.id].ex).length;
  const ending=CLMAP.filter(m=>m.type==='F'&&m.to&&!m.end&&mOn(m,td)&&dd(td,m.to)<=7&&cs.some(c=>+c.id===+m.cl));
  const brs=[...new Set(cs.map(c=>String(c.branch)))], mx=Math.max(1,...brs.map(b=>cs.filter(c=>String(c.branch)===b).length));
  const list=myClients().filter(c=>(!CL.br||String(c.branch)===CL.br)&&(!CL.q||(c.name||'').toLowerCase().includes(CL.q.toLowerCase())));
  const k=(lab,v,col)=>`<div class="card" style="padding:10px 14px;margin:0"><small style="color:var(--muted)">${lab}</small><b style="display:block;font-size:24px;line-height:1.2;${col?'color:'+col:''}">${v}</b></div>`;
  return `<div class="page-h"><div><h1>${L('Active Clients','एक्टिव क्लाइंट')}</h1><p>${L('Clients, their strength and the people deployed. Click a client to map or unmap people.','क्लाइंट, उनकी स्वीकृत संख्या और लगे हुए लोग। लोगों को मैप या अनमैप करने के लिए क्लाइंट पर क्लिक करें।')}</p></div>${isHR()?`<button class="btn btn-p" data-clnew>+ ${L('New client','नया क्लाइंट')}</button>`:''}</div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(9em,1fr));gap:10px;margin-bottom:14px">${k(L('Clients','क्लाइंट'),cs.length)}${k(L('Sites','साइट'),nSites)}${k(L('Strength','स्वीकृत गार्ड'),tot)}${k(L('Mapped today','आज मैप्ड'),mp)}${k(L('Clients short','कम वाले क्लाइंट'),short,short?'var(--bad)':'')}${k(L('Clients with extra','ज़्यादा वाले क्लाइंट'),over,over?'#9a6a00':'')}${k(L('Fixed mapping ends in 7 days','7 दिन में ख़त्म मैपिंग'),ending.length,ending.length?'#9a6a00':'')}</div>
  <div class="clg">
   <div class="card tw" style="min-width:0"><div class="tools"><input class="inp grow" id="clQ" placeholder="${L('Search client','क्लाइंट खोजें')}" value="${esc(CL.q)}"><select class="inp" id="clBr" style="max-width:180px"><option value="">${L('All branches','सभी ब्रांच')}</option>${brs.map(b=>`<option value="${esc(b)}" ${CL.br===b?'selected':''}>${esc(brName(b))}</option>`).join('')}</select></div>
    <table class="tbl"><thead><tr><th>${L('Client','क्लाइंट')}</th><th>${L('Branch','ब्रांच')}</th><th>${L('Field officer','फ़ील्ड ऑफ़िसर')}</th><th style="text-align:right">${L('Sites','साइट')}</th><th style="text-align:right">${L('Strength','संख्या')}</th><th style="text-align:right">${L('Mapped','मैप्ड')}</th><th>${t_('status')}</th></tr></thead><tbody>
    ${list.map(c=>`<tr data-clopen="${c.id}" style="cursor:pointer;${c.active===false?'opacity:.55':''}"><td><b>${esc(c.name)}</b>${c.active===false?` <span class="pill p-bad">${L('Closed','बंद')}</span>`:''}</td><td>${esc(brName(c.branch))}</td><td>${esc((empOf(c.fo)||{}).name||'—')}</td><td style="text-align:right">${liveSites(c).length}</td><td style="text-align:right">${strOf(c)}</td><td style="text-align:right">${mapsOn(c.id).length}</td><td>${c.active===false?'—':gapPill(gp[c.id]||gapOf(c))}</td></tr>`).join('')||`<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:22px">${CLCLI.length?L('No client found','कोई क्लाइंट नहीं मिला'):L('No client yet. Add one, or send one from New Clients.','अभी कोई क्लाइंट नहीं। नया बनाएँ, या नए क्लाइंट से भेजें।')}</td></tr>`}</tbody></table></div>
   <div style="min-width:0"><div class="card"><h3 style="margin:0 0 8px">${L('Clients by branch','ब्रांच-वार क्लाइंट')}</h3>${brs.map(b=>{const n=cs.filter(c=>String(c.branch)===b).length, g=cs.filter(c=>String(c.branch)===b).reduce((a,c)=>a+strOf(c),0);return `<div data-clbr="${esc(b)}" style="display:grid;grid-template-columns:7em 1fr 2.5em;gap:8px;align-items:center;padding:4px 0;cursor:pointer;font-size:13px"><span>${esc(brName(b))}</span><span style="height:12px;background:var(--line);border-radius:4px;overflow:hidden"><i style="display:block;height:100%;width:${n/mx*100}%;background:var(--teal)"></i></span><b style="text-align:right">${n}</b></div><small style="color:var(--muted);display:block;margin:-3px 0 4px 7.6em">${g} ${L('guards','गार्ड')}</small>`}).join('')||`<small style="color:var(--muted)">—</small>`}</div>
   <div class="card"><h3 style="margin:0 0 8px">${L('Ending soon','जल्द ख़त्म')}</h3>${ending.map(m=>{const e=empOf(m.emp)||{}, c=cliOf(m.cl)||{};return `<div data-clopen="${c.id}" style="display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-top:1px solid var(--line);cursor:pointer;font-size:13px"><span><b>${esc(e.name||'')}</b><br><small style="color:var(--muted)">${esc(c.name||'')} · ${fd(m.to)}</small></span><span class="pill p-warn">${dd(td,m.to)} ${L('days','दिन')}</span></div>`}).join('')||`<small style="color:var(--muted)">${L('Nothing ends in the next 7 days','अगले 7 दिन में कुछ ख़त्म नहीं')}</small>`}</div></div></div>${window.clDashBill?clDashBill(cs):''}`}
/* ---------- one client ---------- */
function viewHTML(){const c=cliOf(CL.cid);if(!c||!seeCli(c)){CL.v='dash';return dashHTML()}
  const n=mapsOn(c.id).length, E=canMap(c), t=T0(), ss=sitesOf(c), live=liveSites(c), multi=ss.length>1, mine=live.filter(s=>canSite(c,s)), allPosts=live.flatMap(postsOf);
  const tabs=[['sites',L('Sites','साइट')+` (${live.length})`],['map',L('Mapped employees','मैप्ड कर्मचारी')],['att',L('Attendance','अटेंडेंस')],['bill',L('Billing','बिलिंग')],['pay',L('Payments','पेमेंट')],['set',L('Client settings','क्लाइंट सेटिंग')]];
  if(window.cpoUsersHTML&&(isHR()||+c.fo===meId()))tabs.splice(tabs.length-1,0,['users',L('Client logins','क्लाइंट लॉगिन')]);
  if(!tabs.some(x=>x[0]===CL.tab))CL.tab='sites';
  let body='';
  if(CL.tab==='sites')body=sitesHTML(c);
  else if(CL.tab==='map'){const fs=multi&&CL.fs!=null&&CL.fs!==''&&ss.some(s=>+s.id===+CL.fs)?+CL.fs:null, om=openMaps(c.id).filter(m=>fs==null||+siteOf(c,m.site).id===fs);
   const ms=mine.find(s=>+s.id===+CL.ms)||mine[0], showSP=multi||ss.some(s=>postsOf(s).length>1), here=x=>!!ms&&mapsOn(c.id).some(m=>+m.emp===+x.id&&+siteOf(c,m.site).id===+ms.id);
   const q=CL.eq.trim().toLowerCase(), hits=q?DATA.emps.filter(x=>x.active!==false&&(x.name+' '+x.code).toLowerCase().includes(q)&&!here(x)).slice(0,8):DATA.emps.filter(x=>x.active!==false&&!here(x)&&!curMap(x.id)).slice(0,12);
   const pk=CL.pick&&empOf(CL.pick), pc=pk&&curMap(pk.id), pp=ms&&pk?(postsOf(ms).find(p=>CL.mp!=null&&CL.mp!==''&&+p.id===+CL.mp)||postOf(ms,null,pk)):null;
   const where=m=>{const cc=cliOf(m.cl);if(!cc)return '';const s=siteOf(cc,m.site);return cc.name+(sitesOf(cc).length>1?' · '+s.name:'')};
   body=`<div class="clg"><div class="card tw" style="min-width:0"><h3 style="margin:0 0 4px">${L('Mapped employees','मैप्ड कर्मचारी')} (${om.filter(m=>mOn(m,t)).length})</h3><small style="color:var(--muted)">${L('Unmap asks the last day; attendance up to that day counts for this client.','अनमैप पर आख़िरी दिन पूछा जाएगा; उस दिन तक की अटेंडेंस इसी क्लाइंट में गिनेगी।')}</small>
    ${multi?`<div class="tools" style="margin:8px 0 0;flex-wrap:wrap"><button class="btn btn-s ${fs==null?'btn-p':'btn-o'}" data-clfs="">${L('All sites','सभी साइट')}</button>${ss.map(s=>`<button class="btn btn-s ${fs===+s.id?'btn-p':'btn-o'}" data-clfs="${s.id}"${s.active===false?' style="opacity:.6"':''}>${esc(s.name)} · ${(fill(c)[s.id]||{n:0}).n}</button>`).join('')}</div>`:''}
    <table class="tbl" style="margin-top:8px"><thead><tr><th>${L('Employee','कर्मचारी')}</th>${showSP?`<th>${multi?L('Site · post','साइट · पद'):L('Post','पद')}</th>`:`<th>${L('Designation','पद')}</th>`}<th>${L('Mapping','मैपिंग')}</th><th>${L('From','कब से')}</th><th>${L('Till','कब तक')}</th><th></th></tr></thead><tbody>
    ${om.map(m=>{const e=empOf(m.emp)||{}, end=mEnd(m), l=end?dd(t,end):null, now=mOn(m,t), ps=paused(m,t), s=siteOf(c,m.site), p=postOf(s,m,e), Em=canSite(c,s);return `<tr${now?'':' style="opacity:.6"'}><td><b>${esc(e.name||'?')}</b> <small style="color:var(--muted)">${esc(e.code||'')}</small></td><td>${showSP?`${multi?`<b>${esc(s.name)}</b> · `:''}${esc(postName(p))}`:esc(nm('desigs',e.desig))}</td><td>${m.type==='P'?`<span class="pill p-teal">${L('Permanent','स्थायी')}</span>`:`<span class="pill p-warn">${L('Fixed period','तय अवधि')}</span>`}${ps?` <span class="pill">${L('On other duty','दूसरी ड्यूटी पर')}</span>`:''}${m.from>t?` <span class="pill">${L('Starts','शुरू')} ${fd(m.from)}</span>`:''}</td><td>${fd(m.from)}</td><td>${m.end?`${fd(m.end)} <span class="pill p-bad">${L('Last day','आख़िरी दिन')}</span>`:m.to?`${fd(m.to)}${l<=7?` <span class="pill p-warn">${l} ${L('days','दिन')}</span>`:''}`:'—'}</td>
     <td style="text-align:right;white-space:nowrap">${Em&&!m.end?`${m.type==='F'?`<button class="btn btn-o btn-s" data-clext="${m.id}">${L('Extend','बढ़ाएँ')}</button> `:''}<button class="btn btn-o btn-s btn-d" data-clun="${m.id}">${L('Unmap','अनमैप')}</button>`:''}</td></tr>
     ${CL.un===m.id?`<tr><td colspan="6"><div class="tools" style="background:var(--bg);border-radius:8px;padding:10px;align-items:flex-end"><label style="margin:0">${L('Last day at this client','इस क्लाइंट पर आख़िरी दिन')}<input class="inp" type="date" id="clUd" value="${t<m.from?m.from:t}"></label><label style="margin:0">${L('Reason','कारण')}<select class="inp" id="clUr"><option>${L('Sent to another client','दूसरे क्लाइंट पर भेजा')}</option><option>${L('Left the job','नौकरी छोड़ी')}</option><option>${L('Client asked to remove','क्लाइंट ने हटाया')}</option><option>${L('Other','दूसरा')}</option></select></label><button class="btn btn-p btn-s" data-clunok="${m.id}">${L('Confirm unmap','अनमैप पक्का करें')}</button><button class="btn btn-o btn-s" data-clx>${t_('cancel')}</button></div></td></tr>`:''}
     ${CL.ext===m.id?`<tr><td colspan="6"><div class="tools" style="background:var(--bg);border-radius:8px;padding:10px;align-items:flex-end"><label style="margin:0">${L('New last date','नई आख़िरी तारीख़')}<input class="inp" type="date" id="clXd" value="${ad(m.to||t,30)}"></label><button class="btn btn-p btn-s" data-clextok="${m.id}">${L('Extend','बढ़ाएँ')}</button><button class="btn btn-o btn-s" data-clperm="${m.id}">${L('Make permanent','स्थायी करें')}</button><button class="btn btn-o btn-s" data-clx>${t_('cancel')}</button></div></td></tr>`:''}`}).join('')||`<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:18px">${L('Nobody mapped yet','अभी कोई मैप नहीं')}</td></tr>`}</tbody></table></div>
    ${E&&ms?`<div class="card" style="min-width:0"><h3 style="margin:0 0 6px">${L('Map an employee','कर्मचारी मैप करें')}</h3>
     ${mine.length>1||postsOf(ms).length>1?`<div class="fgrid" style="margin-bottom:8px">${mine.length>1?`<div><label>${L('Site','साइट')}</label><select class="inp" id="clMs">${mine.map(s=>`<option value="${s.id}" ${+s.id===+ms.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></div>`:''}${postsOf(ms).length>1?`<div><label>${L('Post','पद')}</label><select class="inp" id="clMp">${postsOf(ms).map(p=>`<option value="${p.id}" ${pp&&+p.id===+pp.id?'selected':''}>${esc(postName(p))} (${+p.str||0})</option>`).join('')}</select></div>`:''}</div>`:multi?`<small style="color:var(--muted);display:block;margin-bottom:6px">${L('Site','साइट')}: <b>${esc(ms.name)}</b></small>`:''}
     <input class="inp" id="clEq" placeholder="${L('Name or employee code','नाम या कर्मचारी कोड')}" value="${esc(CL.eq)}" style="width:100%">${q?'':`<small style="color:var(--muted);display:block;margin-top:8px">${L('Free employees (not at any client). Search to find anyone else.','फ़्री कर्मचारी (किसी क्लाइंट पर नहीं)। किसी और के लिए खोजें।')}</small>`}
     ${hits.map(x=>{const cm=curMap(x.id);return `<div data-clpick="${x.id}" style="display:flex;justify-content:space-between;gap:8px;align-items:center;padding:8px 10px;border:1px solid ${CL.pick===x.id?'var(--teal)':'var(--line)'};border-radius:8px;margin-top:6px;cursor:pointer;font-size:13px"><span><b>${esc(x.name)}</b> <small style="color:var(--muted)">${esc(x.code)} · ${esc(nm('desigs',x.desig))}</small></span>${cm?`<span class="pill">${L('Now','अभी')}: ${esc(where(cm))}</span>`:`<span class="pill p-ok">${L('Free','फ़्री')}</span>`}</div>${pk&&+pk.id===+x.id?`<div id="clPkBox" style="margin:6px 0 4px;border:1px solid var(--teal);border-radius:8px;padding:12px;border-top:1px solid var(--line);padding-top:12px"><b>${esc(pk.name)} → ${esc(c.name)}${multi?' · '+esc(ms.name):''}${pp&&postsOf(ms).length>1?' · '+esc(postName(pp)):''}</b><div class="tools" style="margin:8px 0"><button class="btn ${CL.pt==='P'?'btn-p':'btn-o'} btn-s" data-clpt="P">${L('Permanent','स्थायी')}</button><button class="btn ${CL.pt==='F'?'btn-p':'btn-o'} btn-s" data-clpt="F">${L('Fixed period','तय अवधि')}</button></div>
      <div class="fgrid"><div><label>${L('From','कब से')}</label><input class="inp" type="date" id="clPf" value="${t}"></div>${CL.pt==='F'?`<div><label>${L('Till','कब तक')}</label><input class="inp" type="date" id="clPt" value="${ad(t,14)}"></div>`:''}</div>
      ${CL.pt==='F'?`<small style="color:var(--muted);display:block;margin:6px 0">${L('3 days before the end the field officer gets an Inbox notice. If nobody acts, it ends on that date by itself.','ख़त्म होने से 3 दिन पहले फ़ील्ड ऑफ़िसर को इनबॉक्स में सूचना। कोई कुछ न करे तो उस तारीख़ पर अपने आप ख़त्म।')}</small>`:''}
      ${pc?`<p class="pill p-warn" style="display:block;white-space:normal;margin:8px 0">${L('Now at','अभी')} <b>${esc(where(pc))}</b> (${pc.type==='P'?L('permanent','स्थायी'):L('fixed period','तय अवधि')}). ${CL.pt==='F'&&pc.type==='P'?L('That mapping pauses and the person goes back there when this period ends.','वह मैपिंग रुकेगी और यह अवधि ख़त्म होने पर कर्मचारी वहीं लौटेगा।'):L('That mapping closes the day before "From". One person, one site a day.','वह मैपिंग "कब से" के एक दिन पहले बंद होगी। एक दिन, एक साइट।')}</p>`:''}
      <button class="btn btn-p" data-clmapok>${L('Map','मैप करें')}</button></div>`:''}`}).join('')}${q&&!hits.length?`<small style="color:var(--muted);display:block;margin-top:8px">${L('No employee found','कोई कर्मचारी नहीं मिला')}</small>`:''}
</div>`:''}</div>`}
  else if(CL.tab==='set')body=setHTML(c);
  else if(CL.tab==='users'&&window.cpoUsersHTML)body=cpoUsersHTML(c);
  else if(window.clTabBody)body=clTabBody(CL.tab,c);
  else body=`<div class="card" style="text-align:center;color:var(--muted);padding:28px">${L('This comes in the next part: attendance of the mapped people from Time Office, the monthly bill, payments and reports.','यह अगले हिस्से में आएगा: मैप्ड लोगों की टाइम ऑफ़िस से अटेंडेंस, महीने का बिल, पेमेंट और रिपोर्ट।')}</div>`;
  const stats=[[L('Sites','साइट'),live.length],[L('Strength','स्वीकृत संख्या'),strOf(c)],[L('Mapped today','आज मैप्ड'),n]].concat(allPosts.length===1?[[L('Rate / guard / month','रेट / गार्ड / माह'),rs(allPosts[0].rate)]]:[]).concat([['GST',c.gst?'18%':L('Without GST','बिना GST')],[L('Month estimate','महीने का अनुमान'),rs(estOf(c)*(c.gst?1.18:1))]]);
  return `<button class="btn btn-o btn-s" data-clback style="margin-bottom:10px">← ${L('Client list','क्लाइंट लिस्ट')}</button>
  <div class="card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><h1 style="margin:0;font-size:22px">${esc(c.name)}</h1><small style="color:var(--muted)">${esc(brName(c.branch))} · ${L('Field officer','फ़ील्ड ऑफ़िसर')}: ${esc((empOf(c.fo)||{}).name||'—')} · ${live.length} ${live.length===1?L('site','साइट'):L('sites','साइट')} · ${c.bmode==='site'?L('a bill for each site','हर साइट का अलग बिल'):L('one bill','एक बिल')}</small></div><div>${c.active===false?`<span class="pill p-bad">${L('Closed','बंद')}</span>`:haal(c)}</div></div>
   <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(8.5em,1fr));gap:8px;margin-top:10px">${stats.map(([a,b])=>`<div style="background:var(--bg);border-radius:8px;padding:6px 10px;font-size:12px;color:var(--muted)">${a}<b style="display:block;color:var(--text,inherit);font-size:15px">${b}</b></div>`).join('')}</div></div>
  <div class="tabs" style="margin-bottom:14px">${tabs.map(([k,l])=>`<button data-cltab="${k}" class="${CL.tab===k?'on':''}">${l}</button>`).join('')}</div>${body}`}
/* ---------- the Sites tab ---------- */
function sitesHTML(c){const H=isHR(), ss=sitesOf(c), f=fill(c), pr=(()=>{try{return window.clPresentToday?clPresentToday(c):null}catch(e){return null}})();
  const ord=ss.map((s,i)=>[s,i]).sort((a,b)=>((a[0].active===false)-(b[0].active===false))||a[1]-b[1]).map(x=>x[0]);
  return `<div class="card tw" style="min-width:0"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-start"><small style="color:var(--muted);max-width:62ch">${L('Guards are mapped to a site, not to the whole client. Strength and rate are set post by post on each site.','गार्ड पूरे क्लाइंट पर नहीं, साइट पर मैप होते हैं। संख्या और रेट हर साइट पर पद के अनुसार तय होते हैं।')}</small>${H&&c.active!==false?`<button class="btn btn-p btn-s" data-clsite="new">+ ${L('Add site','साइट जोड़ें')}</button>`:''}</div>
   <table class="tbl" style="margin-top:8px"><thead><tr><th>${L('Site','साइट')}</th><th>${L('Strength by post','पद के अनुसार संख्या')}</th><th>${L('Rate a month','महीने का रेट')}</th><th>${L('Mapped today','आज मैप्ड')}</th><th>${L('Present today','आज हाज़िर')}</th><th>${L('FO / Supervisor','FO / सुपरवाइज़र')}</th><th>${L('Site head','साइट हेड')}</th><th></th></tr></thead><tbody>
   ${ord.map(s=>{const o=f[s.id]||{n:0}, ps=postsOf(s), fo=empOf(siteFo(c,s)), sp=s.sup?empOf(s.sup):null, h=s.head||{}, off=s.active===false;
     return `<tr${off?' style="opacity:.55"':''}><td><b>${esc(s.name)}</b>${off?` <span class="pill p-bad">${L('Closed','बंद')}${s.to?' '+fd(s.to):''}</span>`:''}${s.from&&s.from>T0()?` <span class="pill">${L('Starts','शुरू')} ${fd(s.from)}</span>`:''}<br><small style="color:var(--muted)">${esc(s.address||'')}${s.gps?`${s.address?' · ':''}<a href="https://maps.google.com/?q=${+s.gps.lat},${+s.gps.lng}" target="_blank" rel="noopener">${L('GPS set','GPS सेट')}</a>`:''}</small></td>
      <td>${ps.map(p=>`${esc(postName(p))} ${+p.str||0}`).join(' · ')}</td><td style="white-space:nowrap">${ps.map(p=>rs(p.rate)).join(' · ')}</td>
      <td style="white-space:nowrap">${o.n} / ${off?0:siteStr(s)} ${off?(o.n?`<span class="pill p-warn">${o.n} ${L('extra','ज़्यादा')}</span>`:''):gapPill(gapOf(c,s.id))}</td><td>${pr&&pr[s.id]!=null&&o.n?pr[s.id]+' / '+o.n:'—'}</td>
      <td>${esc(fo?fo.name:'—')}${+s.fo?'':`<br><small style="color:var(--muted)">${L("client's FO","क्लाइंट का FO")}</small>`}${sp?`<br><small style="color:var(--muted)">${L('Sup.','सुप.')} ${esc(sp.name)}</small>`:''}</td>
      <td>${h.name?`${esc(h.name)}<br><small style="color:var(--muted)">${esc([h.role,h.mobile].filter(Boolean).join(' · '))}</small>`:'—'}</td>
      <td style="text-align:right;white-space:nowrap">${canSite(c,s)&&!off?`<button class="btn btn-o btn-s" data-clsmap="${s.id}">${L('Map employee','कर्मचारी मैप करें')}</button> `:''}${H?`<button class="btn btn-o btn-s" data-clsite="${s.id}">${L('Edit','बदलें')}</button>`:''}</td></tr>`}).join('')}</tbody></table>
   <small style="color:var(--muted);display:block;margin-top:8px">${L('Bill','बिल')}: <b>${c.bmode==='site'?L('a separate bill for each site','हर साइट का अलग बिल'):L('one bill for all sites, with site-wise lines','सभी साइट का एक बिल, अंदर साइट-वार लाइन')}</b>${H?` <button class="btn btn-o btn-s" data-cltab="set" style="margin-left:6px">${L('Change in Client settings','क्लाइंट सेटिंग में बदलें')}</button>`:''}</small></div>`}
/* add or change a site (Admin and HR) */
function siteModal(c,sid){const s0=sid==='new'?null:sitesOf(c).find(s=>+s.id===+sid);if(sid!=='new'&&!s0)return;
  const s=s0?JSON.parse(JSON.stringify(s0)):{id:0,name:'',address:'',gps:null,fo:0,sup:0,head:{},active:true,from:T0(),to:'',posts:[{id:'',desig:'',str:1,rate:0}]};const h=s.head||{};
  const pick=(n,v,lab0)=>`<select class="inp" name="${n}"><option value="">${lab0}</option>${DATA.emps.filter(e=>e.active!==false||+e.id===+v).map(e=>`<option value="${e.id}" ${+e.id===+v?'selected':''}>${esc(e.name)} (${esc(e.code||'')})</option>`).join('')}</select>`;
  const dOpt=v=>`<option value="" ${v===''||v==null?'selected':''}>${L('Guard (any designation)','गार्ड (कोई भी पद)')}</option>`+DATA.desigs.filter(d=>d.active!==false||String(d.id)===String(v)).map(d=>`<option value="${d.id}" ${String(d.id)===String(v)?'selected':''}>${esc(d.name)}</option>`).join('');
  const row=p=>`<tr data-clprow><td><input type="hidden" name="pid" value="${p.id===''||p.id==null?'':p.id}"><select class="inp" name="pdesig">${dOpt(p.desig)}</select></td><td><input class="inp" type="number" min="0" step="1" name="pstr" value="${+p.str||0}" style="width:6em"></td><td><input class="inp" type="number" min="0" name="prate" value="${+p.rate||0}" style="width:8.5em"></td><td><button type="button" class="btn btn-o btn-s btn-d" data-clprm title="${L('Remove','हटाएँ')}">×</button></td></tr>`;
  const fo0=empOf(c.fo);
  const bg=openModal(`<h3 style="margin-top:0">${s0?L('Change site','साइट बदलें')+' · '+esc(s0.name):L('Add site','साइट जोड़ें')} · ${esc(c.name)}</h3>
   <div class="fgrid"><div><label>${L('Site name','साइट का नाम')} *</label><input class="inp" name="name" maxlength="80" value="${esc(s.name)}"></div>
    <div><label>${L('Starts on (billing from)','कब से (बिलिंग)')}</label><input class="inp" type="date" name="from" value="${esc(s.from||'')}"></div>
    <div style="grid-column:1/-1"><label>${L('Address','पता')}</label><input class="inp" name="address" maxlength="250" value="${esc(s.address||'')}"></div>
    <div><label>${L('GPS latitude','GPS अक्षांश')}</label><input class="inp" name="lat" inputmode="decimal" value="${s.gps?+s.gps.lat:''}"></div>
    <div><label>${L('GPS longitude','GPS देशांतर')}</label><input class="inp" name="lng" inputmode="decimal" value="${s.gps?+s.gps.lng:''}"></div>
    <div style="align-self:end"><button type="button" class="btn btn-o btn-s" data-clgps>${L('Use my location','मेरी लोकेशन लें')}</button></div>
    <div><label>${L('Field officer','फ़ील्ड ऑफ़िसर')}</label>${pick('fo',s.fo,L("Same as the client's",'क्लाइंट वाला')+(fo0?' ('+esc(fo0.name)+')':''))}</div>
    <div><label>${L('Supervisor','सुपरवाइज़र')}</label>${pick('sup',s.sup,'—')}</div></div>
   <h4 style="margin:14px 0 4px">${L('Posts on this site','इस साइट के पद')}</h4><small style="color:var(--muted)">${L('A guard counts on the post of his designation; "Guard (any designation)" takes everyone else.','गार्ड अपने पद वाली पोस्ट पर गिना जाता है; "गार्ड (कोई भी पद)" में बाक़ी सब।')}</small>
   <table class="tbl" style="margin-top:6px"><thead><tr><th>${L('Post','पद')}</th><th>${L('Strength','संख्या')}</th><th>${L('Rate / month (₹)','रेट / माह (₹)')}</th><th></th></tr></thead><tbody id="clPosts">${postsOf(s).map(row).join('')}</tbody></table>
   <button type="button" class="btn btn-o btn-s" data-clpadd style="margin-top:6px">+ ${L('Add post','पद जोड़ें')}</button>
   <h4 style="margin:14px 0 4px">${L('Site head (the client\'s person)','साइट हेड (क्लाइंट का व्यक्ति)')}</h4>
   <div class="fgrid"><div><label>${L('Name','नाम')}</label><input class="inp" name="hname" maxlength="80" value="${esc(h.name||'')}"></div><div><label>${L('Role','पद')}</label><input class="inp" name="hrole" maxlength="60" value="${esc(h.role||'')}"></div>
    <div><label>${L('Mobile','मोबाइल')}</label><input class="inp" name="hmob" inputmode="tel" maxlength="15" value="${esc(h.mobile||'')}"></div><div><label>${L('Email','ईमेल')}</label><input class="inp" type="email" name="hmail" maxlength="120" value="${esc(h.email||'')}"></div></div>
   ${s0?`<div class="fgrid" style="margin-top:10px"><div><label>${L('Status','स्थिति')}</label><select class="inp" name="active"><option value="1" ${s.active!==false?'selected':''}>${L('Running','चालू')}</option><option value="0" ${s.active===false?'selected':''}>${L('Closed','बंद')}</option></select></div><div><label>${L('Last day (when closed)','आख़िरी दिन (बंद होने पर)')}</label><input class="inp" type="date" name="to" value="${esc(s.to||T0())}"></div></div>`:''}
   <div id="clSiteE" style="color:var(--bad);font-size:12px;margin-top:8px"></div>
   <div class="acts"><button type="button" class="btn btn-o" data-close>${t_('cancel')}</button><button class="btn btn-p">${t_('save')}</button></div>`,
   (f,close)=>{const er=saveSite(c,s0,f);if(er){f.querySelector('#clSiteE').textContent=er;return}close();CL.tab='sites';toast(t_('saved'));render()});
  const m=bg&&bg.querySelector('.modal');if(m)m.style.maxWidth='760px'}
/* when a field officer changes: tell the new one and the old one, and write it in the audit log */
function foMoved(c,site,o,n){o=+o||0;n=+n||0;if(o===n)return;const nm=i=>(empOf(i)||{}).name||'—', w=c.name+(site?' · '+site:'');
  if(n)notify([n],`${L('Now yours','अब आपका')}: ${w}. ${L('You manage and map its guards.','आप इसके गार्ड मैनेज और मैप करेंगे।')}`,{page:'clientlive'},'CLFO+|'+c.id+'|'+Date.now());
  if(o)notify([o],`${L('Taken off you','आपसे हटाया गया')}: ${w}. ${L('New field officer','नया फ़ील्ड ऑफ़िसर')}: ${nm(n)}.`,{page:'clientlive'},'CLFO-|'+c.id+'|'+Date.now());
  audit('Running Sites','Field officer changed',w,nm(o)+' → '+nm(n))}
function saveSite(c,s0,f){const v=Object.fromEntries(new FormData(f)), name=(v.name||'').trim();
  if(!name)return L('Site name is needed','साइट का नाम ज़रूरी है');
  if(sitesOf(c).some(x=>(!s0||+x.id!==+s0.id)&&String(x.name||'').trim().toLowerCase()===name.toLowerCase()))return L('This client already has a site with this name','इस क्लाइंट की इसी नाम की साइट पहले से है');
  const rows=[...f.querySelectorAll('[data-clprow]')].map(r=>({id:r.querySelector('[name=pid]').value,desig:r.querySelector('[name=pdesig]').value,str:+r.querySelector('[name=pstr]').value,rate:+r.querySelector('[name=prate]').value}));
  if(!rows.length)return L('Add at least one post','कम से कम एक पद जोड़ें');
  if(rows.some(p=>!(p.str>=0)||!(p.rate>=0)||Math.floor(p.str)!==p.str))return L('Strength must be a whole number and the rate 0 or more','संख्या पूरी संख्या हो और रेट 0 या ज़्यादा');
  if(new Set(rows.map(p=>p.desig)).size!==rows.length)return L('Each post only once on a site','एक साइट पर हर पद एक ही बार');
  const la=(v.lat||'').trim(), lo=(v.lng||'').trim();if((la||lo)&&!(la&&lo&&+la>=-90&&+la<=90&&+lo>=-180&&+lo<=180&&isFinite(+la)&&isFinite(+lo)))return L('Give both GPS numbers, or leave both empty','GPS के दोनों नंबर दें, या दोनों ख़ाली छोड़ें');
  const close_=s0&&v.active==='0'&&s0.active!==false, open_=s0&&v.active==='1'&&s0.active===false, to=v.to||T0();
  if(s0&&v.active==='0'){if(close_&&liveSites(c).length<2)return L('A client needs one running site. Close the client instead.','क्लाइंट की एक साइट चालू रहनी चाहिए। इसके बजाय क्लाइंट बंद करें।');
    if(v.from&&to<v.from)return L('The last day is before the start','आख़िरी दिन शुरू से पहले है');
    const left=mapsOn(c.id,ad(to,1)).filter(m=>+siteOf(c,m.site).id===+s0.id).length;if(left)return L(`${left} people are still mapped here after the last day. Move or unmap them first.`,`आख़िरी दिन के बाद भी ${left} लोग यहाँ मैप्ड हैं। पहले उन्हें हटाएँ या दूसरी साइट पर भेजें।`)}
  else if(rows.reduce((a,p)=>a+p.str,0)<1)return L('A running site needs a strength of at least 1','चालू साइट की संख्या कम से कम 1 हो');
  materialize(c);const s=s0?c.sl.find(x=>+x.id===+s0.id):{id:++seq,by:meId(),at:T0()};if(!s)return L('Site not found','साइट नहीं मिली');
  const oldFo=siteFo(c,s);
  Object.assign(s,{name,address:(v.address||'').trim(),from:v.from||'',gps:la?{lat:+(+la).toFixed(6),lng:+(+lo).toFixed(6)}:null,fo:+v.fo||0,sup:+v.sup||0,
    head:{name:(v.hname||'').trim(),role:(v.hrole||'').trim(),mobile:(v.hmob||'').trim(),email:(v.hmail||'').trim()},
    posts:rows.map(p=>({id:p.id!==''&&postsOf(s).some(q=>String(q.id)===p.id)?+p.id:++seq,desig:p.desig===''?'':(+p.desig||p.desig),str:p.str,rate:p.rate}))});foMoved(c,s.name,oldFo,siteFo(c,s));
  if(s0){if(v.active==='0'){s.active=false;s.to=to}else{s.active=true;s.to=''}}else{s.active=true;s.to='';c.sl.push(s)}
  syncCli(c);audit('Running Sites',s0?(close_?'Site closed':open_?'Site opened again':'Site changed'):'Site added',c.name+' · '+s.name,postsOf(s).map(p=>postName(p)+' '+p.str+' @ '+p.rate).join(', '));return ''}
const t_=k=>{try{return t(k)}catch(e){return k}};
/* ---------- client settings ---------- */
function setHTML(c){const E=isHR(), dis=E?'':'disabled', hasSl=Array.isArray(c.sl)&&c.sl.length;
  return `<form class="card" id="clSet"><div class="fgrid">
   <div><label>${L('Client name','क्लाइंट का नाम')} *</label><input class="inp" name="name" value="${esc(c.name||'')}" ${dis}></div>
   <div><label>${L('Branch','ब्रांच')} *</label><select class="inp" name="branch" ${dis}>${DATA.branches.filter(b=>b.active!==false||String(b.id)===String(c.branch)).map(b=>`<option value="${b.id}" ${String(b.id)===String(c.branch)?'selected':''}>${esc(b.name)}</option>`).join('')}</select></div>
   <div><label>${L('Field officer','फ़ील्ड ऑफ़िसर')}</label><select class="inp" name="fo" ${dis}><option value="">—</option>${DATA.emps.filter(e=>e.active!==false||+e.id===+c.fo).map(e=>`<option value="${e.id}" ${+e.id===+c.fo?'selected':''}>${esc(e.name)} (${esc(e.code)})</option>`).join('')}</select></div>
   ${hasSl?'':`<div><label>${L('Strength (guards)','स्वीकृत गार्ड')} *</label><input class="inp" type="number" min="0" name="str" value="${+c.str||0}" ${dis}></div>
   <div><label>${L('Rate / guard / month (₹)','रेट / गार्ड / माह (₹)')}</label><input class="inp" type="number" min="0" name="rate" value="${+c.rate||0}" ${dis}></div>`}
   <div><label>${L('Bill','बिल')}</label><select class="inp" name="bmode" ${dis}><option value="one" ${c.bmode!=='site'?'selected':''}>${L('One bill for all sites','सभी साइट का एक बिल')}</option><option value="site" ${c.bmode==='site'?'selected':''}>${L('A separate bill for each site','हर साइट का अलग बिल')}</option></select></div>
   <div><label>GST</label><select class="inp" name="gst" ${dis}><option value="1" ${c.gst?'selected':''}>18%</option><option value="0" ${c.gst?'':'selected'}>${L('Without GST','बिना GST')}</option></select></div>
   <div><label>${L('Cut pay for absence','अनुपस्थिति पर कटौती')}</label><select class="inp" name="abs" ${dis}><option value="1" ${c.abs!==false?'selected':''}>${L('Yes','हाँ')}</option><option value="0" ${c.abs===false?'selected':''}>${L('No','नहीं')}</option></select></div>
   <div><label>${L('Day divisor','दिन का भाजक')}</label><select class="inp" name="div" ${dis}><option value="actual" ${!['30','26'].includes(c.div)?'selected':''}>${L('Actual days of the month','महीने के असली दिन')}</option><option value="30" ${c.div==='30'?'selected':''}>30</option><option value="26" ${c.div==='26'?'selected':''}>26</option></select></div>
   <div><label>${L('TDS (the client cuts)','TDS (क्लाइंट काटेगा)')}</label><select class="inp" name="tds" ${dis}>${[[0,L('No','नहीं')],[1,'1%'],[2,'2%']].map(([v,l])=>`<option value="${v}" ${tdsOf(c)===v?'selected':''}>${l}</option>`).join('')}</select></div>
   <div><label>${L('Bill extra duty','एक्स्ट्रा ड्यूटी का बिल')}</label><select class="inp" name="ext" ${dis}><option value="1" ${c.ext!==false?'selected':''}>${L('Yes, at the same rate','हाँ, इसी रेट पर')}</option><option value="0" ${c.ext===false?'selected':''}>${L('No','नहीं')}</option></select></div>
   <div><label>${L('Payment terms (days)','पेमेंट की मियाद (दिन)')}</label><input class="inp" type="number" min="0" name="terms" value="${c.terms==null?30:+c.terms}" ${dis}></div>
   <div><label>${L('Billing from','बिलिंग कब से')}</label><input class="inp" type="date" name="start" value="${esc(c.start||c.from||'')}" ${dis}></div>
   <div><label>${L('Short code (invoice no.)','छोटा कोड (इनवॉइस नं.)')}</label><input class="inp" name="code" maxlength="6" placeholder="${esc(clCode(c))}" value="${esc(c.code||'')}" ${dis}></div>
   <div><label>${L('Client GSTIN','क्लाइंट GSTIN')}</label><input class="inp" name="gstin" maxlength="15" value="${esc(c.gstin||'')}" ${dis}></div>
   <div><label>${L('GST type','GST का प्रकार')}</label><select class="inp" name="igst" ${dis}><option value="0" ${c.igst?'':'selected'}>${L('Same state: CGST + SGST','एक ही राज्य: CGST + SGST')}</option><option value="1" ${c.igst?'selected':''}>${L('Other state: IGST','दूसरा राज्य: IGST')}</option></select></div>
   <div><label>${L('Contact person','संपर्क व्यक्ति')}</label><input class="inp" name="person" value="${esc(c.person||'')}" ${dis}></div>
   <div><label>${L('Mobile','मोबाइल')}</label><input class="inp" name="mobile" value="${esc(c.mobile||'')}" ${dis}></div>
   <div style="grid-column:1/-1"><label>${L('Address','पता')}</label><input class="inp" name="address" value="${esc(c.address||'')}" ${dis}></div>
   <div><label>${L('Status','स्थिति')}</label><select class="inp" name="active" ${dis}><option value="1" ${c.active!==false?'selected':''}>${L('Active','चालू')}</option><option value="0" ${c.active===false?'selected':''}>${L('Closed','बंद')}</option></select></div></div>
   ${hasSl?`<small style="color:var(--muted);display:block">${L('Strength and rate are set site by site, in the Sites tab. One bill: one invoice with site-wise lines. A bill for each site: own number and total for each site.','संख्या और रेट साइट-वार, साइट टैब में तय होते हैं। एक बिल: एक इनवॉइस, अंदर साइट-वार लाइन। हर साइट का बिल: हर साइट का अपना नंबर और कुल।')}</small>`:''}${c.lead?`<small style="color:var(--muted)">${L('Came from New Clients','नए क्लाइंट से आया')}</small>`:''}<div id="clSetE" style="color:var(--bad);font-size:12px"></div>
   ${E?`<div class="acts"><button class="btn btn-p">${t_('save')}</button></div>`:`<small style="color:var(--muted)">${L('Only Admin and HR change the client settings.','क्लाइंट सेटिंग सिर्फ़ Admin और HR बदलते हैं।')}</small>`}</form>`}
function readSet(f,c){const v=Object.fromEntries(new FormData(f));if(!(v.name||'').trim())return L('Client name is needed','क्लाइंट का नाम ज़रूरी है');if(!v.branch)return L('Choose the branch','ब्रांच चुनें');
  if('str' in v)Object.assign(c,{str:Math.max(0,+v.str||0),rate:Math.max(0,+v.rate||0)});
  Object.assign(c,{name:v.name.trim(),branch:+v.branch||v.branch,fo:+v.fo||0,bmode:v.bmode==='site'?'site':'one',gst:v.gst==='1',abs:v.abs!=='0',div:['30','26'].includes(v.div)?v.div:'actual',tds:+v.tds||0,ext:v.ext!=='0',terms:Math.max(0,+v.terms||0),start:v.start||'',code:(v.code||'').trim().toUpperCase(),gstin:(v.gstin||'').trim().toUpperCase(),igst:v.igst==='1',person:(v.person||'').trim(),mobile:(v.mobile||'').trim(),address:(v.address||'').trim(),active:v.active!=='0'});if(Array.isArray(c.sl)&&c.sl.length)syncCli(c);return ''}
function newClient(){const c={id:0,name:'',branch:(DATA.branches[0]||{}).id,fo:0,str:1,rate:0,gst:true,abs:true,div:'actual',tds:0,ext:true,terms:30,start:T0(),sites:1,active:true};
  const bg=openModal(`<h3 style="margin-top:0">${L('New client','नया क्लाइंट')}</h3>${setHTML(c).replace(/^<form class="card" id="clSet">/,'').replace(/<\/form>$/,'')}`,
   (f,close)=>{const er=readSet(f,c);if(er)return f.querySelector('#clSetE').textContent=er;c.id=++seq;c.from=T0();c.by=meId();materialize(c);syncCli(c);CLCLI.push(c);audit('Running Sites','Client created',c.name,'');close();CL.v='view';CL.cid=c.id;CL.tab='sites';toast(t_('saved'));render()});
  const m=bg&&bg.querySelector('.modal');if(m)m.style.maxWidth='760px'}
window.clAddClient=function(o){const c={id:++seq,name:o.name,branch:o.branch,fo:+o.fo||0,str:+o.str||0,rate:+o.rate||0,gst:o.gst!==false,abs:true,div:'actual',tds:0,ext:true,terms:30,start:T0(),sites:+o.sites||1,person:o.person||'',mobile:o.mobile||'',address:o.address||'',active:true,from:T0(),by:meId(),lead:o.lead||0};materialize(c);syncCli(c);CLCLI.push(c);audit('Running Sites','Client from CRM',c.name,'');return c};
window.clOpen=function(id){CL.v='view';CL.cid=+id;CL.tab='sites';state.page='clientlive';render()};
/* ---------- mapping actions ---------- */
function doMap(c){const from=(document.getElementById('clPf')||{}).value||T0(), to=CL.pt==='F'?((document.getElementById('clPt')||{}).value||''):'';
  if(CL.pt==='F'&&(!to||to<from))return toast(L('"Till" must be on or after "From"','"कब तक" तारीख़ "कब से" के बाद होनी चाहिए'));
  const mine=liveSites(c).filter(s=>canSite(c,s)), ms=mine.find(s=>+s.id===+CL.ms)||mine[0];if(!ms)return toast(L('No running site of this client is yours','इस क्लाइंट की कोई चालू साइट आपकी नहीं'));
  const eid=CL.pick, pe=empOf(eid), pp=postsOf(ms).find(p=>CL.mp!=null&&CL.mp!==''&&+p.id===+CL.mp)||postOf(ms,null,pe), cur=curMap(eid,from);
  if(cur&&+cur.cl===+c.id&&+siteOf(c,cur.site).id===+ms.id)return toast(L('Already mapped to this site','पहले से इसी साइट पर मैप्ड'));
  const nm_={id:++seq,emp:eid,cl:c.id,site:ms.id,post:pp.id,type:CL.pt,from,to,end:'',why:'',back:0,by:meId(),at:T0()};
  if(cur){const prev=ad(from,-1), backM=cur.back&&CLMAP.find(x=>+x.id===+cur.back);
    if(CL.pt==='F'&&cur.type==='P')nm_.back=cur.id;
    else if(CL.pt==='F'&&cur.type==='F'){cur.end=prev;nm_.back=cur.back||0}
    else{cur.end=prev;if(backM&&!backM.end)backM.end=prev}}
  CLMAP.push(nm_);audit('Running Sites','Mapped',(pe||{}).name+' → '+c.name+(sitesOf(c).length>1?' · '+ms.name:''),CL.pt==='F'?from+' to '+to:'Permanent from '+from);toast(L('Mapped','मैप हो गया'));CL.pick=null;CL.eq='';render()}
/* ---------- the page and its clicks ---------- */
function page(){if(isHR())CLCLI.forEach(c=>{if(!(Array.isArray(c.sl)&&c.sl.length)){materialize(c);syncCli(c)}});sweep();try{window.clBillSweep&&clBillSweep()}catch(e){}return CL.v==='view'?viewHTML():dashHTML()}
try{
  MODS.push({id:'clientlive',name:['Active Clients','एक्टिव क्लाइंट'],desc:['Running client sites: strength, deployment (mapping) of employees, billing','चालू क्लाइंट साइट: स्वीकृत संख्या, कर्मचारियों की तैनाती (मैपिंग), बिलिंग'],pages:['clientlive'],needs:[]});
  PAGEMOD.clientlive='clientlive';if(LIC&&LIC.mods&&!('clientlive' in LIC.mods))LIC.mods.clientlive=true;
  PAGES.push('clientlive');RIGHTS.admin.clientlive=['V','A','E','X'];RIGHTS.hr.clientlive=['V','A','E','X'];RIGHTS.manager.clientlive=['V','A','E'];RIGHTS.employee.clientlive=[];try{AP_GIVEN.clientlive=a=>['V','A','E'].includes(a)&&CLCLI.some(c=>c.active!==false&&(+c.fo===+meId()||siteFoMe(c)))}catch(e){}Object.keys(RIGHTS).forEach(r=>{if(!RIGHTS[r].clientlive)RIGHTS[r].clientlive=[]});
  NAV.push({id:'clientlive',ic:'M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6M9 11h.01M15 11h.01',roles:[],day:'—',built:true});
  {let i=NAVMODS.findIndex(g=>(g.ids||[]).includes('crm'));if(i<0)i=NAVMODS.findIndex(g=>g.h&&g.h[0]==='Administration');if(i<0)i=NAVMODS.length;NAVMODS.splice(i,0,{h:['Clients & Sites','क्लाइंट और साइट'],ids:['clientlive']})}
  Object.assign(T.en,{clientlive:'Active Clients'});Object.assign(T.hi,{clientlive:'एक्टिव क्लाइंट'});
  PAGEFN.clientlive=()=>page();window.clX={CL:CL,my:myClients,page:page,fd:fd};
  try{['CLCLI','CLMAP'].forEach(n=>{if(!DATASTORES.includes(n))DATASTORES.push(n)});if(!EMPSTORES.includes('CLMAP'))EMPSTORES.push('CLMAP')}catch(e){}
  try{if(!MODLIST.includes('clientlive'))MODLIST.push('clientlive')}catch(e){}
}catch(e){console.error('clientlive module',e)}
try{const _ph=placeholder;placeholder=function(P){return P==='clientlive'?page():_ph.apply(this,arguments)}}catch(e){}
try{const _ok=apSyncOk;apSyncOk=function(n,d){if(n==='CLMAP')return clCanWrite(n,d);return _ok.apply(this,arguments)}}catch(e){}
document.addEventListener('input',ev=>{if(state.page!=='clientlive')return;const t=ev.target;
  if(t.id==='clQ'||t.id==='clEq'){if(t.id==='clQ')CL.q=t.value;else{CL.eq=t.value;CL.pick=null}const id=t.id, pos=t.selectionStart;render();const n=document.getElementById(id);if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(x){}}}});
document.addEventListener('change',ev=>{if(state.page!=='clientlive')return;const t=ev.target;if(t.id==='clBr'){CL.br=t.value;render()}
  if(t.id==='clMs'){CL.ms=+t.value;CL.mp=null;CL.pick=null;render()}if(t.id==='clMp'){CL.mp=+t.value;render()}});
/* the site window: add or remove a post row, take the GPS of where you stand */
document.addEventListener('click',ev=>{if(state.page!=='clientlive')return;const b=ev.target.closest('[data-clpadd],[data-clprm],[data-clgps]');if(!b)return;const f=b.closest('form');if(!f)return;
  if('clpadd' in b.dataset){const tb=f.querySelector('#clPosts'), r=tb&&tb.querySelector('tr');if(!r)return;const n=r.cloneNode(true);n.querySelector('[name=pid]').value='';n.querySelector('[name=pdesig]').selectedIndex=0;n.querySelector('[name=pstr]').value='1';n.querySelector('[name=prate]').value='0';tb.appendChild(n);return}
  if('clprm' in b.dataset){const tb=f.querySelector('#clPosts');if(tb&&tb.querySelectorAll('tr').length>1)b.closest('tr').remove();else toast(L('A site needs at least one post','साइट में कम से कम एक पद चाहिए'));return}
  if('clgps' in b.dataset){b.disabled=true;try{navigator.geolocation.getCurrentPosition(p=>{f.querySelector('[name=lat]').value=p.coords.latitude.toFixed(6);f.querySelector('[name=lng]').value=p.coords.longitude.toFixed(6);b.disabled=false},()=>{b.disabled=false;toast(L('Could not get the location','लोकेशन नहीं मिली'))},{timeout:10000,maximumAge:60000})}catch(e){b.disabled=false}}});
document.addEventListener('submit',ev=>{if(state.page!=='clientlive'||ev.target.id!=='clSet')return;ev.preventDefault();const c=cliOf(CL.cid);if(!c||!isHR())return;const oldFo=+c.fo||0, er=readSet(ev.target,c);if(er){ev.target.querySelector('#clSetE').textContent=er;return}foMoved(c,'',oldFo,c.fo);audit('Running Sites','Settings saved',c.name,'');toast(t_('saved'));render()});
document.addEventListener('click',ev=>{if(state.page!=='clientlive')return;const b=ev.target.closest('[data-clnew],[data-clopen],[data-clbr],[data-clback],[data-cltab],[data-clsite],[data-clsmap],[data-clfs],[data-clun],[data-clunok],[data-clx],[data-clext],[data-clextok],[data-clperm],[data-clpick],[data-clpt],[data-clmapok]');if(!b)return;const d=b.dataset, c=cliOf(CL.cid);
  if('clnew' in d)return newClient();
  if(d.clopen){CL.v='view';CL.cid=+d.clopen;CL.tab='sites';CL.eq='';CL.pick=null;CL.un=CL.ext=null;CL.fs=CL.ms=CL.mp=null;render();scrollTo(0,0);return}
  if(d.clsite&&c&&isHR())return siteModal(c,d.clsite);
  if(d.clsmap&&c){CL.tab='map';CL.ms=+d.clsmap;CL.mp=null;CL.fs=sitesOf(c).length>1?+d.clsmap:null;CL.pick=null;render();setTimeout(()=>{const i=document.getElementById('clEq');if(i){i.scrollIntoView({block:'center',behavior:'smooth'});i.focus()}},50);return}
  if(d.clfs!=null){CL.fs=d.clfs===''?null:+d.clfs;render();return}
  if(d.clbr!=null){CL.br=CL.br===d.clbr?'':d.clbr;render();return}
  if('clback' in d){CL.v='dash';render();return}
  if(d.cltab){CL.tab=d.cltab;render();return}
  if(d.clun){CL.un=+d.clun;CL.ext=null;render();return}
  if('clx' in d){CL.un=CL.ext=null;render();return}
  const m=CLMAP.find(x=>+x.id===+(d.clunok||d.clextok||d.clperm||0));
  if(d.clunok&&m&&c&&canSite(c,siteOf(c,m.site))){const v=(document.getElementById('clUd')||{}).value||T0();if(v<m.from)return toast(L('The last day cannot be before "From"','आख़िरी दिन "कब से" से पहले नहीं हो सकता'));m.end=v;m.why=(document.getElementById('clUr')||{}).value||'';audit('Running Sites','Unmapped',(empOf(m.emp)||{}).name+' · '+c.name,'Last day '+v+' · '+m.why);CL.un=null;toast(L('Unmapped','अनमैप हुआ'));render();return}
  if(d.clext){CL.ext=+d.clext;CL.un=null;render();return}
  if(d.clextok&&m&&c&&canSite(c,siteOf(c,m.site))){const v=(document.getElementById('clXd')||{}).value;if(!v||v<m.from)return toast(L('Choose a date after "From"','"कब से" के बाद की तारीख़ चुनें'));m.to=v;audit('Running Sites','Extended',(empOf(m.emp)||{}).name+' · '+c.name,'Till '+v);CL.ext=null;toast(L('Extended till ','बढ़ाया: ')+fd(v));render();return}
  if(d.clperm&&m&&c&&canSite(c,siteOf(c,m.site))){const bm=m.back&&CLMAP.find(x=>+x.id===+m.back);if(bm&&!bm.end)bm.end=ad(m.from,-1);m.type='P';m.to='';m.back=0;audit('Running Sites','Made permanent',(empOf(m.emp)||{}).name+' · '+c.name,'');CL.ext=null;toast(L('Now permanent','अब स्थायी'));render();return}
  if(d.clpick){CL.pick=+d.clpick;render();setTimeout(()=>{const x=document.getElementById('clPkBox');if(x)x.scrollIntoView({block:'nearest',behavior:'smooth'})},50);return}
  if(d.clpt){CL.pt=d.clpt;render();return}
  if('clmapok' in d&&c&&canMap(c)&&CL.pick)return doMap(c)});
})();
