/* Shift system: Fixed and Rotation.
   Fixed: one shift for the employee. Rotation: a shift group; the shift of a day is the one of the group whose start is nearest
   to the first punch, inside its tolerance (before / after the start). No match: the default shift of the group and a
   "Check the shift" tag. The first punch decides (locked); HR or the manager can change the shift of a day by hand.
   A day stays open until the end of its shift + the close hours of the group; a punch after that starts a new day.
   Present comes from the minimum working hours (of the shift, else SLA-043). Late is a tag; penalties stay as in the policy. */
(function(){
const tolB=sh=>sh.tolB??60, tolA=sh=>sh.tolA??120;
const grpOf=id=>SGROUPS.find(g=>g.id===id);
const shOf=id=>SHIFTS.find(s=>s.id===id);
/* signed distance of a time of day from the start: positive = after */
const dist=(m,st)=>{let d=((m-st)%1440+1440)%1440;if(d>720)d-=1440;return d};
function rotMatch(g,m){let best=null,bd=1e9;(g.shifts||[]).forEach(id=>{const sh=shOf(id);if(!sh||sh.off)return;const d=dist(m,sh.start);if(d>=-tolB(sh)&&d<=tolA(sh)&&Math.abs(d)<bd){bd=Math.abs(d);best=sh}});return best}
window.rotMatch=rotMatch;
/* pairs of shifts in a group whose punch windows overlap */
function sgOverlap(ids){const l=ids.map(shOf).filter(Boolean), out=[];
 for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=l[i],b=l[j], d=dist(b.start,a.start);
  /* b after a by d: overlap if a's after-window reaches b's before-window */
  if((d>=0&&d<=tolA(a)+tolB(b))||(d<0&&-d<=tolA(b)+tolB(a)))out.push([a,b])}return out}
window.sgOverlap=sgOverlap;
const winTxt=sh=>`${hm(((sh.start-tolB(sh))%1440+1440)%1440)}–${hm((sh.start+tolA(sh))%1440)}`;

const _sf=shiftFor;
function shiftInfo(emp,s){const a=asgFor(emp,s);
 if(!a||a.type!=='R')return{sh:_sf(emp,s),tag:'F'};
 const g=grpOf(a.grp), def=(g&&shOf(g.def))||_sf(emp,s), k=emp+'|'+s;
 const ov=SHOV[k];if(ov&&shOf(ov.shift))return{sh:shOf(ov.shift),tag:'O',g};
 const c=typeof ACORR!=='undefined'&&ACORR[k], at=ATT[k], m=toMin((c&&c.in)||(at&&at.in)||'');
 if(m==null||!g)return{sh:def,tag:'N',g};
 const sh=rotMatch(g,m);return sh?{sh,tag:'A',g}:{sh:def,tag:'D',g}}
window.shiftInfo=shiftInfo;
shiftFor=function(emp,s){return shiftInfo(emp,s).sh};

const _ds=dayStatus;
dayStatus=function(emp,s){const i=shiftInfo(emp,s), old=SLA.attFullHrs;if(i.sh&&i.sh.minH>0)SLA.attFullHrs=i.sh.minH;
 try{const r=_ds.apply(this,arguments);return r&&typeof r==='object'?{...r,shName:i.sh&&i.sh.name,shTag:i.tag}:r}finally{SLA.attFullHrs=old}};

/* biometric punches: rotation employees are grouped by the day-close rule, others as before */
const _bp=bioProcess;
const abs=(d,m)=>Math.round(Date.UTC(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10))/60000)+m;
bioProcess=function(){try{bioDef()}catch(e){}
 const isRot=p=>{const a=p.emp&&asgFor(p.emp,p.ts.slice(0,10));return a&&a.type==='R'};
 const save=BIOP.slice(), rot=save.filter(isRot);
 if(!rot.length)return _bp.apply(this,arguments);
 BIOP.length=0;save.forEach(p=>{if(!isRot(p))BIOP.push(p)});
 try{_bp.apply(this,arguments)}finally{BIOP.length=0;save.forEach(p=>BIOP.push(p))}
 const byEmp={};rot.forEach(p=>(byEmp[p.emp]=byEmp[p.emp]||[]).push(p));
 Object.keys(byEmp).forEach(emp=>{emp=+emp;const days={};let cur=null;
  byEmp[emp].map(p=>({d:p.ts.slice(0,10),m:hmIn(p.ts.slice(11,16))})).map(p=>({...p,a:abs(p.d,p.m)})).sort((x,y)=>x.a-y.a).forEach(p=>{
   if(cur&&p.a<=cur.close){cur.l.push(p.a-cur.base);return}
   if(days[p.d]){cur=days[p.d];cur.l.push(p.a-cur.base);return}
   const asg=asgFor(emp,p.d), g=grpOf(asg.grp), ov=SHOV[emp+'|'+p.d], sh=(ov&&shOf(ov.shift))||(g&&rotMatch(g,p.m))||(g&&shOf(g.def))||_sf(emp,p.d);
   const base=abs(p.d,0), st=base+sh.start, en=st+(((sh.end-sh.start)%1440+1440)%1440||1440);
   cur=days[p.d]={l:[p.m],base,close:Math.max(en+((g&&g.close!=null)?g.close:4)*60,p.a)}});
  Object.keys(days).forEach(d=>{const k=emp+'|'+d, l=[...new Set(days[d].l)].sort((a,b)=>a-b), a=ATT[k]||{}, first=l[0], last=l[l.length-1], two=last-first>=Math.max(1,BIOSET.dup||1);
   if(BIOSET.prio==='app'&&a.in&&a.src&&a.src!=='Biometric'&&!a.bio)return;
   if(!two&&a.in&&a.out&&!a.bio)return;
   const f=x=>fmtT(((x%1440)+1440)%1440), mid=two?l.slice(1,-1):[], n={...a,bio:true,in:f(first),out:two?f(last):'',src:'Biometric',punches:l.map(f)};
   delete n.status;delete n.lo;delete n.li;delete n.lunchMiss;n.brk=0;
   for(let i=0;i+1<mid.length;i+=2){const o=mid[i], b=mid[i+1];n.brk+=b-o;if(!n.lo&&o%1440>=BIOSET.lunchFrom&&o%1440<=BIOSET.lunchTo){n.lo=f(o);n.li=f(b)}}
   if(mid.length%2)n.lunchMiss=true;ATT[k]=n})})};

