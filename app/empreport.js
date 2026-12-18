/* Reports › Employee list: every column of an employee, chosen by the viewer */
(function(){try{
const rec=RPT.find(x=>x.id==='emp_list');if(!rec)return;
const dt=d=>d||'',nmx=(k,id)=>{try{return id?nm(k,id):''}catch(e){return ''}},man=id=>id?nm_(+id):'';
const tenure=e=>{if(!e.doj)return '';const end=e.lwd&&e.lwd<TODAY_S?e.lwd:TODAY_S;let m=(+end.slice(0,4)-+e.doj.slice(0,4))*12+(+end.slice(5,7)-+e.doj.slice(5,7));if(end.slice(8,10)<e.doj.slice(8,10))m--;m=Math.max(0,m);return Math.floor(m/12)+'y '+(m%12)+'m'};
const age=e=>{if(!e.dob)return '';let a=+TODAY_S.slice(0,4)-+e.dob.slice(0,4);if(TODAY_S.slice(5)<e.dob.slice(5))a--;return a};
const ec=(e,n)=>e['ec'+n+'_name']?`${e['ec'+n+'_name']} (${e['ec'+n+'_rel']||''}) ${e['ec'+n+'_mob']||''}`.trim():'';
const asg=e=>ASSIGN.find(a=>a.emp===e.id&&a.st==='Approved'&&a.from<=TODAY_S&&TODAY_S<=a.to);
const full=()=>state.role==='admin'&&state.empFull;
const mk4=(v,f)=>!v?'':f?v:'••••'+String(v).slice(-4);
const bnk=e=>BANK&&BANK[e.id];
const stv=(e,k)=>{try{const s=statAt(e,curMk());return s?(s[k]?L('Yes','हाँ'):L('No','नहीं')):'—'}catch(x){return '—'}};
const site=e=>{try{const m=CLMAP.find(x=>+x.emp===e.id&&!x.end&&x.from<=TODAY_S&&(!x.to||x.to>=TODAY_S));if(!m)return '';const c=CLCLI.find(y=>+y.id===+m.cl);return c?c.name:''}catch(x){return ''}};
const G=[['p',['Personal','व्यक्तिगत'],0],['j',['Job','नौकरी'],0],['s',['Salary and statutory','सैलरी और स्टेट्यूटरी'],1],['b',['Bank','बैंक'],1],['k',['ID and KYC','ID और KYC'],1],['o',['Other','अन्य'],1]];
const C=[
 ['code','p',['Code','कोड'],e=>e.code],['name','p',['Name','नाम'],e=>e.name],['gender','p',['Gender','लिंग'],e=>e.gender==='M'?'Male':e.gender==='F'?'Female':e.gender?'Other':''],['dob','p',['Date of birth','जन्म तारीख़'],e=>dt(e.dob)],['age','p',['Age','उम्र'],age],
 ['mobile','p',['Mobile','मोबाइल'],e=>canManage()?e.mobile:'••••'+String(e.mobile||'').slice(-4)],['email','p',['Email','ईमेल'],e=>e.email||''],['marital','p',['Marital status','वैवाहिक स्थिति'],e=>e.marital||''],['caste','p',['Category','वर्ग'],e=>e.caste||''],
 ['edu','p',['Education','शिक्षा'],e=>[e.edu,e.edu2].filter(Boolean).join(' / ')],['ec1','p',['Emergency contact 1','आपातकालीन संपर्क 1'],e=>ec(e,1)],['ec2','p',['Emergency contact 2','आपातकालीन संपर्क 2'],e=>ec(e,2)],
 ['branch','j',['Branch','शाखा'],e=>nmx('branches',e.branch)],['division','j',['Division','डिवीज़न'],e=>nmx('divisions',e.division)],['subdiv','j',['Sub-division','सब-डिवीज़न'],e=>nmx('subdivs',e.subdiv)],['dept','j',['Department','विभाग'],e=>nmx('depts',e.dept)],['func','j',['Function','फ़ंक्शन'],e=>nmx('functions',e.func)],
 ['desig','j',['Designation','पद'],e=>nmx('desigs',e.desig)],['level','j',['Level','लेवल'],e=>'L'+(e.level||1)],['etype','j',['Employee type','कर्मचारी प्रकार'],e=>e.etype||''],['mgr','j',['Reporting manager','रिपोर्टिंग मैनेजर'],e=>man(e.mgr)],['fm','j',['Functional manager','फ़ंक्शनल मैनेजर'],e=>man(e.fm)],
 ['shift','j',['Shift','शिफ़्ट'],e=>{const a=asg(e),s=a&&SHIFTS.find(x=>x.id===a.shift);return s?s.name:''}],['wo','j',['Weekly off','साप्ताहिक अवकाश'],e=>{const a=asg(e);return a?(a.wo>=0?WDN(a.wo):'—'):WDN(0)}],
 ['doj','j',['Joined','जॉइनिंग'],e=>dt(e.doj)],['tenure','j',['Tenure','अवधि'],tenure],['status','j',['Status','स्थिति'],e=>e.status||'Working'],['lwd','j',['Last working day','आख़िरी कार्य दिवस'],e=>dt(e.lwd)],
 ['ctc','s',['CTC (yearly)','CTC (सालाना)'],e=>e.ctc||''],['uan','s',['UAN','UAN'],e=>e.uan||''],['esi','s',['ESIC no','ESIC नंबर'],e=>e.esi||''],['pf','s',['PF applies','PF लागू'],e=>stv(e,'pf')],['esic','s',['ESIC applies','ESIC लागू'],e=>stv(e,'esic')],['pt','s',['PT applies','PT लागू'],e=>stv(e,'pt')],['tds','s',['TDS applies','TDS लागू'],e=>stv(e,'tds')],
 ['bank','b',['Bank','बैंक'],e=>(bnk(e)||{}).bank||e.bank||''],['ifsc','b',['IFSC','IFSC'],e=>(bnk(e)||{}).ifsc||e.ifsc||''],['acc','b',['Account no','खाता नंबर'],e=>mk4((bnk(e)||{}).acc||e.acc,full())],['paymode','b',['Pay mode','भुगतान का तरीका'],e=>e.paymode||''],['bankok','b',['Bank verified','बैंक सत्यापित'],e=>{try{return bankOk(e.id)?L('Yes','हाँ'):L('No','नहीं')}catch(x){return ''}}],
 ['pan','k',['PAN','PAN'],e=>mk4(e.pan,full())],['aadhaar','k',['Aadhaar','आधार'],e=>mk4(e.aadhaar,full())],['kyc','k',['KYC status','KYC स्थिति'],e=>{try{const k=kycOf(e.id);const n=KYCI.filter(([i])=>k[i].st==='Verified').length;return n===KYCI.length?'Verified':n+'/'+KYCI.length}catch(x){return ''}}],
 ['onb','k',['Onboarding','ऑनबोर्डिंग'],e=>{try{if(!onbJoiners().some(j=>j.id===e.id))return '—';const s=onbStatus(e);return s.done?'Complete':s.late?'Overdue':'In progress'}catch(x){return ''}}],
 ['uni','o',['Uniform issued','यूनिफ़ॉर्म दी'],e=>{try{return (uniRow(e)||{}).uniform||''}catch(x){return ''}}],['idc','o',['ID card issued','ID कार्ड दिया'],e=>{try{return (uniRow(e)||{}).idcard||''}catch(x){return ''}}],
 ['site','o',['Client / site','क्लाइंट / साइट'],site],['warn','o',['Warnings (6 months)','वार्निंग (6 महीने)'],e=>LETTERS.filter(l=>l.emp===e.id&&l.st!=='Cancelled'&&l.type==='Warning Letter'&&l.date>=addD(TODAY_S,-183)).length]];
const PRE={basic:['code','name','branch','dept','desig','level','doj','status','mobile'],contact:['code','name','mobile','email','ec1','ec2','branch'],
 payroll:['code','name','desig','doj','status','ctc','uan','esi','bank','ifsc','acc','paymode','bankok'],stat:['code','name','uan','esi','pf','esic','pt','tds','pan']};
const allowed=c=>{const g=G.find(x=>x[0]===c[1]);return !g[2]||ltAll()};
const KEY=()=>'hrs_empcols_'+state.role;
const load=()=>{try{const a=JSON.parse(localStorage.getItem(KEY())||'null');if(Array.isArray(a))return a}catch(e){}return PRE.basic};
const save=a=>{try{localStorage.setItem(KEY(),JSON.stringify(a))}catch(e){}};
const sel=()=>{if(!state.empCols)state.empCols=load();const ok=C.filter(allowed).map(c=>c[0]);return state.empCols.filter(i=>ok.includes(i))};
rec.fn=function(f){const ids=sel(),cols=C.filter(c=>ids.includes(c[0])&&allowed(c));
 const rows=rptEmps(f).map(e=>cols.map(c=>{try{const v=c[3](e);return v==null?'':v}catch(x){return ''}}));
 const pre=`<div class="card" style="padding:10px 14px;margin-bottom:10px"><details${state.empColsOpen?' open':''}><summary style="cursor:pointer"><b>${L('Columns','कॉलम')}</b> <span class="pill p-teal">${cols.length}</span> <small style="color:var(--muted)">${L('Choose what the file has. Saved for next time.','फ़ाइल में क्या हो चुनें। अगली बार के लिए सेव रहता है।')}</small></summary>
  <div style="margin:8px 0;display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn btn-o btn-s" data-ep="basic">${L('Basic list','बेसिक सूची')}</button><button type="button" class="btn btn-o btn-s" data-ep="all">${L('Full','पूरी')}</button><button type="button" class="btn btn-o btn-s" data-ep="contact">${L('Contact','संपर्क')}</button>${ltAll()?`<button type="button" class="btn btn-o btn-s" data-ep="payroll">${L('Payroll','पेरोल')}</button><button type="button" class="btn btn-o btn-s" data-ep="stat">${L('Statutory','स्टेट्यूटरी')}</button>`:''}</div>
  ${G.filter(g=>!g[2]||ltAll()).map(g=>`<div style="border-top:1px solid var(--line);padding:6px 0"><b style="font-size:13px">${L(...g[1])}${g[2]?' 🔒':''}</b><div style="display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:4px">${C.filter(c=>c[1]===g[0]).map(c=>`<label style="font-size:12.5px;display:flex;gap:4px;align-items:center"><input type="checkbox" data-ec="${c[0]}" ${ids.includes(c[0])?'checked':''}>${esc(L(...c[2]))}</label>`).join('')}</div></div>`).join('')}
  ${state.role==='admin'?`<label style="font-size:12.5px;display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" data-efull ${state.empFull?'checked':''}>${L('Show full PAN, Aadhaar and account number (recorded in audit)','पूरा PAN, आधार और खाता नंबर दिखाएँ (ऑडिट में दर्ज)')}</label>`:`<small style="color:var(--muted)">${L('PAN, Aadhaar and account numbers show only the last 4 digits.','PAN, आधार और खाता नंबर के सिर्फ़ आख़िरी 4 अंक दिखते हैं।')}</small>`}
  <select data-rf="_ep" hidden><option value="0"></option><option value="1"></option></select></details></div>`;
 return{cols:cols.map(c=>L(...c[2])),rows,pre}};
const repaint=()=>{const s=document.querySelector('[data-rf="_ep"]');if(s){s.value=s.value==='1'?'0':'1';s.dispatchEvent(new Event('change'))}};
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-ep]');if(!b)return;ev.preventDefault();const k=b.dataset.ep;
 state.empCols=k==='all'?C.filter(allowed).map(c=>c[0]):PRE[k].slice();state.empColsOpen=true;save(state.empCols);repaint()});
document.addEventListener('change',ev=>{const c=ev.target.closest&&ev.target.closest('[data-ec],[data-efull]');if(!c)return;
 if(c.dataset.efull!==undefined){state.empFull=c.checked;if(c.checked)audit('Report','Full IDs shown','emp_list','');state.empColsOpen=true;return repaint()}
 const cur=sel(),id=c.dataset.ec;state.empCols=c.checked?C.map(x=>x[0]).filter(x=>x===id||cur.includes(x)):cur.filter(x=>x!==id);if(!state.empCols.length)state.empCols=['name'];state.empColsOpen=true;save(state.empCols);repaint()},true);
}catch(e){console.error('empreport',e)}})();
