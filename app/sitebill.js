/* Running Sites: the attendance of each client site, the monthly bill and the payments.
   Attendance: a guard counts for a client on the days he is mapped there. His duty comes from Time Office (P = 1, half day = 0.5);
   the field officer can mark P or A himself where there is no machine (a click on the day, or "Today" on the phone).
   A relief guard who covers someone's off or absence adds a duty (R); an extra guard the client asked for is an extra duty (X).
   A day counts at most the strength: duty done = sum of min(strength, guards present + relief) over the days.
   The field officer submits the month, HR locks it. The bill is made only from a locked month (its numbers are frozen at the lock).
   Bill: contract (strength x rate; pro-rata when billing starts in the month) - short duties x (rate / divisor) + extra duties x (rate / divisor),
   then GST 18% (CGST + SGST, or IGST), then the TDS the client cuts.
   Sites: all of this is counted post by post on each site (strength and rate of the post); the month is locked for the whole client.
   The client setting "Bill" makes one invoice with site-wise lines (default) or a separate invoice for each site. The number is given at approval: CODE/BRANCH/FY/0001, one series per branch and year.
   Payments: each payment (with the TDS cut) goes to the oldest open bills first. Sent bills not paid by the due date remind the field officer and HR. */
var CLDUTY=[], CLMON=[], CLBILL=[], CLPAY=[];
(function(){
const T0=()=>TODAY_S, ad=(d,n)=>addD(d,n);
const dd=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
const fd=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||'');return m?`${m[3]}/${m[2]}/${m[1].slice(2)}`:'—'};
const r2=n=>Math.round((+n||0)*100)/100;
const rs=n=>'₹'+Math.round(+n||0).toLocaleString('en-IN');
const rs2=n=>'₹'+(+n||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const e_=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2=n=>String(n).padStart(2,'0'), p4=n=>String(n).padStart(4,'0');
const empOf=id=>DATA.emps.find(e=>+e.id===+id);
const cliOf=id=>CLCLI.find(c=>+c.id===+id);
const brName=id=>{try{return nm('branches',id)}catch(e){return ''}};
const meId=()=>{try{return +me()}catch(e){return 0}};
const isHR=()=>window.clIsHR?clIsHR():['admin','hr'].includes(state.role);
const canMap=c=>!!c&&(window.clCanMap?clCanMap(c):isHR());
const seeCli=c=>!!c&&(window.clSeeCli?clSeeCli(c):isHR());
const mapsOn=(cid,d)=>window.clMapsOn?clMapsOn(cid,d):[];
const tdsOf=c=>window.clTdsOf?clTdsOf(c):(c.tds===true?2:(+c.tds||0));
const codeOf=c=>window.clCode?clCode(c):'CL';
const dmo=mk=>monthDays(mk);
const mkName=mk=>{try{return mkP(mk)}catch(e){return mk}};
const prevMk=mk=>{const y=+mk.slice(0,4), m=+mk.slice(5,7);return m===1?`${y-1}-12`:`${y}-${p2(m-1)}`};
const mkList=()=>{const out=[];let m=curMk();for(let i=0;i<13;i++){out.push(m);m=prevMk(m)}return out};
const S={amk:null,bmk:null,rq:'',rk:'R',rd:'',asite:null,rsite:null,rpost:null};
try{window.viewReset(S)}catch(e){}
const wdN=d=>['Su','Mo','Tu','We','Th','Fr','Sa'][new Date(d+'T00:00:00Z').getUTCDay()];

/* ---------- the month of a client: open, submitted or locked ---------- */
const monOf=(cid,mk)=>CLMON.find(x=>+x.cl===+cid&&x.mk===mk);
const stOf=(cid,mk)=>{const m=monOf(cid,mk);return m&&m.st?m.st:'open'};
const stPill=st=>st==='lock'?`<span class="pill p-ok">${L('Locked','लॉक')}</span>`:st==='sub'?`<span class="pill p-teal">${L('Submitted','सबमिट')}</span>`:`<span class="pill">${L('Open','खुला')}</span>`;

/* ---------- sites and posts (from clientlive.js) ---------- */
const sitesOf=c=>window.clSites?clSites(c):[{id:0,name:'',posts:[{id:0,desig:'',str:+c.str||0,rate:+c.rate||0}]}];
const siteOf=(c,id)=>window.clSiteOf?clSiteOf(c,id):sitesOf(c)[0];
const postsOf=s=>window.clPosts?clPosts(s):(s.posts||[]);
const postOf=(s,m,e)=>window.clPostOf?clPostOf(s,m,e):postsOf(s)[0];
const pName=p=>window.clPostName?clPostName(p):'';
const canSite=(c,s)=>!!c&&(window.clCanSite?clCanSite(c,s):canMap(c));
const multiOf=c=>sitesOf(c).length>1;

/* ---------- the duty count of a client in a month ----------
   Counted slot by slot: a slot is a post on a site. A day of a slot counts at most its strength (guards present + relief),
   inside the days the site runs (from its start to its last day). Short = needed - done, summed over the slots. */
const manOf=(cid,eid,d)=>CLDUTY.find(x=>+x.cl===+cid&&+x.emp===+eid&&x.d===d&&(x.k==='P'||x.k==='A'||x.k==='WO'));
function calc(c,mk){
  const first=mk+'-01', last=mk+'-'+p2(dmo(mk)), st0=c.start||c.from||first, from=st0>first?st0:first, to=last<T0()?last:T0();
  const dates=[];for(let d=from;d<=to;d=ad(d,1))dates.push(d);
  const full=dmo(mk), bdays=from<=last?dd(from,last)+1:0;
  const slots=[], SL={};sitesOf(c).forEach(s=>{const a=[first,st0,s.from||''].sort().pop(), b=s.active===false&&s.to?(s.to<last?s.to:last):last, bd=a<=b?dd(a,b)+1:0;
    postsOf(s).forEach(p=>{const x={key:s.id+'|'+p.id,s,p,site:s.id,siteName:s.name||'',post:p.id,postName:pName(p),str:+p.str||0,rate:+p.rate||0,a,b,bdays:bd,req:0,done:0,extra:0,day:{}};dates.forEach(d=>x.day[d]={v:0,r:0,x:0});slots.push(x);SL[x.key]=x})});
  const slotFor=(m,e)=>{const s=siteOf(c,m&&m.site), p=postOf(s,m,e);return SL[s.id+'|'+p.id]||slots[0]};
  const mapDay={}, ids=[];dates.forEach(d=>{const o={};mapsOn(c.id,d).forEach(m=>{o[+m.emp]=m;if(!ids.includes(+m.emp))ids.push(+m.emp)});mapDay[d]=o});
  const emps=ids.map(empOf).filter(Boolean), gi={};emps.forEach((e,i)=>gi[+e.id]=i);
  let g={rows:[],has:[]};try{if(emps.length&&dates.length)g=agGrid(emps,dates[0],dates[dates.length-1])}catch(e){}
  const rk={}, rows=[];
  emps.forEach(e=>dates.forEach((d,j)=>{const m=mapDay[d][+e.id];if(!m)return;const sl=slotFor(m,e), k=e.id+'|'+(sl?sl.site:0);
    let r=rk[k];if(!r){r=rk[k]={e,site:sl?sl.site:0,siteName:sl?sl.siteName:'',post:sl?sl.postName:'',cells:dates.map(()=>({on:false})),duty:0,ab:0};rows.push(r)}
    const tc=(g.rows[gi[+e.id]]&&g.rows[gi[+e.id]].cells[j])||{c:''}, man=manOf(c.id,e.id,d), on=man&&!man.off, code=on?man.k:tc.c, v=code==='P'?1:code==='HD'?.5:0;
    if(sl)sl.day[d].v+=v;r.duty+=v;if(code==='A')r.ab++;r.cells[j]={on:true,code,man:!!on,v,d}}));
  const act=k=>CLDUTY.filter(x=>!x.off&&x.k===k&&+x.cl===+c.id&&x.d>=from&&x.d<=to);
  const grp=k=>{const m={};act(k).forEach(x=>{const e=empOf(x.emp)||{id:x.emp,name:'?',code:''}, sl=slotFor({site:x.site,post:x.post},e), kk=x.emp+'|'+(sl?sl.site:0);
    (m[kk]=m[kk]||{e,site:sl?sl.site:0,siteName:sl?sl.siteName:'',days:{},n:0,ids:[]});m[kk].days[x.d]=(m[kk].days[x.d]||0)+1;m[kk].n++;m[kk].ids.push(x.id);if(sl&&sl.day[x.d])sl.day[x.d][k==='R'?'r':'x']++});return Object.values(m)};
  const relief=grp('R'), extra=grp('X');
  slots.forEach(x=>{dates.forEach(d=>{const y=x.day[d];x.extra+=y.x;if(d<x.a||d>x.b)return;x.req+=x.str;x.done+=Math.min(x.str,y.v+y.r)});x.done=r2(x.done);x.short=r2(Math.max(0,x.req-x.done))});
  const sum=(k,xs)=>r2((xs||slots).reduce((a,x)=>a+x[k],0)), runs=slots.filter(x=>x.bdays>0);
  const req=sum('req'), done=sum('done');
  return{mk,dates,rows,relief,extra,slots,req,done,short:r2(Math.max(0,req-done)),extra_:sum('extra'),str:sum('str',runs),bdays,full,partial:bdays<full,has:g.has||[]}}
/* the same numbers for one site (or all, when sid is null) */
function part(K,sid){if(sid==null)return K;const xs=K.slots.filter(x=>+x.site===+sid), sum=k=>r2(xs.reduce((a,x)=>a+x[k],0)), req=sum('req'), done=sum('done');
  return{...K,slots:xs,rows:K.rows.filter(r=>+r.site===+sid),relief:K.relief.filter(r=>+r.site===+sid),extra:K.extra.filter(r=>+r.site===+sid),req,done,short:r2(Math.max(0,req-done)),extra_:sum('extra'),str:r2(xs.filter(x=>x.bdays>0).reduce((a,x)=>a+x.str,0))}}
window.slCalc=calc;window.slSitesOf=sitesOf;window.slCanSite=canSite;
const snapOf=K=>({req:K.req,done:K.done,short:K.short,extra:K.extra_,str:K.str,bdays:K.bdays,full:K.full,days:K.dates.length,at:T0(),
  slots:K.slots.map(x=>({site:x.site,siteName:x.siteName,post:x.post,postName:x.postName,str:x.str,rate:x.rate,bdays:x.bdays,req:x.req,done:x.done,short:x.short,extra:x.extra})),
  rows:K.rows.map(r=>({emp:+r.e.id,name:r.e.name,code:r.e.code,site:r.site,siteName:r.siteName,post:r.post,duty:r.duty,ab:r.ab})),
  relief:K.relief.map(r=>({emp:+r.e.id,name:r.e.name,code:r.e.code,site:r.site,siteName:r.siteName,n:r.n})),extraRows:K.extra.map(r=>({emp:+r.e.id,name:r.e.name,code:r.e.code,site:r.site,siteName:r.siteName,n:r.n}))});

/* ---------- the bill from the frozen month ----------
   One line per post of each site. The rate is the post's rate now (as the client's rate was before sites); a post removed since the lock keeps the locked rate.
   sid: the bill of one site (a bill for each site); null: one bill for the whole client. A month locked before sites has no slots: one line, the client's rate. */
const rateNow=(c,x)=>{const s=sitesOf(c).find(y=>+y.id===+x.site), p=s&&postsOf(s).find(q=>+q.id===+x.post);return p?+p.rate||0:(x.rate!=null?+x.rate:+c.rate||0)};
function billCalc(c,sn,sid){const full=sn.full, div=c.div==='30'?30:c.div==='26'?26:full, cut=c.abs!==false, ext=c.ext!==false;
  let xs=sn.slots&&sn.slots.length?sn.slots:[{site:null,siteName:'',post:null,postName:'',str:sn.str,rate:+c.rate||0,bdays:sn.bdays,short:sn.short,extra:sn.extra}];
  if(sid!=null)xs=xs.filter(x=>x.site!=null&&+x.site===+sid);
  const lines=xs.filter(x=>(x.bdays>0&&x.str)||x.short||x.extra).map(x=>{const rate=x.site==null?+c.rate||0:rateNow(c,x), per=div?rate/div:0, bd=x.bdays==null?sn.bdays:x.bdays, contract=bd<full?x.str*per*bd:x.str*rate, shortAmt=cut?x.short*per:0, extraAmt=ext?x.extra*per:0;
    return{site:x.site,siteName:x.siteName||'',post:x.post,postName:x.postName||'',str:x.str,rate,per:r2(per),bdays:bd,contract:r2(contract),short:x.short,shortAmt:r2(shortAmt),extra:x.extra,extraAmt:r2(extraAmt)}});
  const sum=k=>r2(lines.reduce((a,l)=>a+(+l[k]||0),0)), one=lines.length===1?lines[0]:null;
  const contract=sum('contract'), shortAmt=sum('shortAmt'), extraAmt=sum('extraAmt'), taxable=r2(contract-shortAmt+extraAmt), gst=c.gst?r2(taxable*.18):0, total=Math.round(taxable+gst), tr=tdsOf(c), tds=Math.round(taxable*tr/100);
  return{rate:one?one.rate:(+c.rate||0),div,per:one?one.per:r2(div?(+c.rate||0)/div:0),str:sum('str'),bdays:one?one.bdays:sn.bdays,full,contract,short:sum('short'),shortAmt,cut,extra:sum('extra'),extraAmt,ext,taxable,gstOn:!!c.gst,igst:!!c.igst,gst,total,tdsRate:tr,tds,net:total-tds,lines,site:sid==null?null:+sid,siteName:sid==null?'':((sitesOf(c).find(y=>+y.id===+sid)||{}).name||(xs[0]||{}).siteName||'')}}
const billsOf=cid=>CLBILL.filter(b=>+b.cl===+cid);
/* the live bill of a month: sid null = the one bill of the client, a site id = the bill of that site */
const curBill=(cid,mk,sid)=>CLBILL.find(b=>+b.cl===+cid&&b.mk===mk&&b.st!=='old'&&(sid==null?b.site==null:b.site!=null&&+b.site===+sid));
const monBills=(cid,mk)=>CLBILL.filter(b=>+b.cl===+cid&&b.mk===mk&&b.st!=='old');
/* what bills a locked month should have: one, or one for each site that has something to bill */
const unitsOf=(c,sn)=>{if(c.bmode!=='site')return[null];const xs=sn&&sn.slots&&sn.slots.length?sn.slots:null;if(!xs)return[null];
  const ids=[];xs.forEach(x=>{if(((x.bdays>0&&x.str)||x.short||x.extra)&&!ids.includes(+x.site))ids.push(+x.site)});return ids.length?ids:[null]};
const unitName=(c,sid)=>sid==null?'':((sitesOf(c).find(s=>+s.id===+sid)||{}).name||'');
const fyOf=d=>{const y=+d.slice(0,4), m=+d.slice(5,7), s=m>=4?y:y-1;return `${String(s).slice(2)}-${String(s+1).slice(2)}`};
const brCode=c=>(brName(c.branch)||'BR').replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase()||'BR';
function nextNo(c,date){const br=brCode(c), fy=fyOf(date), mid=`/${br}/${fy}/`;let n=0;
  CLBILL.forEach(b=>{if(b.no&&b.no.includes(mid)){const k=+(/(\d+)$/.exec(b.no)||[])[1]||0;if(k>n)n=k}});return `${codeOf(c)}${mid}${p4(n+1)}`}
/* payments go to the oldest open bills first; what is left over is an advance */
function allocs(cid){const out={adv:0}, bs=billsOf(cid).filter(b=>b.st==='appr'||b.st==='sent').sort((a,b)=>a.mk<b.mk?-1:a.mk>b.mk?1:a.id-b.id), left=bs.map(b=>({b,o:b.calc.total}));
  CLPAY.filter(p=>+p.cl===+cid).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.id-b.id).forEach(p=>{let v=(+p.amt||0)+(+p.tds||0);const own=p.bill!=null&&left.find(x=>+x.b.id===+p.bill);if(own&&own.o>0){const u=Math.min(v,own.o);own.o-=u;v-=u;out[own.b.id]=(out[own.b.id]||0)+u}left.forEach(x=>{if(v<=0||x.o<=0)return;const u=Math.min(v,x.o);x.o-=u;v-=u;out[x.b.id]=(out[x.b.id]||0)+u});out.adv+=v});
  return out}
