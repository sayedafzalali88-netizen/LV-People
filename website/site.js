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
  /* contact form: saves the lead straight into the Enquiries list of the app (one public function, add only) */
  var f=document.getElementById('cform');
  if(f){
    var v=function(k){return (f.elements[k].value||'').trim()};
    var q=new URLSearchParams(location.search).get('kind');
    if(q==='trial'||q==='demo'||q==='contact'){var rd=f.querySelector('input[name=kind][value='+q+']');if(rd)rd.checked=true}
    var msgEl=document.getElementById('fmsg'),sb=document.getElementById('send');
    var say=function(en,hi,bad){msgEl.className=bad?'fm bad':'fm good';msgEl.innerHTML='<span lang="en">'+en+'</span><span lang="hi">'+hi+'</span>'};
    f.addEventListener('submit',function(e){
      e.preventDefault();
      if(!f.checkValidity()){f.reportValidity();return}
      sb.disabled=true;
      var kind=(f.querySelector('input[name=kind]:checked')||{}).value||'demo';
      var p={kind:kind,legal:v('company'),person:v('name'),mobile:v('mobile'),email:v('email'),employees:v('emp'),interest:v('pack'),message:v('msg')};
      fetch('https://okhikmjugdytahgnddjm.supabase.co/rest/v1/rpc/submit_web_lead',{method:'POST',headers:{'Content-Type':'application/json',apikey:'sb_publishable_2rSs43HfAzKoTbqw5_AQkA_7XzAxMv0',Authorization:'Bearer sb_publishable_2rSs43HfAzKoTbqw5_AQkA_7XzAxMv0'},body:JSON.stringify({p:p,hp:v('website')})})
      .then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j}})})
      .then(function(x){
        if(x.ok){f.reset();say('Thank you. We have received your request (reference '+x.j+'). We will call you within one working day.','धन्यवाद। हमें आपका अनुरोध मिल गया है (रेफ़रेंस '+x.j+')। हम एक कार्य दिवस के अंदर आपको फ़ोन करेंगे।',false)}
        else{var m=(x.j&&x.j.message)||'';say((m||'Something went wrong.')+' You can also email support_s@mirrorhr.pro.',(m?m+' ':'कुछ गड़बड़ हुई। ')+'आप support_s@mirrorhr.pro पर ईमेल भी कर सकते हैं।',true)}
        sb.disabled=false})
      .catch(function(){say('Could not send. Please email support_s@mirrorhr.pro or call 7898046666.','भेज नहीं पाए। कृपया support_s@mirrorhr.pro पर ईमेल करें या 7898046666 पर फ़ोन करें।',true);sb.disabled=false});
    });
    document.getElementById('wa').onclick=function(){if(!f.checkValidity()){f.reportValidity();return}window.open('https://wa.me/917898046666?text='+encodeURIComponent('Mirror-HR request\nName: '+v('name')+'\nCompany: '+v('company')+'\nMobile: '+v('mobile')+'\nEmployees: '+v('emp')+'\n'+v('msg')),'_blank','noopener')};
  }
})();
