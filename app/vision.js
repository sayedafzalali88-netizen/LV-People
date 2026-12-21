/* Company vision, mission and core values: written in Core Setting > Organization > General.
   Shown as a small card on Home, once as a Welcome screen on first login, and as an "About us" line on quotation and agreement PDF. */
(function(){try{
const O=()=>(typeof ORGS!=='undefined'&&ORGS)||{};
const has=()=>{const o=O();return !!(o.vision||o.mission||o.values)};
const vals=()=>String(O().values||'').split('\n').map(x=>x.trim()).filter(Boolean).map(x=>{const m=x.match(/^(.{2,45}?)\s*[:\-–—]\s+(.*)$/);return m?[m[1].trim(),m[2].trim()]:[x,'']});
const ICON=[[/client|customer|ग्राहक/i,'🤝'],[/service|excell|quality/i,'⭐'],[/collab|team|together|respons/i,'🧩'],[/learn|grow|skill/i,'📚'],[/integrity|trust|honest/i,'🛡️'],[/safe|secur/i,'🔒'],[/innov|idea/i,'💡'],[/discipl|time|punct/i,'⏱️'],[/care|people|respect/i,'💚']],CYC=['🌟','🎯','🚀','🏅','🔆','🌿'];
const icon=(n,i)=>{const h=ICON.find(x=>x[0].test(n));return h?h[1]:CYC[i%CYC.length]};
const e=s=>esc(String(s==null?'':s));
function card(){const o=O();if(!has()||o.vmHome===false)return '';const V=vals();
 const tile=(ic,ti,tx,c)=>`<div style="flex:1 1 300px;position:relative;background:linear-gradient(135deg,${c[0]},${c[1]});border-radius:14px;padding:16px 18px 16px 62px;min-height:84px"><div style="position:absolute;left:14px;top:14px;width:36px;height:36px;border-radius:50%;background:#fff;display:grid;place-items:center;font-size:19px;box-shadow:0 2px 6px #0002">${ic}</div><div style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:${c[2]}">${ti}</div><div style="font-size:15px;font-weight:600;line-height:1.45;margin-top:3px;color:#17302e">${e(tx)}</div></div>`;
 return `<div class="card" style="margin-bottom:14px;padding:0;overflow:hidden;border:0;box-shadow:0 4px 18px #0f766e22"><div style="height:5px;background:linear-gradient(90deg,#C9A227,#F7D774 40%,#0f766e)"></div><div style="padding:16px 18px 18px">
  <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px"><span style="font-size:18px">🏢</span><b style="font-size:13px;letter-spacing:1.4px;text-transform:uppercase;color:var(--teal)">${L('Our company','हमारी कंपनी')}</b><span style="flex:1;height:1px;background:linear-gradient(90deg,var(--line,#dde),transparent)"></span></div>
  <div style="display:flex;gap:12px;flex-wrap:wrap">${o.vision?tile('🔭','Vision',o.vision,['#e6f6f3','#d3efe9','#0f766e']):''}${o.mission?tile('🎯','Mission',o.mission,['#fff6dd','#fdecb4','#8a6a00']):''}</div>
  ${V.length?`<div style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:var(--muted);margin:16px 0 8px">${L('Our core values','हमारी कोर वैल्यूज़')}</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(172px,1fr));gap:10px">${V.map((v,i)=>`<div style="display:flex;gap:10px;align-items:flex-start;background:var(--card,#fff);border:1px solid var(--line,#e3e9e8);border-left:4px solid ${i%2?'#C9A227':'#0f766e'};border-radius:12px;padding:10px 12px"><div style="flex:none;width:34px;height:34px;border-radius:10px;background:${i%2?'#fff4d6':'#e1f4f1'};display:grid;place-items:center;font-size:18px">${icon(v[0],i)}</div><div><div style="font-weight:700;font-size:13.5px">${e(v[0])}</div>${v[1]?`<div style="font-size:12px;color:var(--muted);line-height:1.4;margin-top:2px">${e(v[1])}</div>`:''}</div></div>`).join('')}</div>`:''}
 </div></div>`}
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
