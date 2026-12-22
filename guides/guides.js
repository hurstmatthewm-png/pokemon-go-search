// Shared by the guide pages: Copy buttons, plus GoatCounter events for copies and "Open in builder" taps.
(function(){
  var guide=document.body.getAttribute("data-guide");
  function track(what,name){
    try{window.goatcounter.count({path:"guide-"+what+"-"+guide+"-"+name,title:"Guide "+what+": "+guide+" / "+name,event:true});}catch(e){}
  }
  // Event searches page: mark what's on now and hide what has finished, using the visitor's own clock
  function events(){
    var now=Date.now(),any=false;
    document.querySelectorAll(".event").forEach(function(el){
      function at(k){return new Date(el.getAttribute(k)).getTime();}
      var b=el.querySelector(".badge"),on=now>=at("data-start")&&now<at("data-end"),done=now>=at("data-end");
      el.hidden=now>=at("data-hide");
      b.hidden=!(on||done);b.textContent=on?"On now":done?"Just finished":"";b.classList.toggle("done",done);
      if(!el.hidden)any=true;
    });
    document.querySelectorAll("main section").forEach(function(s){s.hidden=!s.querySelector(".event:not([hidden])");});
    var none=document.getElementById("no-events");if(none)none.hidden=any;
  }
  if(guide==="events"){events();document.addEventListener("visibilitychange",events);}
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