/* Fixed / Rotation fields in the assign forms */
window.shTypeFields=function(){const gs=SGROUPS.filter(g=>!g.off);
 return `<label>${L('Shift type','शिफ़्ट का प्रकार')}</label>
 <div style="display:flex;gap:16px;margin:4px 0 6px"><label style="display:flex;gap:6px;align-items:center;font-weight:400;margin:0"><input type="radio" name="stype" value="F" checked> ${L('Fixed','फ़िक्स्ड')}</label><label style="display:flex;gap:6px;align-items:center;font-weight:400;margin:0"><input type="radio" name="stype" value="R" ${gs.length?'':'disabled'}> ${L('Rotation (shift from the first punch)','रोटेशन (पहले पंच से शिफ़्ट)')}</label></div>
 <div data-stf="F"><label>${t('as_shift')}</label><select class="inp" name="shift">${SHIFTS.filter(s=>!s.off).map(s=>`<option value="${s.id}">${esc(s.name)} ${hm(s.start)}-${hm(s.end)}</option>`).join('')}</select></div>
 <div data-stf="R" style="display:none"><label>${L('Shift group','शिफ़्ट ग्रुप')}</label><select class="inp" name="grp">${gs.map(g=>`<option value="${g.id}">${esc(g.name)}</option>`).join('')}</select></div>
 <div data-stprev style="background:var(--teal-l,#e3f1ec);border-radius:8px;padding:6px 10px;margin-top:6px;font-size:12px"></div>`};
function stPrev(f){const box=f.querySelector('[data-stprev]');if(!box)return;const r=(f.querySelector('[name=stype]:checked')||{}).value==='R';
 f.querySelectorAll('[data-stf]').forEach(x=>x.style.display=x.dataset.stf===(r?'R':'F')?'':'none');
 if(r){const g=grpOf(+f.querySelector('[name=grp]').value);box.innerHTML=g?`<b>${L('Preview','झलक')}:</b> `+g.shifts.map(shOf).filter(Boolean).map(s=>`${esc(s.name)}${s.id===g.def?' ★':''} (${L('first punch','पहला पंच')} ${winTxt(s)})`).join(' · ')+`. ${L('Day closes at shift end +','दिन बंद: शिफ़्ट ख़त्म +')} ${g.close??4}h`:''}
 else{const s=shOf(+f.querySelector('[name=shift]').value);box.innerHTML=s?`<b>${L('Preview','झलक')}:</b> ${L('Every day','रोज़')} ${hm(s.start)}–${hm(s.end)}, ${L('grace','ग्रेस')} ${s.grace}m, ${L('min hours','न्यूनतम घंटे')} ${s.minH||SLA.attFullHrs}h`:''}}
