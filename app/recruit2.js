/* Recruitment: the candidate pipeline lives inside the vacancy. Hire sends an "Upcoming joining" task to HR; "Add to employee" opens the employee form already filled. */
(function(){try{
const OPEN=['Applied','Screening','Interview','Selected','Offered'];
const bucket=c=>c.stage==='Joined'||(c.hire&&!c.empId&&OPEN.includes(c.stage))?'hire':c.stage==='Applied'?'cand':c.stage==='Screening'?'scr':c.stage==='Interview'?'int':(c.stage==='Selected'||c.stage==='Offered')?'off':'';
const offerOf=c=>RC.offer.find(o=>o.cand===c.id&&o.st!=='Declined'&&o.st!=='Revoked')||RC.offer.find(o=>o.cand===c.id);
/* tabs: HR no longer needs the separate Candidates and Offers tabs */
{const _rt=recruitTabs;recruitTabs=function(){let t_=_rt().filter(x=>x!=='int');if(canManage()||recProf())t_=t_.filter(x=>x!=='cand'&&x!=='offer');return t_}}
{const _rp=recruitPage;recruitPage=function(){const tabs=recruitTabs();if(['cand','offer','int'].includes(state.rctab)&&!tabs.includes(state.rctab))state.rctab=tabs.includes('vac')?'vac':tabs[0];
  if(state.rctab==='vac'&&state.rcvv&&RC.vac.some(v=>v.id===state.rcvv)&&rcHr())return `<div class="page-h"><div><h1>${t('recruit')}</h1><p>${t('recruit_sub')}</p></div></div><div class="tabs">${tabs.map(k=>`<button data-rctab="${k}" class="${k==='vac'?'on':''}">${({dash:L('Overview','अवलोकन'),plan:L('Manpower plan','मैनपावर प्लान'),req:L('Requisitions','माँग'),vac:L('Vacancies','वैकेंसी'),int:L('Interviews','इंटरव्यू'),recr:L('Recruiters','रिक्रूटर'),rep:L('Reports','रिपोर्ट')})[k]||k}</button>`).join('')}</div>${vacBoard(state.rcvv)}`;
  return _rp()}}
function card(c){const b=bucket(c),off=offerOf(c),ivs=RC.iv.filter(x=>x.cand===c.id&&x.st!=='Cancelled'),lastIv=ivs[ivs.length-1],doneIv=ivs.filter(x=>x.st==='Done').slice(-1)[0],pend=ivs.some(x=>x.st==='Scheduled');
 const btn=(a,l,cls)=>`<button type="button" class="btn ${cls||'btn-o'} btn-s" data-vp="${a}:${c.id}" style="margin:2px 2px 0 0">${l}</button>`;
 const E=can('recruit','E');let info='',acts='';
 if(b==='cand'){info=c.source+' · ••••'+(c.mobile||'').slice(-4);if(E)acts=btn('scr',L('Move to Screening →','स्क्रीनिंग →'),'btn-p')}
 if(b==='scr'){info=L('Screening','स्क्रीनिंग');if(E)acts=btn('sched',L('Schedule interview →','इंटरव्यू तय करें →'),'btn-p')}
 if(b==='int'){info=lastIv?`${L('Round','राउंड')} ${lastIv.round} · ${fmtS(lastIv.date)} · ${nm_(lastIv.interviewer)}${lastIv.st==='Done'?' · '+lastIv.rating+'/10 '+lastIv.result:''}`:'';
  if(E){const my=ivs.find(x=>x.st==='Scheduled'&&x.interviewer===me()&&x.date<=TODAY_S);if(my)acts+=btn('fb:'+my.id,L('Give feedback','फ़ीडबैक दें'),'btn-p');
   acts+=btn('sched',L('Next round','अगला राउंड'));if(doneIv&&doneIv.result==='Select'&&!pend)acts+=btn('offer',L('Move to Offer →','ऑफ़र →'),'btn-p')}}
 if(b==='off'){info=off?`${off.no} · ${inr(off.ctc)} · ${off.st}`:L('Selected, offer not made','चयनित, ऑफ़र नहीं दिया');
  if(E){if(c.stage==='Selected')acts=btn('offer',L('Make offer','ऑफ़र दें'),'btn-p');else if(off&&off.st==='Offered')acts=btn('acc',L('Offer accepted','ऑफ़र स्वीकार'),'btn-p')+btn('dec',L('Declined','अस्वीकार'));else if(off&&off.st==='Accepted')acts=btn('hire',L('Move to Hire →','Hire →'),'btn-p')}}
 if(b==='hire'){if(c.stage==='Joined')info=`<span class="pill p-ok">${L('Joined','जॉइन')}${c.empId?' · '+esc((empById(c.empId)||{}).code||''):''}</span>`;
  else{info=`<span class="pill p-warn">${L('Joining task sent to HR','जॉइनिंग टास्क HR को भेजा')}</span> ${fmtS(c.hire.joinDate)}`;if(E)acts=btn('addemp',L('Add to employee','कर्मचारी जोड़ें'),'btn-p')}}
 return `<div class="card" style="padding:8px 10px;margin-bottom:6px;font-size:12px"><b style="font-size:13px">${esc(c.name)}</b><div style="color:var(--muted)">${info}</div>${acts}${btn('det',L('Details','विवरण'))}</div>`}
window.vacBoard=function(vid){const v=vacById(vid),cs=RC.cand.filter(c=>c.vac===vid);
 const K=[['cand',L('Candidates','उम्मीदवार')],['scr',L('Screening','स्क्रीनिंग')],['int',L('Interview','इंटरव्यू')],['off',L('Offer','ऑफ़र')],['hire','Hire']];
 const cnt=k=>cs.filter(c=>bucket(c)===k).length;
 const needs=k=>cs.some(c=>{if(bucket(c)!==k)return false;if(k==='cand'||k==='scr')return true;if(k==='off')return c.stage==='Selected'||(offerOf(c)&&['Offered','Accepted'].includes(offerOf(c).st));if(k==='int')return RC.iv.some(x=>x.cand===c.id&&x.st==='Done'||x.cand===c.id&&x.st==='Scheduled');if(k==='hire')return c.stage!=='Joined';return false});
 let sel=state.rcvs;if(sel!=='all'&&!K.some(x=>x[0]===sel&&cnt(x[0])>0||x[0]===sel&&state.rcvsU))sel=null;
 if(!sel){const pr=['hire','off','int','scr','cand'].find(k=>needs(k));sel=pr||(K.find(x=>cnt(x[0])>0)||K[0])[0]}
 state.rcvs=sel;
 const tile=(k,l)=>`<button type="button" data-vs="${k}" style="flex:1;min-width:0;padding:8px 2px;border:1px solid var(--line,#d5dde3);background:${sel===k?'var(--teal,#0f766e)':'var(--card,#fff)'};color:${sel===k?'#fff':'inherit'};font-size:11px;cursor:pointer;${k!=='all'&&needs(k)?'box-shadow:inset 0 -3px 0 #e0a000;':''}"><b style="display:block;font-size:18px">${k==='all'?cs.filter(c=>!['Rejected','Dropped'].includes(c.stage)).length:cnt(k)}</b>${l}</button>`;
 const list=(sel==='all'?cs.filter(c=>!['Rejected','Dropped'].includes(c.stage)):cs.filter(c=>bucket(c)===sel));
 const gone=cs.filter(c=>['Rejected','Dropped'].includes(c.stage));
 return `<div class="card"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px"><button type="button" class="btn btn-o btn-s" data-vp="back:0">← ${L('Vacancies','वैकेंसी')}</button><b>${esc(vacName(v))}</b><span class="pill p-teal">${L('Filled','भरे')} ${vacFilled(v)} / ${v.positions}</span><span class="pill ${v.status==='Open'?'p-ok':'p-warn'}">${esc(v.status)}</span><span style="flex:1"></span>${can('recruit','A')&&v.status==='Open'?`<button type="button" class="btn btn-p" data-vp="add:${vid}">+ ${L('Add candidate','उम्मीदवार जोड़ें')}</button>`:''}</div>
  <div style="display:flex;margin-bottom:10px;border-radius:8px;overflow:hidden">${K.map(x=>tile(x[0],x[1])).join('')}${tile('all',L('All','सभी'))}</div>
  <div>${list.map(c=>(sel==='all'?`<div style="margin:6px 0 2px">${stgPill(c.stage)}</div>`:'')+card(c)).join('')||`<small style="color:var(--muted)">${L('No candidates in this stage','इस स्टेज में कोई उम्मीदवार नहीं')}</small>`}</div>
  ${gone.length?`<div class="sec-t" style="margin-top:12px">${L('Rejected and dropped','अस्वीकृत और छोड़े हुए')} (${gone.length})</div>${gone.map(c=>`<div style="font-size:13px;margin:3px 0"><b>${esc(c.name)}</b> ${stgPill(c.stage)} <small style="color:var(--muted)">${esc(c.reason||'')}</small> <button type="button" class="btn btn-o btn-s" data-vp="det:${c.id}">${L('Details','विवरण')}</button></div>`).join('')}`:''}</div>`};
/* hire: confirm joining; required documents must be verified first */
function hireModal(cid){const c=candById(cid),off=offerOf(c);if(!off||off.st!=='Accepted')return toast(L('The offer must be accepted first','पहले ऑफ़र स्वीकार होना चाहिए'));
 const req=DOCITEMS.filter(d=>d[3]),d=RC.docs[cid]||{},missing=req.filter(x=>!(d[x[0]]&&d[x[0]].ver));
 if(missing.length){toast(`${L('Verify these documents first','पहले ये दस्तावेज़ सत्यापित करें')}: ${missing.map(x=>L(x[1],x[2])).join(', ')}`);return cdModal(cid)}
 openModal(`<h3>Hire · ${esc(c.name)}</h3><div class="card" style="font-size:13px;padding:8px 10px">${esc(vacName(vacById(c.vac)))}<br>${off.no} · ${inr(off.ctc)}</div><label>${L('Joining date','जॉइनिंग की तारीख़')}</label><input class="inp" type="date" name="jd" value="${off.joinDate}" min="${TODAY_S}"><p style="font-size:12px;color:var(--muted)">${L('An "Upcoming joining" task goes to HR. The employee record is made from that task.','HR को "Upcoming joining" टास्क जाएगा। कर्मचारी का रिकॉर्ड उसी टास्क से बनेगा।')}</p><div id="me" style="color:var(--bad);font-size:12px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">Hire</button></div>`,
  (f,close,bg)=>{const jd=f.querySelector('[name=jd]').value;if(!jd||jd<TODAY_S)return bg.querySelector('#me').textContent=L('Joining date cannot be in the past','जॉइनिंग की तारीख़ पीछे की नहीं हो सकती');
   off.joinDate=jd;c.hire={at:TODAY_S,by:me(),joinDate:jd};audit('Recruitment','Hire',c.name,fmtS(jd));try{notify([hrId()],`${L('Upcoming joining','आने वाली जॉइनिंग')}: ${c.name} · ${fmtS(jd)}`,{page:'recruit',tab:'join-'+c.id},'join'+c.id)}catch(x){}close();toast(L('Hired. A joining task went to HR','Hire हुआ। HR को जॉइनिंग टास्क गया'));render()});
 const b=document.querySelector('.modal-bg');b.querySelectorAll('[data-close]').forEach(x=>x.onclick=()=>b.remove())}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-vs]');if(t){e.preventDefault();e.stopPropagation();state.rcvs=t.dataset.vs;state.rcvsU=1;return render()}const b=e.target.closest&&e.target.closest('[data-vp]');if(!b)return;e.preventDefault();e.stopPropagation();
 const [a,x,y]=b.dataset.vp.split(':'),id=+(y||x),c=candById(+x);
 if(a==='back'){state.rcvv=null;state.rcvs=null;state.rcvsU=0;return render()}
 if(a==='add'){rcCandModal(false);const s=document.querySelector('.modal-bg [name=vac]');if(s)s.value=x;return}
 if(a==='det')return cdModal(id);
 if(a==='scr'){cdMove(c,'Screening');return render()}
 if(a==='sched')return rcIvModal(c.id);
 if(a==='fb')return rcFbModal(+x);
 if(a==='offer'){if(c.stage==='Interview')cdMove(c,'Selected');RC.docs[c.id]=RC.docs[c.id]||Object.fromEntries(DOCITEMS.map(d=>[d[0],{rec:'',ver:''}]));render();return rcOfferModal(c.id)}
 if(a==='acc'){const o=offerOf(c);o.st='Accepted';audit('Recruitment','Offer accepted',c.name,o.no);return render()}
 if(a==='dec'){const o=offerOf(c);o.st='Declined';cdMove(c,'Dropped',L('Offer declined','ऑफ़र अस्वीकार'));c.reason=L('Offer declined','ऑफ़र अस्वीकार');return render()}
 if(a==='hire')return hireModal(c.id);
 if(a==='addemp')return window.joinEmp(c.id)},true);