const outOf=(b,al)=>b.st==='appr'||b.st==='sent'?Math.max(0,r2(b.calc.total-((al||allocs(b.cl))[b.id]||0))):0;
function bStat(b,al){if(b.st==='old')return['old',L('Replaced','बदला गया'),''];if(b.st==='draft')return['draft',L('Draft','ड्राफ़्ट'),'p-warn'];
  const o=outOf(b,al);if(o<=0)return['paid',L('Paid','मिल गया'),'p-ok'];const got=b.calc.total-o;
  if(b.st==='sent'&&b.due&&b.due<T0())return['due',got>0?L('Overdue · part paid','बकाया · कुछ मिला'):L('Overdue','बकाया'),'p-bad'];
  if(got>0)return['part',L('Part paid','कुछ मिला'),'p-teal'];return b.st==='sent'?['sent',L('Sent','भेजा'),'p-teal']:['appr',L('Approved','मंज़ूर'),'p-teal']}

/* ---------- Attendance tab ---------- */
/* the client's approval of the month (client portal), or HR's note when the client approved outside the portal */
const fdt_=x=>{x=String(x||'');return x?fd(x.slice(0,10))+(x.length>10?' '+x.slice(11,16):''):''};
function capPill(mon,st){if(!mon)return '';
  if(mon.cap)return `<span class="pill p-ok" title="${e_(L('The client ticked the declaration','क्लाइंट ने घोषणा पर टिक किया'))}">${L('Client approved','क्लाइंट ने मंज़ूर किया')}: ${e_(mon.cap.by||'')} · ${fdt_(mon.cap.at)}</span>`;
  if(mon.capOff)return `<span class="pill p-gray" title="${e_(mon.capOff.note||'')}">${L('Approved outside the portal','पोर्टल के बाहर मंज़ूर')}: ${e_(mon.capOff.note||'')}</span>`;
  return st==='sub'?`<span class="pill p-warn">${L('Waiting for client approval','क्लाइंट की मंज़ूरी बाकी')}</span>`:''}
