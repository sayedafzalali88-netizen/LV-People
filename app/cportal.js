/* Client portal: the client's own small screen in the same website, the "Client logins" tab of a client in Running Sites,
   and the client's requests as tickets in the Support Hub.
   A client login (portal user) is not an employee: it has no profile, so the database gives it no ERP data at all.
   Its screen gets the data only from the client-portal server function, built by cpcore.js (the same code HR's preview uses).
   Roles: Client Admin (all sites, bills, can show bills to a Site Head) and Site Head (own sites; bills only when turned on).
   A request of the client becomes a Support Hub ticket ("Client request"): site field officer, then the officer's manager, then HR,
   unless HR maps people to the three "Client request" roles. Status and the reply go back to the client; the client's rating comes into the ticket. */
(function(){
const e_=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rs=n=>'₹'+Math.round(+n||0).toLocaleString('en-IN');
const fd=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||'');return m?`${m[3]}/${m[2]}/${m[1].slice(2)}`:'—'};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const mkName=mk=>{const m=/^(\d{4})-(\d{2})/.exec(mk||'');return m?MON[+m[2]-1]+' '+m[1]:'—'};
const T0=()=>{try{return TODAY_S}catch(e){return new Date(Date.now()+330*60000).toISOString().slice(0,10)}};
const sbc=()=>(window.LIVE&&LIVE.sb)||null;
const live=()=>!!(window.LIVE&&LIVE.on&&LIVE.sb&&LIVE.profile);
const ini=n=>String(n||'?').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const KIND={replace:['Replace a guard','गार्ड बदलें'],extra:['Extra guards','अतिरिक्त गार्ड'],late:['Guard late or absent','गार्ड देर से / ग़ैरहाज़िर'],other:['Other','अन्य']};
const kindL=k=>L(...(KIND[k]||KIND.other));
const CPO={v:null,S:{tab:'home',site:'',mk:null},me:null,busy:false,err:'',users:{},demo:{},reqs:[],ctx:null,sweepAt:0,sweeping:false,prev:null};window.cpoState=CPO;
const css=document.createElement('style');css.textContent=`
.cpo-top{background:#0b3b36;color:#fff;padding:12px max(16px,3vw);display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between}
.cpo-top small{display:block;opacity:.75;font-size:12px}.cpo-top h2{margin:0;font-size:18px;color:#fff}
.cpo-top .btn{background:transparent;color:#fff;border-color:rgba(255,255,255,.4)}
.cpo-nav{display:flex;gap:4px;flex-wrap:wrap;padding:8px max(16px,3vw);background:#0b3b36;border-top:1px solid rgba(255,255,255,.12)}
.cpo-nav button{font:inherit;font-size:13px;color:#e8f3f1;background:transparent;border:0;padding:7px 11px;border-radius:8px;cursor:pointer}
.cpo-nav button.on{background:rgba(255,255,255,.16);font-weight:700}
.cpo-in{padding:16px max(16px,3vw);max-width:1240px;margin:0 auto}
.cpo-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px}
.cpo-tile{background:var(--card,#fff);border:1px solid var(--line,#dbe5e2);border-radius:12px;padding:10px 12px}
.cpo-tile span{display:block;font-size:12px;color:var(--muted)}.cpo-tile b{font-size:22px;white-space:nowrap}
.cpo-tile.w{border-color:var(--bad);background:color-mix(in srgb,var(--bad) 8%,transparent)}
.cpo-meter{height:6px;border-radius:9px;background:var(--line,#dbe5e2);margin-top:6px;overflow:hidden}.cpo-meter i{display:block;height:100%;background:var(--teal,#0f766e)}.cpo-tile.w .cpo-meter i{background:var(--bad)}
.cpo-g{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line,#dbe5e2);font-size:13.5px}.cpo-g:last-child{border-bottom:0}
.cpo-g small{display:block;color:var(--muted);font-size:12px}.cpo-who{display:flex;gap:10px;align-items:center;min-width:0}
.cpo-av{width:32px;height:32px;border-radius:50%;background:color-mix(in srgb,var(--teal,#0f766e) 14%,transparent);color:var(--teal,#0f766e);display:grid;place-items:center;font-weight:800;font-size:13px;flex:none}
.cpo-grid{border-collapse:collapse;font-size:12px}.cpo-grid th,.cpo-grid td{border:1px solid var(--line,#dbe5e2);padding:3px 4px;text-align:center;min-width:22px}.cpo-grid td.n,.cpo-grid th.n{text-align:left;min-width:150px;position:sticky;left:0;background:var(--card,#fff)}
.cpo-p{color:#1e7d4f;font-weight:700}.cpo-a{color:var(--bad);font-weight:700}.cpo-h{color:#b7791f;font-weight:700}.cpo-x{color:var(--muted)}
#cpo td small,.cpo-pv td small{display:block;color:var(--muted);font-size:12px}
.cpo-stars button{font-size:20px;background:none;border:0;cursor:pointer;color:#c9a227;padding:0 2px}
.cpo-pv{position:fixed;inset:0;z-index:9000;background:var(--bg,#eef3f2);overflow:auto}
.cpo-pvbar{position:sticky;top:0;z-index:2;background:#c9a227;color:#1c1600;padding:8px max(16px,3vw);display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between;font-size:13px}
body:has(.cpo-pv) .modal-bg{z-index:9500}
@media(max-width:640px){.cpo-tiles{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.cpo-tile b{font-size:19px}}`;
document.head.appendChild(css);

/* ---------- the client's screen (the same HTML for the client and for HR's preview) ---------- */
const dayCell=(k,fx)=>fx?dayCell(k).replace('<td','<td style="outline:2px solid #e0a000;outline-offset:-2px" title="'+e_(L('Changed by the field officer','फ़ील्ड ऑफ़िसर ने बदला')+': '+fx)+'"'):k==null?'<td></td>':k==='WO'?'<td class="cpo-x">WO</td>':k==='P'?'<td class="cpo-p">P</td>':k==='HD'?'<td class="cpo-h">½</td>':k==='A'?'<td class="cpo-a">A</td>':k?`<td class="cpo-x">${e_(k)}</td>`:'<td class="cpo-x">·</td>';
const todayPill=g=>g.today==='P'?`<span class="pill p-ok">${g.in?L('In','आए')+' '+e_(g.in):L('Present','हाज़िर')}</span>`:g.today==='HD'?`<span class="pill p-warn">${L('Half day','आधा दिन')}</span>`:g.today==='A'?`<span class="pill p-bad">${L('Absent','ग़ैरहाज़िर')}</span>`:g.today==='WO'?`<span class="pill p-gray">${L('Week off','साप्ताहिक छुट्टी')}</span>`:`<span class="pill p-gray">${L('Not marked yet','अभी दर्ज नहीं')}</span>`;
const reqPill=r=>{const s=r.status||'New';return s==='Resolved'?`<span class="pill p-ok">${L('Done','हो गया')}</span>`:s==='Closed'?`<span class="pill p-ok">${L('Closed','बंद')}</span>`:s==='Cancelled'?`<span class="pill p-bad">${L('Cancelled','रद्द')}</span>`:s==='New'?`<span class="pill p-warn">${L('Received','मिल गया')}</span>`:`<span class="pill p-teal">${L('In progress','काम चल रहा है')}</span>`};
const stars=n=>'★'.repeat(n||0)+'☆'.repeat(5-(n||0));
const billPill=b=>b.status==='paid'?`<span class="pill p-ok">${L('Paid','मिल गया')}</span>`:b.status==='due'?`<span class="pill p-bad">${L('Overdue','बकाया')}${b.due?' · '+fd(b.due):''}</span>`:b.status==='part'?`<span class="pill p-teal">${L('Part paid','कुछ मिला')}</span>`:`<span class="pill p-teal">${b.due?L('Due','देय')+' '+fd(b.due):L('Sent','भेजा')}</span>`;
function contacts(v,ss){const seen={}, out=[];ss.forEach(s=>[[s.fo,L('Field officer','फ़ील्ड ऑफ़िसर')],[s.sup,L('Supervisor','सुपरवाइज़र')]].forEach(([p,r])=>{if(!p||!p.name)return;const k=r+p.name;if(seen[k])return;seen[k]=1;out.push(`<div class="cpo-g"><span>${r} · <b>${e_(p.name)}</b>${ss.length>1?`<small>${e_(s.name)}</small>`:''}</span>${p.mobile?`<a class="num" href="tel:${e_(p.mobile)}">${e_(p.mobile)}</a>`:''}</div>`)}));
  return `<div class="card"><h3 style="margin:0 0 4px">${L('Your contacts','आपके संपर्क')}</h3>${out.join('')||`<p style="color:var(--muted);font-size:13px">${L('Not set yet','अभी तय नहीं')}</p>`}<p style="font-size:12px;color:var(--muted);margin:6px 0 0">${L("Guards' own numbers are not shown.",'गार्ड के अपने नंबर नहीं दिखाए जाते।')}</p></div>`}