/* click on a vacancy row opens its pipeline */
{const _be=bindExtra;bindExtra=function(){_be();try{if(state.page==='recruit'&&state.rctab==='vac'&&!state.rcvv&&rcHr()){const rows=RC.vac.slice().sort((a,b)=>b.id-a.id);document.querySelectorAll('#main .card.tw tbody tr').forEach((tr,i)=>{const v=rows[i];if(!v)return;tr.style.cursor='pointer';tr.title=L('Open the candidate pipeline','उम्मीदवार पाइपलाइन खोलें');tr.addEventListener('click',ev=>{if(ev.target.closest('button,a,input,select'))return;state.rcvv=v.id;state.rcvs=null;state.rcvsU=0;render()})})}}catch(x){}}}
{const _rc=document.addEventListener;}
/* Inbox: upcoming joining */
INBOX_SRC.push((id,out)=>{if(!rcHr()||!can('recruit','E'))return;
 RC.cand.filter(c=>c.hire&&!c.empId&&OPEN.includes(c.stage)).forEach(c=>{const v=vacById(c.vac);ibAdd(out,{kind:'join',title:`${L('Upcoming joining','आने वाली जॉइनिंग')} · ${c.name} · ${nm('desigs',v.desig)} · ${nm('branches',v.branch)} · ${L('joins','जॉइन')} ${fmtS(c.hire.joinDate)}`,subject:id,page:'recruit',tab:'join-'+c.id,due:c.hire.joinDate})})});
