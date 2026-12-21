/* Company vision, mission and core values: written in Core Setting > Organization > General.
   Shown as a small card on Home, once as a Welcome screen on first login, and as an "About us" line on quotation and agreement PDF. */
(function(){try{
const O=()=>(typeof ORGS!=='undefined'&&ORGS)||{};
const has=()=>{const o=O();return !!(o.vision||o.mission||o.values)};
const vals=()=>String(O().values||'').split('\n').map(x=>x.trim()).filter(Boolean).map(x=>{const i=x.indexOf(':');return i>0?[x.slice(0,i).trim(),x.slice(i+1).trim()]:[x,'']});
const e=s=>esc(String(s==null?'':s));
function card(){const o=O();if(!has()||o.vmHome===false)return '';
 return `<div class="card" style="margin-bottom:14px;background:linear-gradient(135deg,#0b3b36,#0f766e);color:#fff"><div style="font-size:12px;letter-spacing:.5px;text-transform:uppercase;opacity:.85;margin-bottom:6px">${L('Our company','हमारी कंपनी')}</div>
  ${o.vision?`<p style="margin:0 0 6px"><b>Vision:</b> ${e(o.vision)}</p>`:''}${o.mission?`<p style="margin:0 0 8px"><b>Mission:</b> ${e(o.mission)}</p>`:''}
  ${vals().length?`<div style="display:flex;gap:6px;flex-wrap:wrap">${vals().map(v=>`<span data-vmv="${e(v[0])}" title="${e(v[1])}" style="background:#ffffff26;border-radius:20px;padding:3px 10px;font-size:12px;font-weight:600;cursor:pointer">${e(v[0])}</span>`).join('')}</div>`:''}</div>`}
const _d=dashboard;dashboard=function(){const h=_d.apply(this,arguments);try{const c=card();if(!c||typeof h!=='string')return h;const i=h.indexOf('</p></div></div>');return i<0?h:h.slice(0,i+16)+c+h.slice(i+16)}catch(x){return h}};
/* tap a value to read its meaning */
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-vmv]');if(!b)return;const t=b.getAttribute('title');if(t)toast(b.dataset.vmv+': '+t)});
/* Welcome screen on first login (remembered on this device) */
function key(){try{return 'vmack_'+(state.sess&&(state.sess.emp||state.sess.uid)||'u')+'_'+(O().org||'')}catch(x){return 'vmack'}}
function seen(){try{return localStorage.getItem(key())}catch(x){return '1'}}
function welcome(){const o=O();
 openModal(`<h3>${L('Welcome to','स्वागत है:')} ${e(o.org||'')}</h3>${o.vision?`<div class="sec-t">Vision</div><p>${e(o.vision)}</p>`:''}${o.mission?`<div class="sec-t">Mission</div><p>${e(o.mission)}</p>`:''}
  ${vals().length?`<div class="sec-t">${L('Core values','कोर वैल्यूज़')}</div><p>${vals().map(v=>`<b>${e(v[0])}</b>${v[1]?' — '+e(v[1]):''}`).join('<br>')}</p>`:''}
  <label style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" name="ok" value="1"> ${L('I have read this','मैंने पढ़ लिया')}</label>
  <div class="acts"><button class="btn btn-p">${L('Continue','आगे बढ़ें')}</button></div>`,(f,close)=>{if(!new FormData(f).get('ok'))return toast(L('Tick "I have read this"','"मैंने पढ़ लिया" पर टिक करें'));try{localStorage.setItem(key(),'1')}catch(x){}close()})}
let shown=false;
const _r=render;render=function(){const r=_r.apply(this,arguments);try{if(!shown&&state.sess&&state.role!=='platform'&&has()&&O().vmWelcome!==false&&!seen()&&document.getElementById('app')&&!document.getElementById('app').classList.contains('hidden')){shown=true;setTimeout(welcome,400)}}catch(x){}return r};
window.VM={about(){const o=O();if(!has()||!o.vmPdf)return '';return `<div style="font-size:11.5px;color:#444;margin-top:8px"><b>About us:</b> ${o.vision?'Vision: '+e(o.vision)+' ':''}${o.mission?'Mission: '+e(o.mission)+' ':''}${vals().length?'Values: '+vals().map(v=>e(v[0])).join(', ')+'.':''}</div>`}};
}catch(x){console.error('vision.js',x)}})();
