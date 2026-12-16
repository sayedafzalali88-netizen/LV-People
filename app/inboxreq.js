/* Attendance requests and location requests have no pages of their own.
   Raise them from My Requests (which also keeps the history and who has it now); approve them in the Inbox.
   Old links to the two pages land on My Requests. */
attreqPage=function(){return myreqPage()};
locreqPage=function(){return myreqPage()};
/* an Inbox item of an attendance request opens the request window itself */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ibgo^="attreq:ar-"]');if(!b)return;
  e.stopPropagation();e.preventDefault();const id=+b.dataset.ibgo.split('ar-')[1];if(AR.some(a=>a.id===id))arModal(id)},true);
/* the two pages are not listed in any menu */
{const H=p=>p==='attreq'||p==='locreq'||p==='leave';let NB2=0;
 const _m=modPageOn;modPageOn=function(p){if(NB2&&H(p))return false;return _m.apply(this,arguments)};
 const _h=navHTML;navHTML=function(){NB2++;try{return _h.apply(this,arguments)}finally{NB2--}};
 const _l=navListed;navListed=function(P){return H(P)?false:_l(P)}}