function siteSel(v,S,all){const ss=v.sites;if(ss.length<2)return '';return `<select class="inp" data-cposite style="max-width:220px"><option value="">${L('All sites','सभी साइट')}</option>${ss.map(s=>`<option value="${s.id}" ${String(S.site)===String(s.id)?'selected':''}>${e_(s.name)}</option>`).join('')}</select>`}
function reqForm(v,pv){const ss=v.sites.filter(s=>s.active);if(!ss.length)return '';return `<form class="card" data-cporeq><h3 style="margin:0 0 8px">${L('New request','नया अनुरोध')}</h3>
  <div class="fgrid">${ss.length>1?`<div><label>${L('Site','साइट')}</label><select class="inp" name="site">${ss.map(s=>`<option value="${s.id}">${e_(s.name)}</option>`).join('')}</select></div>`:`<input type="hidden" name="site" value="${ss[0].id}">`}
  <div><label>${L('What do you need','क्या चाहिए')}</label><select class="inp" name="kind">${Object.keys(KIND).map(k=>`<option value="${k}">${kindL(k)}</option>`).join('')}</select></div></div>
  <label>${L('Details','विवरण')}</label><textarea class="inp" name="text" rows="3" maxlength="1000" placeholder="${L('For example: the night guard did not come today','जैसे: आज रात का गार्ड नहीं आया')}"></textarea>
  <div id="cpoRqE" style="color:var(--bad);font-size:13px;min-height:18px"></div><button class="btn btn-p" ${pv?'disabled':''}>${L('Send request','अनुरोध भेजें')}</button></form>`}
function reqTable(v,rs_,pv,full){return `<div class="card tw"><table class="tbl"><thead><tr><th>${L('Request','अनुरोध')}</th><th>${L('Site','साइट')}</th><th>${L('With','किसके पास')}</th><th>${L('Status','स्थिति')}</th></tr></thead><tbody>${rs_.map(r=>{const rate=full&&!r.rating&&(r.status==='Resolved'||r.status==='Closed');
  return `<tr><td><b>${kindL(r.kind)}</b><small>${e_(r.text)}</small><small>${r.no?e_(r.no)+' · ':''}${L('by','द्वारा')} ${e_(r.by)} · ${fd(r.at)}</small>${r.reply?`<small><b>${L('Reply','जवाब')}:</b> ${e_(r.reply)}</small>`:''}
   ${rate?`<div class="cpo-stars" data-cporate="${r.id}" style="margin-top:4px"><small>${L('How was it handled?','काम कैसा रहा?')}</small>${[1,2,3,4,5].map(n=>`<button type="button" data-cpostar="${n}" title="${n}" ${pv?'disabled':''}>☆</button>`).join('')}</div>`:''}</td>
   <td>${e_(r.siteName)}</td><td>${e_(r.with||'—')}</td><td>${reqPill(r)}${r.rating?`<small style="color:#c9a227">${stars(r.rating)}</small>`:''}</td></tr>`}).join('')||`<tr><td colspan="4" style="text-align:center;color:var(--muted);padding:16px">${L('No requests yet','अभी कोई अनुरोध नहीं')}</td></tr>`}</tbody></table></div>`}
