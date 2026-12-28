// The page that a shared QR code or AirDrop link opens: shows the search from the web address (#s=...) with one big Copy button.
// It never reads or changes anything saved on the phone, so a friend's own searches are safe.
// Phones only allow copying after a tap, so it can't copy by itself when the page opens.
(function(){
  function el(id){return document.getElementById(id);}
  function track(path,title){try{window.goatcounter.count({path:path,title:title,event:true});}catch(e){}}
  var str="";
  function show(){
    var m=location.hash.match(/^#s=(.*)$/);str="";
    if(m){try{str=decodeURIComponent(m[1]).trim();}catch(e){}}
    el("ready").hidden=!str;el("none").hidden=!!str;
    el("title").textContent=str?"A search for you":"No search here";
    el("done").textContent="";el("copy").textContent="Copy";
    if(!str)return;
    el("str").textContent=str;
    el("open").href="../#s="+encodeURIComponent(str);
    // If search-words.js didn't load, the page still works without this line
    var finds="";try{finds=explain(str);}catch(e){}
    el("finds").textContent=finds?"Finds: "+finds:"";
  }
  function done(){el("copy").textContent="Copied!";el("done").textContent="Now paste it into Pokémon GO.";}
  function byHand(){
    var ok=false,sel=window.getSelection(),range=document.createRange();
    range.selectNodeContents(el("str"));sel.removeAllRanges();sel.addRange(range);
    try{ok=document.execCommand("copy");}catch(e){}
    if(ok)done();else el("done").textContent="Press and hold the search below, then tap Copy.";
  }
  el("copy").addEventListener("click",function(){
    track("nearby-copy","Copied a search sent nearby");
    if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(str).then(done,byHand);
    else byHand();
  });
  el("open").addEventListener("click",function(){track("nearby-open-builder","Opened a search sent nearby in the builder");});
  window.addEventListener("hashchange",show);
  show();
})();