KINDL.join=['Joining','जॉइनिंग'];IBK.Hire=(IBK.Hire||'')+' join';IBKM.join='Hire';
try{if(typeof IBLBL!=='undefined')IBLBL.join=['Upcoming joining','आने वाली जॉइनिंग']}catch(e){}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ibgo^="recruit:join-"]');if(!b)return;e.stopPropagation();e.preventDefault();window.joinEmp(+b.dataset.ibgo.split('join-')[1])},true);
/* Add to employee: the employee form opens already filled from the candidate, vacancy and offer */
window.joinEmp=function(cid){const c=candById(cid),v=vacById(c.vac),off=offerOf(c)||{},s=c.self||{};if(!c.id)return;
 const e0=DATA.emps.find(x=>x.desig===v.desig&&x.branch==v.branch)||DATA.emps.find(x=>x.desig===v.desig)||{};
 window.__empDraft={gender:s.gender||'M',status:'Working',name:c.name,mobile:c.mobile,email:c.email||'',dob:s.dob||'',edu:c.edu||s.edu||'',edu2:c.edu2||s.edu2||'',doj:(c.hire&&c.hire.joinDate)||off.joinDate||TODAY_S,branch:v.branch,desig:v.desig,level:off.lvl||v.lvl||1,ctc:off.ctc||0,func:e0.func,dept:e0.dept,division:e0.division,subdiv:e0.subdiv,pan:s.pan||'',aadhaar:s.aadhaar||'',uan:s.uan||''};
 state.joinFor=cid;state.page='employees';state.view={type:'add'};render()};
{const _ef=empForm;empForm=function(id,back,draft,errs){if(!id&&!draft&&window.__empDraft)draft=window.__empDraft;return _ef(id,back,draft,errs)}}
{const _r=render;render=function(){if(!(state.view&&state.view.type==='add')){window.__empDraft=null;state.joinFor=null}return _r.apply(this,arguments)}}
window.onEmpAdded=function(e){const cid=state.joinFor;if(!cid)return;const c=candById(cid);if(!c.id)return;const v=vacById(c.vac);
 c.empId=e.id;e.cand=c.id;e.joinedBy=me();cdMove(c,'Joined',e.code);try{SRC.uniform.push({id:++seq,emp:e.id,uniform:false,idcard:false})}catch(x){}
 try{issueLetter('Appointment Letter',e.id,me(),'Appointment',`Welcome. Your joining date is ${e.doj}.`,e.doj)}catch(x){}
 if(vacFilled(v)>=v.positions){v.status='Closed';v.closedOn=e.doj}audit('Recruitment','Joined → employee',e.name,e.code);state.joinFor=null;window.__empDraft=null};