function billTable(v,bs){return `<div class="card tw"><table class="tbl"><thead><tr><th>${L('Invoice','इनवॉइस')}</th><th>${L('Month','महीना')}</th><th style="text-align:right">${L('Amount','रकम')}</th><th style="text-align:right">${L('Received','मिला')}</th><th>${L('Status','स्थिति')}</th><th></th></tr></thead><tbody>${bs.map(b=>`<tr><td><b>${e_(b.no)}</b><small>${b.site!=null?e_(b.siteName):(b.calc.lines&&new Set(b.calc.lines.map(l=>l.site)).size>1?new Set(b.calc.lines.map(l=>l.site)).size+' '+L('sites inside','साइट शामिल'):'')}</small></td><td>${mkName(b.mk)}</td><td style="text-align:right">${rs(b.total)}</td><td style="text-align:right">${rs(b.got)}${b.tds?`<small>TDS ${rs(b.tds)}</small>`:''}</td><td>${billPill(b)}</td>
  <td style="text-align:right;white-space:nowrap"><button type="button" class="btn btn-o btn-s" data-cpoinv="${b.id}">${L('Invoice','इनवॉइस')}</button> <button type="button" class="btn btn-o btn-s" data-cpoann="${b.id}">${L('Duty sheet','ड्यूटी शीट')}</button> <button type="button" class="btn btn-o btn-s" data-cpoatt="${b.mk}">${L('Attendance PDF','अटेंडेंस PDF')}</button></td></tr>`).join('')||`<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:16px">${L('No bills yet','अभी कोई बिल नहीं')}</td></tr>`}</tbody></table></div>`}
function screenHTML(v,S,pv){
  const tabs=[['home',L('Dashboard','डैशबोर्ड')],['guards',L('Guards on site','साइट पर गार्ड')],['att',L('Attendance','अटेंडेंस')]];
  if(v.bills)tabs.push(['bills',L('Bills & payments','बिल और पेमेंट')]);
  tabs.push(['req',L('Requests','अनुरोध')]);if(v.me.role==='admin'&&v.users.length)tabs.push(['users',L('Site heads','साइट हेड')]);
  if(!tabs.some(x=>x[0]===S.tab))S.tab='home';
  const ss=v.sites.filter(s=>S.site===''||String(s.id)===String(S.site)), act=ss.filter(s=>s.active);
  let body='';
  if(S.tab==='home'){
    body=`<div class="cpo-tiles">${act.map(s=>{const sh=Math.max(0,s.str-s.present);return `<div class="cpo-tile ${sh?'w':''}"><span>${e_(s.name)}${sh?' · '+sh+' '+L('short','कम'):''}</span><b>${s.present} / ${s.str}</b><div class="cpo-meter"><i style="width:${s.str?Math.min(100,Math.round(s.present/s.str*100)):0}%"></i></div></div>`}).join('')}</div>
    <p style="font-size:12px;color:var(--muted);margin:-6px 0 12px">${L('Present today, from the attendance and the field officer\'s marks. Relief guards count.','आज हाज़िर, अटेंडेंस और फ़ील्ड ऑफ़िसर की एंट्री से। रिलीवर गार्ड भी गिने जाते हैं।')}</p>
    <div class="clg"><div style="min-width:0">${v.bills?`<div class="tools"><h3 style="margin:0">${L('Bills & payments','बिल और पेमेंट')}</h3><span style="font-size:13px;color:var(--muted)">${L('Outstanding','बकाया')} <b style="color:${v.money.out?'var(--bad)':'inherit'}">${rs(v.money.out)}</b>${v.money.due?' · '+v.money.due+' '+L('overdue','देय तिथि निकल गई'):''}</span></div>${billTable(v,v.bills.slice(0,3))}`:''}
     <div class="tools" style="margin-top:6px"><h3 style="margin:0">${L('Requests','अनुरोध')}</h3><button type="button" class="btn btn-p btn-s" data-cpotab="req">+ ${L('New request','नया अनुरोध')}</button></div>${reqTable(v,v.reqs.filter(r=>ss.some(s=>+s.id===+r.site)).slice(0,3),pv,false)}</div>
     <div>${contacts(v,act)}</div></div>`}
  else if(S.tab==='guards'){
    body=`<div class="tools">${siteSel(v,S)}<small style="color:var(--muted)">${L('Today','आज')} ${fd(v.today)}</small></div><div class="clg"><div style="min-width:0">${act.map(s=>`<div class="card"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3 style="margin:0">${e_(s.name)}</h3><span class="pill ${s.present<s.str?'p-bad':'p-ok'}">${s.present} / ${s.str} ${L('present','हाज़िर')}</span></div>
     <small style="color:var(--muted)">${s.posts.map(p=>e_(p.name)+' '+p.str).join(' · ')}${s.relief?' · '+s.relief+' '+L('relief today','आज रिलीवर'):''}</small>
     ${s.guards.map(g=>`<div class="cpo-g"><div class="cpo-who"><span class="cpo-av">${e_(ini(g.name))}</span><div><b>${e_(g.name)}</b><small>${e_(g.post)} · ${L('since','से')} ${mkName(g.since)}${g.till?' · '+L('till','तक')+' '+fd(g.till):''}</small></div></div>${todayPill(g)}</div>`).join('')||`<p style="color:var(--muted);font-size:13px">${L('No guard is placed here today','आज यहाँ कोई गार्ड नहीं लगा है')}</p>`}</div>`).join('')}</div><div>${contacts(v,act)}</div></div>`}
  else if(S.tab==='att'){const M=v.month, ms=M.sites.filter(s=>S.site===''||String(s.id)===String(S.site));
    const canApp=v.me.role==='admin'&&M.st==='sub'&&!M.cap&&M.all;
    const stL=(M.cap?`<span class="pill p-ok">${L('Approved by','मंज़ूर')}: ${e_(M.cap.by)} · ${fdt(M.cap.at)}</span> `:'')+(M.st==='lock'?`<span class="pill p-ok">${L('Locked: these numbers are billed','लॉक: इन्हीं संख्याओं का बिल बनता है')}</span>`:M.st==='sub'?(M.cap?`<span class="pill p-teal">${L('With HR for billing','बिलिंग के लिए HR के पास')}</span>`:`<span class="pill p-warn">${L('Final submit by the field officer: waiting for your approval','फ़ील्ड ऑफ़िसर ने फ़ाइनल सबमिट किया: आपकी मंज़ूरी बाकी')}</span>`):`<span class="pill p-gray">${L('The field officer is still marking: not final','फ़ील्ड ऑफ़िसर अभी लगा रहे हैं: अंतिम नहीं')}</span>`)
      +(M.st!=='lock'&&!M.cap&&v.me.role==='admin'?` <button type="button" class="btn btn-p btn-s" data-cpoapp ${canApp?'':'disabled title="'+e_(L('Comes on after the field officer\'s final submit','फ़ील्ड ऑफ़िसर के फ़ाइनल सबमिट के बाद चालू होगा'))+'"'}>${L('Approve','मंज़ूर करें')}</button>`:'');
    body=`<div class="tools"><div style="display:flex;gap:8px;flex-wrap:wrap"><select class="inp" data-cpomk style="max-width:160px">${v.months.map(m=>`<option value="${m}" ${m===M.mk?'selected':''}>${mkName(m)}</option>`).join('')}</select>${siteSel(v,S)}</div>${stL}</div>
    ${ms.map(s=>{const k=(l,x,c)=>`<div class="cpo-tile" ${c?`style="border-color:${c}"`:''}><span>${l}</span><b>${x}</b></div>`;
      return `<div class="card"><h3 style="margin:0 0 8px">${e_(s.name)}</h3><div class="cpo-tiles">${k(L('Strength','संख्या'),s.str)}${k(L('Duties needed','ज़रूरी ड्यूटी'),s.req)}${k(L('Duties done','की गई ड्यूटी'),s.done)}${k(L('Short duties','कम ड्यूटी'),s.short,s.short?'var(--bad)':'')}${k(L('Extra duties','अतिरिक्त ड्यूटी'),s.extra)}</div>
      ${M.dates.length?`<div style="overflow-x:auto"><table class="cpo-grid"><thead><tr><th class="n">${L('Guard','गार्ड')}</th>${M.dates.map(d=>`<th>${+d.slice(8)}</th>`).join('')}<th>${L('Duty','ड्यूटी')}</th></tr></thead><tbody>
      ${s.rows.map(r=>`<tr><td class="n"><b>${e_(r.name)}</b> <small style="color:var(--muted)">${e_(r.post)}</small></td>${r.cells.map((k,j)=>dayCell(k,r.fix&&r.fix[j])).join('')}<td><b>${r.duty}</b></td></tr>`).join('')||`<tr><td class="n" colspan="${M.dates.length+2}" style="color:var(--muted)">${L('No guard this month','इस महीने कोई गार्ड नहीं')}</td></tr>`}
      <tr><td class="n"><b>${L('Covered / needed','कवर / ज़रूरी')}</b></td>${M.dates.map(d=>{const x=s.day[d]||[0,0];return `<td class="${x[0]<x[1]?'cpo-a':'cpo-p'}" title="${x[0]} / ${x[1]}">${x[0]}</td>`}).join('')}<td></td></tr></tbody></table></div>
      <small style="color:var(--muted)">P ${L('present','हाज़िर')} · WO ${L('week off','साप्ताहिक छुट्टी')} · <span style="outline:2px solid #e0a000;padding:0 3px">P</span> ${L('changed by the field officer (point to see)','फ़ील्ड ऑफ़िसर ने बदला (देखने के लिए पॉइंटर रखें)')} · ½ ${L('half day','आधा दिन')} · A ${L('absent','ग़ैरहाज़िर')} · · ${L('not marked','दर्ज नहीं')}${s.relief?' · '+s.relief+' '+L('relief duties','रिलीवर ड्यूटी'):''}</small>`:`<p style="color:var(--muted)">${L('No days yet','अभी कोई दिन नहीं')}</p>`}</div>`}).join('')}`}
  else if(S.tab==='bills'&&v.bills){const k=(l,x,w)=>`<div class="cpo-tile ${w?'w':''}"><span>${l}</span><b>${x}</b></div>`;
    body=`<div class="cpo-tiles">${k(L('Outstanding','बकाया'),rs(v.money.out),v.money.out>0&&v.money.due)}${k(L('Overdue bills','देय तिथि निकले बिल'),v.money.due,v.money.due)}${v.me.role==='admin'?k(L('Advance with us','हमारे पास एडवांस'),rs(v.money.adv)):''}</div>${billTable(v,v.bills)}
    ${v.pays?`<h3>${L('Payments','पेमेंट')}</h3><div class="card tw"><table class="tbl"><thead><tr><th>${L('Date','तारीख')}</th><th style="text-align:right">${L('Amount','रकम')}</th><th style="text-align:right">TDS</th><th>${L('Mode','माध्यम')}</th><th>${L('Reference','रेफ़रेंस')}</th></tr></thead><tbody>${v.pays.map(p=>`<tr><td>${fd(p.d)}</td><td style="text-align:right">${rs(p.amt)}</td><td style="text-align:right">${p.tds?rs(p.tds):'—'}</td><td>${e_(p.mode)}</td><td>${e_(p.ref)}</td></tr>`).join('')||`<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:16px">${L('No payments yet','अभी कोई पेमेंट नहीं')}</td></tr>`}</tbody></table></div>`:''}`}
  else if(S.tab==='req')body=`<div class="clg"><div style="min-width:0">${reqTable(v,v.reqs,pv,true)}</div><div>${reqForm(v,pv)}<p style="font-size:12px;color:var(--muted)">${L('Your request goes to the field officer of the site. If it is not solved in time, it goes to the branch head, then HR.','आपका अनुरोध साइट के फ़ील्ड ऑफ़िसर के पास जाता है। समय पर हल न हो तो ब्रांच हेड, फिर HR के पास।')}</p></div></div>`;
  else if(S.tab==='users')body=`<div class="card tw"><p style="font-size:13px;color:var(--muted);margin-top:0">${L('A Site Head sees the bills only when you turn it on here.','साइट हेड को बिल तभी दिखते हैं जब आप यहाँ चालू करें।')}</p><table class="tbl"><thead><tr><th>${L('Site head','साइट हेड')}</th><th>${L('Sites','साइट')}</th><th>${L('Last login','आख़िरी लॉगिन')}</th><th>${L('Sees bills','बिल देखें')}</th></tr></thead><tbody>${v.users.map(u=>`<tr><td><b>${e_(u.name)}</b>${u.active?'':` <span class="pill p-bad">${L('Off','बंद')}</span>`}</td><td>${e_(u.sites.join(', '))}</td><td>${u.last?fd(u.last):L('Not yet','अभी नहीं')}</td><td><label style="display:flex;gap:6px;margin:0;font-weight:400"><input type="checkbox" data-cpobill="${e_(u.id)}" ${u.bills?'checked':''} ${pv?'disabled':''}> ${u.bills?L('Yes','हाँ'):L('No','नहीं')}</label></td></tr>`).join('')}</tbody></table></div>`;
  return `<div class="cpo-nav" role="tablist">${tabs.map(([k,l])=>`<button type="button" role="tab" data-cpotab="${k}" class="${S.tab===k?'on':''}">${l}</button>`).join('')}</div><div class="cpo-in">${body}</div>`}
/* the logo of the security company: it comes with the login (portal_me); in HR's preview it is the ERP's own */
const okLogo=x=>typeof x==='string'&&/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(x);
const cpLogo=()=>{const h=window.clientLogoImg?clientLogoImg(44):'';return h?`<span style="float:left;background:#fff;border-radius:8px;padding:4px 6px 0;margin-right:12px;line-height:0">${h}</span>`:''};
function topHTML(v,me){return `<div class="cpo-top"><div>${cpLogo()}<small>${e_(v.org.org||v.company||'')} · ${L('Client screen','क्लाइंट स्क्रीन')}</small><h2>${e_(v.client.name)}</h2></div>
  <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="font-size:13px">${e_(v.me.name)} · <b>${v.me.role==='admin'?L('Client Admin','क्लाइंट एडमिन'):L('Site Head','साइट हेड')}</b>${v.me.role==='site'?' · '+e_(v.me.sites.join(', ')):''}</span>
  <button type="button" class="btn btn-s" data-cpolang>${lang==='hi'?'English':'हिंदी'}</button>${me?`<button type="button" class="btn btn-s" data-cpopw>${L('Password','पासवर्ड')}</button><button type="button" class="btn btn-s" data-cpoout>${L('Logout','लॉगआउट')}</button>`:''}</div></div>`}

/* ---------- the actions on the screen ---------- */
function openBill(v,id,annex){const b=(v.bills||[]).find(x=>+x.id===+id);if(!b)return;try{const h=annex?clAnnexDoc(b,v.client):clInvoiceDoc(b,v.client,v.org);clOpenDoc(h)}catch(e){toast(e.message)}}
/* the attendance sheet of a month (print / save as PDF): the day-wise grid of every site, guard-wise totals, the client's approval, signatures.
   The same sheet for HR, the field officer (from the ERP) and the client (from the portal), built from cpcore's month. */
window.cpAttDoc=function(M,cli,org){const E=x=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));org=org||{};
  const fdt_=x=>{x=String(x||'');return x?x.slice(8,10)+'-'+x.slice(5,7)+'-'+x.slice(0,4)+(x.length>10?' '+x.slice(11,16):''):''};
  const cell=k=>k==null?'<td></td>':k==='HD'?'<td>½</td>':`<td class="${k==='A'?'a':k==='P'?'p':'o'}">${E(k||'·')}</td>`;
  const sites=(M.sites||[]).map(s=>`<h3>${E(s.name)} <small>· ${L('Strength','संख्या')} ${s.str} · ${L('Duties needed','ज़रूरी ड्यूटी')} ${s.req} · ${L('Duties done','की गई ड्यूटी')} ${s.done} · ${L('Short','कम')} ${s.short} · ${L('Extra','अतिरिक्त')} ${s.extra}</small></h3>
    <table class="g"><thead><tr><th class="n">${L('Guard','गार्ड')}</th>${M.dates.map(d=>`<th>${+d.slice(8)}</th>`).join('')}<th>${L('Duty','ड्यूटी')}</th></tr></thead><tbody>
    ${(s.rows||[]).map(r=>`<tr><td class="n">${E(r.name)} <small>${E(r.code)}</small></td>${r.cells.map(cell).join('')}<td><b>${r.duty}</b></td></tr>`).join('')}</tbody></table>
    <table class="t"><thead><tr><th>${L('Guard','गार्ड')}</th><th>${L('Code','कोड')}</th><th class="r">${L('Duties','ड्यूटी')}</th><th class="r">${L('Relief/Extra','रिलीवर/अतिरिक्त')}</th><th class="r">${L('Absent','ग़ैरहाज़िर')}</th><th class="r">${L('Total duty','कुल ड्यूटी')}</th></tr></thead><tbody>
    ${(s.sum||[]).map(q=>`<tr><td>${E(q.name)}</td><td>${E(q.code)}</td><td class="r">${q.duty}</td><td class="r">${q.rx}</td><td class="r">${q.ab}</td><td class="r"><b>${q.tot}</b></td></tr>`).join('')}</tbody></table>`).join('');
  const ap=M.cap?`<p class="ok"><b>${L('Approved by the client on the client portal','क्लाइंट पोर्टल पर क्लाइंट ने मंज़ूर किया')}:</b> ${E(M.cap.by)} · ${fdt_(M.cap.at)}</p>`:M.capOff?`<p>${L('Approved by the client','क्लाइंट की मंज़ूरी')}: ${E(M.capOff.note)}</p>`:'';
  return `<!doctype html><html><head><meta charset="utf-8"><title>Attendance ${E(cli.name)} ${E(M.mk)}</title><style>
  body{font:12px/1.4 system-ui,Arial,sans-serif;color:#111;margin:18px}h1{font-size:18px;margin:0}h3{font-size:13.5px;margin:16px 0 4px}h3 small{font-weight:400;color:#555}
  table{border-collapse:collapse;width:100%;margin-bottom:8px}td,th{border:1px solid #bbb;padding:3px 4px;text-align:center}th{background:#f2f4f3}
  .g td,.g th{font-size:10.5px;padding:2px}.n{text-align:left!important;white-space:nowrap}.p{color:#1e7d4f;font-weight:700}.a{color:#c22;font-weight:700}.o{color:#777}
  .t{width:auto;min-width:60%}.t td,.t th{text-align:left}.r{text-align:right!important}.ok{border:1px solid #9bc9b4;border-radius:6px;padding:8px}
  .sg{display:flex;justify-content:space-between;margin-top:46px}.sg div{border-top:1px solid #333;padding-top:4px;width:30%;text-align:center}
  @page{size:A4 landscape;margin:10mm}@media print{button{display:none}}</style></head><body><button onclick="print()" style="float:right">Print / Save PDF</button>
  ${window.clientLogoImg?clientLogoImg(50):''}<h1>${L('Attendance sheet','अटेंडेंस शीट')} · ${E(mkName(M.mk))}</h1><div>${E(org.org||'')} → <b>${E(cli.name)}</b>${cli.address?' · '+E(cli.address):''}</div>
  <div style="color:#555">P ${L('present','हाज़िर')} · A ${L('absent','ग़ैरहाज़िर')} · WO ${L('week off','साप्ताहिक छुट्टी')} · ½ ${L('half day','आधा दिन')} · · ${L('not marked','दर्ज नहीं')}</div>
  ${sites}${ap}<div class="sg"><div>${L('Field officer','फ़ील्ड ऑफ़िसर')}</div><div>${L('Client (sign and stamp)','क्लाइंट (हस्ताक्षर व मुहर)')}</div><div>${L('For','की ओर से')} ${E(org.org||'')}</div></div></body></html>`};