document.addEventListener('change',e=>{const n=e.target&&e.target.name;if(['stype','grp','shift'].includes(n)){const f=e.target.closest('form')||e.target.closest('.modal')||document;stPrev(f)}});
new MutationObserver(()=>{document.querySelectorAll('[data-stprev]:empty').forEach(b=>stPrev(b.closest('form')||b.parentNode))}).observe(document.body,{childList:true,subtree:true});

/* Shift groups in Time Office Setup › Shifts */
const _sst=shiftsSetTab;
shiftsSetTab=function(){const E=can('timeoffice','E');
 return _sst()+`<div class="sec-t" style="margin-top:18px">${L('Shift groups (for rotation)','शिफ़्ट ग्रुप (रोटेशन के लिए)')}</div>
 <div class="tools"><span style="color:var(--muted);font-size:13px">${L('Choose shifts from the list above. A rotation employee gets the shift whose start is nearest to the first punch, inside its tolerance.','ऊपर की लिस्ट से शिफ़्ट चुनें। रोटेशन वाले कर्मचारी को वह शिफ़्ट लगेगी जिसका शुरू पहले पंच के सबसे पास हो, टॉलरेंस के अंदर।')}</span><div style="flex:1"></div>${can('timeoffice','A')?`<button class="btn btn-p btn-s" data-sgadd>+ ${L('Shift group','शिफ़्ट ग्रुप')}</button>`:''}</div>
 <div class="card tw"><table class="tbl"><thead><tr><th>${L('Group','ग्रुप')}</th><th>${L('Shifts (first punch window)','शिफ़्ट (पहले पंच का समय)')}</th><th>${L('Default','डिफ़ॉल्ट')}</th><th>${L('Day closes','दिन बंद')}</th><th>${t('status')}</th><th></th></tr></thead><tbody>${
  SGROUPS.map(g=>{const ov=sgOverlap(g.shifts);return `<tr style="${g.off?'opacity:.55':''}"><td><b>${esc(g.name)}</b>${ov.length?` <span class="pill p-warn">${L('Windows overlap','समय आपस में मिलते हैं')}</span>`:''}</td><td>${g.shifts.map(shOf).filter(Boolean).map(s=>`${esc(s.name)} <small style="color:var(--muted)">${winTxt(s)}</small>`).join('<br>')}</td><td>${esc((shOf(g.def)||{}).name||'-')} ★</td><td>${L('Shift end +','शिफ़्ट ख़त्म +')} ${g.close??4}h</td><td><span class="pill ${g.off?'p-bad':'p-ok'}">${g.off?t('inactive_i'):t('active')}</span></td><td style="text-align:right;white-space:nowrap">${E?`<button class="btn btn-o btn-s" data-sged="${g.id}">${t('edit')}</button> <button class="btn btn-o btn-s ${g.off?'':'btn-d'}" data-sgoff="${g.id}">${g.off?t('activate'):t('inactivate')}</button>`:''}</td></tr>`}).join('')||`<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:14px">${L('No shift group yet','अभी कोई शिफ़्ट ग्रुप नहीं')}</td></tr>`}</tbody></table></div>`};
function sgModal(id){const r=id?grpOf(id):{name:'',shifts:[],def:null,close:4};
 const bg=openModal(`<h3>${id?t('edit'):t('add')} · ${L('Shift group','शिफ़्ट ग्रुप')}</h3>
  <label>${L('Group name','ग्रुप का नाम')}</label><input class="inp" name="name" value="${esc(r.name)}">
  <label>${L('Shifts (from the shift list)','शिफ़्ट (शिफ़्ट लिस्ट से)')}</label><div class="card" style="padding:6px 10px">${SHIFTS.filter(s=>!s.off||r.shifts.includes(s.id)).map(s=>`<label style="display:flex;gap:8px;font-weight:400;margin:3px 0"><input type="checkbox" name="sh" value="${s.id}" ${r.shifts.includes(s.id)?'checked':''}> ${esc(s.name)} <small style="color:var(--muted)">${hm(s.start)}–${hm(s.end)} · ${L('first punch','पहला पंच')} ${winTxt(s)}</small></label>`).join('')}</div>
  <label>${L('Default shift (when the punch fits no window)','डिफ़ॉल्ट शिफ़्ट (जब पंच किसी समय में न आए)')}</label><select class="inp" name="def">${SHIFTS.filter(s=>!s.off).map(s=>`<option value="${s.id}" ${r.def===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select>
  <label>${L('Day closes: hours after the end of the shift','दिन बंद: शिफ़्ट ख़त्म होने के बाद घंटे')}</label><input class="inp" type="number" min="1" max="12" step="0.5" name="close" value="${r.close??4}">
  <div id="sgWarn"></div><div id="me" style="color:var(--bad);font-size:12px;margin-top:8px"></div>
  <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${t('save')}</button></div>`,
 (f,close,bgm)=>{const fd=new FormData(f), name=(fd.get('name')||'').trim(), ids=fd.getAll('sh').map(Number), def=+fd.get('def'), cl=+fd.get('close')||4, er=m=>bgm.querySelector('#me').textContent=m;
  if(!name)return er(t('e_req'));if(!ids.length)return er(L('Choose at least one shift','कम से कम एक शिफ़्ट चुनें'));if(!ids.includes(def))return er(L('The default shift must be one of the chosen shifts','डिफ़ॉल्ट शिफ़्ट चुनी हुई शिफ़्ट में से हो'));
  const o={name,shifts:ids,def,close:cl};
  if(id){audit('Shift group','Edit',r.name,diffTxt(r,o));Object.assign(r,o)}else{SGROUPS.push({id:++seq,off:false,...o});audit('Shift group','Add',name,'')}
  close();toast(t('saved'));render()});
 const warn=()=>{const ids=[...bg.querySelectorAll('[name=sh]:checked')].map(x=>+x.value), ov=sgOverlap(ids);
  bg.querySelector('#sgWarn').innerHTML=ov.length?`<div style="background:var(--warn-l);color:var(--warn);border-radius:8px;padding:6px 10px;margin-top:8px;font-size:12px">⚠ ${L('These windows overlap; the nearest start will be used:','ये समय आपस में मिलते हैं; सबसे पास वाला शुरू लगेगा:')} ${ov.map(([a,b])=>esc(a.name)+' / '+esc(b.name)).join(', ')}</div>`:''};
 bg.querySelectorAll('[name=sh]').forEach(x=>x.onchange=warn);warn()}
window.sgModal=sgModal;

/* change the shift of one day of a rotation employee */
const canOv=emp=>can('timeoffice','E')||(typeof asgMgr==='function'&&asgMgr()&&asgPeople().some(x=>x.id===emp));
function shovModal(k){const [e0,s]=k.split('|'), emp=+e0, i=shiftInfo(emp,s), g=i.g, e=empById(emp);if(!g)return;
 openModal(`<h3>${L('Shift of the day','दिन की शिफ़्ट')} · ${esc(e.name)} · ${fmtS(s)}</h3>
  <p style="font-size:13px;color:var(--muted)">${L('Now','अभी')}: <b>${esc(i.sh.name)}</b> (${tagTxt(i.tag)})</p>
  <label>${L('Shift','शिफ़्ट')}</label><select class="inp" name="shift"><option value="">${L('Auto (from the first punch)','ऑटो (पहले पंच से)')}</option>${g.shifts.map(shOf).filter(Boolean).map(x=>`<option value="${x.id}" ${SHOV[k]&&SHOV[k].shift===x.id?'selected':''}>${esc(x.name)} ${hm(x.start)}-${hm(x.end)}</option>`).join('')}</select>
  <label>${L('Reason','कारण')}</label><input class="inp" name="why" value="${esc((SHOV[k]&&SHOV[k].why)||'')}">
  <div id="me" style="color:var(--bad);font-size:12px;margin-top:8px"></div>
  <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${t('save')}</button></div>`,
 (f,close,bgm)=>{const v=Object.fromEntries(new FormData(f));
  if(v.shift&&!v.why.trim()){bgm.querySelector('#me').textContent=L('Write the reason','कारण लिखें');return}
  const was=i.sh.name;if(v.shift)SHOV[k]={emp,date:s,shift:+v.shift,why:v.why.trim(),by:USERS[state.role].name,at:new Date().toISOString()};else delete SHOV[k];
  audit('Shift','Day shift changed',`${e.code} ${e.name} ${s}`,`${was} → ${v.shift?shOf(+v.shift).name:'Auto'}${v.why?' · '+v.why:''}`);
  try{bioProcess()}catch(x){}close();toast(t('saved'));render()})}
window.shovModal=shovModal;
const tagTxt=tg=>({F:L('Fixed','फ़िक्स्ड'),A:L('Auto (from punch)','ऑटो (पंच से)'),D:L('Check the shift','शिफ़्ट जाँचें'),O:L('Changed by hand','हाथ से बदली'),N:L('Default','डिफ़ॉल्ट')})[tg]||'';
window.shTagTxt=tagTxt;

document.addEventListener('click',e=>{const t0=e.target.closest&&e.target.closest('[data-sgadd],[data-sged],[data-sgoff],[data-shov]');if(!t0)return;
 if(t0.dataset.shov)return shovModal(t0.dataset.shov);
 if(t0.hasAttribute('data-sgadd'))return sgModal();
 if(t0.dataset.sged)return sgModal(+t0.dataset.sged);
 if(t0.dataset.sgoff){const g=grpOf(+t0.dataset.sgoff);if(!g)return;g.off=!g.off;audit('Shift group',g.off?'Inactivate':'Activate',g.name,'');toast(t('saved'));render()}});

/* calendar: the shift of the day and its tag; rotation days can be changed by hand */
calendar=function(emp){
 const first=(new Date(Y,M,1).getDay()+6)%7, n=new Date(Y,M+1,0).getDate();
 const heads=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>`<div class="h">${wd(x)}</div>`).join('');
 let cells='<div></div>'.repeat(first), rotAny=false;
 for(let d=1;d<=n;d++){
  const r=dayRec(emp,d), s=ds(d), inf=shiftInfo(emp,s), rot=inf.tag!=='F', lab=r.st==='F'?'':r.st==='W'?'':r.st==='H'?'H':r.st==='LV'?'LV':r.st==='N'?'—':r.st==='A'&&r.miss?'A*':r.st;if(rot)rotAny=true;
  const tip=[t('s_'+r.st),r.pending?(r.waiting?L('Waiting for the punches','पंच का इंतज़ार'):L('The day is running','दिन चल रहा है')):'',r.miss?L('Missed punch','पंच छूटी'):'',r.short?L('Short duty','कम ड्यूटी'):'',r.early?L('Early going','जल्दी गए'):'',r.hrs?r.hrs+' h':'',r.st!=='F'&&inf.sh?L('Shift','शिफ़्ट')+': '+inf.sh.name+' ('+tagTxt(inf.tag)+')':''].filter(x=>x).join(' · ');
  const click=rot&&d<=TODAY_D&&canOv(emp);
  cells+=`<div class="d ${r.st} ${d===TODAY_D?'today':''} ${click?'click':''}" ${click?`data-shov="${emp}|${s}"`:''} title="${esc(tip)}"><b>${d}</b><small>${lab}${inf.tag==='D'&&r.st!=='F'?' ⚠':''}</small></div>`}
 const bg={P:'--ok-l',L:'--warn-l',HD:'--warn-l',A:'--bad-l',LV:'--teal-l',H:'--gold-l',W:'--line',WOP:'--ok-l',HP:'--gold-l',LWP:'--bad-l'};
 return `<div class="cal">${heads}${cells}</div><div class="legend">${['P','L','HD','A','LV','LWP','H','W','WOP','HP'].map(k=>`<span><i class="d ${k}" style="background:var(${bg[k]})"></i>${t('s_'+k)}</span>`).join('')}<span>A* = ${L('missed punch','पंच छूटी')}</span>${rotAny?`<span>⚠ = ${L('Check the shift (punch fits no shift of the group)','शिफ़्ट जाँचें (पंच ग्रुप की किसी शिफ़्ट में नहीं)')}</span>`:''}</div>`};
})();
