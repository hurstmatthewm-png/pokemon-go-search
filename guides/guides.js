// Shared by the guide pages: Copy and Share buttons, plus GoatCounter events for those and "Open in builder" taps.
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
  // The message is only the search, so a friend can copy it and paste it straight into the game.
  // iMessage sends the link as its own separate message. Don't add any words to "text".
  // Without data-url (the friends list searches), only the search is sent, with no link at all.
  function share(b){
    var url=b.getAttribute("data-url"),str=b.getAttribute("data-share");
    track("share",b.getAttribute("data-name"));
    function byHand(){prompt(url?"Copy this link:":"Copy this:",url||str);}
    if(navigator.share)navigator.share(url?{text:str,url:url}:{text:str}).catch(function(){});
    else if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(url||str).then(function(){b.textContent=url?"Link copied!":"Copied!";setTimeout(function(){b.textContent="Share";},1500);},byHand);
    else byHand();
  }
  document.addEventListener("click",function(ev){
    var b=ev.target.closest("[data-copy]"),a=ev.target.closest("[data-open]");
    var s=ev.target.closest("[data-share]");
    if(a)track("open",a.getAttribute("data-open"));
    if(s)share(s);
    if(!b)return;
    var str=b.getAttribute("data-copy");
    track("copy",b.getAttribute("data-name"));
    function done(){b.textContent="Copied!";setTimeout(function(){b.textContent="Copy";},1200);}
    function byHand(){prompt("Copy this:",str);}
    if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(str).then(done,byHand);
    else byHand();
  });
})();