window.cpoMonthOf=(c,mk)=>{try{return buildLocal(c,{role:'admin',sites:[],bills:true,name:''},mk).month}catch(e){return null}};
/* the Client Admin approves the month: the guard-wise totals and a declaration, then it goes to HR for the lock and the bill */
const fdt=x=>{x=String(x||'');return x?fd(x.slice(0,10))+(x.length>10?' '+x.slice(11,16):''):''};
function approveModal(v,ctx){const M=v.month;if(!(v.me.role==='admin'&&M.st==='sub'&&!M.cap))return;
  const many=M.sites.length>1, rows=[];M.sites.forEach(s=>(s.sum||[]).forEach(q=>rows.push({...q,site:s.name})));
  const tt=k=>Math.round(rows.reduce((a,q)=>a+(+q[k]||0),0)*100)/100;
  const decl=L(`I confirm that the attendance above for ${mkName(M.mk)} is correct and the services were received. The bill may be made on this basis.`,`मैं पुष्टि करता/करती हूँ कि ${mkName(M.mk)} की ऊपर दी अटेंडेंस सही है और सेवाएँ मिली हैं। इसी आधार पर बिल बनाया जा सकता है।`);
  openModal(`<h3>${L('Approve attendance','अटेंडेंस मंज़ूर करें')} · ${mkName(M.mk)}</h3><p style="font-size:13px;color:var(--muted);margin:0 0 6px">${e_(v.client.name)}${many?' · '+L('all sites','सभी साइट'):''}</p>
    <div style="max-height:45vh;overflow:auto"><table class="tbl"><thead><tr><th>${L('Guard','गार्ड')}</th>${many?`<th>${L('Site','साइट')}</th>`:''}<th style="text-align:right">${L('Duties','ड्यूटी')}</th><th style="text-align:right">${L('Relief/Extra','रिलीवर/अतिरिक्त')}</th><th style="text-align:right">${L('Absent','ग़ैरहाज़िर')}</th><th style="text-align:right">${L('Total duty','कुल ड्यूटी')}</th></tr></thead><tbody>
    ${rows.map(q=>`<tr><td><b>${e_(q.name)}</b><small>${e_(q.code)}</small></td>${many?`<td>${e_(q.site)}</td>`:''}<td style="text-align:right">${q.duty}</td><td style="text-align:right">${q.rx}</td><td style="text-align:right">${q.ab}</td><td style="text-align:right"><b>${q.tot}</b></td></tr>`).join('')}
    <tr><td><b>${L('Total','कुल')}</b></td>${many?'<td></td>':''}<td style="text-align:right"><b>${tt('duty')}</b></td><td style="text-align:right"><b>${tt('rx')}</b></td><td style="text-align:right"><b>${tt('ab')}</b></td><td style="text-align:right"><b>${tt('tot')}</b></td></tr></tbody></table></div>
    <label style="display:flex;gap:8px;align-items:flex-start;font-weight:400;background:color-mix(in srgb,var(--teal,#0f766e) 7%,transparent);border-radius:8px;padding:10px;margin-top:10px"><input type="checkbox" name="ok" style="margin-top:3px"> <span>${e_(decl)}</span></label>
    <small style="color:var(--muted);display:block;margin-top:6px">${L('Name','नाम')}: ${e_(v.me.name)} · ${L('the date and time are recorded','तारीख़ और समय दर्ज होगा')}</small><div id="cpoApE" style="color:var(--bad);font-size:12px;min-height:16px"></div>
    <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${L('Submit approval','मंज़ूरी भेजें')}</button></div>`,
    async(f,close,bg)=>{const E=bg.querySelector('#cpoApE');if(!f.ok.checked){E.textContent=L('Tick the declaration first','पहले घोषणा पर टिक करें');return}
      if(ctx.pv){close();return toast(L('Preview only','सिर्फ़ झलक'))}
      const btn=f.querySelector('.btn-p');btn.disabled=true;
      const r=await sbc().rpc('portal_att_approve',{p_mk:M.mk,p_sum:{decl,rows:rows.map(q=>({name:q.name,code:q.code,site:q.site,duty:q.duty,rx:q.rx,ab:q.ab,tot:q.tot})),tot:{duty:tt('duty'),rx:tt('rx'),ab:tt('ab'),tot:tt('tot')}}});
      btn.disabled=false;if(r.error){E.textContent=r.error.message;return}close();toast(L('Approved. It goes to HR for the bill.','मंज़ूर हुआ। बिल के लिए HR के पास गया।'));ctx.load()})}