/* Interviews are done from the Inbox: the interviewer gets a task when it is scheduled, gives feedback with remarks, and it comes back to the recruiter as a task */
const ivOf=id=>RC.iv.find(i=>i.id===id);
INBOX_SRC.push((id,out)=>{
 RC.iv.filter(x=>x.st==='Scheduled'&&x.interviewer===id).forEach(x=>{const c=candById(x.cand),v=vacById(c.vac);ibAdd(out,{kind:'iv',title:`${L('Interview','इंटरव्यू')} · ${c.name} · ${nm('desigs',v.desig)} · ${L('round','राउंड')} ${x.round} · ${fmtS(x.date)} ${x.time||''} · ${x.mode||''}`,subject:0,page:'recruit',tab:'iv-'+x.id,due:x.date})});
 if(rcHr()&&can('recruit','E'))RC.iv.filter(x=>x.st==='Done'&&!x.seen&&['Interview'].includes(candById(x.cand).stage)&&!RC.iv.some(y=>y.cand===x.cand&&y.round>x.round&&y.st!=='Cancelled')).forEach(x=>{const c=candById(x.cand);ibAdd(out,{kind:'ivr',title:`${L('Interview feedback received','इंटरव्यू फ़ीडबैक आया')} · ${c.name} · ${L('round','राउंड')} ${x.round} · ${x.rating}/10 ${x.result} · ${nm_(x.interviewer)}`,subject:0,page:'recruit',tab:'ivr-'+x.id})})});
