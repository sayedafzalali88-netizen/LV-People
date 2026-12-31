/* "A new version is here: Refresh". An open page keeps running the version it was opened with.
   version.txt holds the live version (tools/bump.sh writes it together with ?v= in index.html); it is read every 10 minutes and
   when the person comes back to the tab. Nothing reloads by itself, so a half filled form is never lost. */
(function(){
const mine=((document.currentScript||{}).src||'').split('?v=')[1]||'';if(!mine)return;
const Lx=(a,b)=>{try{return L(a,b)}catch(e){return a}};
let last=0,later=0,live='',ask=0;
async function check(){const now=Date.now();if(ask||now-last<60000||navigator.onLine===false)return;last=now;ask=1;
  try{const r=await fetch('version.txt',{cache:'no-store'});const v=r.ok?(await r.text()).trim():'';if(/^\d{8}[a-z]+$/.test(v))live=v}catch(e){}
  ask=0;show()}
function show(){let d=document.getElementById('mhrNew');if(!(live>mine)||Date.now()<later){if(d)d.remove();return}
  const form=!!document.querySelector('.modal-bg');
  const h=`<span style="flex:1;min-width:0"><b>${Lx('A new version is here','नया version आ गया है')}</b>${form?`<small style="display:block;opacity:.85">${Lx('Save your open form first','पहले खुला हुआ फ़ॉर्म सेव कर लें')}</small>`:''}</span><button type="button" data-nv="go" style="background:#C9A227;color:#16282A;border:0;border-radius:9px;padding:9px 14px;font:inherit;font-weight:700;min-height:44px;cursor:pointer">${Lx('Refresh','Refresh करें')}</button><button type="button" data-nv="no" style="background:none;border:0;color:#fff;font:inherit;min-height:44px;padding:0 6px;cursor:pointer">${Lx('Later','बाद में')}</button>`;
  if(!d){d=document.createElement('div');d.id='mhrNew';d.setAttribute('role','status');
    d.style.cssText='position:fixed;top:calc(10px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:9998;width:min(440px,calc(100vw - 20px));box-sizing:border-box;background:#0b3b36;color:#fff;border-radius:13px;padding:8px 10px 8px 14px;display:flex;gap:8px;align-items:center;box-shadow:0 6px 24px #0006;font-size:14px';
    d.onclick=async e=>{const b=e.target.closest('[data-nv]');if(!b)return;
      if(b.dataset.nv==='no'){later=Date.now()+30*60000;d.remove();return}
      b.disabled=true;b.textContent=Lx('Saving…','सेव हो रहा…');
      let bad='';try{if(window.lvFlush)bad=await Promise.race([lvFlush(),new Promise(r=>setTimeout(()=>r('timeout'),15000))])}catch(x){bad='error'}
      /* not saved: stay on the page, the work is still here */
      if(bad){b.disabled=false;b.textContent=Lx('Refresh','Refresh करें');try{toast(Lx('Your last change is not saved yet. Check the internet and press Refresh again.','आपका पिछला बदलाव अभी सेव नहीं हुआ। इंटरनेट देखकर फिर Refresh दबाएँ।'))}catch(x){}return}
      location.reload()};
    document.body.appendChild(d)}
  if(d.dataset.h!==h&&!d.querySelector('button:disabled')){d.innerHTML=h;d.dataset.h=h}}
setTimeout(check,20000);setInterval(check,600000);setInterval(()=>{if(live>mine)show()},3000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});addEventListener('focus',check);addEventListener('online',check);
})();