function bind(root,ctx){
  root.addEventListener('click',async ev=>{const b=ev.target.closest('[data-cpotab],[data-cpoapp],[data-cpoatt],[data-cpoinv],[data-cpoann],[data-cpostar],[data-cpoout],[data-cpolang],[data-cpopw],[data-cpopvx]');if(!b)return;const d=b.dataset, v=ctx.v();
    if(d.cpotab){ctx.S.tab=d.cpotab;ctx.draw();scrollTo(0,0);return}
    if(d.cpoinv)return openBill(v,d.cpoinv,false);
    if(d.cpoann)return openBill(v,d.cpoann,true);
    if('cpolang' in d){lang=lang==='hi'?'en':'hi';try{localStorage.setItem('lang',lang)}catch(e){}ctx.draw();return}
    if('cpopvx' in d){root.remove();CPO.prev=null;return}
    if('cpoapp' in d)return approveModal(v,ctx);
    if(d.cpoatt){let M=v.month;if(M.mk!==d.cpoatt){if(ctx.pv){try{M=buildLocal(CPO.prev.c,CPO.prev.as,d.cpoatt).month}catch(e){return toast(e.message)}}
        else{b.disabled=true;const r=await sbc().functions.invoke('client-portal',{body:{mk:d.cpoatt}});b.disabled=false;if(r.error||!r.data||r.data.error)return toast(L('Could not load the attendance','अटेंडेंस नहीं मिली'));M=r.data.month}}
      return clOpenDoc(cpAttDoc(M,v.client,v.org))}
    if(ctx.pv&&(d.cpostar||'cpoout' in d||'cpopw' in d))return toast(L('Preview only','सिर्फ़ झलक'));
    if('cpoout' in d){try{await sbc().auth.signOut({scope:'local'})}catch(e){}location.reload();return}
    if('cpopw' in d)return pwModal();
    if(d.cpostar){const box=b.closest('[data-cporate]'), n=+d.cpostar, id=+box.dataset.cporate;
      openModal(`<h3>${L('Rate the work','काम की रेटिंग दें')}</h3><p style="font-size:22px;color:#c9a227;margin:4px 0">${stars(n)}</p><label>${L('A note (optional)','नोट (ज़रूरी नहीं)')}</label><textarea class="inp" name="note" rows="2" maxlength="500"></textarea><div id="cpoRtE" style="color:var(--bad);font-size:12px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${L('Send','भेजें')}</button></div>`,
        async(f,close,bg)=>{const r=await sbc().rpc('portal_request_rate',{p_id:id,p_rating:n,p_note:f.note.value});if(r.error){bg.querySelector('#cpoRtE').textContent=r.error.message;return}close();toast(L('Thank you','धन्यवाद'));ctx.load()});return}});
  root.addEventListener('change',async ev=>{const t_=ev.target;
    if(t_.matches('[data-cposite]')){ctx.S.site=t_.value;ctx.draw();return}
    if(t_.matches('[data-cpomk]')){ctx.S.mk=t_.value;ctx.load();return}
    if(t_.matches('[data-cpobill]')){if(ctx.pv)return;t_.disabled=true;const r=await sbc().rpc('portal_set_bills',{p_user:t_.dataset.cpobill,p_on:t_.checked});if(r.error){toast(r.error.message);t_.checked=!t_.checked}else toast(L('Saved','सेव हुआ'));ctx.load()}});
  root.addEventListener('submit',async ev=>{const f=ev.target;if(!f.matches('[data-cporeq]'))return;ev.preventDefault();if(ctx.pv)return toast(L('Preview only','सिर्फ़ झलक'));
    const er=f.querySelector('#cpoRqE'), txt=f.text.value.trim();if(txt.length<3){er.textContent=L('Write what you need','लिखें कि क्या चाहिए');return}
    const btn=f.querySelector('button');btn.disabled=true;const r=await sbc().rpc('portal_request_add',{p_site:+f.site.value,p_kind:f.kind.value,p_text:txt});btn.disabled=false;
    if(r.error){er.textContent=r.error.message;return}toast(L('Request sent. The field officer will get it.','अनुरोध भेजा गया। फ़ील्ड ऑफ़िसर को मिलेगा।'));f.reset();ctx.load()})}
function pwModal(){openModal(`<h3>${L('Change password','पासवर्ड बदलें')}</h3><label>${L('New password','नया पासवर्ड')}</label><input class="inp" type="password" name="n" autocomplete="new-password"><label>${L('Repeat the new password','नया पासवर्ड दोबारा')}</label><input class="inp" type="password" name="n2" autocomplete="new-password"><div id="cpoPwE" style="color:var(--bad);font-size:12px;min-height:16px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${t('save')}</button></div>`,
  async(f,close,bg)=>{const n=f.n.value, er=bg.querySelector('#cpoPwE');if(n.length<8||!/[A-Za-z]/.test(n)||!/\d/.test(n))return er.textContent=L('At least 8 characters with letters and digits','कम से कम 8 अक्षर, अक्षर और अंक दोनों');if(n!==f.n2.value)return er.textContent=L('The two passwords are different','दोनों पासवर्ड अलग हैं');
    const r=await sbc().auth.updateUser({password:n});if(r.error)return er.textContent=r.error.message;close();toast(L('Password changed','पासवर्ड बदल गया'))})}

/* ---------- the client logs in: the whole page is the client's screen ---------- */
async function load(){const S=CPO.S;CPO.busy=true;draw();
  try{const r=await sbc().functions.invoke('client-portal',{body:{mk:S.mk||null}});
    if(r.error){let m=r.error.message;try{const j=await r.error.context.json();if(j&&j.error)m=j.error}catch(e){}throw new Error(m)}
    CPO.v=r.data;CPO.err='';if(!S.mk)S.mk=r.data.month.mk}
  catch(e){CPO.err=(e&&e.message)||String(e)}CPO.busy=false;draw()}
