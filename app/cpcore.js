/* Client portal core: what a client login may see, built from the raw data of one client of the ERP.
   Pure code with no screen: the same file runs in the browser (HR's "See as client") and in the client-portal server function,
   so the preview and the client's own screen always show the same thing.
   Only the user's own sites go in. Never: rates (outside the bills the user may see), salary, a guard's mobile, Aadhaar, other clients.
   A Client Admin sees every site; a Site Head only the own sites. Bills only when allowed (Client Admin always, Site Head when turned on).
   In: {u:{role,sites,bills,name}, cli, maps, duty, mon, bills, pays, emps:{num:{name,code,desig,mobile}}, desigs:{num:name},
        att:{'num|date':{in,st}}, reqs, users, org, today, mk} */
(function(root){
const p2=n=>String(n).padStart(2,'0');
const addD=(d,n)=>{const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const dmo=mk=>new Date(Date.UTC(+mk.slice(0,4),+mk.slice(5,7),0)).getUTCDate();
const prevMk=mk=>{const y=+mk.slice(0,4), m=+mk.slice(5,7);return m===1?`${y-1}-12`:`${y}-${p2(m-1)}`};
const r2=n=>Math.round((+n||0)*100)/100;
const s_=(v,n)=>String(v==null?'':v).slice(0,n||200);
/* ---------- sites and mappings: the same rules as clientlive.js ---------- */
const virt=c=>({id:0,name:'Main site',address:c.address||'',fo:0,sup:0,head:{name:c.person||'',role:''},active:true,from:'',to:'',posts:[{id:0,desig:'',str:+c.str||0}]});
const sitesOf=c=>!c?[]:Array.isArray(c.sl)&&c.sl.length?c.sl:[virt(c)];
const postsOf=s=>s&&s.posts&&s.posts.length?s.posts:[{id:0,desig:'',str:0}];
const siteOf=(c,id)=>{const ss=sitesOf(c);return ss.find(s=>id!=null&&id!==''&&+s.id===+id)||ss[0]};
const postOf=(s,m,e)=>{const ps=postsOf(s);return ps.find(p=>m&&m.post!=null&&m.post!==''&&+p.id===+m.post)||(e?ps.find(p=>p.desig!==''&&p.desig!=null&&String(p.desig)===String(e.desig)):null)||ps[0]};
const mEnd=m=>[m.to,m.end].filter(Boolean).sort()[0]||'';

function build(I){
  const c=I.cli, u=I.u||{}, T=I.today, maps=I.maps||[], duty=I.duty||[], emps=I.emps||{}, dz=I.desigs||{}, att=I.att||{};
  if(!c)throw new Error('Client not found');
  const admin=u.role==='admin', mySet=new Set((u.sites||[]).map(Number));
  const all=sitesOf(c), live=all.filter(s=>s.active!==false);
  const vis=admin?all:all.filter(s=>mySet.has(+s.id));
  const visIds=new Set(vis.map(s=>+s.id));
  const pName=p=>p&&p.desig!==''&&p.desig!=null&&dz[p.desig]?dz[p.desig]:'Guard';
  const person=id=>{const e=id&&emps[id];return e?{name:s_(e.name,80),mobile:s_(e.mobile,15)}:null};
  const paused=(m,d)=>maps.some(x=>x.back!=null&&+x.back===+m.id&&x.from<=d&&(!mEnd(x)||d<=mEnd(x)));
  const mOn=(m,d)=>!!m.from&&m.from<=d&&(!mEnd(m)||d<=mEnd(m))&&!paused(m,d);
  const mine=maps.filter(m=>+m.cl===+c.id);
  const mapsOn=d=>mine.filter(m=>mOn(m,d));
  const man=(e,d)=>duty.find(x=>!x.off&&+x.cl===+c.id&&+x.emp===+e&&x.d===d&&(x.k==='P'||x.k==='A'||x.k==='WO'));
  /* a day the field officer changed after marking it: what it was, who changed it and when */
  const fixOf=(e,d)=>{const x=duty.find(y=>+y.cl===+c.id&&+y.emp===+e&&y.d===d&&Array.isArray(y.h)&&y.h.length&&y.k!=='R'&&y.k!=='X');if(!x)return '';const h=x.h[x.h.length-1], who=emps[x.by]||emps[h.by];return s_((h.k||'·')+' → '+(x.off?'·':x.k)+(who?' · '+who.name:'')+' · '+String(x.at||'').slice(0,10),120)};
  /* a day of a guard: the field officer's mark, else Time Office (in time = present) */
  const code=(e,d)=>{const m=man(e,d);if(m)return m.k;const a=att[e+'|'+d];if(!a)return '';if(a.st==='HD')return 'HD';if(a.in)return 'P';return s_(a.st,4)};
  const val=k=>k==='P'?1:k==='HD'?.5:0;
  const sid=s=>+s.id;
  /* ---------- today, site by site ---------- */
  const todayMaps=mapsOn(T);
  const sites=vis.map(s=>{
    const gs=todayMaps.filter(m=>sid(siteOf(c,m.site))===sid(s)).map(m=>{const e=emps[m.emp]||{name:'?',code:''}, k=code(m.emp,T), a=att[m.emp+'|'+T];
      return{name:s_(e.name,80),code:s_(e.code,20),post:pName(postOf(s,m,e)),since:m.from,till:m.type==='F'?(m.to||''):'',today:k,in:a&&a.in?s_(a.in,10):''}}).sort((a,b)=>a.name<b.name?-1:1);
    const relief=duty.filter(x=>!x.off&&x.k==='R'&&+x.cl===+c.id&&x.d===T&&sid(siteOf(c,x.site))===sid(s)).length;
    const str=postsOf(s).reduce((a,p)=>a+(+p.str||0),0);
    return{id:sid(s),name:s_(s.name||'Main site',80),address:s_(s.address,200),active:s.active!==false,
      posts:postsOf(s).map(p=>({name:pName(p),str:+p.str||0})),str,
      fo:person(+s.fo||+c.fo),sup:person(+s.sup),head:s.head&&s.head.name?{name:s_(s.head.name,80),role:s_(s.head.role,60)}:null,
      guards:gs,present:gs.filter(g=>g.today==='P'||g.today==='HD').length+relief,relief}});
  /* ---------- the month: duty done post by post, a day counts at most the strength ---------- */
  const now=T.slice(0,7), mk=/^\d{4}-\d{2}$/.test(I.mk||'')&&I.mk<=now?I.mk:now;
  const first=mk+'-01', last=mk+'-'+p2(dmo(mk)), st0=c.start||c.from||first, from=st0>first?st0:first, to=last<T?last:T;
  const dates=[];if(from<=to)for(let d=from;d<=to;d=addD(d,1))dates.push(d);
  const mon=(I.mon||[]).find(x=>+x.cl===+c.id&&x.mk===mk), st=mon&&mon.st?mon.st:'open', snap=st==='lock'&&mon.snap?mon.snap:null;
  const asite=vis.map(s=>{
    const a=[first,st0,s.from||''].sort().pop(), b=s.active===false&&s.to?(s.to<last?s.to:last):last;
    const slots=postsOf(s).map(p=>({p,str:+p.str||0,day:{}}));dates.forEach(d=>slots.forEach(x=>x.day[d]={v:0,r:0}));
    const slotOf=(m,e)=>{const p=postOf(s,m,e);return slots.find(x=>x.p===p)||slots[0]};
    const rows={};
    dates.forEach((d,j)=>mapsOn(d).forEach(m=>{if(sid(siteOf(c,m.site))!==sid(s))return;const e=emps[m.emp]||{name:'?',code:''}, sl=slotOf(m,e), k=code(m.emp,d), v=val(k);
      let r=rows[m.emp];if(!r)r=rows[m.emp]={emp:+m.emp,name:s_(e.name,80),code:s_(e.code,20),post:pName(sl.p),cells:dates.map(()=>null),fix:dates.map(()=>''),duty:0,ab:0};
      r.cells[j]=k;r.fix[j]=fixOf(m.emp,d);r.duty+=v;if(k==='A')r.ab++;sl.day[d].v+=v}));
    const ext=k=>duty.filter(x=>!x.off&&x.k===k&&+x.cl===+c.id&&x.d>=from&&x.d<=to&&sid(siteOf(c,x.site))===sid(s));
    const rel=ext('R'), xtra=ext('X');
    rel.forEach(x=>{const e=emps[x.emp], sl=slotOf({site:x.site,post:x.post},e);if(sl&&sl.day[x.d])sl.day[x.d].r++});
    let req=0, done=0;const day={};
    dates.forEach(d=>{let n=0,g=0;slots.forEach(x=>{if(d<a||d>b)return;n+=x.str;g+=Math.min(x.str,x.day[d].v+x.day[d].r)});req+=n;done+=g;day[d]=[r2(g),n]});
    /* the guard-wise totals the client approves: duties on the own post, relief/extra duties, absent days */
    const sum={};Object.values(rows).forEach(r=>{sum[r.emp]={name:r.name,code:r.code,duty:r2(r.duty),rx:0,ab:r.ab}});
    rel.concat(xtra).forEach(x=>{const e=emps[x.emp]||{name:'?',code:''};const q=sum[x.emp]=sum[x.emp]||{name:s_(e.name,80),code:s_(e.code,20),duty:0,rx:0,ab:0};q.rx++});
    let o={id:sid(s),name:s_(s.name||'Main site',80),str:slots.reduce((q,x)=>q+x.str,0),rows:Object.values(rows).map(({emp,...r})=>({...r,duty:r2(r.duty)})).sort((x,y)=>x.name<y.name?-1:1),
      sum:Object.values(sum).map(q=>({...q,tot:r2(q.duty+q.rx)})).sort((x,y)=>x.name<y.name?-1:1),
      day,relief:rel.length,extra:xtra.length,req:r2(req),done:r2(done),short:r2(Math.max(0,req-done)),locked:false};
    if(snap&&Array.isArray(snap.slots)&&snap.slots.length){const xs=snap.slots.filter(x=>+x.site===sid(s));if(xs.length){const sm=k=>r2(xs.reduce((q,x)=>q+(+x[k]||0),0));Object.assign(o,{req:sm('req'),done:sm('done'),short:sm('short'),extra:sm('extra'),locked:true})}}
    else if(snap&&vis.length===all.length&&all.length===1)Object.assign(o,{req:+snap.req||0,done:+snap.done||0,short:+snap.short||0,extra:+snap.extra||0,locked:true});
    return o});
  /* ---------- bills and payments ---------- */
  const seeBills=admin||!!u.bills;let bills=null, pays=null, money=null;
  if(seeBills){
    const bs=(I.bills||[]).filter(b=>+b.cl===+c.id&&(b.st==='appr'||b.st==='sent')&&b.calc).sort((a,b)=>a.mk<b.mk?-1:a.mk>b.mk?1:a.id-b.id);
    const ps=(I.pays||[]).filter(p=>+p.cl===+c.id).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.id-b.id);
    const al={}, left=bs.map(b=>({b,o:+b.calc.total||0}));let adv=0;
    ps.forEach(p=>{let v=(+p.amt||0)+(+p.tds||0);left.forEach(x=>{if(v<=0||x.o<=0)return;const q=Math.min(v,x.o);x.o-=q;v-=q;al[x.b.id]=(al[x.b.id]||0)+q});adv+=v});
    /* a Site Head sees the bills of the own sites; a bill of the whole client only when the own sites are all the sites */
    const coversAll=live.every(s=>mySet.has(+s.id));
    const ok=b=>admin||(b.site!=null?visIds.has(+b.site):coversAll);
    bills=bs.filter(ok).map(b=>{const tot=+b.calc.total||0, got=r2(Math.min(tot,al[b.id]||0)), out=r2(Math.max(0,tot-got));
      const status=out<=0?'paid':b.st==='sent'&&b.due&&b.due<T?'due':got>0?'part':'sent';
      const f=r=>b.site==null||r.site==null||+r.site===+b.site, sn=b.snap||{};
      return{id:b.id,no:s_(b.no,40),mk:b.mk,date:b.date||'',due:b.due||'',ver:b.ver||1,site:b.site==null?null:+b.site,siteName:b.site!=null?s_(b.calc.siteName||(siteOf(c,b.site)||{}).name,80):'',
        total:tot,tds:+b.calc.tds||0,net:+b.calc.net||tot,got,out,status,calc:b.calc,
        snap:{cap:sn.cap?{by:s_(sn.cap.by,80),at:s_(sn.cap.at,16)}:null,capOff:sn.capOff?{note:s_(sn.capOff.note,200),at:s_(sn.capOff.at,16)}:null,req:sn.req,done:sn.done,short:sn.short,extra:sn.extra,str:sn.str,bdays:sn.bdays,full:sn.full,days:sn.days,
          slots:(sn.slots||[]).filter(f).map(x=>({site:x.site,req:x.req,done:x.done,short:x.short,extra:x.extra})),
          rows:(sn.rows||[]).filter(f).map(r=>({name:r.name,code:r.code,site:r.site,siteName:r.siteName,post:r.post,duty:r.duty,ab:r.ab})),
          relief:(sn.relief||[]).filter(f).map(r=>({name:r.name,code:r.code,site:r.site,siteName:r.siteName,n:r.n})),
          extraRows:(sn.extraRows||[]).filter(f).map(r=>({name:r.name,code:r.code,site:r.site,siteName:r.siteName,n:r.n}))}}}).reverse();
    money={out:r2(bills.reduce((a,b)=>a+b.out,0)),due:bills.filter(b=>b.status==='due').length,adv:admin?r2(adv):0};
    if(admin)pays=ps.slice().reverse().slice(0,60).map(p=>({d:p.d,amt:+p.amt||0,tds:+p.tds||0,mode:s_(p.mode,30),ref:s_(p.ref,60)}))}
  /* ---------- requests ---------- */
  const reqs=(I.reqs||[]).filter(r=>admin||visIds.has(+r.site)).sort((a,b)=>b.id-a.id).slice(0,100).map(r=>{const s=siteOf(c,r.site), fo=person(+(s&&s.fo)||+c.fo);
    return{id:r.id,site:r.site,siteName:s_(s&&s.name,80),kind:r.kind,text:s_(r.text,1000),by:s_(r.by_name,80),at:s_(r.created_at,19),status:s_(r.status,40),no:s_(r.ticket_no,40),reply:s_(r.reply,1000),rating:r.rating||null,with:fo?fo.name:''}});
  /* ---------- the months to choose: from the start of the client, at most 13 ---------- */
  const months=[];let m=now;const startMk=String(c.start||c.from||'').slice(0,7);for(let i=0;i<13;i++){months.push(m);if(startMk&&m<=startMk)break;m=prevMk(m)}
  const org=I.org||{};
  return{
    me:{name:s_(u.name,80),role:admin?'admin':'site',bills:seeBills,sites:vis.map(s=>s_(s.name||'Main site',80))},
    client:{name:s_(c.name,120),address:s_(c.address,300),gstin:s_(c.gstin,20),person:s_(c.person,80),mobile:s_(c.mobile,15),sl:vis.map(s=>({id:sid(s),name:s_(s.name,80),address:s_(s.address,200)}))},
    org:{org:s_(org.org,120),address:s_(org.address,300),gstin:s_(org.gstin,20),bank:s_(org.bank,200),
      ...(seeBills?{pan:s_(org.pan,20),stCode:s_(org.stCode,4),sac:s_(org.sac,12).replace(/[^0-9A-Za-z]/g,''),lhPhone:s_(org.lhPhone,60),lhEmail:s_(org.lhEmail,120),website:s_(org.website,120),invTerms:s_(org.invTerms,3000)}:{})},
    today:T,sites,
    month:{mk,st,dates,sites:asite,all:vis.length===all.length,
      sub:mon&&mon.subBy&&st!=='open'?{by:s_((emps[mon.subBy]||{}).name,80),at:s_(mon.subAt,16)}:null,
      cap:mon&&mon.cap?{by:s_(mon.cap.by,80),at:s_(mon.cap.at,16)}:null,
      capOff:mon&&mon.capOff?{note:s_(mon.capOff.note,200),at:s_(mon.capOff.at,16)}:null},months,
    bills,pays,money,reqs,
    users:admin?(I.users||[]).filter(x=>x.role==='site').map(x=>({id:x.user_id,name:s_(x.name,80),sites:(x.sites||[]).map(i=>s_((all.find(s=>+s.id===+i)||{}).name,80)).filter(Boolean),bills:!!x.bills,last:x.last_login||'',active:x.active!==false})):[]
  }}
root.cpBuild=build;
})(typeof window!=='undefined'?window:globalThis);