KINDL.iv=KINDL.iv||['Interview','इंटरव्यू'];KINDL.ivr=['Interview result','इंटरव्यू नतीजा'];IBK.Hire=(IBK.Hire||'')+' iv ivr';IBKM.ivr='Hire';IBKM.iv='Hire';
function ivFb(id){const x=ivOf(id);if(!x||x.st!=='Scheduled')return toast(L('This interview is already done','यह इंटरव्यू हो चुका है'));
 if(x.interviewer!==me()&&!(canManage()))return toast(L('Only the interviewer gives the feedback','फ़ीडबैक सिर्फ़ इंटरव्यूअर देगा'));
 if(x.date>TODAY_S)return toast(L('The interview is on ','इंटरव्यू की तारीख़ ')+fmtS(x.date)+L('. Give the feedback after it.','। उसके बाद फ़ीडबैक दें।'));
 const c=candById(x.cand),v=vacById(c.vac);
 const bg=openModal(`<h3>${L('Interview feedback','इंटरव्यू फ़ीडबैक')} · ${esc(c.name)}</h3><p style="color:var(--muted);font-size:13px">${esc(vacName(v))} · ${L('round','राउंड')} ${x.round} · ${fmtS(x.date)} ${x.time||''}${c.resume?` · <a href="${esc(c.resume)}" target="_blank" rel="noopener">${L('resume','रिज़्यूमे')}</a>`:''}${c.resumeData?` · <a href="${esc(c.resumeData)}" target="_blank" rel="noopener">${L('resume','रिज़्यूमे')}</a>`:''}</p>
  <label>${L('Rating (1-10)','रेटिंग (1-10)')}</label><select class="inp" name="r">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<option ${n===7?'selected':''}>${n}</option>`).join('')}</select>
  <label>${L('Result','नतीजा')}</label><select class="inp" name="res"><option>Select</option><option>Hold</option><option>Reject</option></select>
  <label>${L('Remarks (required)','टिप्पणी (ज़रूरी)')}</label><textarea class="inp" name="fb" rows="4"></textarea><div id="me" style="color:var(--bad);font-size:12px;margin-top:8px"></div>
  <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${L('Submit','जमा करें')}</button></div>`,
  (f,close,b2)=>{const q=Object.fromEntries(new FormData(f));if(!q.fb.trim())return b2.querySelector('#me').textContent=L('Remarks are required','टिप्पणी ज़रूरी है');
   Object.assign(x,{st:'Done',rating:+q.r,result:q.res,feedback:q.fb.trim(),feedbackAt:TODAY_S,seen:false});audit('Recruitment','Interview feedback',c.name,q.r+'/10 '+q.res);
   try{notify([hrId()],`${L('Interview feedback received','इंटरव्यू फ़ीडबैक आया')}: ${c.name} · ${q.res}`,{page:'recruit',tab:'ivr-'+x.id},'ivr'+x.id)}catch(e){}
   close();toast(L('Feedback submitted. It went back to the recruiter.','फ़ीडबैक जमा हुआ। रिक्रूटर को वापस गया।'));render()});
 bg.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>bg.remove())}
rcFbModal=ivFb;window.ivFb=ivFb;
function ivReview(id){const x=ivOf(id);if(!x)return;const c=candById(x.cand);
 const act=(k,l,cls)=>`<button type="button" class="btn ${cls||'btn-o'}" data-ivr="${k}">${l}</button>`;
 const bg=openModal(`<h3>${L('Interview result','इंटरव्यू नतीजा')} · ${esc(c.name)}</h3><p style="color:var(--muted);font-size:13px">${esc(vacName(vacById(c.vac)))} · ${L('round','राउंड')} ${x.round} · ${nm_(x.interviewer)} · ${fmtS(x.date)}</p>
  <div class="card" style="padding:10px 12px"><b>${x.rating}/10 · ${esc(x.result)}</b><div style="font-size:13px;margin-top:4px">${esc(x.feedback)}</div></div>
  <div class="acts" style="flex-wrap:wrap"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button>${act('seen',L('Noted, decide later','देख लिया, बाद में तय'))}${act('next',L('Schedule next round','अगला राउंड'))}${act('rej',L('Reject','अस्वीकार करें'),'btn-o btn-d')}${x.result==='Select'?act('offer',L('Move to Offer →','ऑफ़र →'),'btn-p'):''}</div>`,()=>{});
 bg.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>bg.remove());
 bg.querySelectorAll('[data-ivr]').forEach(b=>b.onclick=()=>{const k=b.dataset.ivr;bg.remove();
  if(k==='seen'){x.seen=true;return render()}
  if(k==='next'){x.seen=true;render();return rcIvModal(c.id)}
  if(k==='offer'){x.seen=true;if(c.stage==='Interview')cdMove(c,'Selected');RC.docs[c.id]=RC.docs[c.id]||Object.fromEntries(DOCITEMS.map(d=>[d[0],{rec:'',ver:''}]));render();return rcOfferModal(c.id)}
  if(k==='rej'){x.seen=true;return openModal(`<h3>${L('Reject','अस्वीकार')} · ${esc(c.name)}</h3><label>${L('Reason','कारण')}</label><textarea class="inp" name="r" rows="3">${esc(x.feedback)}</textarea><div id="me" style="color:var(--bad);font-size:12px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${L('Reject','अस्वीकार')}</button></div>`,(f2,close,b2)=>{const r=f2.querySelector('[name=r]').value.trim();if(!r)return b2.querySelector('#me').textContent=t('cr_remark_req');c.reason=r;cdMove(c,'Rejected',r);close();render()})}})}
window.ivReview=ivReview;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ibgo^="recruit:iv-"],[data-ibgo^="recruit:ivr-"]');if(!b)return;e.stopPropagation();e.preventDefault();const g=b.dataset.ibgo;if(g.startsWith('recruit:ivr-'))ivReview(+g.split('ivr-')[1]);else ivFb(+g.split('iv-')[1])},true);
}catch(e){console.error('recruit2',e)}})();