function draw(){let root=document.getElementById('cpo');if(!root){root=document.createElement('div');root.id='cpo';document.body.appendChild(root);bind(root,{S:CPO.S,v:()=>CPO.v,draw,load,pv:false})}
  const v=CPO.v;
  if(!v){root.innerHTML=`<div class="cpo-top"><div><small>${L('Client screen','क्लाइंट स्क्रीन')}</small><h2>${e_(CPO.me&&CPO.me.company||'')}</h2></div><button type="button" class="btn btn-s" data-cpoout>${L('Logout','लॉगआउट')}</button></div><div class="cpo-in"><div class="card" style="text-align:center;padding:28px">${CPO.err?`<p style="color:var(--bad)">${e_(CPO.err)}</p><button type="button" class="btn btn-p" onclick="cpoReload()">${L('Try again','दोबारा कोशिश करें')}</button>`:L('Loading…','लोड हो रहा है…')}</div></div>`;return}
  const y=scrollY;root.innerHTML=topHTML(v,true)+(CPO.err?`<div class="cpo-in" style="padding-bottom:0"><div class="card" style="color:var(--bad)">${e_(CPO.err)}</div></div>`:'')+screenHTML(v,CPO.S,false)+(CPO.busy?`<div style="position:fixed;bottom:14px;right:14px" class="pill p-teal">${L('Loading…','लोड हो रहा है…')}</div>`:'');scrollTo(0,y)}
window.cpoReload=()=>load();
window.cpoStart=function(user,me){CPO.me=me;window.LIVE.portal=me;LIVE.on=false;
  if(okLogo(me&&me.logo))ORGS.logo=me.logo;else delete ORGS.logo;
  ['login','app'].forEach(id=>{const x=document.getElementById(id);if(x)x.classList.add('hidden')});
  try{document.title=(me.company||'')+' · '+L('Client screen','क्लाइंट स्क्रीन')}catch(e){}
  draw();load();
  /* the numbers of today change during the day: fetch again every 5 minutes while the page is open */
  clearInterval(CPO.tick);CPO.tick=setInterval(()=>{if(!document.hidden&&!CPO.busy)load()},300000)};

/* ---------- HR's preview: the client's screen built here from the ERP's own data ---------- */
const att=()=>{const o={};try{Object.keys(ATT).forEach(k=>{const a=ATT[k];if(a)o[k]={in:a.in||'',st:a.status||''}})}catch(e){}return o};
function buildLocal(c,as,mk){const emps={}, dz={};DATA.emps.forEach(e=>emps[e.id]={name:e.name,code:e.code,desig:e.desig,mobile:e.mobile||''});(DATA.desigs||[]).forEach(d=>dz[d.id]=d.name);
  const users=(CPO.users[c.id]&&CPO.users[c.id].list)||CPO.demo[c.id]||[];
  return cpBuild({u:as,cli:c,maps:CLMAP,duty:typeof CLDUTY!=='undefined'?CLDUTY:[],mon:typeof CLMON!=='undefined'?CLMON:[],bills:typeof CLBILL!=='undefined'?CLBILL:[],pays:typeof CLPAY!=='undefined'?CLPAY:[],emps,desigs:dz,att:att(),
    reqs:CPO.reqs.filter(r=>+r.cl===+c.id),users,org:{org:ORGS.org,address:ORGS.address,gstin:ORGS.gstin,bank:ORGS.bank,pan:ORGS.pan,stCode:ORGS.stCode,sac:ORGS.sac,lhPhone:ORGS.lhPhone,lhEmail:ORGS.lhEmail,website:ORGS.website,invTerms:ORGS.invTerms},today:T0(),mk})}
function preview(c,as){const P=CPO.prev={c,as,S:{tab:'home',site:'',mk:null},v:null};
  const root=document.createElement('div');root.className='cpo-pv';document.body.appendChild(root);
  const ctx={S:P.S,pv:true,v:()=>P.v,draw:()=>dr(),load:()=>dr()};
  function dr(){try{P.v=buildLocal(c,as,P.S.mk);P.S.mk=P.v.month.mk}catch(e){root.innerHTML=`<div class="cpo-pvbar"><b>${e_(e.message)}</b><button type="button" class="btn btn-s" data-cpopvx>${L('Close','बंद करें')}</button></div>`;return}
    root.innerHTML=`<div class="cpo-pvbar"><span>👁 ${L('Preview: this is what','झलक: यह वही है जो')} <b>${e_(as.name)}</b> (${as.role==='admin'?L('Client Admin','क्लाइंट एडमिन'):L('Site Head','साइट हेड')}) ${L('sees after login. Nothing can be changed here.','लॉगिन के बाद देखेंगे। यहाँ कुछ बदला नहीं जा सकता।')}</span><button type="button" class="btn btn-s" data-cpopvx>${L('Close preview','झलक बंद करें')}</button></div>`+topHTML(P.v,false)+screenHTML(P.v,P.S,true)}
  bind(root,ctx);dr()}

/* ---------- Running Sites › a client › Client logins ---------- */
const canUsers=c=>!!c&&(clIsHR()||+c.fo===+(()=>{try{return me()}catch(e){return 0}})());
const codeOf=c=>String(clCode(c)||'CL').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6)||'CL';
const company=()=>(window.LIVE&&LIVE.client&&LIVE.client.code)||'demo';
const newPw=()=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz', d='23456789', all=a+d, r=n=>{const x=new Uint32Array(1);crypto.getRandomValues(x);return x[0]%n};let s=a[r(a.length)]+d[r(d.length)];while(s.length<10)s+=all[r(all.length)];return s.split('').sort(()=>r(3)-1).join('')};
async function loadUsers(c){const u=CPO.users[c.id]=CPO.users[c.id]||{};if(u.loading)return;u.loading=true;
  const r=await sbc().rpc('portal_users_list',{p_cl:c.id});u.loading=false;u.at=Date.now();if(r.error){u.err=/portal_users_list|does not exist|schema cache|Could not find/i.test(r.error.message||'')?L('Client logins are not switched on yet on the server. They will work once the server part is installed.','क्लाइंट लॉगिन अभी सर्वर पर चालू नहीं हैं। सर्वर वाला हिस्सा लगते ही काम करेंगे।'):r.error.message;u.list=[]}else{u.err='';u.list=r.data||[]}
  if(state.page==='clientlive')render()}
