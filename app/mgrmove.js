/* Single employee edit form: when the manager is changed there, the pending work the old manager holds for this person can move to the new manager too.
   (The bulk Change manager process, with approval, has its own tick in its window.) */
(function(){try{
const _ef=empForm;empForm=function(id,back,draft,errs){let h=_ef.apply(this,arguments);
 if(id){const i=h.indexOf('name="mgr"');if(i>=0){const j=h.indexOf('</select></div>',i);if(j>=0){const k=j+'</select></div>'.length;
  h=h.slice(0,k)+`<div style="grid-column:1/-1"><label style="display:flex;gap:8px;align-items:center;font-weight:400;margin:0"><input type="checkbox" id="mvT" checked> ${L('If the manager changes, move the pending work of the old manager to the new manager','मैनेजर बदलने पर पुराने मैनेजर का लंबित काम नए मैनेजर को दें')}</label></div>`+h.slice(k)}}}
 return h};
const _sf=saveForm;saveForm=function(form){const id=+form.dataset.id||0, e=id?DATA.emps.find(x=>x.id===id):null, old=e&&e.mgr?+e.mgr:0, mv=form.querySelector('#mvT');const want=mv?mv.checked:false;
 _sf.apply(this,arguments);
 try{if(e&&want){const now=e.mgr?+e.mgr:0;if(now&&now!==old){const m=mgrMoveTasks(id,old,now);if(m.length)toast(`${m.length} ${L('pending item(s) moved to','लंबित काम दिए गए:')} ${nm_(now)}`)}}}catch(x){console.error('mgrmove',x)}};
}catch(x){console.error('mgrmove.js',x)}})();
