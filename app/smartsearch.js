/* ================= Smart Search (Ctrl K): one box for a task, an employee and a month =================
   Type the task and the employee in the same box, in any order: "salary change E0012", "attendance 12 nov", "letter ramesh".
   The box finds three things in what is typed: the task (salary, attendance, letter, leave, profile...), the employee (code or
   name) and a month (nov, 11/2026, 2026-11). What it found shows as chips; Enter opens that screen for that employee.
   A task the signed-in person may not do is not listed. Tasks that need approval go for approval as before.
   The screens are the existing ones (Cockpit 360 view, the Cockpit actions, the salary dialog). Pages and Core Setting
   screens are still found by their names. */
(function(){
const low=s=>String(s||'').toLowerCase().trim();
const MON={jan:1,january:1,feb:2,february:2,mar:3,march:3,apr:4,april:4,may:5,jun:6,june:6,jul:7,july:7,aug:8,august:8,sep:9,sept:9,september:9,oct:10,october:10,nov:11,november:11,dec:12,december:12,
 'जनवरी':1,'फरवरी':2,'फ़रवरी':2,'मार्च':3,'अप्रैल':4,'मई':5,'जून':6,'जुलाई':7,'अगस्त':8,'सितंबर':9,'सितम्बर':9,'अक्टूबर':10,'नवंबर':11,'नवम्बर':11,'दिसंबर':12,'दिसम्बर':12};
const pad2=n=>String(n).padStart(2,'0');
/* the employees the signed-in person may look at */
const people=()=>{try{return (typeof ckEmps==='function'?ckEmps():DATA.emps)||[]}catch(e){return DATA.emps}};
const may=()=>canManage()||state.role==='manager';
const actOk=id=>{const a=ACTS.find(x=>x.id===id);return !!(a&&!a.soon&&ckActOk(a))};
/* put the employee into the dialog that just opened */
function prefill(id,typeWords){setTimeout(()=>{const bg=[...document.querySelectorAll('.modal-bg')].pop();if(!bg)return;
  const x=empById(id)||{}, has=s=>[...s.options].some(o=>o.value==id&&(low(o.textContent).includes(low(x.name).split(' ')[0])||low(o.textContent).includes(low(x.code))));
  const sc=bg.querySelector('select[name="sc"]');if(sc&&[...sc.options].some(o=>o.value==='emp')&&sc.value!=='emp'){sc.value='emp';sc.dispatchEvent(new Event('change',{bubbles:true}));setTimeout(()=>prefill(id,typeWords),120);return}
  const sels=[...bg.querySelectorAll('select')].filter(has), pick=['emp','e','to','v','employee','who','ee'].map(n=>sels.find(s=>s.name===n)).find(Boolean)||sels.find(s=>!['sign','mgr','fm','by','tr','trainer','rev','signer'].includes(s.name));
  if(pick){pick.value=String(id);pick.dispatchEvent(new Event('change',{bubbles:true}))}
  const cb=bg.querySelector(`input[type=checkbox][name="e${id}"]`);if(cb&&!cb.checked){cb.checked=true;cb.dispatchEvent(new Event('change',{bubbles:true}))}
  if(typeWords&&typeWords.length){const s=bg.querySelector('select[name="type"]');if(s){const o=[...s.options].find(o=>typeWords.some(w=>low(o.textContent).includes(w)));if(o){s.value=o.value;try{if(typeof ltInfo==='function')ltInfo(s)}catch(x){}s.dispatchEvent(new Event('change',{bubbles:true}))}}}},80)}
/* open the 360 view of the employee on one tab (and month); without the Cockpit, the employee's profile */
function open360(id,tab,mk){
  if(can('cockpit','V')){ckOpenEmp(id);state.ckt=tab||'ov';if(mk)state.ckm=mk;render();return}
  state.page='employees';state.view={type:'view',id};state.ptab=tab==='sal'?'job':'personal';render()}

/* the tasks for one employee: what to type, who may do it, what opens */
const VIEW=(id,en,hi,kw,tab,perm,month)=>({id,en,hi,kw,month:!!month,ok:()=>can(perm,'V')&&(perm==='cockpit'||can('cockpit','V')||['prof','sal'].includes(tab)),run:(e,mk)=>open360(e,tab,mk)});
const EA=[
 VIEW('ov','Overview (360)','सारांश (360)',['overview','360','summary','saransh','सारांश'],'ov','cockpit'),
 VIEW('prof','Profile and job details','प्रोफ़ाइल और नौकरी की जानकारी',['profile','detail','details','job','naukri','प्रोफ़ाइल','प्रोफाइल','नौकरी'],'prof','ck_profile'),
 {id:'salchg',en:'Change salary',hi:'सैलरी बदलें',kw:['salary','change','badlo','badalna','ctc','वेतन','सैलरी','बदलें','बदलो','बदलना'],
  ok:()=>canManage()&&can('payroll','E'),run:e=>{const x=empById(e);if(typeof salMethod==='function'&&salMethod(x)==='ctc')ctcModal(e);else{state.page='employees';state.view={type:'edit',id:e};render()}}},
 VIEW('sal','Salary and payslip','सैलरी और पे-स्लिप',['salary','payslip','slip','vetan','tankhwah','वेतन','सैलरी','पे-स्लिप','पेस्लिप'],'sal','ck_salary',1),
 VIEW('att','Attendance (month wise)','हाज़िरी (महीने वार)',['attendance','hazri','haziri','present','absent','हाज़िरी','हाजिरी'],'att','ck_att',1),
 {id:'punch',en:'Correct the punches of a day',hi:'किसी दिन की पंच सुधारें',kw:['correct','correction','punch','punches','miss','missed','sudhar','sudharo','attendance','सुधार','पंच'],ok:()=>actOk('exfix'),run:e=>ckRun(ACTS.find(a=>a.id==='exfix'),e)},
 {id:'leaveon',en:'Apply leave on behalf',hi:'उसकी ओर से छुट्टी लगाएँ',kw:['leave','apply','lagao','lagana','behalf','chutti','chhutti','छुट्टी','लगाओ','लगाएँ'],ok:()=>actOk('leaveon'),run:e=>ckRun(ACTS.find(a=>a.id==='leaveon'),e)},
 VIEW('lv','Leave balance and history','छुट्टी का बैलेंस और इतिहास',['leave','leaves','balance','chutti','chhutti','छुट्टी'],'lv','ck_leave'),
 {id:'letter',en:'Issue a letter',hi:'पत्र जारी करें',kw:['letter','letters','issue','warning','notice','show','cause','appointment','experience','relieving','confirmation','पत्र','लेटर'],ok:()=>actOk('letter')&&can('eg_let','A'),
  run:(e,mk,words)=>{ckRun(ACTS.find(a=>a.id==='letter'));prefill(e,(words||[]).filter(w=>w.length>=4&&!['letter','letters','issue','पत्र','लेटर'].includes(w)))}},
 VIEW('let','Letters given','दिए गए पत्र',['letters','letter','पत्र'],'let','ck_letter'),
 {id:'mgrchg',en:'Change manager (goes for approval; old pending work can move to the new manager)',hi:'मैनेजर बदलें (अप्रूवल से जाएगा; पुराने मैनेजर का लंबित काम नए को जा सकता है)',kw:['manager','mgr','change','reporting','boss','functional','transfer','badlo','मैनेजर','बदलें','बदलाव'],ok:()=>can('employees','E')&&typeof bulkMgrModal==='function',run:e=>bulkMgrModal(e)},
 {id:'edit',en:'Transfer or edit employee (manager, branch, designation, status)',hi:'ट्रांसफ़र या कर्मचारी बदलें (मैनेजर, ब्रांच, पद, स्टेटस)',kw:['edit','update','manager','branch','transfer','tabadla','status','designation','promotion','एडिट','ट्रांसफर','तबादला'],ok:()=>actOk('editemp'),run:e=>ckRun(ACTS.find(a=>a.id==='editemp'),e)},

 {id:'task',en:'Give a task',hi:'टास्क दें',kw:['task','tasks','kaam','work','todo','assign','टास्क','काम'],ok:()=>typeof asgNewModal==='function'&&(canManage()||state.role==='manager'),run:e=>{asgNewModal();prefill(e)}},
 {id:'incr',en:'Increment / salary revision',hi:'इंक्रीमेंट / वेतन संशोधन',kw:['increment','hike','raise','revise','revision','appraisal','badhotri','इंक्रीमेंट','बढ़ोतरी','संशोधन'],ok:()=>canManage()&&can('payroll','E'),
  run:e=>{const x=empById(e);if(typeof salMethod==='function'&&salMethod(x)==='ctc')ctcModal(e);else srevModal(e)}},
 {id:'shift',en:'Assign a shift',hi:'शिफ़्ट दें',kw:['shift','roster','timing','शिफ्ट','शिफ़्ट'],ok:()=>typeof assignModal==='function'&&(canManage()||can('timeoffice','E')),run:e=>{state.page='timeoffice';render();assignModal();prefill(e)}},
 {id:'course',en:'Assign a training course',hi:'ट्रेनिंग कोर्स दें',kw:['course','courses','training','learning','assign','कोर्स','ट्रेनिंग'],ok:()=>actOk('asgc'),run:e=>{ckRun(ACTS.find(a=>a.id==='asgc'));prefill(e)}},
 {id:'ojt',en:'Start on-the-job training (OJT)',hi:'ऑन-द-जॉब ट्रेनिंग (OJT) शुरू करें',kw:['ojt','coaching','onjob','training'],ok:()=>typeof ojtNewModal==='function'&&canManage(),run:e=>{state.page='training';state.tntab='ojt';render();ojtNewModal();prefill(e)}},
 {id:'incs',en:'Assign an incentive structure',hi:'इंसेंटिव स्ट्रक्चर दें',kw:['incentive','commission','इंसेंटिव'],ok:()=>typeof incAsgModal==='function'&&canManage(),run:e=>{incAsgModal();prefill(e)}},
 {id:'adj',en:'Addition or deduction in this month',hi:'इस महीने जोड़ या कटौती',kw:['addition','deduction','deduct','bonus','arrear','arrears','fine','katauti','कटौती','बोनस'],ok:()=>typeof adjModal==='function'&&canManage()&&can('payroll','E'),run:e=>{state.page='payroll';state.paym=state.paym||curMk();render();adjModal();prefill(e)}},
 {id:'ltadj',en:'Add or cut a leave balance',hi:'छुट्टी का बैलेंस जोड़ें या घटाएँ',kw:['balance','credit','cut','leave','छुट्टी','बैलेंस'],ok:()=>actOk('ltadj'),run:e=>{ckRun(ACTS.find(a=>a.id==='ltadj'));prefill(e)}},
 {id:'pip',en:'PIP or warning letter',hi:'PIP या चेतावनी पत्र',kw:['pip','warning','improvement','चेतावनी'],ok:()=>actOk('pip')&&can('eg_let','A'),run:e=>{ckRun(ACTS.find(a=>a.id==='pip'));prefill(e,['pip','warning'])}},
 {id:'career',en:'Career growth assessment (promotion)',hi:'करियर ग्रोथ आकलन (प्रमोशन)',kw:['career','growth','promotion','promote','प्रमोशन','करियर'],ok:()=>typeof cgAssModal==='function'&&can('pms','E'),run:e=>cgAssModal(e)},
 {id:'wish',en:'Send a wish (birthday or work anniversary)',hi:'शुभकामना भेजें (जन्मदिन या सालगिरह)',kw:['wish','birthday','bday','anniversary','badhai','बधाई','जन्मदिन'],ok:()=>typeof wishModal==='function',run:(e,mk,w)=>wishModal(e,(w||[]).some(x=>/anniv|सालगिरह/.test(x))?'anniv':'bday')},
 {id:'counsel',en:'Assign counselling',hi:'काउंसलिंग दें',kw:['counsel','counsels','counseling','counselling','counsellor','counselor','काउंसलिंग','काउंसिलिंग','काउंसलर'],ok:()=>can('pms','E')&&typeof ctNewModal==='function'&&(!window.partOn||partOn('pms','counsel')),run:(e)=>{state.page='pms';state.pmtab='counsel';render();ctNewModal();prefill(e)}},
 VIEW('doc','Documents','दस्तावेज़',['document','documents','doc','docs','kyc','दस्तावेज़','दस्तावेज'],'doc','ck_doc'),
 VIEW('adv','Advance and loan','एडवांस और लोन',['advance','loan','एडवांस','लोन'],'adv','ck_adv'),
 VIEW('exp','Expenses','एक्सपेंस',['expense','expenses','claim','kharcha','खर्च'],'exp','ck_exp'),
 {id:'astiss',en:'Issue an asset',hi:'एसेट दें',kw:['issue','asset','laptop','mobile','sim','एसेट'],ok:()=>actOk('astiss'),run:e=>{ckRun(ACTS.find(a=>a.id==='astiss'));prefill(e)}},
 VIEW('ast','Assets held','पास के एसेट',['asset','assets','laptop','एसेट'],'ast','ck_asset'),
 VIEW('train','Training','ट्रेनिंग',['training','course','courses','ट्रेनिंग'],'train','ck_train'),
 VIEW('perf','Performance','परफ़ॉर्मेंस',['performance','kpi','score','rating','परफ़ॉर्मेंस','परफॉर्मेंस'],'perf','ck_perf'),
 {id:'exitrec',en:'Record an exit (resignation)',hi:'एक्ज़िट दर्ज करें (इस्तीफ़ा)',kw:['exit','resign','resignation','relieve','istifa','इस्तीफ़ा','इस्तीफा'],ok:()=>actOk('recexit'),run:e=>{ckRun(ACTS.find(a=>a.id==='recexit'));prefill(e)}},
 VIEW('exit','Exit status','एक्ज़िट की स्थिति',['exit','fnf','settlement','एक्ज़िट'],'exit','ck_exit'),
 {id:'ploc',en:'Punch location (places and delete)',hi:'पंच लोकेशन (जगहें और हटाना)',kw:['punch','location','locations','place','places','geo','पंच','लोकेशन','जगह'],ok:()=>['admin','hr'].includes(state.role)&&can('cockpit','V'),run:e=>open360(e,'ploc')},
 VIEW('hist','History','इतिहास',['history','itihas','log','इतिहास'],'hist','ck_hist')];

/* ---------- reading what was typed ---------- */
function parse(q){const words=low(q).split(/[\s,]+/).filter(Boolean), used=new Set();
  /* month */
  let mk='';const cm=curMk();
  words.forEach((w,i)=>{let m=null,y=null,r;
    if(MON[w]){m=MON[w];const nx=words[i+1];if(nx&&/^20\d\d$/.test(nx)){y=+nx;used.add(i+1)}}
    else if((r=w.match(/^(\d{1,2})[\/-](20\d\d)$/)))[m,y]=[+r[1],+r[2]];
    else if((r=w.match(/^(20\d\d)-(\d{1,2})$/)))[y,m]=[+r[1],+r[2]];
    if(m&&m>=1&&m<=12&&!mk){if(!y){y=+cm.slice(0,4);if(pad2(m)>cm.slice(5))y--}mk=y+'-'+pad2(m);used.add(i)}});
  /* employee: a code, a number at the end of a code, or a name */
  let emps=[];const ps=people();
  words.forEach((w,i)=>{if(used.has(i)||emps.length===1&&emps.exact)return;
    const byCode=ps.filter(e=>low(e.code)===w);if(byCode.length){emps=byCode;emps.exact=1;used.add(i);return}
    if(/^\d{1,6}$/.test(w)){const n=+w, h=ps.filter(e=>{const d=String(e.code||'').match(/(\d+)\s*$/);return d&&+d[1]===n});if(h.length){emps=h;emps.exact=h.length===1;used.add(i);return}}});
  if(!emps.length){const nw=words.filter((w,i)=>!used.has(i)&&w.length>=3&&!/^\d+$/.test(w)&&!EA.some(a=>a.kw.includes(w))&&!MON[w]);
    if(nw.length){const h=ps.filter(e=>{const parts=low(e.name).split(/\s+/);return nw.every(w=>parts.some(p=>p.startsWith(w)))});
      if(h.length){emps=h.slice(0,6);words.forEach((w,i)=>{if(nw.includes(w))used.add(i)})}}}
  /* task: the most typed words of one task */
  const rest=words.filter((w,i)=>!used.has(i));
  const acts=EA.filter(a=>a.ok()).map(a=>({a,s:rest.filter(w=>a.kw.some(k=>k===w||(w.length>=4&&k.startsWith(w)))).length})).filter(x=>x.s>0).sort((x,y)=>y.s-x.s);
  const top=acts.length?acts[0].s:0;
  return {words,rest,mk,emps,acts:acts.filter(x=>x.s===top).map(x=>x.a),more:acts.filter(x=>x.s<top).map(x=>x.a)}}

/* ---------- the rows of the list ---------- */
function rowsFor(q){const out=[], P=may()?parse(q):{words:[],rest:[],mk:'',emps:[],acts:[],more:[]}, nE=e=>`${e.name} · ${e.code}`, mL=P.mk?' · '+mkP(P.mk):'';
  const one=P.emps.length===1?P.emps[0]:null;
  if(one&&P.acts.length)P.acts.concat(P.more).forEach(a=>out.push({kind:'do',label:`${L(a.en,a.hi)} · ${one.name}${a.month?mL:''}`,sub:one.code,run:()=>a.run(one.id,a.month?P.mk:'',P.rest)}));
  else if(one){out.push({kind:'emp',emp:one});EA.filter(a=>a.ok()).forEach(a=>out.push({kind:'do',label:L(a.en,a.hi)+(a.month?mL:''),sub:'',run:()=>a.run(one.id,a.month?P.mk:'',P.rest)}))}
  else if(P.emps.length&&P.acts.length)P.emps.forEach(e=>P.acts.forEach(a=>out.push({kind:'do',label:`${L(a.en,a.hi)} · ${e.name}${a.month?mL:''}`,sub:e.code,run:()=>a.run(e.id,a.month?P.mk:'',P.rest)})));
  else if(P.emps.length)P.emps.forEach(e=>out.push({kind:'person',label:nE(e),sub:nm('desigs',e.desig)+' · '+nm('branches',e.branch),run:()=>open360(e.id,'ov')}));
  const asks=[];
  if(!(one||P.emps.length)&&P.acts.length)P.acts.concat(P.more).forEach(a=>asks.push({kind:'ask',label:L(a.en,a.hi)+(a.month?mL:''),sub:L('choose the employee','कर्मचारी चुनें'),run:()=>ckPickEmp(L(a.en,a.hi),id=>a.run(id,a.month?P.mk:'',P.rest))}));
  if(!P.emps.length){
    /* pages, sections and common tasks, as before */
    try{sbRows(q).forEach(r=>out.push({kind:r.kind==='act'?'task':'page',label:r.label,sub:r.kind==='act'?L('Task','काम'):r.mod,run:()=>sbGo(r.p,r.tk,r.tv)}))}catch(e){}
    /* a task that still needs an employee comes after the screens: Enter on "chhutti manzoor" opens the screen, not a dialog */
    out.push(...asks);
    /* Core Setting screens */
    const s=low(q);if(s.length>=2&&can('settings','V'))SGR.forEach(g=>g.tabs.forEach(k=>{const lab=String(stLabel(k)).replace(/\s*\(\d+\)\s*$/,'');if((low(lab)+' '+low(L(g.en,g.hi))).includes(s))out.push({kind:'set',label:lab,sub:'Core Setting › '+L(g.en,g.hi),run:()=>{state.page='settings';state.sgrp=g.id;state.stab=k;resetViews();state.sgrp=g.id;state.stab=k;render()}})}));
  }
  /* a page or setting whose name holds all of what was typed comes first */
  const s=low(q);if(s.length>=3&&!P.emps.length){const hit=out.filter(x=>['page','set','task'].includes(x.kind)&&low(x.label).includes(s));if(hit.length)return {P,rows:hit.concat(out.filter(x=>!hit.includes(x))).slice(0,24)}}
  return {P,rows:out.slice(0,24)}}

/* ---------- the box ---------- */
const chip=(t,c)=>`<span style="background:${c||'var(--teal-l,#e6f3f0)'};color:var(--teal,#0f766e);border-radius:6px;padding:2px 8px;font-size:12px;font-weight:600;white-space:nowrap">${esc(t)}</span>`;
sbPalette=function(){if(document.getElementById('sbPal'))return;const bg=document.createElement('div');bg.id='sbPal';bg.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:80;display:flex;justify-content:center;align-items:flex-start;padding-top:10vh';
  const ph=may()?L('Type a task and an employee: salary change E0012, attendance 12 nov…','काम और कर्मचारी लिखें: salary change E0012, attendance 12 nov…'):L('Search a page or a task…','पेज या काम खोजें…');
  bg.innerHTML=`<div style="background:var(--card,#fff);color:var(--text,#173);width:min(620px,94vw);border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.3);overflow:hidden">
   <input id="sbPalIn" type="search" autocomplete="off" placeholder="${esc(ph)}" style="width:100%;border:0;padding:16px 18px 8px;font-size:16px;outline:0;background:transparent;color:inherit">
   <div id="sbPalC" style="display:flex;flex-wrap:wrap;gap:6px;padding:0 18px 10px;min-height:6px;border-bottom:1px solid var(--line)"></div>
   <div id="sbPalL" style="max-height:56vh;overflow:auto;padding:6px 0"></div>
   <div style="padding:8px 16px;font-size:11px;color:var(--muted);border-top:1px solid var(--line)">↑ ↓ ${L('to move','चलने के लिए')} · Enter ${L('to open','खोलने के लिए')} · Esc ${L('to close','बंद करने के लिए')}</div></div>`;
  document.body.appendChild(bg);const inp=bg.querySelector('#sbPalIn'), list=bg.querySelector('#sbPalL'), chips=bg.querySelector('#sbPalC');let rows=[], sel=0;
  const close=()=>bg.remove();
  const draw=()=>{const r=rowsFor(inp.value), P=r.P;rows=r.rows.filter(x=>x.kind!=='emp');const card=r.rows.find(x=>x.kind==='emp');sel=Math.min(sel,Math.max(0,rows.length-1));
    chips.innerHTML=[...(P.acts.length?[chip('⚡ '+L(P.acts[0].en,P.acts[0].hi))]:[]),...(P.emps.length===1?[chip('👤 '+P.emps[0].name+' · '+P.emps[0].code)]:P.emps.length>1?[chip('👤 '+P.emps.length+' '+L('matches','मिले'))]:[]),...(P.mk?[chip('📅 '+mkP(P.mk))]:[])].join('');
    const head=card?`<div style="display:flex;gap:10px;align-items:center;padding:10px 18px;border-bottom:1px solid var(--line)"><div class="av" style="width:36px;height:36px">${esc(card.emp.name[0])}</div><div><b>${esc(card.emp.name)}</b> · ${esc(card.emp.code)}<br><small style="color:var(--muted)">${esc(nm('desigs',card.emp.desig))} · ${esc(nm('branches',card.emp.branch))}</small></div></div><div style="padding:6px 18px 2px;font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em">${L('For this employee','इस कर्मचारी के लिए')}</div>`:'';
    const tag=x=>x.kind==='do'||x.kind==='ask'?'⚡ ':x.kind==='person'?'👤 ':x.kind==='set'?'⚙ ':x.kind==='task'?'⚡ ':'';
    list.innerHTML=head+(rows.length?rows.map((x,i)=>`<div data-i="${i}" style="padding:9px 18px;display:flex;justify-content:space-between;gap:10px;cursor:pointer;${i===sel?'background:var(--teal-l,#e6f3f0)':''}"><span>${tag(x)}${esc(x.label)}</span><span style="color:var(--muted);font-size:12px;text-align:right">${esc(x.sub||'')}</span></div>`).join(''):`<div style="padding:16px 18px;color:var(--muted)">${L('Nothing found','कुछ नहीं मिला')}</div>`);
    list.querySelectorAll('[data-i]').forEach(d=>d.onclick=()=>go(+d.dataset.i));
    const s=list.querySelector(`[data-i="${sel}"]`);if(s&&s.scrollIntoView)s.scrollIntoView({block:'nearest'})};
  const go=i=>{const x=rows[i];if(!x)return;close();try{audit('Search','Open',x.label,inp.value)}catch(e){}x.run()};
  inp.oninput=()=>{sel=0;draw()};
  inp.onkeydown=e=>{if(e.key==='Escape')close();else if(e.key==='ArrowDown'){sel=Math.min(rows.length-1,sel+1);draw();e.preventDefault()}else if(e.key==='ArrowUp'){sel=Math.max(0,sel-1);draw();e.preventDefault()}else if(e.key==='Enter'){e.preventDefault();go(sel)}};
  bg.onclick=e=>{if(e.target===bg)close()};draw();inp.focus()};
/* ---------- the two-box search for HR, Admin and managers: Employee + What to see (+ month) + a separate page box ---------- */
{const _old=sbPalette;sbPalette=function(){
  if(!may())return _old.apply(this,arguments);
  if(document.getElementById('sbPal'))return;
  const bg=document.createElement('div');bg.id='sbPal';bg.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:80;display:flex;justify-content:center;align-items:flex-start;padding-top:10vh';
  const fld='width:100%;box-sizing:border-box;border:1.5px solid var(--line,#ccd);border-radius:8px;padding:9px 10px;font-size:14px;outline:0;background:var(--card,#fff);color:inherit';
  const lab='display:block;font-size:11px;color:var(--muted);font-weight:700;text-transform:uppercase;margin-bottom:3px';
  bg.innerHTML=`<div style="background:var(--card,#fff);color:var(--text,#173);width:min(640px,94vw);border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.3);overflow:hidden">
   <div style="display:flex;gap:10px;padding:14px 16px;border-bottom:1px solid var(--line);flex-wrap:wrap">
    <div style="flex:1;min-width:200px"><label style="${lab}">${L('Employee (code or name)','कर्मचारी (कोड या नाम)')}</label><input id="sbE" type="search" autocomplete="off" placeholder="E018 / Kabir" style="${fld}"></div>
    <div style="flex:1;min-width:200px"><label style="${lab}">${L('What to see','क्या देखना है')}</label><input id="sbT" type="search" autocomplete="off" placeholder="${esc(L('Choose or type: salary, attendance…','चुनें या लिखें: salary, attendance…'))}" style="${fld}"></div>
    <div id="sbMw" style="display:none;min-width:130px"><label style="${lab}">${L('Month','महीना')}</label><input id="sbM" type="month" style="${fld}"></div></div>
   <div id="sbL" style="max-height:46vh;overflow:auto;padding:6px 0"></div>
   <div style="padding:10px 16px;border-top:1px solid var(--line)"><label style="${lab}">${L('Open a page','पेज खोलें')}</label><input id="sbP" type="search" autocomplete="off" placeholder="${esc(L('payslip, reports, guard m…','payslip, reports, guard m…'))}" style="${fld}"></div>
   <div style="padding:8px 16px;font-size:11px;color:var(--muted);border-top:1px solid var(--line)">↑ ↓ ${L('to move','चलने के लिए')} · Enter ${L('to choose','चुनने के लिए')} · Esc ${L('to close','बंद करने के लिए')}</div></div>`;
  document.body.appendChild(bg);
  const E=bg.querySelector('#sbE'),T=bg.querySelector('#sbT'),M=bg.querySelector('#sbM'),MW=bg.querySelector('#sbMw'),PG=bg.querySelector('#sbP'),list=bg.querySelector('#sbL');
  let emp=null,act=null,foc='e',rows=[],sel=0;
  const close=()=>bg.remove();
  const nE=e=>`${e.name} · ${e.code}`;
  const draw=()=>{
    if(foc==='e'){const q=low(E.value);const ps=people().filter(e=>e.active!==false);const h=(q&&!emp?ps.filter(e=>low(e.code).includes(q)||low(e.name).split(/\s+/).some(w=>w.startsWith(q))||low(e.name).includes(q)):emp?[emp]:ps).slice(0,10);
      rows=h.map(e=>({label:`👤 ${nE(e)}`,sub:nm('desigs',e.desig)+' · '+nm('branches',e.branch),run:()=>{emp=e;E.value=nE(e);foc='t';T.focus();sel=0;draw()}}))}
    else if(foc==='t'){const q=low(T.value);const as=EA.filter(a=>a.ok()).filter(a=>!q||low(L(a.en,a.hi)).includes(q)||low(a.en).includes(q)||a.kw.some(k=>k.startsWith(q)||q.split(/\s+/).includes(k)));
      rows=as.map(a=>({label:L(a.en,a.hi),sub:a.month?L('asks the month','महीना पूछेगा'):'',run:()=>{act=a;T.value=L(a.en,a.hi);MW.style.display=a.month?'':'none';if(a.month&&!M.value){const c=curMk();M.value=c}if(!emp){foc='e';E.focus();E.select();draw();return}if(a.month){M.focus();return}go()}}))}
    else{const q=PG.value;rows=q.trim().length>=1?(()=>{const o=[];try{sbRows(q).forEach(r=>o.push({label:(r.kind==='act'?'⚡ ':'')+r.label,sub:r.kind==='act'?L('Task','काम'):r.mod,run:()=>{close();sbGo(r.p,r.tk,r.tv)}}))}catch(e){}
      const s=low(q);if(s.length>=2&&can('settings','V'))SGR.forEach(g=>g.tabs.forEach(k=>{const lb=String(stLabel(k)).replace(/\s*\(\d+\)\s*$/,'');if((low(lb)+' '+low(L(g.en,g.hi))).includes(s))o.push({label:'⚙ '+lb,sub:'Core Setting › '+L(g.en,g.hi),run:()=>{close();state.page='settings';state.sgrp=g.id;state.stab=k;render()}})}));return o.slice(0,20)})():[]}
    sel=Math.min(sel,Math.max(0,rows.length-1));
    list.innerHTML=rows.length?rows.map((x,i)=>`<div data-i="${i}" style="padding:9px 18px;display:flex;justify-content:space-between;gap:10px;cursor:pointer;${i===sel?'background:var(--teal-l,#e6f3f0)':''}"><span>${esc(x.label)}</span><span style="color:var(--muted);font-size:12px">${esc(x.sub||'')}</span></div>`).join(''):`<div style="padding:12px 18px;color:var(--muted);font-size:13px">${foc==='e'?L('No employee found.','कोई कर्मचारी नहीं मिला।'):foc==='t'?L('Nothing you may do here.','यहाँ आपके लिए कुछ नहीं।'):L('Type a page name.','पेज का नाम लिखें।')}</div>`;
    list.querySelectorAll('[data-i]').forEach(d=>d.onmousedown=ev=>{ev.preventDefault();rows[+d.dataset.i].run()});
    const sv=list.querySelector(`[data-i="${sel}"]`);if(sv&&sv.scrollIntoView)sv.scrollIntoView({block:'nearest'})};
  const go=()=>{if(!emp)return;close();try{audit('Search','Open',(act?act.en:'360')+' · '+emp.code,'')}catch(e){}
    const mk=act&&act.month?(M.value||''):'';if(act)act.run(emp.id,mk,[]);else open360(emp.id,'ov')};
  E.oninput=()=>{emp=null;foc='e';sel=0;draw()};T.oninput=()=>{act=null;MW.style.display='none';foc='t';sel=0;draw()};PG.oninput=()=>{foc='p';sel=0;draw()};
  E.onfocus=()=>{foc='e';sel=0;draw()};T.onfocus=()=>{foc='t';sel=0;draw()};PG.onfocus=()=>{foc='p';sel=0;draw()};
  M.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}};
  bg.onkeydown=e=>{if(e.key==='Escape'){close();return}
    if(e.target===M)return;
    if(e.key==='ArrowDown'){sel=Math.min(rows.length-1,sel+1);draw();e.preventDefault()}
    else if(e.key==='ArrowUp'){sel=Math.max(0,sel-1);draw();e.preventDefault()}
    else if(e.key==='Enter'){e.preventDefault();
      if(foc==='t'&&!T.value.trim()&&emp){go();return}
      if(rows[sel])rows[sel].run();else if(emp&&foc==='e')go()}};
  bg.onclick=e=>{if(e.target===bg)close()};
  draw();E.focus()}}
window.ssParse=parse;window.ssRows=rowsFor;
/* the search box at the top of the side menu opens the same box */
{const _rss=render;render=function(){const r=_rss.apply(this,arguments);try{const i=document.querySelector('#sbSearch input');if(i&&!i.dataset.ss){i.dataset.ss=1;i.setAttribute('readonly','');i.style.cursor='pointer';
  const open=e=>{e.preventDefault();i.blur();sbPalette()};i.addEventListener('mousedown',open);i.addEventListener('focus',open)}}catch(e){}return r}}
})();