function attHTML(c){const ms=mkList(), mk=ms.includes(S.amk)?S.amk:curMk(), st=stOf(c.id,mk), mon=monOf(c.id,mk), H=isHR();
  const E=canMap(c)&&(st==='open'||(st==='sub'&&H)), KA=calc(c,mk), past=mk<curMk(), ss=sitesOf(c), many=ss.length>1;
  const sid=many&&S.asite!=null&&S.asite!==''&&ss.some(x=>+x.id===+S.asite)?+S.asite:null, K=part(KA,sid), Es=x=>E&&canSite(c,siteOf(c,x));
  const k=(lab,v,sub,col)=>`<div class="card pc-k" style="padding:10px 14px;margin:0;border-top:3px solid ${col||'var(--teal)'}"><small style="color:var(--muted)">${lab}</small><b style="display:block;font-size:22px;line-height:1.2">${v}</b><small style="color:var(--muted)">${sub||''}</small></div>`;
  const sn=mon&&mon.snap, moved=st==='lock'&&sn&&(sn.done!==KA.done||sn.extra!==KA.extra_||sn.req!==KA.req);
  const cls=x=>!x.on?'sb-x':x.code==='P'?'sb-p':x.code==='HD'?'sb-h':x.code==='A'?'sb-a':x.code==='WO'||x.code==='H'?'sb-w':x.code==='LV'||x.code==='LWP'?'sb-l':'sb-n';
  const txt=x=>!x.on?'–':x.code==='WO'?'WO':x.code||'·';
  const cnt=d=>K.slots.reduce((a,x)=>a+(d<x.a||d>x.b?0:Math.min(x.str,x.day[d].v+x.day[d].r)),0), need=d=>K.slots.reduce((a,x)=>a+(d<x.a||d>x.b?0:x.str),0);
  const nc=K.dates.length+3, head=`<tr><th class="n">${L('Guard','गार्ड')}</th>${K.dates.map(d=>`<th class="${d===T0()?'sb-td':''}">${+d.slice(8)}<br><small>${wdN(d)}</small></th>`).join('')}<th>${L('Duty','ड्यूटी')}</th><th>A</th></tr>`;
  const groups=(sid!=null?ss.filter(x=>+x.id===sid):ss).map(x=>({s:x,rows:K.rows.filter(r=>+r.site===+x.id),relief:K.relief.filter(r=>+r.site===+x.id),extra:K.extra.filter(r=>+r.site===+x.id)})).filter(g=>g.rows.length||g.relief.length||g.extra.length);
  const body=groups.map(g=>(many?`<tr class="sb-st"><td class="n" colspan="${nc}">${e_(g.s.name)} <small>${postsOf(g.s).map(p=>e_(pName(p))+' '+(+p.str||0)).join(' · ')}</small></td></tr>`:'')
   +g.rows.map(r=>`<tr><td class="n"><b>${e_(r.e.name)}</b><small>${e_(r.e.code||'')}${postsOf(g.s).length>1?' · '+e_(r.post):''}</small></td>${r.cells.map(x=>`<td class="${cls(x)}${x.man?' sb-m':''}${x.on&&x.d===T0()?' sb-td':''}"${Es(r.site)&&x.on?` data-clcell="${r.e.id}|${x.d}" title="${L('Click: P → A → as per Time Office','क्लिक: P → A → टाइम ऑफ़िस के अनुसार')}"`:''}>${txt(x)}</td>`).join('')}<td><b>${r.duty}</b></td><td>${r.ab||''}</td></tr>`).join('')
   +g.relief.map(r=>`<tr><td class="n"><b>${e_(r.e.name)}</b><small>${L('Relief','रिलीवर')} · ${e_(r.e.code||'')}</small></td>${K.dates.map(d=>`<td class="${r.days[d]?'sb-r':'sb-x'}">${r.days[d]?'R':'·'}</td>`).join('')}<td><b>${r.n}</b></td><td></td></tr>`).join('')
   +g.extra.map(r=>`<tr><td class="n"><b>${e_(r.e.name)}</b><small>${L('Extra duty','एक्स्ट्रा ड्यूटी')} · ${e_(r.e.code||'')}</small></td>${K.dates.map(d=>`<td class="${r.days[d]?'sb-d':'sb-x'}">${r.days[d]?'X':'·'}</td>`).join('')}<td><b>${r.n}</b></td><td></td></tr>`).join('')).join('')
   +`<tr class="sb-tot"><td class="n">${L('Counted','गिनी गई')}</td>${K.dates.map(d=>{const v=r2(cnt(d));return `<td class="${v<need(d)?'sb-a':''}">${v}</td>`}).join('')}<td>${K.done}</td><td></td></tr>`;
  const today=E&&mk===curMk()?mapsOn(c.id,T0()).filter(m=>(sid==null||+siteOf(c,m.site).id===sid)&&canSite(c,siteOf(c,m.site))).map(m=>({e:empOf(m.emp),s:siteOf(c,m.site)})).filter(x=>x.e):[];
  const entries=CLDUTY.filter(x=>!x.off&&(x.k==='R'||x.k==='X')&&+x.cl===+c.id&&x.d.slice(0,7)===mk&&(sid==null||+siteOf(c,x.site).id===sid)).sort((a,b)=>a.d<b.d?1:-1);
  const note=(()=>{try{return agNote({has:K.has})}catch(e){return ''}})();
  const mySites=ss.filter(x=>x.active!==false&&canSite(c,x)), rs_=mySites.find(x=>+x.id===+(S.rsite!=null?S.rsite:sid))||mySites[0], rps=rs_?postsOf(rs_):[];
  const days=K.dates.length?K.dates:KA.dates;
  return `<div class="tools"><select class="inp" data-clamk style="max-width:170px">${ms.map(m=>`<option value="${m}" ${m===mk?'selected':''}>${mkName(m)}</option>`).join('')}</select>${many?`<select class="inp" data-clasite style="max-width:200px"><option value="">${L('All sites','सभी साइट')}</option>${ss.map(x=>`<option value="${x.id}" ${sid===+x.id?'selected':''}>${e_(x.name)}</option>`).join('')}</select>`:''}${stPill(st)}
   ${mon&&mon.subBy&&st!=='open'?`<small style="color:var(--muted)">${L('Submitted by','सबमिट')}: ${e_((empOf(mon.subBy)||{}).name||'')} · ${fd(mon.subAt)}</small>`:''}
   ${capPill(mon,st)}<span class="grow"></span>
   ${st==='open'&&canMap(c)&&past?`<button class="btn btn-p btn-s" data-clsub>${L('Submit month','महीना सबमिट करें')}</button>`:''}
   ${H&&st!=='lock'&&past?`<button class="btn ${mon&&mon.cap?'btn-p':'btn-o'} btn-s" data-cllock>${mon&&mon.cap?L('Lock for billing','बिलिंग के लिए लॉक करें'):L('Lock without client approval','क्लाइंट मंज़ूरी के बिना लॉक')}</button>`:''}
   ${H&&st!=='open'?`<button class="btn btn-o btn-s" data-clunlock>${st==='sub'?L('Send back','वापस भेजें'):L('Unlock','अनलॉक')}</button>`:''}</div>
  ${!past?`<small style="color:var(--muted);display:block;margin:-4px 0 8px">${L('Days up to today. The month is submitted and locked after it ends.','आज तक के दिन। महीना ख़त्म होने के बाद सबमिट और लॉक होगा।')}</small>`:''}
  ${many?`<small style="color:var(--muted);display:block;margin:-4px 0 8px">${L('The month is submitted and locked for the whole client, all sites together.','महीना पूरे क्लाइंट का, सभी साइट एक साथ, सबमिट और लॉक होता है।')}</small>`:''}
  ${moved?`<p class="pill p-warn" style="display:block;white-space:normal;margin:0 0 10px">${L(`Attendance changed after the lock (locked: ${sn.done} duty, now: ${KA.done}). The bill uses the locked numbers; unlock and lock again to use the new ones.`,`लॉक के बाद अटेंडेंस बदली (लॉक: ${sn.done} ड्यूटी, अब: ${KA.done})। बिल लॉक वाली संख्या से बनेगा; नई संख्या के लिए अनलॉक करके फिर लॉक करें।`)}</p>`:''}
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(9em,1fr));gap:10px;margin-bottom:12px">
   ${k(L('Duty needed','ज़रूरी ड्यूटी'),K.req,`${K.str} × ${K.dates.length} ${L('days','दिन')}`)}${k(L('Duty done','हुई ड्यूटी'),K.done,L('with relief','रिलीवर समेत'),'var(--ok)')}${k(L('Short','कम'),K.short,L('nobody came','कोई नहीं आया'),K.short?'var(--bad)':'var(--line)')}${k(L('Extra duty','एक्स्ट्रा ड्यूटी'),K.extra_,L('client asked','क्लाइंट ने माँगी'),'#c98a1b')}</div>
  ${groups.length?`<div class="card tw" style="overflow:auto;padding:0"><table class="tbl sb-g"><thead>${head}</thead><tbody>${body}</tbody></table></div>`:`<div class="card" style="text-align:center;color:var(--muted);padding:22px">${K.dates.length?(sid!=null?L('Nobody was mapped to this site in this month.','इस महीने इस साइट पर कोई मैप नहीं था।'):L('Nobody was mapped to this client in this month.','इस महीने इस क्लाइंट पर कोई मैप नहीं था।')):L('Billing of this client starts after this month.','इस क्लाइंट की बिलिंग इस महीने के बाद शुरू होती है।')}</div>`}
  <div class="sb-lg"><span><b class="sb-p">P</b> ${L('present','हाज़िर')}</span><span><b class="sb-h">HD</b> ${L('half day','आधा दिन')}</span><span><b class="sb-a">A</b> ${L('absent','ग़ैर-हाज़िर')}</span><span><b class="sb-w">WO/H</b> ${L('off / holiday','छुट्टी')}</span><span><b class="sb-l">LV</b> ${L('leave','अवकाश')}</span><span><b class="sb-r">R</b> ${L('relief','रिलीवर')}</span><span><b class="sb-d">X</b> ${L('extra duty','एक्स्ट्रा')}</span><span><b class="sb-m" style="padding:0 4px">P</b> ${L('marked by the field officer','फ़ील्ड ऑफ़िसर ने लगाया')}</span>${note?`<span>${e_(note)}</span>`:''}</div>
  ${today.length?`<div class="card" style="margin-top:12px"><b>${L("Today's attendance","आज की हाज़िरी")}</b> <small style="color:var(--muted)">${L('Where there is no machine. Your location is saved with the mark.','जहाँ मशीन नहीं है। हाज़िरी के साथ आपकी लोकेशन सेव होती है।')}</small>
   <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;margin-top:8px">${today.map(({e,s:x})=>{const m=manOf(c.id,e.id,T0()), v=m&&!m.off?m.k:'';return `<div style="border:1px solid var(--line);border-radius:10px;padding:8px 10px;display:flex;justify-content:space-between;align-items:center;gap:8px"><span><b>${e_(e.name)}</b><br><small style="color:var(--muted)">${e_(e.code||'')}${many&&sid==null?' · '+e_(x.name):''}</small></span><span style="display:flex;gap:4px"><button class="btn btn-s ${v==='P'?'btn-p':'btn-o'}" data-clmk="${e.id}|P">P</button><button class="btn btn-s ${v==='A'?'btn-d btn-p':'btn-o'}" data-clmk="${e.id}|A">A</button></span></div>`}).join('')}</div></div>`:''}
  ${E&&days.length&&rs_?`<div class="card" style="margin-top:12px"><b>${L('Add relief or extra duty','रिलीवर या एक्स्ट्रा ड्यूटी जोड़ें')}</b>
   <div class="tools" style="margin-top:8px;align-items:flex-end"><label style="margin:0;flex:1;min-width:200px">${L('Employee','कर्मचारी')}<input class="inp" id="clRq" list="clRl" placeholder="${L('Name or code','नाम या कोड')}" value="${e_(S.rq)}" style="width:100%"><datalist id="clRl">${DATA.emps.filter(x=>x.active!==false).slice(0,3000).map(x=>`<option value="${e_(x.name)} (${e_(x.code||x.id)})">`).join('')}</datalist></label>
    ${mySites.length>1?`<label style="margin:0">${L('Site','साइट')}<select class="inp" id="clRs">${mySites.map(x=>`<option value="${x.id}" ${+x.id===+rs_.id?'selected':''}>${e_(x.name)}</option>`).join('')}</select></label>`:''}
    ${rps.length>1?`<label style="margin:0">${L('Post','पद')}<select class="inp" id="clRp">${rps.map(p=>`<option value="${p.id}" ${+p.id===+S.rpost?'selected':''}>${e_(pName(p))}</option>`).join('')}</select></label>`:''}
    <label style="margin:0">${L('From','कब से')}<input class="inp" type="date" id="clRd" min="${days[0]}" max="${days[days.length-1]}" value="${days.includes(S.rd)?S.rd:days[days.length-1]}"></label><label style="margin:0">${L('To','कब तक')}<input class="inp" type="date" id="clRt" min="${days[0]}" max="${days[days.length-1]}" value="${days.includes(S.rt)?S.rt:days.includes(S.rd)?S.rd:days[days.length-1]}"></label>
    <label style="margin:0">${L('Type','प्रकार')}<select class="inp" id="clRk"><option value="R" ${S.rk==='R'?'selected':''}>${L('Relief (covers someone)','रिलीवर (किसी की जगह)')}</option><option value="X" ${S.rk==='X'?'selected':''}>${L('Extra duty (client asked)','एक्स्ट्रा ड्यूटी (क्लाइंट ने माँगी)')}</option></select></label>
    <button class="btn btn-p btn-s" data-cladd>${L('Add','जोड़ें')}</button></div>
   ${entries.length?`<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px">${entries.map(x=>`<span class="pill" style="display:inline-flex;gap:6px;align-items:center">${fd(x.d)} · ${x.k==='R'?'R':'X'} · ${e_((empOf(x.emp)||{}).name||'?')}${many&&sid==null?' · '+e_(siteOf(c,x.site).name):''}${canSite(c,siteOf(c,x.site))?`<button type="button" data-cldel="${x.id}" title="${L('Remove','हटाएँ')}" style="border:0;background:none;cursor:pointer;color:var(--bad);font-size:14px;line-height:1">×</button>`:''}</span>`).join('')}</div>`:''}</div>`:''}`}

/* ---------- Billing tab ---------- */
/* the tail of every bill: taxable, GST, total, TDS, net */
const tailHTML=x=>`<tr class="sb-s"><td>${L('Taxable amount','टैक्स योग्य रकम')}</td><td>${rs2(x.taxable)}</td></tr>
  <tr><td>${x.gstOn?(x.igst?'IGST 18%':'CGST 9% + SGST 9%'):L('GST: none','GST: नहीं')}</td><td>${rs2(x.gst)}</td></tr>
  <tr class="sb-s"><td>${L('Invoice total','इनवॉइस कुल')} <small>${L('rounded','राउंड')}</small></td><td>${rs(x.total)}</td></tr>
  <tr><td>TDS ${x.tdsRate?x.tdsRate+'%':'—'}<small>${L('the client cuts it (on the taxable amount)','क्लाइंट काटेगा (टैक्स योग्य रकम पर)')}</small></td><td class="sb-neg">${x.tds?'− '+rs(x.tds):'₹0'}</td></tr>
  <tr class="sb-n2"><td>${L('We should get','हमें मिलना चाहिए')}</td><td>${rs(x.net)}</td></tr>`;
/* a bill with many lines: site by site, post by post */
function multiLines(x){const by=[];x.lines.forEach(l=>{let g=by.find(y=>String(y.site)===String(l.site));if(!g){g={site:l.site,name:l.siteName,ls:[]};by.push(g)}g.ls.push(l)});const many=by.length>1;
  return `<table class="tbl sb-b"><tbody>${by.map(g=>`${many?`<tr class="sb-st"><td colspan="2">${e_(g.name||L('Site','साइट'))}</td></tr>`:''}${g.ls.map(l=>`<tr><td>${e_(l.postName||L('Guard','गार्ड'))}: ${l.str} × ${rs(l.rate)}${l.bdays<x.full?` × ${l.bdays}/${x.div} ${L('days (pro-rata)','दिन (अनुपात में)')}`:''}</td><td>${rs2(l.contract)}</td></tr>
   ${x.cut&&l.short?`<tr><td>${L('Short duty','कम ड्यूटी')}: ${l.short} × ${rs2(l.per)}</td><td class="sb-neg">− ${rs2(l.shortAmt)}</td></tr>`:''}${x.ext&&l.extra?`<tr><td>${L('Extra duty','एक्स्ट्रा ड्यूटी')}: ${l.extra} × ${rs2(l.per)}</td><td>+ ${rs2(l.extraAmt)}</td></tr>`:''}`).join('')}`).join('')}
   <tr><td><small>${x.cut?L('1 duty = rate of the post ÷ ','1 ड्यूटी = पद का रेट ÷ ')+x.div:L('no cut for absence','अनुपस्थिति पर कटौती नहीं')}${x.ext?'':' · '+L('extra duty not billed','एक्स्ट्रा ड्यूटी बिल नहीं')}</small></td><td></td></tr>${tailHTML(x)}</tbody></table>`}
function linesHTML(x,c){if(x.lines&&x.lines.length>1)return multiLines(x);const pc=x.per;return `<table class="tbl sb-b"><tbody>
  <tr><td>${L('Contract','कॉन्ट्रैक्ट')}: ${x.str} × ${rs(x.rate)}${x.bdays<x.full?` × ${x.bdays}/${x.div} ${L('days (pro-rata)','दिन (अनुपात में)')}`:''}</td><td>${rs2(x.contract)}</td></tr>
  <tr><td>${L('Short duty','कम ड्यूटी')}: ${x.short} × ${rs2(pc)}<small>${x.cut?L('1 duty = rate ÷ ','1 ड्यूटी = रेट ÷ ')+x.div:L('no cut for absence','अनुपस्थिति पर कटौती नहीं')}</small></td><td class="sb-neg">${x.cut&&x.shortAmt?'− '+rs2(x.shortAmt):'₹0.00'}</td></tr>
  <tr><td>${L('Extra duty','एक्स्ट्रा ड्यूटी')}: ${x.extra} × ${rs2(pc)}<small>${x.ext?L('client asked','क्लाइंट ने माँगी'):L('not billed','बिल नहीं होगी')}</small></td><td>${x.ext&&x.extraAmt?'+ '+rs2(x.extraAmt):'₹0.00'}</td></tr>
  <tr class="sb-s"><td>${L('Taxable amount','टैक्स योग्य रकम')}</td><td>${rs2(x.taxable)}</td></tr>
  <tr><td>${x.gstOn?(x.igst?'IGST 18%':'CGST 9% + SGST 9%'):L('GST: none','GST: नहीं')}</td><td>${rs2(x.gst)}</td></tr>
  <tr class="sb-s"><td>${L('Invoice total','इनवॉइस कुल')} <small>${L('rounded','राउंड')}</small></td><td>${rs(x.total)}</td></tr>
  <tr><td>TDS ${x.tdsRate?x.tdsRate+'%':'—'}<small>${L('the client cuts it (on the taxable amount)','क्लाइंट काटेगा (टैक्स योग्य रकम पर)')}</small></td><td class="sb-neg">${x.tds?'− '+rs(x.tds):'₹0'}</td></tr>
  <tr class="sb-n2"><td>${L('We should get','हमें मिलना चाहिए')}</td><td>${rs(x.net)}</td></tr></tbody></table>`}
function billCard(b,c,al,H){const s=bStat(b,al), sn=b.site!=null?(b.calc.siteName||unitName(c,b.site)):'';
  return `<div class="card"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><b>${b.no?e_(b.no):L('Draft: the number comes on approval','ड्राफ़्ट: नंबर मंज़ूरी पर मिलेगा')}${b.ver>1?` <small style="color:var(--muted)">v${b.ver}</small>`:''} · ${mkName(b.mk)}${sn?' · '+e_(sn):''}</b><span class="pill ${s[2]}">${s[1]}</span></div>
     <small style="color:var(--muted)">${b.date?L('Invoice date','इनवॉइस तारीख़')+' '+fd(b.date):''}${b.due?' · '+L('Due','देय')+' '+fd(b.due):''}${b.st!=='draft'?' · '+L('Received','मिला')+' '+rs(b.calc.total-outOf(b,al)):''}</small>
     ${linesHTML(b.calc,c)}
     <div class="tools" style="margin-top:10px">${H&&b.st==='draft'?`<button class="btn btn-p btn-s" data-clbapp="${b.id}">${L('Approve','मंज़ूर करें')}</button><button class="btn btn-o btn-s btn-d" data-clbdel="${b.id}">${L('Delete draft','ड्राफ़्ट हटाएँ')}</button>`:''}${H&&b.st==='appr'?`<button class="btn btn-p btn-s" data-clbsent="${b.id}">${L('Mark as sent','भेजा गया')}</button>`:''}
      ${b.st!=='draft'||H?`<button class="btn btn-o btn-s" data-clbpdf="${b.id}">${L('Invoice PDF','इनवॉइस PDF')}</button><button class="btn btn-o btn-s" data-clbann="${b.id}">${L('Duty annexure','ड्यूटी अनुलग्नक')}</button>`:''}${b.st==='sent'&&outOf(b,al)>0?`<button class="btn btn-o btn-s" data-cltab="pay">${L('Record payment →','पेमेंट दर्ज करें →')}</button>`:''}</div></div>`}
/* the bills a locked month still needs (none when bills were made under the other bill setting) */
function missingUnits(c,mk){const mon=monOf(c.id,mk);if(!mon||mon.st!=='lock'||!mon.snap)return[];const us=unitsOf(c,mon.snap), have=monBills(c.id,mk);
  if(have.some(b=>us[0]==null?b.site!=null:b.site==null))return[];return us.filter(u=>!curBill(c.id,mk,u))}
/* one row a month: attendance, the client's approval, the bill, and what can be done now */
function monthRows(c,ms,H,al){const start=String(c.start||c.from||'').slice(0,7), list=ms.filter(m=>!start||m>=start);
  return `<div class="card tw" style="overflow:auto"><table class="tbl"><thead><tr><th>${L('Month','महीना')}</th><th>${L('Attendance','अटेंडेंस')}</th><th>${L('Client approval','क्लाइंट मंज़ूरी')}</th><th>${L('Bill','बिल')}</th><th style="text-align:right">${L('Amount','रकम')}</th><th>${t_('status')}</th><th></th></tr></thead><tbody>
  ${list.map(mk=>{const st=stOf(c.id,mk), mon=monOf(c.id,mk), bs=monBills(c.id,mk), done=bs.filter(b=>b.st!=='draft'), miss=missingUnits(c,mk), ready=st==='lock'&&mon&&mon.snap&&(miss.length||bs.some(b=>b.st==='draft'));
    const prev=ready?r2(miss.reduce((a,u)=>a+billCalc(c,mon.snap,u).total,0)+bs.filter(b=>b.st==='draft').reduce((a,b)=>a+b.calc.total,0)):0, amt=done.reduce((a,b)=>a+b.calc.total,0);
    const s=ready?['',L('Ready to bill','बिल के लिए तैयार'),'p-warn']:done.length?(()=>{const ss=done.map(b=>bStat(b,al));return ss.find(x=>x[0]!=='paid')||ss[0]})():st==='lock'?['',L('Locked','लॉक'),'']:['',L('Not ready','तैयार नहीं'),''];
    const cap=mon&&mon.cap?`<span class="pill p-ok">${L('Approved','मंज़ूर')} · ${e_(mon.cap.by||'')}</span>`:mon&&mon.capOff?`<span class="pill">${e_(mon.capOff.note||L('Outside the portal','पोर्टल के बाहर'))}</span>`:st==='sub'?`<span class="pill p-warn">${L('Waiting for client','क्लाइंट की प्रतीक्षा')}</span>`:'—';
    const act=[ready&&H?`<button class="btn btn-p btn-s" data-clbgen="${mk}">${L('Generate bill','बिल बनाएँ')}</button>`:'',
      ...done.map(b=>`<button class="btn btn-o btn-s" data-clbpdf="${b.id}">${L('Bill PDF','बिल PDF')}${done.length>1?' · '+e_(b.calc.siteName||unitName(c,b.site)||''):''}</button>`),
      window.SVR?`<button class="btn btn-o btn-s" data-clsvr="${mk}">📋 ${L('Surveillance report','सर्विलांस रिपोर्ट')}</button>`:'',
      st!=='open'?`<button class="btn btn-o btn-s" data-clattpdf="${mk}">${L('Attendance PDF','अटेंडेंस PDF')}</button>`:'',
      done.length||bs.length?`<button class="btn btn-o btn-s" data-clbgo="${mk}">${L('View','देखें')}</button>`:''].join(' ');
    return `<tr><td><b>${mkName(mk)}</b></td><td>${stPill(st)}</td><td>${cap}</td><td>${done.map(b=>e_(b.no)+(b.ver>1?' v'+b.ver:'')).join(', ')||'—'}</td><td style="text-align:right">${amt?rs(amt):prev?rs(prev)+` <small style="color:var(--muted)">(${L('preview','अनुमान')})</small>`:'—'}</td><td><span class="pill ${s[2]}">${s[1]}</span></td><td style="white-space:nowrap">${act}</td></tr>`}).join('')||`<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:16px">${L('No month yet','अभी कोई महीना नहीं')}</td></tr>`}</tbody></table></div>`}
/* "Generate bill": the whole bill on one page; on submit it gets its number and goes to the client portal and the field officer */
function genBill(c,mk){const mon=monOf(c.id,mk);if(!isHR()||!mon||mon.st!=='lock'||!mon.snap)return;const drafts=monBills(c.id,mk).filter(b=>b.st==='draft'), miss=missingUnits(c,mk);
  const parts=drafts.map(b=>({b,u:b.site,x:b.calc})).concat(miss.map(u=>({b:null,u,x:billCalc(c,mon.snap,u)})));if(!parts.length)return;
  const tot=r2(parts.reduce((a,p)=>a+p.x.total,0));
  openModal(`<h3>${L('Generate bill','बिल बनाएँ')} · ${e_(c.name)} · ${mkName(mk)}</h3>
    ${mon.cap?`<p class="pill p-ok" style="display:inline-block">${L('Attendance approved by the client','क्लाइंट ने अटेंडेंस मंज़ूर की')}: ${e_(mon.cap.by||'')}</p>`:mon.capOff?`<p class="pill" style="display:inline-block">${e_(mon.capOff.note||'')}</p>`:''}
    <div style="max-height:58vh;overflow:auto">${parts.map(p=>`<div class="card" style="margin:8px 0">${p.u!=null?`<b>${e_(unitName(c,p.u)||p.x.siteName||'')}</b>`:''}${linesHTML(p.x,c)}</div>`).join('')}
    <div class="card" style="margin:8px 0"><b>${L('Duty sheet (annexure)','ड्यूटी शीट (अनुलग्नक)')}</b><table class="tbl"><thead><tr><th>${L('Guard','गार्ड')}</th><th style="text-align:right">${L('Duties','ड्यूटी')}</th><th style="text-align:right">${L('Absent','ग़ैरहाज़िर')}</th></tr></thead><tbody>
    ${(mon.snap.rows||[]).map(r=>`<tr><td>${e_(r.name)}${multiOf(c)?' · '+e_(r.siteName||''):''}</td><td style="text-align:right">${r.duty}</td><td style="text-align:right">${r.ab||''}</td></tr>`).join('')}
    ${(mon.snap.relief||[]).map(r=>`<tr><td>${e_(r.name)} (${L('relief','रिलीवर')})</td><td style="text-align:right">${r.n}</td><td></td></tr>`).join('')}${(mon.snap.extraRows||[]).map(r=>`<tr><td>${e_(r.name)} (${L('extra duty','अतिरिक्त ड्यूटी')})</td><td style="text-align:right">${r.n}</td><td></td></tr>`).join('')}</tbody></table></div></div>
    <p style="margin:8px 0 0"><b>${parts.length>1?L(`${parts.length} bills · total`,`${parts.length} बिल · कुल`):L('Invoice total','इनवॉइस कुल')}: ${rs(tot)}</b></p>
    <small style="color:var(--muted)">${L('On submit the bill gets its number, and the client (portal) and the field officer can see and download it. Payment is due in','सबमिट पर बिल का नंबर मिलेगा, और क्लाइंट (पोर्टल) व फ़ील्ड ऑफ़िसर इसे देख व डाउनलोड कर सकेंगे। पेमेंट की मियाद')} ${c.terms==null?30:+c.terms} ${L('days','दिन')}.</small>
    <div class="acts"><button type="button" class="btn btn-o" data-close>${t_('cancel')}</button><button class="btn btn-p">${L('Submit & generate bill','सबमिट करें व बिल बनाएँ')}</button></div>`,
  (f,close)=>{const t=T0(), nos=[];parts.forEach(p=>{let b=p.b;
      if(!b){const olds=billsOf(c.id).filter(x=>x.mk===mk&&x.st==='old'&&(p.u==null?x.site==null:x.site!=null&&+x.site===+p.u)), last=olds.sort((a,z)=>(z.ver||1)-(a.ver||1))[0];
        b={id:++seq,cl:c.id,site:p.u,mk,no:last?last.no:'',ver:last?(last.ver||1)+1:1,st:'draft',date:'',due:'',calc:p.x,snap:JSON.parse(JSON.stringify(mon.snap)),by:meId(),at:t};CLBILL.push(b)}
      b.date=t;if(!b.no)b.no=nextNo(c,t);b.st='sent';b.apBy=meId();b.sentAt=t;b.due=ad(t,c.terms==null?30:+c.terms);nos.push(b.no);audit('Running Sites','Bill generated',c.name+(b.site!=null?' · '+(b.calc.siteName||''):''),b.no+' · '+b.calc.total)});
    try{const fo_=[...new Set([+c.fo,...sitesOf(c).map(x=>+x.fo)].filter(Boolean))];notify(fo_,`${L('Bill generated','बिल बना')}: ${c.name} · ${mkName(mk)} · ${nos.join(', ')}. ${L('Download the bill and the attendance PDF for the client.','क्लाइंट के लिए बिल और अटेंडेंस PDF डाउनलोड करें।')}`,{page:'clientlive'},'CLBGEN|'+c.id+'|'+mk+'|'+nos.join(','))}catch(e){}
    close();toast(L('Bill generated','बिल बना')+': '+nos.join(', '));render()})}
/* a payment against one bill */
function payModal(c,b){const al=allocs(c.id), o=outOf(b,al), tdsLeft=b.calc.tds&&o>=b.calc.total?b.calc.tds:0;
  openModal(`<h3>${L('Record payment','पेमेंट दर्ज करें')} · ${e_(b.no)} · ${rs(b.calc.total)}</h3><p style="font-size:13px;color:var(--muted);margin:0 0 6px">${mkName(b.mk)} · ${L('Outstanding','बकाया')}: <b>${rs(o)}</b></p>
    <label>${L('Date received','मिलने की तारीख़')}</label><input class="inp" type="date" name="d" value="${T0()}" max="${T0()}">
    <label>${L('Amount received (₹)','मिली रकम (₹)')}</label><input class="inp" type="number" min="0" step="0.01" name="amt" value="${r2(o-tdsLeft)}">
    <label>${L('TDS cut by the client (₹)','क्लाइंट ने काटा TDS (₹)')}</label><input class="inp" type="number" min="0" step="0.01" name="tds" value="${tdsLeft}">
    <label>${L('Mode','माध्यम')}</label><select class="inp" name="mode"><option>NEFT / RTGS</option><option>UPI</option><option>Cheque</option><option>Cash</option></select>
    <label>${L('UTR / cheque no.','UTR / चेक नं.')}</label><input class="inp" name="ref" maxlength="60">
    <label>${L('Note','नोट')}</label><input class="inp" name="note" maxlength="200"><div id="clPyE" style="color:var(--bad);font-size:12px;min-height:16px"></div>
    <div class="acts"><button type="button" class="btn btn-o" data-close>${t_('cancel')}</button><button class="btn btn-p">${L('Save payment','पेमेंट सेव करें')}</button></div>`,
  (f,close,bg)=>{const E=bg.querySelector('#clPyE'), amt=+f.amt.value||0, tds=+f.tds.value||0, dt=f.d.value||T0();
    if(amt<=0&&tds<=0){E.textContent=L('Enter the amount','रकम लिखें');return}if(dt>T0()){E.textContent=L('The date cannot be in the future','तारीख़ आगे की नहीं हो सकती');return}
    if(f.mode.value!=='Cash'&&!f.ref.value.trim()){E.textContent=L('Enter the UTR / cheque number','UTR / चेक नंबर लिखें');return}
    CLPAY.push({id:++seq,cl:c.id,bill:b.id,d:dt,amt:r2(amt),tds:r2(tds),mode:f.mode.value,ref:f.ref.value.trim(),note:f.note.value.trim(),by:meId(),at:T0()});
    audit('Running Sites','Payment',c.name+' · '+b.no,rs(amt)+(tds?' + TDS '+rs(tds):''));close();toast(L('Payment saved','पेमेंट सेव हुई'));render()})}
function billHTML(c){const ms=mkList().filter(m=>m<curMk()), mk=ms.includes(S.bmk)?S.bmk:ms[0], st=stOf(c.id,mk), mon=monOf(c.id,mk), H=isHR(), al=allocs(c.id), have=monBills(c.id,mk);
  let main='';
  if(st==='lock'&&mon&&mon.snap){const us=unitsOf(c,mon.snap), other=have.filter(b=>us[0]==null?b.site!=null:b.site==null), miss=missingUnits(c,mk), cards=[];
    if(other.length)cards.push(`<p class="pill p-warn" style="display:block;white-space:normal;margin:0 0 10px">${L('The bills of this month were made with the other bill setting of the client. To make them again, unlock the month and lock it again.','इस महीने के बिल क्लाइंट की दूसरी बिल सेटिंग से बने थे। दोबारा बनाने के लिए महीना अनलॉक करके फिर लॉक करें।')}</p>`);
    if(H&&miss.length>1)cards.push(`<div class="tools" style="margin-bottom:10px"><button class="btn btn-p" data-clbmake="*">${L(`Make all ${miss.length} bills`,`सभी ${miss.length} बिल बनाएँ`)}</button><small style="color:var(--muted)">${L('A separate bill for each site','हर साइट का अलग बिल')}</small></div>`);
    if(other.length)other.forEach(b=>cards.push(billCard(b,c,al,H)));
    else us.forEach(u=>{const b=curBill(c.id,mk,u);if(b){cards.push(billCard(b,c,al,H));return}const x=billCalc(c,mon.snap,u);
      cards.push(`<div class="card"><b>${L('Bill preview','बिल का पूर्वावलोकन')} · ${mkName(mk)}${u!=null?' · '+e_(unitName(c,u)||x.siteName):''}</b> <small style="color:var(--muted)">${L('from the locked attendance','लॉक हुई अटेंडेंस से')}</small>${linesHTML(x,c)}${H?`<div class="tools" style="margin-top:10px"><button class="btn btn-p" data-clbmake="${u==null?'':u}">${L('Make the bill','बिल बनाएँ')}</button></div>`:''}</div>`)});
    main=cards.join('')}
  else if(have.length)main=have.map(b=>billCard(b,c,al,H)).join('');
  else main=`<div class="card" style="text-align:center;color:var(--muted);padding:24px">${L(`The attendance of ${mkName(mk)} is ${st==='sub'?'submitted but not locked':'not locked yet'}. The bill is made from locked attendance.`,`${mkName(mk)} की अटेंडेंस ${st==='sub'?'सबमिट है पर लॉक नहीं':'अभी लॉक नहीं'}। बिल लॉक हुई अटेंडेंस से बनता है।`)}<br><button class="btn btn-o btn-s" style="margin-top:10px" data-clgoatt="${mk}">${L('Open attendance','अटेंडेंस खोलें')}</button></div>`;
  const all=billsOf(c.id).sort((a,b)=>a.mk<b.mk?1:a.mk>b.mk?-1:b.id-a.id);
  const ps=sitesOf(c).filter(x=>x.active!==false).flatMap(x=>postsOf(x).map(p=>[x,p])), many=multiOf(c);
  const rules=(ps.length>1?ps.map(([x,p])=>[(many?x.name+' · ':'')+pName(p),rs(p.rate)]):[[L('Rate','रेट'),rs(ps.length?ps[0][1].rate:c.rate)]]).concat([[L('Bill','बिल'),c.bmode==='site'?L('one for each site','हर साइट का अलग'):L('one for all sites','सभी साइट का एक')]]).concat([[L('Day divisor','दिन का भाजक'),c.div==='30'?'30':c.div==='26'?'26':L('actual days','असली दिन')],[L('Cut for absence','अनुपस्थिति पर कटौती'),c.abs!==false?L('Yes','हाँ'):L('No','नहीं')],[L('Bill extra duty','एक्स्ट्रा ड्यूटी का बिल'),c.ext!==false?L('Yes','हाँ'):L('No','नहीं')],['GST',c.gst?(c.igst?'IGST 18%':'CGST+SGST 18%'):L('No','नहीं')],['TDS',tdsOf(c)?tdsOf(c)+'%':L('No','नहीं')],[L('Payment terms','पेमेंट की मियाद'),(c.terms==null?30:+c.terms)+' '+L('days','दिन')]]);
  return `${monthRows(c,ms,H,al)}<h3 style="margin:16px 0 8px">${L('Details','विवरण')}</h3><div class="tools"><select class="inp" data-clbmk style="max-width:170px">${ms.map(m=>`<option value="${m}" ${m===mk?'selected':''}>${mkName(m)}</option>`).join('')}</select>${stPill(st)}</div>
  <div class="clg"><div style="min-width:0">${main}</div>
   <div style="min-width:0"><div class="card"><h3 style="margin:0 0 6px">${L('Rules of this client','इस क्लाइंट के नियम')}</h3>${rules.map(([a,v])=>`<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-top:1px solid var(--line);font-size:13px"><span style="color:var(--muted)">${a}</span><b>${v}</b></div>`).join('')}${H?`<button class="btn btn-o btn-s" style="margin-top:8px" data-cltab="set">${L('Change in Client settings','क्लाइंट सेटिंग में बदलें')}</button>`:''}</div>
   <div class="card"><h3 style="margin:0 0 6px">${L('All bills','सभी बिल')}</h3>${all.map(x=>{const s=bStat(x,al);return `<div data-clbgo="${x.mk}" style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid var(--line);font-size:13px;cursor:pointer;${x.st==='old'?'opacity:.55;text-decoration:line-through':''}"><span><b>${e_(x.no||L('Draft','ड्राफ़्ट'))}</b>${x.ver>1?' v'+x.ver:''}<br><small style="color:var(--muted)">${mkName(x.mk)}${x.site!=null?' · '+e_(x.calc.siteName||unitName(c,x.site)):''} · ${rs(x.calc.total)}</small></span><span class="pill ${s[2]}" style="align-self:flex-start;white-space:nowrap">${s[1]}</span></div>`}).join('')||`<small style="color:var(--muted)">${L('No bill yet','अभी कोई बिल नहीं')}</small>`}</div></div></div>`}

/* ---------- Payments tab ---------- */
function payHTML(c){const H=isHR(), al=allocs(c.id), bs=billsOf(c.id).filter(b=>b.st==='appr'||b.st==='sent').sort((a,b)=>a.mk<b.mk?1:-1), ps=CLPAY.filter(p=>+p.cl===+c.id).sort((a,b)=>a.d<b.d?1:-1);
  const fy=fyOf(T0()), inFy=b=>fyOf(b.date||b.mk+'-01')===fy, billed=bs.filter(inFy).reduce((a,b)=>a+b.calc.total,0), got=ps.filter(p=>fyOf(p.d)===fy).reduce((a,p)=>a+(+p.amt||0)+(+p.tds||0),0);
  const out=bs.reduce((a,b)=>a+outOf(b,al),0), open=bs.filter(b=>outOf(b,al)>0), oldest=open.length?Math.max(...open.map(b=>dd(b.date||T0(),T0()))):0;
  const k=(lab,v,sub,col)=>`<div class="card pc-k" style="padding:10px 14px;margin:0;border-top:3px solid ${col||'var(--teal)'}"><small style="color:var(--muted)">${lab}</small><b style="display:block;font-size:22px;line-height:1.2">${v}</b><small style="color:var(--muted)">${sub||''}</small></div>`;
  return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(9em,1fr));gap:10px;margin-bottom:12px">${k(L('Billed this year','इस साल का बिल'),rs(billed),'FY '+fy)}${k(L('Received','मिला'),rs(got),L('with TDS','TDS समेत'),'var(--ok)')}${k(L('Outstanding','बकाया'),rs(out),open.length+' '+L('bills','बिल'),out?'var(--bad)':'var(--line)')}${k(L('Oldest unpaid','सबसे पुराना बकाया'),open.length?oldest+' '+L('days','दिन'):'—','', oldest>60?'var(--bad)':'#c98a1b')}${al.adv>0?k(L('Advance','एडवांस'),rs(al.adv),L('not adjusted yet','अभी समायोजित नहीं'),'var(--ok)'):''}</div>
  <div class="card tw" style="overflow:auto"><table class="tbl"><thead><tr><th>${L('Invoice','इनवॉइस')}</th><th>${L('Month','महीना')}</th><th style="text-align:right">${L('Total','कुल')}</th><th style="text-align:right">TDS</th><th style="text-align:right">${L('Received','मिला')}</th><th style="text-align:right">${L('Outstanding','बकाया')}</th><th>${L('Due','देय')}</th><th>${t_('status')}</th><th></th></tr></thead><tbody>
   ${bs.map(b=>{const s=bStat(b,al), o=outOf(b,al), hp=ps.filter(p=>+p.bill===+b.id), open=S.phist===b.id;return `<tr><td>${e_(b.no||'—')}${b.site!=null?`<br><small style="color:var(--muted)">${e_(b.calc.siteName||unitName(c,b.site))}</small>`:''}</td><td>${mkName(b.mk)}</td><td style="text-align:right">${rs(b.calc.total)}</td><td style="text-align:right">${b.calc.tds?rs(b.calc.tds):'—'}</td><td style="text-align:right">${rs(b.calc.total-o)}</td><td style="text-align:right"><b>${rs(o)}</b></td><td>${b.due?fd(b.due):'—'}</td><td><span class="pill ${s[2]}">${s[1]}</span></td><td style="white-space:nowrap">${H&&o>0?`<button class="btn btn-p btn-s" data-clpayb="${b.id}">${L('Record payment','पेमेंट दर्ज करें')}</button> `:''}${hp.length?`<button class="btn btn-o btn-s" data-clphist="${b.id}">${L('History','इतिहास')} (${hp.length})</button>`:''}</td></tr>
   ${open?hp.map(p=>`<tr style="background:color-mix(in srgb,var(--teal) 5%,transparent)"><td colspan="9" style="font-size:12.5px">↳ ${fd(p.d)} · <b>${rs(p.amt)}</b>${+p.tds?' + TDS '+rs(p.tds):''} · ${e_(p.mode||'')}${p.ref?' · '+e_(p.ref):''}${p.note?' · '+e_(p.note):''} <small style="color:var(--muted)">${e_((empOf(p.by)||{}).name||'')}</small></td></tr>`).join(''):''}`}).join('')||`<tr><td colspan="9" style="text-align:center;color:var(--muted);padding:18px">${L('No approved bill yet','अभी कोई मंज़ूर बिल नहीं')}</td></tr>`}</tbody></table></div>
  ${H?`<details class="card" style="margin-top:12px"><summary style="cursor:pointer"><b>${L('Payment without a bill (advance)','बिना बिल की पेमेंट (एडवांस)')}</b></summary>
   <div class="tools" style="margin-top:8px;align-items:flex-end"><label style="margin:0">${L('Date','तारीख़')}<input class="inp" type="date" id="clPd" value="${T0()}"></label><label style="margin:0">${L('Amount received (₹)','मिली रकम (₹)')}<input class="inp" type="number" min="0" id="clPa"></label><label style="margin:0">${L('TDS cut (₹)','काटा गया TDS (₹)')}<input class="inp" type="number" min="0" id="clPt2" value="0"></label><label style="margin:0">${L('Mode','माध्यम')}<select class="inp" id="clPm"><option>NEFT / RTGS</option><option>Cheque</option><option>UPI</option><option>Cash</option></select></label><label style="margin:0;flex:1;min-width:150px">${L('UTR / cheque no.','UTR / चेक नं.')}<input class="inp" id="clPr" style="width:100%"></label><button class="btn btn-p btn-s" data-clpay>${t_('save')}</button></div>
   <small style="color:var(--muted)">${L('A payment goes to the oldest bills first. Enter the TDS the client cut, so the bill closes in full.','पेमेंट पहले सबसे पुराने बिल में जुड़ती है। क्लाइंट ने जो TDS काटा वह भी लिखें, ताकि बिल पूरा बंद हो।')}</small></details>`:''}
  <div class="card" style="margin-top:12px"><h3 style="margin:0 0 6px">${L('Payments received','मिली पेमेंट')}</h3>${ps.map(p=>`<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid var(--line);font-size:13px;align-items:center"><span><b>${rs(p.amt)}</b>${+p.tds?` + TDS ${rs(p.tds)}`:''} · ${e_(p.mode||'')}${p.ref?' · '+e_(p.ref):''}<br><small style="color:var(--muted)">${fd(p.d)} · ${e_((empOf(p.by)||{}).name||'')}</small></span>${H?`<button class="btn btn-o btn-s btn-d" data-clpdel="${p.id}">${L('Delete','हटाएँ')}</button>`:''}</div>`).join('')||`<small style="color:var(--muted)">${L('No payment yet','अभी कोई पेमेंट नहीं')}</small>`}</div>`}

/* ---------- the dashboard: billing of all clients ---------- */
window.clDashBill=function(cs){if(!cs||!cs.length)return'';const mk=prevMk(curMk());let tot=0;const age=[0,0,0];
  const rows=cs.map(c=>{const al=allocs(c.id), bs=billsOf(c.id).filter(b=>b.st==='appr'||b.st==='sent');let o=0;bs.forEach(b=>{const v=outOf(b,al);o+=v;const a=dd(b.date||T0(),T0());age[a<=30?0:a<=60?1:2]+=v});tot+=o;
    const bs2=monBills(c.id,mk), miss=missingUnits(c,mk);let s=null;
    if(bs2.length){const ss=bs2.map(b=>bStat(b,al));s=ss.find(x=>x[0]!=='paid')||ss[0];if(miss.length)s=[s[0],`${bs2.length}/${bs2.length+miss.length} ${L('made','बने')}`,'p-warn']}
    return{c,st:stOf(c.id,mk),s,o}});
  return `<div class="card tw" style="margin-top:14px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-end"><h3 style="margin:0">${L('Billing','बिलिंग')} · ${mkName(mk)}</h3>
   <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:13px"><span>${L('Outstanding','बकाया')}: <b style="color:${tot?'var(--bad)':'inherit'}">${rs(tot)}</b></span><span style="color:var(--muted)">0–30 ${L('days','दिन')}: <b>${rs(age[0])}</b></span><span style="color:var(--muted)">31–60: <b>${rs(age[1])}</b></span><span style="color:var(--muted)">60+: <b style="color:${age[2]?'var(--bad)':'inherit'}">${rs(age[2])}</b></span></div></div>
   <table class="tbl" style="margin-top:8px"><thead><tr><th>${L('Client','क्लाइंट')}</th><th>${L('Attendance','अटेंडेंस')}</th><th>${L('Bill','बिल')}</th><th style="text-align:right">${L('Outstanding','बकाया')}</th></tr></thead><tbody>
   ${rows.map(r=>`<tr data-clbopen="${r.c.id}" style="cursor:pointer"><td><b>${e_(r.c.name)}</b></td><td>${stPill(r.st)}</td><td>${r.s?`<span class="pill ${r.s[2]}">${r.s[1]}</span>`:`<span class="pill">${L('Not made','नहीं बना')}</span>`}</td><td style="text-align:right">${r.o?rs(r.o):'—'}</td></tr>`).join('')}</tbody></table></div>`};

/* ---------- invoice and annexure (print to PDF) ---------- */
function openDoc(html){try{window.open(URL.createObjectURL(new Blob([html],{type:'text/html'})),'_blank')}catch(e){toast(e.message)}}
const docCss=`<style>body{font:13px/1.45 system-ui,Arial,sans-serif;color:#111;margin:28px;max-width:820px}h1{font-size:20px;margin:0}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:6px 8px;text-align:left}th{background:#f2f4f3}.r{text-align:right}.mut{color:#555}.hd{display:flex;justify-content:space-between;gap:20px;margin-bottom:14px}.box{border:1px solid #bbb;padding:8px 10px}@media print{button{display:none}}</style>`;
function invoiceDoc(b,c,o){const x=b.calc, org=o||(typeof ORGS!=='undefined'&&ORGS)||{}, w=(()=>{try{return 'Rupees '+words(Math.round(x.total))+' Only'}catch(e){return ''}})();
  const n2=v=>(+v||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
  const logo=org.logo?'<img src="'+org.logo+'" alt="" style="max-height:64px;max-width:150px">':(()=>{try{return window.clientLogoImg?clientLogoImg(64):''}catch(e){return ''}})();
  const st=b.site!=null?sitesOf(c).find(s=>+s.id===+b.site):null, sc=String(c.gstin||'').slice(0,2).replace(/\D/g,'');
  const lines=(x.lines&&x.lines.length>1?x.lines:[{siteName:'',postName:'',str:x.str,rate:x.rate,per:x.per,bdays:x.bdays,contract:x.contract,short:x.short,shortAmt:x.shortAmt,extra:x.extra,extraAmt:x.extraAmt}]);
  const sac=org.sac||'998525', terms=(org.invTerms!=null&&org.invTerms!==''?org.invTerms:'Cash payment up to Rs.5000/- only against stamped receipt.\nFor payment above Rs.5000/- please pay only cheque/DD/Pay Order.\nWe do not accept part payment against our bills.\nAll overdue invoices will attract an interest of 5% per annum from the due date.');
  let sl=0;const rows=lines.map(l=>{const what=[b.site==null?l.siteName:'',l.postName].filter(Boolean).join(' · ');sl++;const duty=Math.round((+l.str||0)*(+l.bdays||+x.div||0)*100)/100;
   let h=`<tr><td class="c"><b>${sl}</b></td><td><b>${e_((l.postName||'Security guard').toUpperCase())}</b>${what&&l.postName&&b.site==null&&l.siteName&&new Set(lines.map(q=>q.siteName)).size>1?`<br><small>${e_(l.siteName)}</small>`:''}${l.bdays<x.full?`<br><small>pro-rata ${l.bdays}/${x.div} days</small>`:''}</td><td class="c"><b>${sac}</b></td><td class="c"><b>${l.str}</b></td><td class="c"><b>${duty}</b></td><td class="r"><b>${n2(l.rate)}</b></td><td class="r"><b>${n2(l.contract)}</b></td></tr>`;
   if(x.cut&&l.shortAmt)h+=`<tr><td></td><td>Less: short duties${what?' ('+e_(what)+')':''}</td><td></td><td></td><td class="c">${l.short}</td><td class="r">${n2(l.per)}</td><td class="r">− ${n2(l.shortAmt)}</td></tr>`;
   if(x.ext&&l.extraAmt)h+=`<tr><td></td><td>Add: extra duties asked by the client${what?' ('+e_(what)+')':''}</td><td class="c">${sac}</td><td></td><td class="c">${l.extra}</td><td class="r">${n2(l.per)}</td><td class="r">${n2(l.extraAmt)}</td></tr>`;return h}).join('');
  const tx=(lb,v)=>`<tr class="t"><td colspan="5"></td><td class="r"><b>${lb}</b></td><td class="r"><b>${v}</b></td></tr>`;
  const gst=x.gstOn?(x.igst?tx('IGST @18%',n2(x.gst)):tx('SGST @9%',n2(x.gst-r2(x.gst/2)))+tx('CGST @9%',n2(r2(x.gst/2)))):'';
  const ro=r2((x.total||0)-((x.taxable||0)+(x.gstOn?x.gst:0)));
  const css=`<style>body{font:12px/1.4 Arial,sans-serif;color:#111;margin:18px;max-width:800px}.inv{border:1.5px solid #222}.hd{display:flex;gap:12px;padding:8px 10px;border-bottom:1px solid #222;align-items:center}.hd .m{flex:1;text-align:center}.hd .m b.t1{font-size:17px}.hd .m b.t2{font-size:15px;font-family:Georgia,serif}.to{display:flex;justify-content:space-between;gap:14px;padding:8px 10px;border-bottom:1px solid #222;min-height:80px}table{border-collapse:collapse;width:100%}th{border-bottom:1px solid #222;border-top:1px solid #222;padding:5px 6px;text-align:center;font-weight:600}td{padding:4px 6px;vertical-align:top}.c{text-align:center}.r{text-align:right}.ft{display:flex;justify-content:space-between;gap:14px;padding:8px 10px;border-top:1px solid #222;margin-top:8px}.tc{padding:0 10px 8px;font-size:10.5px;white-space:pre-line}small{color:#444}@media print{.np{display:none}}</style>`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>${e_(b.no||'Draft')}</title>${css}</head><body>
  <div class="np" style="text-align:right;margin-bottom:6px"><select onchange="document.getElementById('cp').textContent='( '+this.value+' )'"><option>Original</option><option>Duplicate</option><option>Triplicate</option></select> <button onclick="print()">Print / Save PDF</button></div>
  <div class="inv"><div class="hd"><div style="width:150px">${logo}</div><div class="m"><b class="t1">${b.no?'TAX INVOICE':'DRAFT INVOICE'}</b><br><b class="t2">${e_(org.org||'')}</b><br><small>${e_(org.address||'')}${org.gstin?`<br>GST No.: ${e_(org.gstin)}${org.stCode?' · State Code '+e_(org.stCode):''}`:''}${org.pan?` · PAN ${e_(org.pan)}`:''}<br>${[org.lhPhone?'Phone: '+org.lhPhone:'',org.website?'Website: '+org.website:'',org.lhEmail?'Email: '+org.lhEmail:''].filter(Boolean).map(e_).join(' · ')}</small></div><div style="width:150px;text-align:right;font-size:10.5px;align-self:flex-start" id="cp">( Original )</div></div>
  <div class="to"><div><b>To,</b><br><b>M/S, ${e_(String(c.name||'').toUpperCase())}</b><br>${e_(c.address||'')}${c.gstin?`<br>GSTIN NO.: ${e_(c.gstin)}${sc?', State Code-'+sc:''}`:''}${c.person?`<br><small>Attn: ${e_(c.person)}${c.mobile?' · '+e_(c.mobile):''}</small>`:''}<br><br><b>Invoice FOR THE MONTH OF : ${mkName(b.mk)}</b></div>
   <div><b>Invoice No : ${e_(b.no||'—')}${b.ver>1?' (v'+b.ver+')':''}</b><br><b>Invoice Date : ${fd(b.date||T0())}</b>${b.due?`<br>Due Date : ${fd(b.due)}`:''}<br>Place of Supply : ${e_((st&&(st.address||st.name))||(b.site!=null&&x.siteName)||c.address||'')}</div></div>
  <table><thead><tr><th style="width:44px">SL. NO.</th><th style="text-align:left">DESCRIPTION</th><th>SAC/HSN</th><th>No of Person</th><th>No of Duty</th><th>Rate (Rs.)</th><th>Amount (Rs.)</th></tr></thead><tbody>${rows}
   <tr><td colspan="7" style="height:50px"></td></tr>${tx('Taxable value',n2(x.taxable))}${gst}${tx('Round off',n2(ro))}</tbody>
   <tfoot><tr style="border-top:1px solid #222"><td colspan="5" style="border-top:1px solid #222"><b>${e_(w)}</b></td><td class="r" style="border-top:1px solid #222"><b>Grand Total</b></td><td class="r" style="border-top:1px solid #222"><b>${n2(x.total)}</b></td></tr></tfoot></table>
  ${x.tdsRate?`<div class="tc" style="padding-top:6px">TDS ${x.tdsRate}% on the taxable value (Rs.${n2(x.tds)}) is to be cut by the client. Net payable: Rs.${n2(x.net)}.</div>`:''}
  <div class="ft"><div>${org.bank?`<b>BANK DETAILS FOR RTGS/NEFT/IMPS:</b><br><b style="white-space:pre-line">${e_(org.bank)}</b>`:''}</div><div style="text-align:right"><b>For ${e_(org.org||'')}</b><br><br><br>Authorised Signatory</div></div>
  <div class="tc"><u><b>Terms &amp; Conditions :-</b></u><br>${e_(terms)}<br><b>Duty details are in the annexure.</b></div></div></body></html>`}
function annexDoc(b,c){const s0=b.snap||{rows:[],relief:[],extraRows:[]}, x=b.calc, f=r=>b.site==null||r.site==null||+r.site===+b.site;
  const s={...s0,rows:(s0.rows||[]).filter(f),relief:(s0.relief||[]).filter(f),extraRows:(s0.extraRows||[]).filter(f)};
  if(b.site!=null&&s0.slots){const xs=s0.slots.filter(f), sm=k=>r2(xs.reduce((a,y)=>a+(+y[k]||0),0));Object.assign(s,{req:sm('req'),done:sm('done'),short:sm('short'),extra:sm('extra')})}
  const sc=b.site==null&&new Set((s0.rows||[]).map(r=>r.site)).size>1, cs=r=>sc?` · ${e_(r.siteName||'')}`:'';
  return `<!doctype html><html><head><meta charset="utf-8"><title>Annexure ${e_(b.no||'')}</title>${docCss}</head><body><button onclick="print()" style="float:right">Print / Save PDF</button>
  ${window.clientLogoImg?clientLogoImg(56):''}<h1>Duty annexure — ${e_(c.name)}${b.site!=null?' · '+e_(x.siteName||''):''}</h1><p class="mut">${mkName(b.mk)} · Invoice ${e_(b.no||'Draft')} · Strength ${x.str} · Days ${s.days||x.bdays}</p>
  <table><thead><tr><th>#</th><th>Guard</th><th>Code</th><th class="r">Duties</th><th class="r">Absent</th></tr></thead><tbody>
  ${s.rows.map((r,i)=>`<tr><td>${i+1}</td><td>${e_(r.name)}${cs(r)}</td><td>${e_(r.code||'')}</td><td class="r">${r.duty}</td><td class="r">${r.ab||''}</td></tr>`).join('')}
  ${s.relief.map(r=>`<tr><td></td><td>${e_(r.name)} (relief)${cs(r)}</td><td>${e_(r.code||'')}</td><td class="r">${r.n}</td><td></td></tr>`).join('')}
  ${s.extraRows.map(r=>`<tr><td></td><td>${e_(r.name)} (extra duty)${cs(r)}</td><td>${e_(r.code||'')}</td><td class="r">${r.n}</td><td></td></tr>`).join('')}
  <tr><td colspan="3" class="r">Duties needed</td><td class="r">${s.req}</td><td></td></tr><tr><td colspan="3" class="r">Duties counted (a day counts at most the strength)</td><td class="r"><b>${s.done}</b></td><td></td></tr>
  <tr><td colspan="3" class="r">Short duties</td><td class="r">${s.short}</td><td></td></tr><tr><td colspan="3" class="r">Extra duties</td><td class="r">${s.extra}</td><td></td></tr></tbody></table>
  ${s0.cap?`<p style="margin-top:14px;padding:10px;border:1px solid #9bc9b4;border-radius:8px;font-size:12.5px"><b>Attendance approved by the client</b> on the client portal: ${e_(s0.cap.by||'')} · ${e_(String(s0.cap.at||'').replace('T',' '))}. The client confirmed that the attendance is correct and the services were received.</p>`:s0.capOff?`<p style="margin-top:14px;font-size:12.5px" class="mut">Attendance approved by the client: ${e_(s0.capOff.note||'')}</p>`:''}</body></html>`}

/* ---------- monthly Surveillance report for the client (no guard names) ---------- */
async function svReportDoc(c,mk,sid,pm){const rows=(window.SVR||[]).filter(r=>+r.cl===+c.id&&String(r.d||'').slice(0,7)===mk&&(sid==null||+r.site===+sid)&&r.f!=='gcfg');
  const by=f=>rows.filter(r=>r.f===f), rd=by('round'), gt=by('gate').filter(r=>r.data&&r.data.slot!=null), inc=by('incident').sort((a,b)=>a.d<b.d?-1:1), vs=by('visit').sort((a,b)=>a.d<b.d?-1:1), ho=by('handover'), dl=by('daily');
  const sites=sitesOf(c).filter(x=>sid==null||+x.id===+sid), nd=new Date(+mk.slice(0,4),+mk.slice(5,7),0).getDate(), days=Array.from({length:nd},(_,i)=>mk+'-'+String(i+1).padStart(2,'0'));
  const gdone=gt.filter(r=>r.data.slot).length, glate=gt.filter(r=>r.data.late).length, gp=gt.reduce((a,r)=>a+(+r.data.pass||0),0);
  const open=inc.filter(r=>r.st!=='closed').length, rates=vs.map(r=>+r.data.rate||0).filter(Boolean), avg=rates.length?(rates.reduce((a,b)=>a+b,0)/rates.length).toFixed(1):'—';
  const sn=r=>{const u=sites.find(x=>+x.id===+r.site);return u?u.name||'':''};
  const sign=async pth=>{try{if(!(window.LIVE&&LIVE.sb))return '';const u=await LIVE.sb.storage.from('selfies').createSignedUrl(pth,3600);return u.data?u.data.signedUrl:''}catch(e){return ''}};
  const imgs=async l=>(await Promise.all(l.map(sign))).filter(Boolean).map(u=>`<img src="${u}" style="width:150px;height:112px;object-fit:cover;border-radius:6px;margin:2px">`).join('');
  let incH='';for(const r of inc){const d=r.data||{};incH+=`<div style="margin:8px 0;page-break-inside:avoid"><b>${e_(r.d)} · ${e_(d.type||'')} · ${e_(d.where||'')} · ${e_(d.sev||'')} · ${r.st==='closed'?'Closed':'Open'}</b>${sites.length>1?' · '+e_(sn(r)):''}<br>${e_(d.text||'')}${d.close?'<br><i>Action: '+e_(d.close.note||'')+'</i>':''}<br>${pm!=='none'?await imgs(d.photos||[]):''}</div>`}
  let visH='',acts='';for(const r of vs){const d=r.data||{};visH+=`<tr><td>${e_(r.d)}</td><td>${e_(d.pname||'—')}${d.pdesig?' ('+e_(d.pdesig)+')':''}</td><td>${sites.length>1?e_(sn(r))+' · ':''}${d.rate?d.rate+' / 5':'—'}</td></tr>`;(d.acts||[]).forEach(a=>{acts+=`<li>${e_(a.text||'')} — <b>${a.done?'Done':'Open'}</b></li>`})}
  let sel='';if(pm==='sel'){const l=[];vs.forEach(r=>(r.data.photos||[]).slice(0,2).forEach(x=>l.push(x)));sel=await imgs(l.slice(0,8))}
  const rowsD=days.map(d=>{const f=(a)=>a.filter(r=>r.d===d).length;return `<tr><td>${d.slice(8)}</td><td class="r">${f(rd)}</td><td class="r">${f(gt.filter(r=>r.data.slot))}</td><td class="r">${gt.filter(r=>r.d===d).reduce((a,r)=>a+(+r.data.pass||0),0)}</td><td class="r">${f(inc)||''}</td></tr>`}).join('');
  const k=(n,t)=>`<div style="border:1px solid #bbb;border-radius:8px;padding:8px 10px"><b style="font-size:20px;color:#0f766e">${n}</b><br>${t}</div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>Surveillance report ${e_(c.name)} ${mkName(mk)}</title>${docCss}</head><body><button onclick="print()" style="float:right">Print / Save PDF</button>
  ${window.clientLogoImg?clientLogoImg(56):''}<h1>Surveillance report — ${e_(c.name)}</h1><p class="mut">${mkName(mk)}${sid!=null?' · '+e_((sites[0]||{}).name||''):sites.length>1?' · all sites':''}</p>
  <h3>Summary of the month</h3><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">${k(rd.length,'Rounds done (checkpoints ticked)')}${k(gdone+(glate?' ('+glate+' late)':''),'Gate register photos sent')}${k(gp,'Gate passes issued')}${k(inc.length+' ('+(inc.length-open)+' closed, '+open+' open)','Incidents')}${k(vs.length,'Field officer visits')}${k(avg+(rates.length?' / 5':''),'Visit rating (average)')}</div>
  <p class="mut" style="margin-top:8px">Duty handovers recorded: ${ho.length} · Daily reports: ${dl.length}</p>
  <h3>Day by day</h3><table><thead><tr><th>Day</th><th class="r">Rounds</th><th class="r">Gate register</th><th class="r">Gate passes</th><th class="r">Incidents</th></tr></thead><tbody>${rowsD}</tbody></table>
  <h3 style="page-break-before:always">Incidents</h3>${incH||'<p class="mut">No incident this month.</p>'}
  <h3 style="page-break-before:always">Field officer visits</h3>${visH?`<table><thead><tr><th>Date</th><th>Met</th><th>Rating</th></tr></thead><tbody>${visH}</tbody></table>`:'<p class="mut">No visit this month.</p>'}${acts?'<h3>Action points from visits</h3><ul>'+acts+'</ul>':''}${sel?'<h3>Selected photos</h3>'+sel:''}
  </body></html>`}
window.svReportDoc=svReportDoc;
function svReportAsk(c,mk){const ss=sitesOf(c).filter(x=>x.id!=null);openModal(`<h3>${L('Surveillance report','सर्विलांस रिपोर्ट')} · ${e_(c.name)} · ${mkName(mk)}</h3><p style="font-size:12.5px;color:var(--muted)">${L('Guard names are not shown in this report.','इस रिपोर्ट में गार्ड के नाम नहीं आते।')}</p><div class="fgrid"><div><label>${L('Site','साइट')}</label><select class="inp" name="site"><option value="">${L('All sites together','सब साइट का जोड़')}</option>${ss.length>1?ss.map(x=>`<option value="${x.id}">${e_(x.name||'')}</option>`).join(''):''}</select></div><div><label>${L('Photos','फ़ोटो')}</label><select class="inp" name="pm"><option value="sel">${L('Selected','चुनी हुई')}</option><option value="inc">${L('Only incident photos','सिर्फ़ incident की')}</option><option value="none">${L('No photos','कोई नहीं')}</option></select></div></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t_('cancel')}</button><button class="btn btn-p">${L('Make report','रिपोर्ट बनाएँ')}</button></div>`,async(f,close)=>{const v=Object.fromEntries(new FormData(f));close();toast(L('Making the report…','रिपोर्ट बन रही है…'));openDoc(await svReportDoc(c,mk,v.site===''?null:+v.site,v.pm))},false)}
/* the client's own screen (cportal.js) opens the same invoice and duty sheet, with the company details it was given */
window.clInvoiceDoc=(b,c,o)=>invoiceDoc(b,c,o);window.clAnnexDoc=(b,c)=>annexDoc(b,c);window.clOpenDoc=openDoc;
/* ---------- reminders ---------- */
window.clBillSweep=function(){const t=T0();if(clBillSweep.day===t&&clBillSweep.n===CLBILL.length+CLMON.length+'|'+CLMON.filter(m=>m.cap).length)return;clBillSweep.day=t;clBillSweep.n=CLBILL.length+CLMON.length+'|'+CLMON.filter(m=>m.cap).length;let n=0;
  const hr=(()=>{try{return hrId()}catch(e){return 0}})(), pm=prevMk(curMk());
  CLCLI.forEach(c=>{if(c.active===false)return;const al=allocs(c.id);
    billsOf(c.id).forEach(b=>{if(b.st!=='sent'||!b.due||b.due>=t)return;const o=outOf(b,al);if(o<=0)return;notify([...new Set([+c.fo,hr].filter(Boolean))],`${L('Payment overdue','पेमेंट बकाया')}: ${c.name} · ${b.no} · ${rs(o)} (${L('due','देय')} ${fd(b.due)})`,{page:'clientlive'},'CLDUE|'+b.id);n++});
    /* the client approved a month on the client portal: HR locks it and makes the bill; the field officer sees it too */
    CLMON.filter(m=>+m.cl===+c.id&&m.st==='sub'&&m.cap).forEach(m=>{const fo_=[...new Set([+c.fo,...sitesOf(c).map(x=>+x.fo)].filter(Boolean))];
      notify([...new Set([hr,...fo_].filter(Boolean))],`${L('Client approved the attendance','क्लाइंट ने अटेंडेंस मंज़ूर की')}: ${c.name} · ${mkName(m.mk)} (${m.cap.by||''}). ${L('HR: lock it and make the bill.','HR: लॉक करके बिल बनाएँ।')}`,{page:'clientlive'},'CLCAP|'+c.id+'|'+m.mk+'|'+(m.cap.at||''));n++});
    const fos=[...new Set([+c.fo,...sitesOf(c).filter(x=>x.active!==false).map(x=>+x.fo)].filter(Boolean))];if(fos.length&&+t.slice(8)>=2&&stOf(c.id,pm)==='open'&&(c.start||c.from||'')<=pm+'-31'&&billsOf(c.id).length+CLMAP.filter(m=>+m.cl===+c.id).length){notify(fos,`${L('Submit the attendance of','अटेंडेंस सबमिट करें')} ${mkName(pm)}: ${c.name}`,{page:'clientlive'},'CLSUB|'+c.id+'|'+pm);n++}});return n};
try{SCHEDJOBS.push(['Client bills overdue and site attendance to submit','बकाया क्लाइंट बिल और सबमिट करने वाली साइट अटेंडेंस',()=>{clBillSweep.day=null;return clBillSweep()}])}catch(e){}

/* ---------- present today on each site: the field officer's mark, else Time Office; relief counts on its site ---------- */
window.clPresentToday=function(c){const t=T0(), ms=mapsOn(c.id,t), emps=ms.map(m=>empOf(m.emp)).filter(Boolean), out={};sitesOf(c).forEach(x=>out[x.id]=0);
  let g={rows:[]};try{if(emps.length)g=agGrid(emps,t,t)}catch(e){}
  emps.forEach((e,i)=>{const m=ms.find(y=>+y.emp===+e.id), man=manOf(c.id,e.id,t), code=man&&!man.off?man.k:((g.rows[i]&&g.rows[i].cells[0])||{}).c, sid=siteOf(c,m&&m.site).id;if(code==='P'||code==='HD')out[sid]=(out[sid]||0)+1});
  CLDUTY.forEach(x=>{if(!x.off&&x.k==='R'&&+x.cl===+c.id&&x.d===t){const sid=siteOf(c,x.site).id;out[sid]=(out[sid]||0)+1}});return out};
/* ---------- the tabs ---------- */
window.clTabBody=function(tab,c){try{return tab==='att'?attHTML(c):tab==='bill'?billHTML(c):tab==='pay'?payHTML(c):''}catch(e){console.error('site billing',e);return `<div class="card" style="color:var(--bad)">${e_(e.message)}</div>`}};
const t_=k=>{try{return t(k)}catch(e){return k}};
try{const st=document.createElement('style');st.textContent=`
.sb-g td,.sb-g th{padding:5px 6px!important;text-align:center;font-size:12px;white-space:nowrap}
.sb-g td.n,.sb-g th.n{text-align:left;position:sticky;left:0;background:var(--card);z-index:1;min-width:150px}
.sb-g td.n small{display:block;color:var(--muted)}.sb-g th small{color:var(--muted);font-weight:400}
.sb-p{color:var(--ok)}.sb-a{color:var(--bad);font-weight:700}.sb-h{color:#c98a1b;font-weight:600}.sb-w,.sb-n{color:var(--muted)}.sb-l{color:var(--teal)}.sb-r{color:#2f6fb5;font-weight:700}.sb-d{color:#b5651d;font-weight:700}.sb-x{color:var(--line)}
.sb-m{box-shadow:inset 0 -2px 0 currentColor;background:rgba(201,162,39,.12)}.sb-td{background:var(--teal-l,rgba(15,110,86,.08))}
.sb-g [data-clcell]{cursor:pointer}.sb-g [data-clcell]:hover{outline:1px solid var(--teal);outline-offset:-1px}
.sb-tot td{font-weight:700;background:var(--bg)}
.sb-g tr.sb-st td{background:var(--bg);font-weight:700;text-align:left!important;position:static}.sb-g tr.sb-st td small{display:inline;font-weight:400;color:var(--muted);margin-left:6px}
.sb-b tr.sb-st td{font-weight:700;background:var(--bg);padding-top:9px!important}
.sb-lg{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:var(--muted);margin-top:8px}
.sb-b{margin-top:8px}.sb-b td{padding:7px 4px!important}.sb-b td:last-child{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.sb-b td small{display:block;color:var(--muted);font-size:11.5px}
.sb-b tr.sb-s td{font-weight:700;border-bottom:2px solid var(--text,#173)}.sb-b tr.sb-n2 td{font-weight:700;color:var(--teal);font-size:15px;border:0}.sb-neg{color:var(--bad)}`;document.head.appendChild(st)}catch(e){}

/* ---------- stores ---------- */
try{['CLDUTY','CLMON','CLBILL','CLPAY'].forEach(n=>{if(!DATASTORES.includes(n))DATASTORES.push(n)});['CLDUTY','CLMON'].forEach(n=>{if(!EMPSTORES.includes(n))EMPSTORES.push(n)})}catch(e){}
/* the field officer (not HR) writes only the duty marks of his own clients and the "submitted" mark of their month */
try{const _ok=apSyncOk;apSyncOk=function(n,d){if(n==='CLDUTY'){const c=d&&cliOf(d.cl);return !!c&&(d.site!=null&&d.site!==''?canSite(c,siteOf(c,d.site)):canMap(c))}if(n==='CLMON')return !!d&&d.st==='sub'&&canMap(cliOf(d.cl));return _ok.apply(this,arguments)}}catch(e){}

/* ---------- clicks ---------- */
const CL=()=>window.clState||{};
const curCli=()=>cliOf(CL().cid);
const takeGps=cb=>{try{navigator.geolocation.getCurrentPosition(p=>cb({lat:+p.coords.latitude.toFixed(6),lng:+p.coords.longitude.toFixed(6),acc:Math.round(p.coords.accuracy)}),()=>cb(null),{timeout:8000,maximumAge:60000})}catch(e){cb(null)}};
const mapOf=(c,eid,d)=>mapsOn(c.id,d).find(m=>+m.emp===+eid);
function setMan(c,eid,d,k){let m=manOf(c.id,eid,d);if(!m){const mp=mapOf(c,eid,d);m={id:++seq,cl:c.id,site:mp?siteOf(c,mp.site).id:'',emp:+eid,d,k:k||'P',off:!k,by:meId(),at:T0()};CLDUTY.push(m)}else{const was=m.off?'':m.k;if(was!==(k||'')&&m.at&&m.at<T0())m.h=(m.h||[]).concat({k:was,by:m.by,at:m.at}).slice(-5);if(k){m.k=k;m.off=false}else m.off=true;m.by=meId();m.at=T0()}return m}
function lock(c,mk){const K=calc(c,mk);let m=monOf(c.id,mk);if(!m){m={id:++seq,cl:c.id,mk};CLMON.push(m)}m.st='lock';m.lockBy=meId();m.lockAt=T0();m.snap=snapOf(K);if(m.cap)m.snap.cap={by:m.cap.by||'',at:m.cap.at||''};audit('Running Sites','Attendance locked',c.name,mk+' · '+K.done+' duty')}
document.addEventListener('change',ev=>{if(state.page!=='clientlive')return;const t=ev.target;
  if(t.matches('[data-clamk]')){S.amk=t.value;render();return}
  if(t.matches('[data-clbmk]')){S.bmk=t.value;render();return}
  if(t.matches('[data-clasite]')){S.asite=t.value===''?null:+t.value;S.rsite=null;S.rpost=null;render();return}
  if(t.id==='clRs'){S.rsite=+t.value;S.rpost=null;S.rq=(document.getElementById('clRq')||{}).value||S.rq;render();return}
  if(t.id==='clRp')S.rpost=+t.value;
  if(t.id==='clRk')S.rk=t.value;if(t.id==='clRd')S.rd=t.value;if(t.id==='clRq')S.rq=t.value});
document.addEventListener('click',ev=>{if(state.page!=='clientlive')return;const b=ev.target.closest('[data-clbgen],[data-clattpdf],[data-clsvr],[data-clpayb],[data-clphist],[data-clcell],[data-clmk],[data-cladd],[data-cldel],[data-clsub],[data-cllock],[data-clunlock],[data-clbmake],[data-clbapp],[data-clbdel],[data-clbsent],[data-clbpdf],[data-clbann],[data-clbgo],[data-clgoatt],[data-clpay],[data-clpdel],[data-clbopen]');if(!b)return;
  const d=b.dataset;
  if(d.clbopen){ev.stopPropagation();const C=CL();C.v='view';C.cid=+d.clbopen;C.tab='bill';render();scrollTo(0,0);return}
  const c=curCli();if(!c)return;const H=isHR();
  const mkA=mkList().includes(S.amk)?S.amk:curMk(), stA=stOf(c.id,mkA), E=canMap(c)&&(stA==='open'||(stA==='sub'&&H));
  const okOn=(eid,dt)=>{const mp=mapOf(c,eid,dt);return E&&!!mp&&canSite(c,siteOf(c,mp.site))};
  if(d.clcell){const [eid,dt]=d.clcell.split('|');if(!okOn(eid,dt))return;const m=manOf(c.id,eid,dt), cur=m&&!m.off?m.k:'';setMan(c,eid,dt,cur===''?'P':cur==='P'?'A':cur==='A'?'WO':'');render();return}
  if(d.clmk){const [eid,k]=d.clmk.split('|');if(!okOn(eid,T0()))return;const m0=manOf(c.id,eid,T0()), cur=m0&&!m0.off?m0.k:'', m=setMan(c,eid,T0(),cur===k?'':k);render();if(cur!==k)takeGps(g=>{if(g){m.gps=g}});return}
  if('cladd' in d){if(!E)return;const q=(document.getElementById('clRq')||{}).value||'', dt=(document.getElementById('clRd')||{}).value||'', k=(document.getElementById('clRk')||{}).value||'R';
    const mm=/\(([^()]+)\)\s*$/.exec(q), key=mm?mm[1].trim():'', e=DATA.emps.find(x=>String(x.code||x.id)===key)||DATA.emps.find(x=>x.name.toLowerCase()===q.trim().toLowerCase());
    if(!e)return toast(L('Choose the employee from the list','सूची से कर्मचारी चुनें'));const dt2=(document.getElementById('clRt')||{}).value||dt;if(!dt||dt.slice(0,7)!==mkA||dt2.slice(0,7)!==mkA)return toast(L('Choose dates of this month','इसी महीने की तारीख़ें चुनें'));if(dt2<dt)return toast(L('"To" must be on or after "From"','"कब तक" "कब से" के बाद हो'));
    const dl=[];for(let x=dt;x<=dt2;x=ad(x,1))dl.push(x);const skipM=dl.filter(x=>k==='R'&&mapsOn(c.id,x).some(m=>+m.emp===+e.id)), skipD=dl.filter(x=>CLDUTY.some(y=>!y.off&&+y.cl===+c.id&&+y.emp===+e.id&&y.d===x)), go=dl.filter(x=>!skipM.includes(x)&&!skipD.includes(x));
    if(!go.length)return toast(skipM.length?L('This person is mapped here on these days; mark P instead','यह व्यक्ति इन दिनों यहीं मैप्ड है; P लगाएँ'):L('Already added for these days','इन दिनों के लिए पहले से जुड़ा है'));
    const my=sitesOf(c).filter(x=>x.active!==false&&canSite(c,x)), rsid=(document.getElementById('clRs')||{}).value, st=my.find(x=>+x.id===+(rsid||(S.rsite!=null?S.rsite:S.asite)))||my[0];if(!st)return toast(L('No running site of this client is yours','इस क्लाइंट की कोई चालू साइट आपकी नहीं'));
    const rp=(document.getElementById('clRp')||{}).value, pt=postsOf(st).find(p=>rp!=null&&rp!==''&&+p.id===+rp)||postOf(st,null,e);
    go.forEach(x=>CLDUTY.push({id:++seq,cl:c.id,site:st.id,post:pt?pt.id:'',emp:+e.id,d:x,k,off:false,by:meId(),at:T0()}));audit('Running Sites',k==='R'?'Relief duty':'Extra duty',e.name+' · '+c.name+(multiOf(c)?' · '+st.name:''),dt+(dt2!==dt?' – '+dt2:''));S.rsite=st.id;S.rq='';S.rd=dt;S.rt=dt2;S.rk=k;toast(go.length+' '+L('day(s) added','दिन जोड़े')+(skipM.length+skipD.length?' · '+(skipM.length+skipD.length)+' '+L('skipped (mapped or already added)','छोड़े (मैप्ड या पहले से)'):''));render();return}
  if(d.cldel){const x=CLDUTY.find(y=>+y.id===+d.cldel);if(!E||!x||!canSite(c,siteOf(c,x.site)))return;if(x){x.off=true;x.by=meId();x.at=T0()}render();return}
  if('clsub' in d){if(!canMap(c)||stA!=='open')return;let m=monOf(c.id,mkA);if(!m){m={id:++seq,cl:c.id,mk:mkA};CLMON.push(m)}m.st='sub';m.subBy=meId();m.subAt=T0();m.cap=null;m.capOff=null;
    audit('Running Sites','Attendance submitted',c.name,mkA);try{notify([hrId()],`${L('Site attendance submitted','साइट अटेंडेंस सबमिट')}: ${c.name} · ${mkName(mkA)}. ${L('The client approves it on the client portal, then lock it for billing.','क्लाइंट पोर्टल पर मंज़ूर करेगा, फिर बिलिंग के लिए लॉक करें।')}`,{page:'clientlive'},'CLSUBD|'+c.id+'|'+mkA)}catch(e){}toast(L('Submitted. The client approves it on the client portal, then HR locks it.','सबमिट हुआ। क्लाइंट पोर्टल पर मंज़ूर करेगा, फिर HR लॉक करेगा।'));render();return}
  if('cllock' in d){if(!H||mkA>=curMk())return;const K=calc(c,mkA), noData=(K.has||[]).length&&K.has.every(h=>!h[1]), m0=monOf(c.id,mkA);
    let off=null;if(!(m0&&m0.cap)){const nt=prompt(L('The client has not approved this month on the client portal. How did the client approve it? (e.g. "by mail on 2 Dec")','क्लाइंट ने यह महीना पोर्टल पर मंज़ूर नहीं किया। क्लाइंट ने कैसे मंज़ूर किया? (जैसे "2 दिसंबर को मेल पर")'),'');if(nt==null)return;if(nt.trim().length<3)return toast(L('Write how the client approved it','लिखें कि क्लाइंट ने कैसे मंज़ूर किया'));off={note:nt.trim().slice(0,200),by:meId(),at:T0()}}
    if(noData&&!confirm(L(`Time Office has no attendance for ${mkName(mkA)}. Only the days marked here will count (${K.done} duty of ${K.req}). Lock anyway?`,`${mkName(mkA)} की टाइम ऑफ़िस अटेंडेंस नहीं है। सिर्फ़ यहाँ लगाए दिन गिनेंगे (${K.req} में से ${K.done} ड्यूटी)। फिर भी लॉक करें?`)))return;
    lock(c,mkA);if(off){const m1=monOf(c.id,mkA);m1.capOff=off;m1.snap.capOff={note:off.note,at:off.at}}toast(L('Locked. The bill can be made now.','लॉक हुआ। अब बिल बन सकता है।'));render();return}
  if('clunlock' in d){if(!H)return;const m=monOf(c.id,mkA);if(!m)return;const bs=monBills(c.id,mkA), done_=bs.filter(x=>x.st!=='draft'), nos=done_.map(x=>x.no).join(', ');
    if(done_.length&&!confirm(L(`Bill ${nos} is already approved or sent. Unlocking keeps it as "replaced"; after the new lock a new version is made with the same number. Continue?`,`बिल ${nos} पहले से मंज़ूर या भेजा हुआ है। अनलॉक पर यह "बदला गया" रहेगा; नए लॉक के बाद उसी नंबर का नया वर्ज़न बनेगा। आगे बढ़ें?`)))return;
    bs.forEach(bl=>{if(bl.st==='draft')CLBILL.splice(CLBILL.indexOf(bl),1);else bl.st='old'});m.st='open';m.snap=null;m.cap=null;m.capOff=null;audit('Running Sites','Attendance unlocked',c.name,mkA);toast(L('Opened again','फिर खुला'));render();return}
  const mkB=(()=>{const ms=mkList().filter(m=>m<curMk());return ms.includes(S.bmk)?S.bmk:ms[0]})();
  if(d.clbgo){S.bmk=d.clbgo;render();setTimeout(()=>{const x=[...document.querySelectorAll('h3')].find(h=>/Details|विवरण/.test(h.textContent));if(x)x.scrollIntoView({behavior:'smooth'})},50);return}
  if(d.clbgen)return genBill(c,d.clbgen);
  if(d.clsvr){return svReportAsk(c,d.clsvr)}
  if(d.clattpdf){const M=window.cpoMonthOf&&cpoMonthOf(c,d.clattpdf);if(!M||!window.cpAttDoc)return toast(L('Could not make the sheet','शीट नहीं बनी'));const org=(typeof ORGS!=='undefined'&&ORGS)||{};return openDoc(cpAttDoc(M,{name:c.name,address:c.address||''},{org:org.org||''}))}
  if(d.clpayb){const b=CLBILL.find(x=>+x.id===+d.clpayb);if(H&&b)payModal(c,b);return}
  if(d.clphist){S.phist=S.phist===+d.clphist?null:+d.clphist;render();return}
  if(d.clgoatt){S.amk=d.clgoatt;CL().tab='att';render();return}
  if(d.clbmake!=null){if(!H)return;const m=monOf(c.id,mkB);if(!m||m.st!=='lock'||!m.snap)return;const miss=missingUnits(c,mkB), want=d.clbmake==='*'?miss:miss.filter(u=>d.clbmake===''?u==null:u!=null&&+u===+d.clbmake);if(!want.length)return;
    want.forEach(u=>{const olds=billsOf(c.id).filter(x=>x.mk===mkB&&x.st==='old'&&(u==null?x.site==null:x.site!=null&&+x.site===+u)), last=olds.sort((a,b)=>(b.ver||1)-(a.ver||1))[0];
      CLBILL.push({id:++seq,cl:c.id,site:u,mk:mkB,no:last?last.no:'',ver:last?(last.ver||1)+1:1,st:'draft',date:'',due:'',calc:billCalc(c,m.snap,u),snap:JSON.parse(JSON.stringify(m.snap)),by:meId(),at:T0()});audit('Running Sites','Bill made',c.name+(u!=null?' · '+unitName(c,u):''),mkB)});
    toast(want.length>1?L(`${want.length} draft bills made`,`${want.length} ड्राफ़्ट बिल बने`):L('Draft bill made','ड्राफ़्ट बिल बना'));render();return}
  const bl=CLBILL.find(x=>+x.id===+(d.clbapp||d.clbdel||d.clbsent||d.clbpdf||d.clbann||0));
  if(d.clbapp&&bl&&H&&bl.st==='draft'){bl.date=T0();if(!bl.no)bl.no=nextNo(c,bl.date);bl.st='appr';bl.apBy=meId();audit('Running Sites','Bill approved',c.name+(bl.site!=null?' · '+(bl.calc.siteName||''):''),bl.no+' · '+bl.calc.total);toast(L('Approved','मंज़ूर हुआ')+': '+bl.no);render();return}
  if(d.clbdel&&bl&&H&&bl.st==='draft'){if(!confirm(L('Delete this draft bill?','यह ड्राफ़्ट बिल हटाएँ?')))return;CLBILL.splice(CLBILL.indexOf(bl),1);render();return}
  if(d.clbsent&&bl&&H&&bl.st==='appr'){bl.st='sent';bl.sentAt=T0();bl.due=ad(T0(),c.terms==null?30:+c.terms);audit('Running Sites','Bill sent',c.name,bl.no);toast(L('Marked as sent. Due on ','भेजा गया। देय: ')+fd(bl.due));render();return}
  if(d.clbpdf&&bl)return openDoc(invoiceDoc(bl,c));
  if(d.clbann&&bl)return openDoc(annexDoc(bl,c));
  if('clpay' in d){if(!H)return;const v=id=>(document.getElementById(id)||{}).value||'', amt=+v('clPa')||0, tds=+v('clPt2')||0, dt=v('clPd')||T0();
    if(amt<=0&&tds<=0)return toast(L('Enter the amount','रकम लिखें'));if(dt>T0())return toast(L('The date cannot be in the future','तारीख़ आगे की नहीं हो सकती'));
    CLPAY.push({id:++seq,cl:c.id,d:dt,amt:r2(amt),tds:r2(tds),mode:v('clPm'),ref:v('clPr').trim(),by:meId(),at:T0()});audit('Running Sites','Payment',c.name,rs(amt)+(tds?' + TDS '+rs(tds):''));toast(L('Payment saved','पेमेंट सेव हुई'));render();return}
  if(d.clpdel&&H){const p=CLPAY.find(x=>+x.id===+d.clpdel);if(!p||!confirm(L('Delete this payment?','यह पेमेंट हटाएँ?')))return;CLPAY.splice(CLPAY.indexOf(p),1);audit('Running Sites','Payment deleted',c.name,rs(p.amt));render();return}
},true);
})();
/* the attendance a field officer marks at a site goes to Time Office and payroll once HR locks that month: P, relief and extra duty count as present, A as absent, WO as a weekly off; an approved leave stays */
(function(){let key='', idx={};
  const build=()=>{const k=CLDUTY.map(x=>x.emp+x.d+x.k+(x.off?1:0)).join(',')+'|'+CLMON.map(m=>m.cl+m.mk+m.st).join(',');if(k===key)return idx;key=k;idx={};
    const lk=new Set(CLMON.filter(m=>m.st==='lock').map(m=>m.cl+'|'+m.mk));
    CLDUTY.forEach(x=>{if(x.off||!x.d||!lk.has(x.cl+'|'+x.d.slice(0,7)))return;const k2=x.emp+'|'+x.d, k3=x.k==='R'||x.k==='X'?'P':x.k;const old=idx[k2];
      if(!old||k3==='P'||(old==='WO'&&k3==='A'))idx[k2]=k3});return idx};
  window.siteMark=(emp,s)=>{try{return build()[emp+'|'+s]||''}catch(e){return ''}};
  try{const _dr=dayRec;dayRec=function(emp,d){const r=_dr(emp,d);try{const s=ds(d), v=window.siteMark(emp,s);if(!v||!r||r.st==='LV')return r;
    if(v==='P')return{...r,st:'P',in:r.in||'',out:r.out||'',src:L('Site attendance','साइट अटेंडेंस'),site:true};
    if(v==='A')return{st:'A',in:'',out:'',src:L('Site attendance','साइट अटेंडेंस'),site:true};
    if(v==='WO')return{st:'W',src:L('Site attendance','साइट अटेंडेंस'),site:true}}catch(e){}return r}}catch(e){console.warn('site to payroll',e)}})();
