/* Employee formats:
   1) Bulk upload: a required "Father / Husband Name" column right after Name (people with the same name are told apart by it).
   2) Export from the Employees page: every detail of the employee (job, personal, address, statutory, bank, contacts). */
(function(){
const FH='father / husband name', FHT='Father / Husband Name';
/* the template */
const _tp=ckTplRows;
ckTplRows=function(){const r=_tp();return r.map((row,i)=>[...row.slice(0,2),i===0?FHT:'Mohan Rao',...row.slice(2)])};
/* the parse: take the column out, check it, give it back to each row */
const _pb=ckBulkParse;
ckBulkParse=function(text,mode){mode=mode||'new';
 const lines=String(text||'').replace(/\r/g,'').split('\n').filter(x=>x.trim());if(!lines.length)return _pb(text,mode);
 const sep=lines[0].includes('\t')?'\t':',', hdr=lines[0].split(sep).map(x=>x.trim().toLowerCase());
 if(hdr[2]!==FH){const t0=CKH_T.slice();t0.splice(2,0,FHT);return{fatal:L('The first row must be: ','पहली पंक्ति यह हो: ')+t0.join(', ')+L(' (Career Level is optional)',' (Career Level ज़रूरी नहीं)')}}
 const fh={};const out=lines.map((l,i)=>{const c=l.split(sep);if(i)fh[i+1]=(c[2]||'').trim();c.splice(2,1);return c.join(sep)}).join('\n');
 const res=_pb(out,mode);if(res.fatal)return res;
 res.ok=res.ok.filter(o=>{const v=fh[o.row];if(!v){res.bad.push({row:o.row,msg:L('Father / Husband Name is empty','पिता / पति का नाम खाली है')});return false}o.father=v;return true});
 (res.upd||[]).forEach(u=>{const v=fh[u.row];if(v&&v!==(u.emp.father||'')){u.p.father=v;u.ch.push([L('Father / Husband name','पिता / पति का नाम'),u.emp.father||'—',v])}});
 (res.same||[]).slice().forEach(s=>{const v=fh[s.row], e=DATA.emps.find(x=>x.code===s.code);if(e&&v&&v!==(e.father||'')){res.same.splice(res.same.indexOf(s),1);(res.upd=res.upd||[]).push({row:s.row,emp:e,p:{father:v},ch:[[L('Father / Husband name','पिता / पति का नाम'),e.father||'—',v]],mgrCode:'',fmCode:''})}});
 res.bad.sort((a,b)=>a.row-b.row);return res};

/* the full export */
const fd=s=>{if(!s)return'';const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s);return m?`${m[3]}/${m[2]}/${m[1]}`:s};
const loc=(e,p)=>{const q=p==='p'&&e.p_same?'c':p, n=(k,v)=>{try{return v?locName(k,lnum(v)):''}catch(x){return''}};return[e[q+'_line']||'',n('y',e[q+'_y']),n('d',e[q+'_d']),n('s',e[q+'_s']),e[q+'_pin']||'']};
const ec=id=>{const m=id&&DATA.emps.find(x=>String(x.id)===String(id));return m?m.code+' '+m.name:''};
const shiftNow=e=>{try{const a=asgFor(e.id,TODAY_S);if(!a)return'';if(a.type==='R'){const g=SGROUPS.find(x=>x.id===a.grp);return'Rotation: '+(g?g.name:'')}const s=SHIFTS.find(x=>x.id===a.shift);return s?s.name+' '+hm(s.start)+'-'+hm(s.end):''}catch(x){return''}};
const salType=e=>{try{return salMethod(e)==='ctc'?'Pay Group':'Level grid'}catch(x){return''}};
function fullRows(list){const sens=typeof canManage==='function'?canManage():true, pay=can('payroll','V');
 const H=['Employee Code','Name','Father / Husband Name','Mobile','Email','Date of Birth','Gender','Marital Status','Category','Education','Education Detail',
  'Date of Joining','Function','Department','Branch','Division','Sub-division','Designation','Career Level','Reporting Manager','Functional Manager','Employment Type','Shift (today)','Weekly Off',
  'Status','Active','Last Working Day','Status Reason',
  'Current Address','Current City','Current District','Current State','Current Pincode','Permanent Address','Permanent City','Permanent District','Permanent State','Permanent Pincode',
  'PAN','Aadhaar','UAN','ESIC Number','Bank Name','Bank Branch','IFSC','Account Number','Salary Pay Mode',
  'Emergency Contact 1 Name','Emergency Contact 1 Relation','Emergency Contact 1 Mobile','Emergency Contact 2 Name','Emergency Contact 2 Relation','Emergency Contact 2 Mobile',
  ...(pay?['Salary Type','CTC (annual)']:[])];
 const mask=v=>{v=String(v||'');return !v||sens?v:'XXXX'+v.slice(-4)};
 const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
 return [H,...list.map(e=>[e.code,e.name,e.father||'',e.mobile||'',e.email||'',fd(e.dob),{M:'Male',F:'Female',O:'Other'}[e.gender]||'',e.marital||'',e.caste||'',(()=>{try{return eduName(e.edu)}catch(x){return e.edu||''}})(),e.edu2||'',
  fd(e.doj),nm('functions',e.func)||'',nm('depts',e.dept)||'',nm('branches',e.branch)||'',nm('divisions',e.division)||'',nm('subdivs',e.subdiv)||'',nm('desigs',e.desig)||'',e.level?'L'+e.level:'',ec(e.mgr),ec(e.fm),e.etype||'',shiftNow(e),e.wo!==''&&e.wo!=null&&WD[+e.wo]?WD[+e.wo]:'',
  e.status||'',e.active?'Yes':'No',fd(e.lwd),e.sreason||'',
  ...loc(e,'c'),...loc(e,'p'),
  mask(e.pan),mask(e.aadhaar),e.uan||'',e.esi||'',e.bank||'',e.bbranch||'',e.ifsc||'',mask(e.acc),e.paymode||'',
  e.ec1_name||'',e.ec1_rel||'',e.ec1_mob||'',e.ec2_name||'',e.ec2_rel||'',e.ec2_mob||'',
  ...(pay?[salType(e),e.ctc||'']:[])])]}
window.empFullRows=fullRows;
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-export]');if(!b)return;ev.stopPropagation();ev.preventDefault();
 /* the list as filtered on the page */
 let list=DATA.emps;try{const q=(document.querySelector('#q')||{}).value||'', br=(document.querySelector('#fb')||{}).value, dp=(document.querySelector('#fd')||{}).value, ql=q.trim().toLowerCase();
  list=DATA.emps.filter(e=>(!ql||(e.name+' '+e.code+' '+(e.mobile||'')).toLowerCase().includes(ql))&&(!br||String(e.branch)===br)&&(!dp||String(e.dept)===dp))}catch(x){}
 csvDl('employees-full-details.csv',fullRows(list));audit('Employee','Export (full details)',list.length+' employees','');toast(t('export'))},true);
})();
