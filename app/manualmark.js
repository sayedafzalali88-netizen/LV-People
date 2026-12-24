/* Manual mark for a date range: first half and second half of every day (Present, Absent, Weekly off, Holiday).
   Saved like a punch correction (ACORR) with the halves in c.h, so Present+Absent becomes a Half day in attendance and payroll. */
(function(){try{
const HO=[['','None','कुछ नहीं'],['P','Present','उपस्थित'],['A','Absent','अनुपस्थित'],['L','Leave','छुट्टी (Leave)'],['W','Weekly off','साप्ताहिक अवकाश'],['H','Holiday','छुट्टी']];
const KEY=(emp,s)=>emp+'|'+s, e=x=>esc(String(x==null?'':x));
function status(h){const[a,b]=h;
 if(a==='L'||b==='L')return'LV';
 if(a==='P'&&b==='P')return'P';
 if((a==='P'&&b==='A')||(a==='A'&&b==='P'))return'HD';
 if(a==='A'&&b==='A')return'A';
 const off=x=>x==='W'||x==='H';
 if(off(a)&&off(b))return a==='H'||b==='H'?'H':'W';
 if(off(a)||off(b)){const o=off(a)?a:b, other=off(a)?b:a;return other==='P'?(o==='H'?'HP':'WOP'):(o==='H'?'H':'W')}
 return'A'}
const _dr=dayRec;
dayRec=function(emp,d){try{const c=ACORR[KEY(emp,ds(d))];if(c&&c.h)return{st:status(c.h),in:'',out:'',src:'Corrected',hrs:0,manual:true,h:c.h}}catch(x){}return _dr.apply(this,arguments)};
const label=h=>{const[a,b]=h;if(!a||!b)return['gr',L('Nothing changes','कुछ नहीं बदलेगा')];const s=status(h);
 return s==='P'?['ok',L('Full day Present','पूरा दिन Present')]:s==='HD'?['hd2',L('Half day','Half day')+' ('+a+' + '+b+')']:s==='LV'?['ok',L('Leave','छुट्टी')]:s==='A'?['ab','Absent']:s==='W'?['gr',L('Weekly off','साप्ताहिक अवकाश')]:s==='H'?['gr',L('Holiday','छुट्टी')]:['ok',t('s_'+s)]};
const opts=(v)=>HO.map(o=>`<option value="${o[0]}" ${o[0]===v?'selected':''}>${L(o[1],o[2])}</option>`).join('');
function days(){const f=document.querySelector('#mmF');if(!f)return[];const a=f.querySelector('[name=from]').value,b=f.querySelector('[name=to]').value,out=[];if(!a||!b||b<a)return out;for(let d=a;d<=b&&out.length<62;d=addD(d,1))out.push(d);return out}
window.mmRows=function(){const f=document.querySelector('#mmF');if(!f)return;const emp=+f.querySelector('[name=emp]').value, box=f.querySelector('#mmRows'), ds2=days(), mx=addD(TODAY_S,-1), mn=exMin();
 if(!emp){box.innerHTML=`<p style="color:var(--muted);font-size:13px">${L('Choose the employee first','पहले कर्मचारी चुनें')}</p>`;return}
 const em=empById(emp);
 {const sel=f.querySelector('[name=lt]'),b=leaveBalance(emp),keys=ltKeysFor(b),cur=sel.value;sel.innerHTML=keys.map(k=>`<option value="${k}">${t(LT[k].k)}${LT[k].paid===false?' ('+L('unpaid','अवैतनिक')+')':''} (${t('avail')} ${b[k].avail})</option>`).join('');if(cur&&keys.includes(cur))sel.value=cur}
 box.innerHTML=ds2.map(s=>{const bad=s>mx||s<mn||(em.doj&&s<em.doj), off=!bad&&(isWO(emp,s)||isHoli(s,emp)||isRH(emp,s)), pre=off?(isHoli(s,emp)||isRH(emp,s)?'H':'W'):'', wd=dt(s).toLocaleDateString(loc(),{weekday:'long'}), r=bad?['gr','—']:label([pre,pre]);
  return `<div class="mmr" data-d="${s}" style="display:grid;grid-template-columns:26px minmax(150px,1.2fr) 1fr 1fr 150px;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid var(--line,#eee);${bad||off?'opacity:.6':''}"><input type="checkbox" name="c_${s}" ${bad?'disabled':''} onchange="mmSum()"><span>${fmtS(s)} (${wd})</span>
  <select class="inp" name="a_${s}" ${bad?'disabled':''} onchange="mmSum(this)">${opts(pre)}</select><select class="inp" name="b_${s}" ${bad?'disabled':''} onchange="mmSum(this)">${opts(pre)}</select><span class="pill p-${r[0]==='ok'?'ok':r[0]==='ab'?'bad':r[0]==='hd2'?'warn':'t'}" data-r>${bad?(s>mx?L('Past days only','सिर्फ़ बीते दिन'):L('Out of range','सीमा से बाहर')):off?(pre==='H'?L('Holiday (already)','छुट्टी (पहले से)'):L('Weekly off (already)','साप्ताहिक अवकाश (पहले से)')):r[1]}</span></div>`}).join('');
 mmSum()};
window.mmSum=function(src){const f=document.querySelector('#mmF');if(!f)return;let n=0,P=0,H=0,A=0,V=0;
 if(src&&src.tagName==='SELECT'&&/^[ab]_/.test(src.name||'')){const o=f.querySelector('[name='+(src.name[0]==='a'?'b':'a')+src.name.slice(1)+']');if(o){if(src.value==='L')o.value='L';else if(o.value==='L')o.value=src.value}}
 f.querySelectorAll('.mmr').forEach(row=>{const s=row.dataset.d, c=f.querySelector('[name=c_'+s+']');if(!c||c.disabled)return;const h=[f.querySelector('[name=a_'+s+']').value,f.querySelector('[name=b_'+s+']').value];
  const lb=label(h), pill=row.querySelector('[data-r]');if(c.checked||h[0]||h[1]){pill.textContent=lb[1];pill.className='pill p-'+(lb[0]==='ok'?'ok':lb[0]==='ab'?'bad':lb[0]==='hd2'?'warn':'t')}
  if(c.checked&&h[0]&&h[1]){n++;const st=status(h);if(st==='P')P++;else if(st==='HD')H++;else if(st==='LV')V++;else if(st==='A')A++}});
 const lr=f.querySelector('#mmLv');if(lr)lr.style.display=V?'flex':'none';
 const all=f.querySelector('[name=all]'), boxes=[...f.querySelectorAll('.mmr input[type=checkbox]:not(:disabled)')];if(all)all.checked=boxes.length>0&&boxes.every(b=>b.checked);
 const o=f.querySelector('#mmTot');if(o)o.innerHTML=`${L('Before saving','सेव से पहले')}: <b>${n} ${L('day(s) will change','दिन बदलेंगे')}</b> — ${P} Present, ${H} Half day, ${A} Absent${V?', '+V+' '+L('Leave','छुट्टी'):''}`};
window.mmAll=function(on){const f=document.querySelector('#mmF');f.querySelectorAll('.mmr input[type=checkbox]:not(:disabled)').forEach(b=>{if(!(b.closest('.mmr').style.opacity==='0.6'&&b.closest('.mmr').querySelector('select').value))b.checked=on});mmSum()};
window.mmApply=function(){const f=document.querySelector('#mmF'), a=f.querySelector('[name=ba]').value, b=f.querySelector('[name=bb]').value;let n=0;
 f.querySelectorAll('.mmr').forEach(row=>{const s=row.dataset.d, c=f.querySelector('[name=c_'+s+']');if(c&&c.checked&&!c.disabled){const aa=(a==='L'||b==='L')?'L':a, bb2=(a==='L'||b==='L')?'L':b;f.querySelector('[name=a_'+s+']').value=aa;f.querySelector('[name=b_'+s+']').value=bb2;n++}});
 if(!n)toast(L('Tick the days first','पहले दिन चुनें'));mmSum()};
const _old=exManual;
exManual=function(){const emps=DATA.emps.filter(x=>x.active!==false), mx=addD(TODAY_S,-1), mn=exMin();
 if(mx<mn)return toast(L('No past day to mark','मार्क करने लायक कोई बीता दिन नहीं'));
 const bg=openModal(`<div id="mmF"><div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">${L('Manual mark','मैनुअल मार्क')}</h3><button type="button" class="btn btn-o btn-s" id="mmOld">${L('One day with In/Out time','एक दिन, In/Out समय से')}</button></div>
  <div class="fgrid" style="margin-top:8px"><div><label>${t('employees')} *</label><select class="inp" name="emp" onchange="mmRows()"><option value="">—</option>${emps.map(x=>`<option value="${x.id}">${e(x.name)} (${e(x.code||'')})</option>`).join('')}</select></div>
  <div><label>${L('From','से')} *</label><input class="inp" type="date" name="from" min="${mn}" max="${mx}" value="${mx}" onchange="mmRows()"></div><div><label>${L('To','तक')} *</label><input class="inp" type="date" name="to" min="${mn}" max="${mx}" value="${mx}" onchange="mmRows()"></div></div>
  <p style="font-size:12px;color:var(--muted);margin:4px 0">${L('Only past days of this or last month.','सिर्फ़ इस या पिछले महीने के बीते दिन।')}</p>
  <div style="background:var(--card,#f2fbf9);border:1px dashed var(--teal);border-radius:8px;padding:8px 10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:6px 0"><label style="display:flex;gap:6px;font-weight:600"><input type="checkbox" name="all" onchange="mmAll(this.checked)"> ${L('Select all','सब चुनें')}</label><span>${L('Ticked days:','चुने दिन:')}</span> ${L('First half','पहला हाफ')} <select class="inp" name="ba" style="width:120px">${opts('P').replace(/<option value=""[^>]*>[^<]*<\/option>/,'')}</select> ${L('Second half','दूसरा हाफ')} <select class="inp" name="bb" style="width:120px">${opts('P').replace(/<option value=""[^>]*>[^<]*<\/option>/,'')}</select><button type="button" class="btn btn-p btn-s" onclick="mmApply()">${L('Apply','लगाएँ')}</button></div>
  <div id="mmLv" style="display:none;gap:8px;align-items:center;flex-wrap:wrap;margin:4px 0"><b>${L('Leave type','छुट्टी का प्रकार')}</b><select class="inp" name="lt" style="width:260px"></select><span style="font-size:12px;color:var(--muted)">${L('Leave is for a full day. It is approved at once and taken from the balance.','छुट्टी पूरे दिन की होती है। यह तुरंत मंज़ूर होकर बैलेंस से कटती है।')}</span></div>
  <div style="display:grid;grid-template-columns:26px minmax(150px,1.2fr) 1fr 1fr 150px;gap:8px;font-size:11.5px;color:var(--muted);font-weight:700;padding:4px 0"><span></span><span>${t('date')}</span><span>${L('First half','पहला हाफ')}</span><span>${L('Second half','दूसरा हाफ')}</span><span>${L('Result','नतीजा')}</span></div>
  <div id="mmRows" style="max-height:300px;overflow:auto"></div>
  <div class="fgrid"><div><label>${L('Reason','कारण')} *</label><select class="inp" name="why"><option value="">—</option>${[['Forgot to punch','पंच करना भूल गए'],['Machine fault or finger not read','मशीन ख़राब या उँगली नहीं पढ़ी'],['Official duty outside','बाहर ऑफ़िशियल ड्यूटी'],['Power or network failure','बिजली या नेटवर्क की दिक़्क़त'],['Other','अन्य']].map(([en,hi])=>`<option value="${en}">${L(en,hi)}</option>`).join('')}</select></div><div><label>${L('Remark','टिप्पणी')}</label><input class="inp" name="rem"></div></div>
  <div id="mmTot" class="card" style="margin:8px 0;padding:8px 10px;font-size:13px"></div><div id="mmE" style="color:var(--bad);font-size:12px"></div>
  <div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${t('save')}</button></div></div>`,
 (f,close)=>{const fm=document.querySelector('#mmF'), er=x=>fm.querySelector('#mmE').textContent=x, emp=+fm.querySelector('[name=emp]').value, why0=fm.querySelector('[name=why]').value, rem=(fm.querySelector('[name=rem]').value||'').trim();
  if(!emp)return er(t('e_req'));if(!why0)return er(L('Choose the reason','कारण चुनें'));if(why0==='Other'&&!rem)return er(L('Write the remark','टिप्पणी लिखें'));
  const em=empById(emp), list=[];let bad=0;
  fm.querySelectorAll('.mmr').forEach(row=>{const s=row.dataset.d, c=fm.querySelector('[name=c_'+s+']');if(!c||!c.checked||c.disabled)return;const h=[fm.querySelector('[name=a_'+s+']').value,fm.querySelector('[name=b_'+s+']').value];if(!h[0]||!h[1]){bad++;return}list.push([s,h])});
  if(bad)return er(L('Choose both halves for every ticked day','चुने हर दिन के दोनों हाफ चुनें'));
  if(!list.length)return er(L('Tick at least one day','कम से कम एक दिन चुनें'));
  for(const[s]of list){if(s>=TODAY_S||s<mn)return er(L('Choose past days of this or last month','इस या पिछले महीने के बीते दिन चुनें'));if(em.doj&&s<em.doj)return er(L('A day is before the joining date','एक दिन जॉइनिंग से पहले का है'));if(PAYRUN[s.slice(0,7)]&&PAYRUN[s.slice(0,7)]!=='draft')return er(L('Payroll of that month is locked: ','उस महीने का पेरोल लॉक है: ')+s.slice(0,7))}
  const why=why0+(rem?': '+rem:''), by=USERS[state.role].name, lvDays=list.filter(([,h])=>status(h)==='LV').map(x=>x[0]), lk=fm.querySelector('[name=lt]').value;
  if(lvDays.length){if(!lk)return er(L('Choose the leave type','छुट्टी का प्रकार चुनें'));
   const bl=leaveBalance(emp), m=LT[lk].m;let need=0;
   for(const s of lvDays){const sp=leaveSpan(emp,lk,s,s);if(!sp.days)return er(fmtS(s)+': '+L('is a weekly off or holiday, leave is not needed','साप्ताहिक अवकाश या छुट्टी है, Leave की ज़रूरत नहीं'));
    if(LEAVES.some(l=>l.emp===emp&&l.st!=='rejected'&&l.st!=='cancelled'&&l.from<=s&&s<=l.to))return er(fmtS(s)+': '+L('already has a leave','पर पहले से छुट्टी है'));need+=sp.days}
   if(!m.unlimited&&need>bl[lk].avail)return er(t('e_bal')+' ('+need+' / '+bl[lk].avail+')')}
  list.forEach(([s,h])=>{if(status(h)==='LV'){const sp=leaveSpan(emp,lk,s,s), ref='TO-'+pad4(EXCLOG.length+1);
    LEAVES.push({id:++seq,emp,type:lk,from:s,to:s,days:sp.days,sw:sp.sw,reason:why+' ('+L('by Time Office','टाइम ऑफ़िस द्वारा')+')',st:'approved',byHr:true});
    delete ACORR[emp+'|'+s];
    EXCLOG.unshift({ref,emp,s,before:t('s_'+exRec(emp,s).st),after:L('Leave','छुट्टी')+' ('+t(LT[lk].k)+')',why,by,at:nowTs()});
    const mk=s.slice(0,7);if(ATTP[mk]&&PAYRUN[mk]==='draft')ATTP[mk].stale=true;
    audit('Punch exception','Manual mark (leave)',`${em.name} ${s}`,`${ref}: ${lk}, ${why}`);return}const r=exRec(emp,s), ref='TO-'+pad4(EXCLOG.length+1), st=status(h);
   EXCLOG.unshift({ref,emp,s,before:`${r.old?(r.has?L('Recorded','दर्ज'):L('No punch','कोई पंच नहीं')):t('s_'+r.st)} ${r.in||'—'}–${r.out||'—'}`,after:`${h[0]} / ${h[1]} → ${t('s_'+st)}`,why,by,at:nowTs()});
   ACORR[emp+'|'+s]={h,in:'',out:'',type:'Time Office',req:ref,by,at:nowTs(),why};
   const mk=s.slice(0,7);if(ATTP[mk]&&PAYRUN[mk]==='draft')ATTP[mk].stale=true;
   audit('Punch exception','Manual mark (halves)',`${em.name} ${s}`,`${ref}: ${h[0]}+${h[1]} → ${st}, ${why}`)});
  notify([emp],`${L('Your attendance was corrected for','आपकी हाज़िरी सुधारी गई:')} ${list.length} ${L('day(s)','दिन')} (${fmtS(list[0][0])}${list.length>1?' – '+fmtS(list[list.length-1][0]):''})`,{page:'attendance'},'tofixm'+Date.now());
  close();toast(t('saved'));render()});
 const o=document.querySelector('#mmOld');if(o)o.onclick=()=>{bg&&bg.remove?bg.remove():document.querySelector('.modal-bg')&&document.querySelector('.modal-bg').remove();_old()};
 mmRows()};
}catch(x){console.error('manualmark.js',x)}})();