function listOf(c){if(!live())return CPO.demo[c.id]=CPO.demo[c.id]||[];const u=CPO.users[c.id];if(!u||(!u.loading&&Date.now()-(u.at||0)>120000)){loadUsers(c);return null}return u.list||null}
window.cpoUsersHTML=function(c){if(!canUsers(c))return '';const list=listOf(c), ss=clSites(c), sn=ids=>(ids||[]).map(i=>(ss.find(s=>+s.id===+i)||{}).name).filter(Boolean).join(', ')||'—', u=CPO.users[c.id]||{};
  const rows=(list||[]).map(x=>`<tr><td><b>${e_(x.name)}</b><small>${e_(x.mobile)}</small></td><td><b>${e_(x.login_code)}</b><small>${L('Company code','कंपनी कोड')}: ${e_(company().toUpperCase())}</small></td>
    <td><span class="pill ${x.role==='admin'?'p-teal':'p-warn'}">${x.role==='admin'?L('Client Admin','क्लाइंट एडमिन'):L('Site Head','साइट हेड')}</span></td><td>${x.role==='admin'?L('All sites','सभी साइट'):e_(sn(x.sites))}</td>
    <td>${x.role==='admin'||x.bills?L('Yes','हाँ'):L('No','नहीं')}</td><td>${x.last_login?fd(x.last_login):L('Not yet','अभी नहीं')}</td>
    <td>${!x.active?`<span class="pill p-bad">${L('Off','बंद')}</span>`:x.must_change?`<span class="pill p-warn">${L('First password not changed','पहला पासवर्ड नहीं बदला')}</span>`:`<span class="pill p-ok">${L('Active','चालू')}</span>`}</td>
    <td style="text-align:right;white-space:nowrap"><button type="button" class="btn btn-o btn-s" data-cpusee="${e_(x.user_id)}">${L('See as','उनकी नज़र से')}</button> <button type="button" class="btn btn-o btn-s" data-cpuedit="${e_(x.user_id)}">${t('edit')}</button> <button type="button" class="btn btn-o btn-s" data-cpupw="${e_(x.user_id)}">${L('New password','नया पासवर्ड')}</button></td></tr>`).join('');
  return `<div class="card tw" style="min-width:0"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-start"><small style="color:var(--muted);max-width:66ch">${L("The client's people who may log in to the same website. The first password is shown once and is changed at the first sign in. Login: the user id below and the company code.",'क्लाइंट के वे लोग जो इसी वेबसाइट पर लॉगिन कर सकते हैं। पहला पासवर्ड एक बार दिखता है और पहले लॉगिन पर बदलना होता है। लॉगिन: नीचे का यूज़र आईडी और कंपनी कोड।')}</small>
    <div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn btn-o btn-s" data-cpusee="admin">👁 ${L('See as client','क्लाइंट की नज़र से देखें')}</button>${c.active!==false?`<button type="button" class="btn btn-p btn-s" data-cpuadd>+ ${L('Add client login','क्लाइंट लॉगिन जोड़ें')}</button>`:''}</div></div>
    ${u.err?`<p style="color:var(--bad);font-size:13px">${e_(u.err)}</p>`:''}${!live()?`<p style="color:var(--muted);font-size:12px">${L('Sample company: logins made here are not saved on the server.','सैंपल कंपनी: यहाँ बने लॉगिन सर्वर पर सेव नहीं होते।')}</p>`:''}
    <table class="tbl"><thead><tr><th>${L('Name','नाम')}</th><th>${L('Login ID','लॉगिन आईडी')}</th><th>${L('Role','भूमिका')}</th><th>${L('Sites','साइट')}</th><th>${L('Sees bills','बिल देखे')}</th><th>${L('Last login','आख़िरी लॉगिन')}</th><th>${t('status')}</th><th></th></tr></thead><tbody>
    ${list==null?`<tr><td colspan="8" style="text-align:center;color:var(--muted);padding:16px">${L('Loading…','लोड हो रहा है…')}</td></tr>`:rows||`<tr><td colspan="8" style="text-align:center;color:var(--muted);padding:16px">${L('No client login yet','अभी कोई क्लाइंट लॉगिन नहीं')}</td></tr>`}</tbody></table>
    <div style="display:flex;gap:8px;align-items:flex-start;background:color-mix(in srgb,#c9a227 16%,transparent);border-radius:10px;padding:10px 12px;font-size:13px;margin-top:12px"><b>🔒</b><span>${L("A client login can never read ERP data directly: the database blocks it. One server function gives it only its own sites: guard name, post, since when, attendance, bills (when allowed), and the field officer's and supervisor's numbers. Never salary, a guard's mobile, Aadhaar or other clients.",'क्लाइंट लॉगिन ERP का डेटा सीधे कभी नहीं पढ़ सकता: डेटाबेस रोकता है। एक सर्वर फ़ंक्शन उसे सिर्फ़ उसकी साइट देता है: गार्ड का नाम, पद, कब से, अटेंडेंस, बिल (अनुमति हो तो), और फ़ील्ड ऑफ़िसर व सुपरवाइज़र के नंबर। सैलरी, गार्ड का मोबाइल, आधार या दूसरे क्लाइंट कभी नहीं।')}</span></div></div>`};
function userForm(c,x){const ss=clLiveSites(c), role=x?x.role:'site', sel=new Set((x&&x.sites||[]).map(Number));
  return `<label>${L('Name','नाम')} *</label><input class="inp" name="name" maxlength="80" value="${e_(x?x.name:'')}">
   ${x?'':`<label>${L('Mobile (10 digits, becomes the login id)','मोबाइल (10 अंक, यही लॉगिन आईडी बनेगा)')} *</label><input class="inp" name="mobile" inputmode="numeric" maxlength="10">`}
   <label>${L('Role','भूमिका')}</label><select class="inp" name="role"><option value="site" ${role==='site'?'selected':''}>${L('Site Head: own sites only','साइट हेड: सिर्फ़ अपनी साइट')}</option><option value="admin" ${role==='admin'?'selected':''}>${L('Client Admin: all sites and bills','क्लाइंट एडमिन: सभी साइट और बिल')}</option></select>
   <div data-cpusites><label>${L('Sites of the Site Head','साइट हेड की साइट')} *</label>${ss.map(s=>`<label style="display:flex;gap:7px;font-weight:400;margin:4px 0"><input type="checkbox" name="s" value="${s.id}" ${sel.has(+s.id)||(!x&&ss.length===1)?'checked':''}> ${e_(s.name)}</label>`).join('')}
   <label style="display:flex;gap:7px;font-weight:400;margin-top:8px"><input type="checkbox" name="bills" ${x&&x.bills?'checked':''}> ${L('Sees the bills of these sites','इन साइट के बिल देखे')}</label></div>
   ${x?`<label style="display:flex;gap:7px;font-weight:400;margin-top:8px"><input type="checkbox" name="active" ${x.active?'checked':''}> ${L('Login is on','लॉगिन चालू है')}</label>`:''}
   <div id="cpuE" style="color:var(--bad);font-size:12px;min-height:16px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${t('save')}</button></div>`}
function userRead(f){const role=f.role.value, sites=[...f.querySelectorAll('[name=s]:checked')].map(i=>+i.value);
  if(f.name.value.trim().length<2)return[L('Name is needed','नाम ज़रूरी है')];
  if(f.mobile&&!/^[6-9]\d{9}$/.test(f.mobile.value.trim()))return[L('Enter a 10 digit mobile number','10 अंक का मोबाइल नंबर भरें')];
  if(role==='site'&&!sites.length)return[L('Choose the site of the Site Head','साइट हेड की साइट चुनें')];
  return[null,{name:f.name.value.trim(),mobile:f.mobile?f.mobile.value.trim():'',role,sites:role==='admin'?[]:sites,bills:role==='admin'||!!f.bills.checked,active:f.active?f.active.checked:true}]}
const roleToggle=bg=>{const f=bg.querySelector('form'), box=bg.querySelector('[data-cpusites]'), on=()=>{box.style.display=f.role.value==='admin'?'none':''};f.role.onchange=on;on()};
function showPw(login,pw,name){openModal(`<h3>${L('Login details','लॉगिन विवरण')}: ${e_(name)}</h3><p style="font-size:13px;color:var(--muted)">${L('Give these to the person. The password is shown only now; it is changed at the first sign in.','ये उस व्यक्ति को दें। पासवर्ड सिर्फ़ अभी दिख रहा है; पहले लॉगिन पर बदलना होगा।')}</p>
   <div class="card" style="font-size:15px;line-height:1.9"><div>${L('Website','वेबसाइट')}: <b>${e_(location.origin)}</b></div><div>${L('Company code','कंपनी कोड')}: <b>${e_(company().toUpperCase())}</b></div><div>${L('User id','यूज़र आईडी')}: <b>${e_(login)}</b></div><div>${L('Password','पासवर्ड')}: <b style="font-family:monospace">${e_(pw)}</b></div></div>
   <div class="acts"><button type="button" class="btn btn-o" data-cpucopy>${L('Copy','कॉपी')}</button><button type="button" class="btn btn-p" data-close>${L('Done','हो गया')}</button></div>`,(f,c)=>c());
  const b=document.querySelector('.modal-bg [data-cpucopy]');if(b)b.onclick=()=>{try{navigator.clipboard.writeText(`${location.origin}\nCompany code: ${company().toUpperCase()}\nUser id: ${login}\nPassword: ${pw}`);toast(L('Copied','कॉपी हुआ'))}catch(e){}}}
function addUser(c){openModal(`<h3>${L('Add client login','क्लाइंट लॉगिन जोड़ें')} · ${e_(c.name)}</h3>`+userForm(c,null),async(f,close,bg)=>{const [er,v]=userRead(f), E=bg.querySelector('#cpuE');if(er)return E.textContent=er;
    const pw=newPw(), code=codeOf(c), login=code+'-'+v.mobile;
    if(!live()){const L_=CPO.demo[c.id]=CPO.demo[c.id]||[];if(L_.some(x=>x.login_code===login))return E.textContent=L('This mobile already has a login for this client','इस मोबाइल का इस क्लाइंट के लिए लॉगिन पहले से है');L_.push({user_id:'demo-'+Date.now(),name:v.name,mobile:v.mobile,role:v.role,sites:v.sites,bills:v.bills,active:true,must_change:true,login_code:login,last_login:null});close();render();return showPw(login,pw,v.name)}
    const btn=f.querySelector('.btn-p');btn.disabled=true;
    const r=await sbc().rpc('portal_user_add',{p_cl:c.id,p_code:code,p_name:v.name,p_mobile:v.mobile,p_role:v.role,p_sites:v.sites,p_bills:v.bills,p_password:pw});btn.disabled=false;
    if(r.error)return E.textContent=r.error.message;close();try{audit('Running Sites','Client login added',c.name,login)}catch(e){}showPw(login,pw,v.name);loadUsers(c)});roleToggle(document.querySelector('.modal-bg:last-of-type'))}
