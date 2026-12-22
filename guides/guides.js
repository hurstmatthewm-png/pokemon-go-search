// Shared by the guide pages: Copy buttons, plus GoatCounter events for copies and "Open in builder" taps.
(function(){
  var guide=document.body.getAttribute("data-guide");
  function track(what,name){
    try{window.goatcounter.count({path:"guide-"+what+"-"+guide+"-"+name,title:"Guide "+what+": "+guide+" / "+name,event:true});}catch(e){}
  }
  document.addEventListener("click",function(ev){
    var b=ev.target.closest("[data-copy]"),a=ev.target.closest("[data-open]");
    if(a)track("open",a.getAttribute("data-open"));
    if(!b)return;
    var str=b.getAttribute("data-copy");
    track("copy",b.getAttribute("data-name"));
    function done(){b.textContent="Copied!";setTimeout(function(){b.textContent="Copy";},1200);}
    function byHand(){prompt("Copy this:",str);}
    if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(str).then(done,byHand);
    else byHand();
  });
})();
