// The type picker on the raid counters page. Pick the boss's one or two types and the search fills in.
// This week's bosses come from data/events.json, which updates by itself.
(function(){
  var T=window.PGS_TYPES,box=document.getElementById("picker");if(!T||!box)return;
  function $(id){return document.getElementById(id);}
  function cap(s){return s.charAt(0).toUpperCase()+s.slice(1);}
  function list(a){a=a.map(cap);return a.length<2?a.join(""):a.slice(0,-1).join(", ")+" and "+a[a.length-1];}
  var picked=[],bossName="";

  T.TYPES.forEach(function(t){
    var b=document.createElement("button");
    b.type="button";b.className="type";b.setAttribute("data-type",t);b.textContent=cap(t);
    b.addEventListener("click",function(){
      var i=picked.indexOf(t);
      // A boss has two types at most, so a third pick replaces the first
      if(i>-1)picked.splice(i,1);else{picked.push(t);if(picked.length>2)picked.shift();}
      bossName="";show();
    });
    $("types").appendChild(b);
  });

  function show(){
    document.querySelectorAll("[data-type]").forEach(function(b){b.setAttribute("aria-pressed",picked.indexOf(b.getAttribute("data-type"))>-1);});
    document.querySelectorAll("[data-boss]").forEach(function(b){b.setAttribute("aria-pressed",b.getAttribute("data-boss")===bossName);});
    var none=!picked.length;
    $("pick-empty").hidden=!none;$("result").hidden=none;
    try{history.replaceState(null,"",none?location.pathname:"#"+picked.join(","));}catch(e){}
    if(none)return;
    var w=T.weaknesses(picked),rest=w.all.filter(function(t){return w.double.indexOf(t)<0;});
    var canBest=w.double.length>0&&rest.length>0;
    $("best-row").hidden=!canBest;
    $("best-types").textContent=list(w.double);
    var use=canBest&&$("best").checked?w.double:w.all;
    var str=T.moveSearch(use);
    if($("sturdy").checked)str+="&"+picked.map(function(t){return "!<"+t;}).join("&");
    $("result-title").textContent=(bossName?bossName+": ":"")+picked.map(cap).join(" and ");
    $("result-text").textContent=w.double.length?"Doubly weak to "+list(w.double)+"."+(rest.length?" Also weak to "+list(rest)+".":""):"Weak to "+list(w.all)+".";
    $("result-str").textContent=str;
    var c=$("result-copy"),o=$("result-open"),name=picked.slice().sort().join("-");
    c.setAttribute("data-copy",str);c.setAttribute("data-name",name);c.textContent="Copy";
    o.href="../#s="+encodeURIComponent(str);o.setAttribute("data-open",name);
  }
  $("best").addEventListener("change",show);
  $("sturdy").addEventListener("change",show);
  $("pick-clear").addEventListener("click",function(){picked=[];bossName="";show();});

  // Links like raid-counters.html#fire,flying (also used by the list of types further down)
  function fromLink(){
    var t=decodeURIComponent(location.hash.slice(1)).split(",").filter(function(x,i,a){return T.TYPES.indexOf(x)>-1&&a.indexOf(x)===i;}).slice(0,2);
    if(!t.length)return false;
    picked=t;bossName="";show();return true;
  }
  document.querySelectorAll("#type-list a").forEach(function(a){
    a.addEventListener("click",function(ev){
      ev.preventDefault();picked=[a.getAttribute("href").slice(1)];bossName="";show();
      $("result").scrollIntoView({block:"center"});
    });
  });
  window.addEventListener("hashchange",fromLink);

  function bosses(events){
    var now=Date.now(),seen={};
    [["On now",function(s,e){return s<=now&&now<e;}],["Next up",function(s){return s>now&&s-now<7*864e5;}]].forEach(function(row){
      var made=[];
      events.forEach(function(e){
        if(e.kind!=="raid"||!row[1](new Date(e.start).getTime(),new Date(e.end).getTime()))return;
        e.pokemon.forEach(function(p){
          if(seen[p.name]||!Array.isArray(p.types)||!p.types.every(function(t){return T.TYPES.indexOf(t)>-1;}))return;
          seen[p.name]=1;
          var b=document.createElement("button");
          b.type="button";b.className="boss";b.textContent=p.name;b.setAttribute("data-boss",p.name);b.setAttribute("aria-pressed","false");
          b.addEventListener("click",function(){picked=p.types.slice();bossName=p.name;show();$("result").scrollIntoView({block:"center",behavior:"smooth"});});
          made.push(b);
        });
      });
      if(!made.length)return;
      var d=document.createElement("div"),l=document.createElement("span");
      d.className="bosses";l.textContent=row[0]+":";d.appendChild(l);made.forEach(function(b){d.appendChild(b);});
      $("boss-rows").appendChild(d);$("boss-box").hidden=false;
    });
  }

  box.hidden=false;
  if(!fromLink())show();
  // No bosses to show (or no signal) just means that part stays hidden
  fetch("../data/events.json").then(function(r){return r.json();}).then(function(d){bosses(d.events||[]);}).catch(function(){});
})();