function editUser(c,x){openModal(`<h3>${e_(x.name)} · ${e_(x.login_code)}</h3>`+userForm(c,x),async(f,close,bg)=>{const [er,v]=userRead(f), E=bg.querySelector('#cpuE');if(er)return E.textContent=er;
    if(!live()){Object.assign(x,{name:v.name,role:v.role,sites:v.sites,bills:v.bills,active:v.active});close();render();return}
    const r=await sbc().rpc('portal_user_set',{p_user:x.user_id,p_name:v.name,p_role:v.role,p_sites:v.sites,p_bills:v.bills,p_active:v.active});if(r.error)return E.textContent=r.error.message;close();toast(L('Saved','सेव हुआ'));loadUsers(c)});roleToggle(document.querySelector('.modal-bg:last-of-type'))}
async function resetPw(c,x){if(!confirm(L('Make a new password for','नया पासवर्ड बनाएँ')+' '+x.name+'?'))return;const pw=newPw();
  if(live()){const r=await sbc().rpc('portal_user_password',{p_user:x.user_id,p_password:pw});if(r.error)return toast(r.error.message);loadUsers(c)}else x.must_change=true;showPw(x.login_code,pw,x.name)}
document.addEventListener('click',ev=>{if(state.page!=='clientlive')return;const b=ev.target.closest('[data-cpuadd],[data-cpuedit],[data-cpupw],[data-cpusee]');if(!b)return;const c=CLCLI.find(x=>+x.id===+clState.cid);if(!canUsers(c))return;const d=b.dataset, list=listOf(c)||[], x=list.find(y=>String(y.user_id)===String(d.cpuedit||d.cpupw||d.cpusee));
  if('cpuadd' in d)return addUser(c);
  if(d.cpuedit&&x)return editUser(c,x);
  if(d.cpupw&&x)return resetPw(c,x);
  if(d.cpusee==='admin')return preview(c,{role:'admin',sites:[],bills:true,name:L('Client Admin','क्लाइंट एडमिन')});
  if(d.cpusee&&x)return preview(c,{role:x.role,sites:x.sites||[],bills:x.role==='admin'||x.bills,name:x.name})});

/* ---------- client requests -> Support Hub tickets ---------- */
const ROLE_IDS=[['ROL-CPR1','Client request: site field officer'],['ROL-CPR2','Client request: branch head'],['ROL-CPR3','Client request: HR']];
function ensure(){try{
  ROLE_IDS.forEach(([id,name])=>{if(!ROLES.some(r=>r.id===id))ROLES.push({id,name,desc:'Support Hub',st:'Active',maps:[]})});
  let s=SUPSUB.find(x=>x.tag==='cpr');
  if(!s){s={id:9001,desk:'admin',name:'Client request (from the client screen)',hi:'क्लाइंट का अनुरोध (क्लाइंट स्क्रीन से)',tag:'cpr',active:false,prioTat:true,anon:false,against:false,levels:[{role:'ROL-CPR1',tat:4},{role:'ROL-CPR2',tat:5},{role:'ROL-CPR3',tat:6}]};SUPSUB.push(s)}
  return s}catch(e){return null}}
window.cpoEnsure=ensure;
/* who works on a client request: the people HR mapped to the three roles, else the site's field officer, then the officer's manager, then HR */
try{const _sh=supHolders;supHolders=function(t,lvl){const s=supSub(t.sub);if(!s||s.tag!=='cpr')return _sh.apply(this,arguments);
  const x=t.cpr||CPO.ctx||{}, c=CLCLI.find(y=>+y.id===+x.cl), hr=(()=>{try{return hrId()}catch(e){return 0}})();
  let r=[];try{r=roleHolders(s.levels[lvl].role,c?{branch:c.branch}:null)}catch(e){}if(r.length)return r;
  const fo=c?clSiteFo(c,clSiteOf(c,x.site)):0;
  if(lvl===0)return [fo||hr].filter(Boolean);
  if(lvl===1){const e=fo&&empById(fo), m=e&&+e.mgr;return [m||hr].filter(Boolean)}
  return [hr].filter(Boolean)}}catch(e){console.warn('client requests',e)}
const mayWork=()=>{try{if(!live()||LIVE.support||LIVE.platform)return false;if(clIsHR())return true;const m=+me();return CLCLI.some(c=>c.active!==false&&(+c.fo===m||clSites(c).some(s=>+s.fo===m)))}catch(e){return false}};
const replyOf=t=>t.res||((t.log||[]).filter(l=>l.kind==='pub'&&l.act==='Replied'&&l.note).pop()||{}).note||'';
async function sweep(force){if(CPO.sweeping||!mayWork())return 0;if(!force&&Date.now()-CPO.sweepAt<180000)return 0;CPO.sweeping=true;CPO.sweepAt=Date.now();let n=0;
  try{const s=ensure();if(!s)return 0;const r=await sbc().rpc('portal_requests_erp');if(r.error)throw r.error;CPO.reqs=r.data||[];
    for(const q of CPO.reqs){const c=CLCLI.find(y=>+y.id===+q.cl);if(!c)continue;
      if(!q.ticket){const id=++seq, cl=await sbc().rpc('portal_request_sync',{p_id:q.id,p_ticket:id,p_ticket_no:null,p_status:'New',p_reply:null,p_rating_synced:null});if(cl.error)continue;
        const site=clSiteOf(c,q.site), fo=clSiteFo(c,site)||(()=>{try{return hrId()}catch(e){return 0}})();
        CPO.ctx={cl:c.id,site:q.site};let t;
        try{t=supCreate({sub:s.id,prio:q.kind==='replace'||q.kind==='late'?'High':'Medium',subject:`${L(...(KIND[q.kind]||KIND.other))}: ${c.name} · ${site?site.name:''}`.slice(0,140),desc:`${q.text}\n\n${L('From the client screen','क्लाइंट स्क्रीन से')}: ${q.by_name} · ${c.name}${site?' · '+site.name:''}`,by:fo,raisedBy:fo})}finally{CPO.ctx=null}
        t.id=id;t.cpr={id:q.id,cl:c.id,site:q.site,name:q.by_name};
        await sbc().rpc('portal_request_sync',{p_id:q.id,p_ticket:id,p_ticket_no:t.no,p_status:t.status,p_reply:null,p_rating_synced:null});q.ticket=id;q.ticket_no=t.no;q.status=t.status;n++;continue}
      const t=SUPT.find(x=>+x.id===+q.ticket);if(!t)continue;
      let rs_=null;if(q.rating&&!q.rating_synced){t.rating={stars:q.rating,comment:q.rating_note||'',at:T0(),client:true};t.log.push({at:nowTs(),by:q.by_name+' ('+L('client','क्लाइंट')+')',act:'Rated',note:stars(q.rating)+(q.rating_note?' · '+q.rating_note:''),kind:'sys'});
        if(t.status==='Resolved'){t.status='Closed';t.closedAt=nowTs()}rs_=true;n++}
      const rep=replyOf(t);if(rs_||t.status!==q.status||(rep||'')!==(q.reply||'')||t.no!==q.ticket_no){const u=await sbc().rpc('portal_request_sync',{p_id:q.id,p_ticket:q.ticket,p_ticket_no:t.no,p_status:t.status,p_reply:rep||null,p_rating_synced:rs_});if(!u.error){q.status=t.status;q.reply=rep}}}
    if(n)try{render()}catch(e){}}
  catch(e){console.warn('client requests',e)}finally{CPO.sweeping=false}return n}
window.cpoSweep=sweep;
try{SCHEDJOBS.push(['Client requests to Support Hub tickets','क्लाइंट अनुरोध से सपोर्ट हब टिकट',()=>{sweep(true);return 0}])}catch(e){}
/* keep the client-request setup in place, and look for new requests now and then while the ERP is open */
try{const _r=render;render=function(){ensure();const out=_r.apply(this,arguments);if(live()&&!CPO.sweeping&&Date.now()-CPO.sweepAt>180000)setTimeout(()=>sweep(false),1500);return out}}catch(e){}
setInterval(()=>{if(!document.hidden)sweep(false)},300000);
})();
