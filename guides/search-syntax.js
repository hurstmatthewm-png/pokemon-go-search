// The glossary on the search guide: tap a term to copy it, and a box to find terms.
(function(){
  function track(what,name){
    try{window.goatcounter.count({path:"guide-"+what+"-search-syntax-"+name,title:"Guide "+what+": search-syntax / "+name,event:true});}catch(e){}
  }
  document.addEventListener("click",function(ev){
    var b=ev.target.closest("[data-term]");if(!b)return;
    var t=b.getAttribute("data-term");
    track("copy-term",t);
    function done(){b.textContent="Copied!";setTimeout(function(){b.textContent=t;},1200);}
    function byHand(){prompt("Copy this:",t);}
    if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(t).then(done,byHand);
    else byHand();
  });
  var box=document.getElementById("find"),note=document.getElementById("find-note"),used=false;
  var groups=Array.prototype.map.call(document.querySelectorAll("#terms .terms"),function(s){
    return {el:s,title:s.querySelector("h3").textContent.toLowerCase(),rows:Array.prototype.map.call(s.querySelectorAll("li"),function(li){
      return {el:li,text:li.textContent.toLowerCase()};
    })};
  });
  function find(){
    var q=box.value.trim().toLowerCase(),n=0;
    groups.forEach(function(g){
      var all=!q||g.title.indexOf(q)>-1,any=false;
      g.rows.forEach(function(r){var on=all||r.text.indexOf(q)>-1;r.el.hidden=!on;if(on){any=true;n++;}});
      g.el.hidden=!any;
    });
    note.textContent=!q?"":n?n+(n===1?" match":" matches"):"Nothing found. Try a shorter word.";
    if(q&&!used){used=true;track("find","glossary");}
  }
  box.addEventListener("input",find);
  document.getElementById("finder").hidden=false;
  find(); // a refresh can keep what was typed
})();
