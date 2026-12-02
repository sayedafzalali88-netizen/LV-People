(function(){
  var KEY='mhr_lang';
  function setLang(l){document.documentElement.lang=l;try{localStorage.setItem(KEY,l)}catch(e){}var b=document.getElementById('lang');if(b)b.textContent=l==='en'?'हिं':'EN'}
  var l='en';try{l=localStorage.getItem(KEY)||'en'}catch(e){}if(l!=='en'&&l!=='hi')l='en';setLang(l);
  var b=document.getElementById('lang');if(b)b.onclick=function(){setLang(document.documentElement.lang==='en'?'hi':'en')};
  var m=document.getElementById('menu'),n=document.getElementById('nav');if(m&&n)m.onclick=function(){n.classList.toggle('open')};
  /* pricing estimator: fill the numbers in RATES (rupees per employee per month). null = "contact us". */
  var P=window.MHR_PRICING;
  if(P){
    var emp=document.getElementById('emp'),pk=document.getElementById('pack'),out=document.getElementById('est');
    var upd=function(){
      var e=parseInt(emp.value,10);if(!(e>0)){out.innerHTML='';return}
      var si=-1;for(var i=0;i<P.slabs.length;i++){if(e>=P.slabs[i].min&&(P.slabs[i].max==null||e<=P.slabs[i].max)){si=i;break}}
      var rate=si>=0?P.slabs[si].rate[pk.value]:null,hi=document.documentElement.lang==='hi';
      if(rate==null){out.innerHTML=hi?'इस संख्या के लिए कीमत जानने के लिए हमसे संपर्क करें।':'Contact us for the price for this number of employees.';return}
      var tot=rate*e;out.innerHTML=(hi?'अनुमान: ':'Estimate: ')+'<b>Rs '+tot.toLocaleString('en-IN')+'</b> '+(hi?'प्रति माह':'per month')+' (Rs '+rate+' x '+e+')';
    };
    emp.oninput=upd;pk.onchange=upd;document.getElementById('lang').addEventListener('click',upd);upd();
  }
  /* contact form: no server; it opens the visitor's mail app, or WhatsApp */
  var f=document.getElementById('cform');
  if(f){
    var build=function(){var v=function(k){return (f.elements[k].value||'').trim()};
      return {subject:'Mirror-HR demo request: '+(v('company')||v('name')),body:'Name: '+v('name')+'\nCompany: '+v('company')+'\nMobile: '+v('mobile')+'\nEmployees: '+v('emp')+'\nInterested in: '+v('pack')+'\n\n'+v('msg')}};
    var ok=function(){if(!f.checkValidity()){f.reportValidity();return null}return build()};
    f.addEventListener('submit',function(e){e.preventDefault();var d=ok();if(d)location.href='mailto:support_s@mirrorhr.pro?subject='+encodeURIComponent(d.subject)+'&body='+encodeURIComponent(d.body)});
    document.getElementById('wa').onclick=function(){var d=ok();if(d)window.open('https://wa.me/917898046666?text='+encodeURIComponent(d.subject+'\n'+d.body),'_blank','noopener')};
  }
})();
