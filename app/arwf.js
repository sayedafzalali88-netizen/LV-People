/* Attendance requests (regularization and on duty) run on the Workflow engine: TA-23 → WF-032 (Core Setting → Workflow).
   The approvers get the request in their Inbox like any other approval. After the last approval HR still corrects the day
   in the other attendance software and marks it corrected (that step stays in the request window).
   With no workflow selected in TA-23, or for requests raised before this change, the old fixed flow (manager, then HR) runs. */
(function(){try{
const ensure=()=>{try{if(!WF_TYPES.includes('Attendance Request'))WF_TYPES.push('Attendance Request');
  if(!WFD.some(w=>w.id==='WF-032'))WFD.push({id:'WF-032',name:'Attendance request: Reporting Manager, then HR Manager',type:'Attendance Request',st:'Active',steps:[{k:'rm',role:'',multi:''},{k:'role',role:'ROL-001',multi:'first'}]});
  if(!TAR.some(a=>a.id==='TA-23'))TAR.push({id:'TA-23',name:'Attendance request',type:'attreq',wf:'WF-032',note:'Regularization and on duty. After the last approval HR corrects the day and marks it corrected. With no workflow selected, the old fixed flow (reporting manager, then HR) runs.',st:'Active'})}catch(e){}};
ensure();
/* the lists are loaded from the server after this file runs, so put the rows back whenever the screen is drawn and they are missing */
{const _r=render;render=function(){try{if(window.LIVE&&LIVE.on)ensure()}catch(e){}return _r.apply(this,arguments)}}
const plain=a=>a.kind==='REG'?`${fmtS(a.date)} · ${a.type} · ${a.in}–${a.out}`:`${fmtS(a.from)}${a.to!==a.from?' – '+fmtS(a.to):''} · ${a.mode}${a.hrs?' '+a.hrs+'h':''} · ${a.place}`;
const kindL=a=>a.kind==='REG'?L('Regularization','रेगुलराइज़ेशन'):L('On duty','ऑन ड्यूटी');
const _ac=arCreate;
arCreate=function(o){const a=_ac.apply(this,arguments);
  try{ensure();const ta=TAR.find(x=>x.id==='TA-23'&&x.st==='Active');if(!ta||!ta.wf||!WFD.some(w=>w.id===ta.wf&&w.st==='Active'))return a;
    const e=empById(a.emp), rm=e.mgr?+e.mgr:0;
    const inst=wfStart({wf:ta.wf,type:'Attendance Request',subject:a.emp,title:`${kindL(a)} ${a.no}: ${e.name} · ${plain(a)}`,payload:{ar:a.id},action:'ar',by:me(),opener:{page:'attreq',tab:'ar-'+a.id},
      ...(rm?{}:{steps:[{k:'role',role:'ROL-001',multi:'first'}]})});
    if(!inst)return a;
    a.inst=inst.id;
    /* the old notice to the manager is not needed: the workflow task is in the Inbox */
    for(let i=TASKS.length-1;i>=0;i--){const k=TASKS[i].key||'';if(k.startsWith('ar'+a.id+'|'))TASKS.splice(i,1)}
  }catch(err){console.error('arwf',err)}
  return a};
const arOf=i=>AR.find(x=>x.id===(i.payload||{}).ar);
const who=(id)=>nm_(id);
WF_ACTIONS.ar={
  stepApproved(i,step,comment,byId){const a=arOf(i);if(!a)return;const rmStep=i.steps[step].kind==='rm';
    a.hist.push({at:TODAY_S,by:who(byId),act:rmStep?'Reporting manager approved':'HR approved',note:comment||''});
    if(rmStep)a.status='Pending HR'},
  approved(i){const a=arOf(i);if(!a)return;a.status='Approved - awaiting correction';audit('Attendance request','hr-ok',a.no,'');
    if(a.emp!==i.by)notify([a.emp],`${L('Approved','मंज़ूर')}: ${a.no}`,{page:'attreq',tab:'mine'},'ara'+a.id)},
  rejected(i){const a=arOf(i);if(!a)return;const s=i.steps.find(x=>x.decision==='Rejected')||{};
    a.status='Rejected';a.hist.push({at:TODAY_S,by:who(s.by),act:s.kind==='rm'?'Reporting manager rejected':'HR rejected',note:s.comment||''});audit('Attendance request','rejected',a.no,s.comment||'');
    if(a.emp!==i.by)notify([a.emp],`${L('Rejected','अस्वीकृत')}: ${a.no}${s.comment?' ('+s.comment+')':''}`,{page:'attreq',tab:'mine'},'arr'+a.id)},
  sentBack(i,comment,byId){const a=arOf(i);if(!a)return;a.status='Rejected';a.hist.push({at:TODAY_S,by:who(byId),act:'Sent back',note:comment||''});notify([a.emp],`${L('Sent back','वापस भेजी')}: ${a.no}${comment?' ('+comment+')':''}`,{page:'attreq',tab:'mine'},'arb'+a.id)}
};
/* approve or reject from the request window = decide the workflow task */
const _aa=arAct;
arAct=function(id,act,note){const a=AR.find(x=>x.id===id);
  if(a&&a.inst){const inst=WFI.find(x=>x.id===a.inst);
    if(['rm-ok','rm-no','hr-ok','hr-no'].includes(act)){const tk=inst&&TASKS.find(t=>t.inst===inst.id&&t.status==='Pending');
      if(!tk||!((tk.to||[]).includes(me())||canManage())){toast(L('You do not have this right','यह अधिकार आपके पास नहीं है'));return}
      wfDecide(tk.id,act.endsWith('-ok'),note||'',me());return}
    if(act==='cancel'&&inst)wfCancel(inst)}
  return _aa.apply(this,arguments)};
/* what the approver sees in the Inbox */
const _d=window.IBDET;
window.IBDET=function(i,r){if(i&&i.action==='ar'){const a=arOf(i);if(!a)return '';const row=(k,v)=>v?`<div style="font-size:13px;margin:2px 0"><span style="color:var(--muted)">${k}:</span> ${esc(String(v))}</div>`:'';
  return `<div class="card" style="padding:10px 12px;margin:8px 0">${row(L('Request','माँग'),`${kindL(a)} · ${a.no}`)}${a.kind==='REG'?row(L('Date','तारीख़'),fmtS(a.date))+row(L('What went wrong','क्या गड़बड़ हुई'),a.type)+row(L('Correct time','सही समय'),`${a.in} – ${a.out}`)+row(L('Reason','कारण'),a.why)+row(L('Remarks','टिप्पणी'),a.rem):
   row(L('Dates','तारीख़ें'),fmtS(a.from)+(a.to!==a.from?' – '+fmtS(a.to):''))+row(L('Duration','अवधि'),a.mode+(a.hrs?' '+a.hrs+'h':''))+row(L('Place','जगह'),a.place)+row(L('Purpose','उद्देश्य'),a.purpose)+row(L('Time','समय'),a.t1?`${a.t1} – ${a.t2}`:'')+row(L('Location proof','लोकेशन प्रमाण'),a.loc)}${row(L('Attachment','अटैचमेंट'),a.att)}</div>`}
  return _d?_d.apply(this,arguments):''};
/* My Requests: who has it now */
const _mr=mrRows;
mrRows=function(emp){const R=_mr.apply(this,arguments);
  try{AR.filter(a=>a.emp===emp).forEach(a=>{const r=R.find(x=>x.no===a.no);if(!r)return;let w='';
    if(a.inst){const tk=TASKS.find(t=>t.inst===a.inst&&t.status==='Pending');if(tk)w=(tk.to||[]).map(nm_).join(', ')}
    else if(a.status==='Pending RM'&&empById(a.emp).mgr)w=nm_(+empById(a.emp).mgr);
    if(!w&&['Pending HR','Approved - awaiting correction'].includes(a.status))w=nm_(hrId());
    if(w)r.who=w})}catch(e){}
  return R};
}catch(e){console.error('arwf',e)}})();
