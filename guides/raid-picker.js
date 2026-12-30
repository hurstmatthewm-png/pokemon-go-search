// The type picker on the raid counters page. Pick the boss's one or two types and the search fills in.
// This week's bosses come from data/events.json, which updates by itself. Which ones are on now is worked out by
// guides/raid-lineups.js, using the visitor's own clock. Max Battles use their own kind of search.
(function(){
  var T=window.PGS_TYPES,R=window.PGS_RAIDS,box=document.getElementById("picker");if(!T||!box)return;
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
    if(none){try{history.replaceState(null,"",location.pathname);}catch(e){}return;}
    var w=T.weaknesses(picked),rest=w.all.filter(function(t){return w.double.indexOf(t)<0;});
    var canBest=w.double.length>0&&rest.length>0;
    $("best-row").hidden=!canBest;
    $("best-types").textContent=list(w.double);
    var use=canBest&&$("best").checked?w.double:w.all;
    var max=$("max").checked,str=max?T.maxSearch(use):T.moveSearch(use);
    if($("sturdy").checked)str+="&"+picked.map(function(t){return "!<"+t;}).join("&");
    // The page's address always matches what's picked, so it can be shared
    var hash="#"+picked.concat(max?"max":[],canBest&&$("best").checked?"best":[],$("sturdy").checked?"sturdy":[]).join(",");
    try{history.replaceState(null,"",hash);}catch(e){}
    $("result-title").textContent=(bossName?bossName+": ":"")+picked.map(cap).join(" and ");
    $("result-text").textContent=w.double.length?"Doubly weak to "+list(w.double)+"."+(rest.length?" Also weak to "+list(rest)+".":""):"Weak to "+list(w.all)+".";
    $("result-str").textContent=str;
    var c=$("result-copy"),o=$("result-open"),name=picked.slice().sort().join("-")+(max?"-max":"");
    c.setAttribute("data-copy",str);c.setAttribute("data-name",name);c.textContent="Copy";
    var h=$("result-share");
    h.setAttribute("data-share",str);h.setAttribute("data-url",location.origin+location.pathname+hash);h.setAttribute("data-name",name);
    o.href="../#s="+encodeURIComponent(str);o.setAttribute("data-open",name);
  }
  $("max").addEventListener("change",show);
  $("best").addEventListener("change",show);
  $("sturdy").addEventListener("change",show);
  $("pick-clear").addEventListener("click",function(){picked=[];bossName="";show();});

  // Links like raid-counters.html#fire,flying or #ice,steel,max,best,sturdy (also used by the list of types further down)
  function fromLink(){
    var all=[];try{all=decodeURIComponent(location.hash.slice(1)).split(",");}catch(e){}
    var t=all.filter(function(x,i,a){return T.TYPES.indexOf(x)>-1&&a.indexOf(x)===i;}).slice(0,2);
    if(!t.length)return false;
    picked=t;bossName="";
    ["max","best","sturdy"].forEach(function(k){$(k).checked=all.indexOf(k)>-1;});
    show();return true;
  }
  document.querySelectorAll("#type-list a").forEach(function(a){
    a.addEventListener("click",function(ev){
      ev.preventDefault();picked=[a.getAttribute("href").slice(1)];bossName="";show();
      $("result").scrollIntoView({block:"center"});
    });
  });
  window.addEventListener("hashchange",fromLink);

  // The boss buttons, in tabs. LeekDuck's line-ups say what's on now. The calendar ("events") adds Max Battles and what's next.
  function bosses(data){
    if(!R)return;
    var events=data.events||[],now=Date.now(),tabs=[
      {name:"5-star and Mega",rows:{},gaps:[]},{name:"1 and 3-star",rows:{},gaps:[]},{name:"Shadow",rows:{},gaps:[]},{name:"Max Battles",rows:{},gaps:[]}
    ],seen={};
    function time(s){return new Date(s).getTime();} // no time zone in the date means the visitor's own time
    function add(tab,row,p,max){
      if(!Array.isArray(p.types)||!p.types.length||!p.types.every(function(t){return T.TYPES.indexOf(t)>-1;}))return;
      var id=tab+R.same(p.name);if(seen[id])return;seen[id]=1;
      (tabs[tab].rows[row]=tabs[tab].rows[row]||[]).push({name:p.name,types:p.types,max:max});
    }
    function calendar(row,fits){
      events.forEach(function(e){
        if((e.kind!=="raid"&&e.kind!=="max")||!fits(time(e.start),time(e.end)))return;
        e.pokemon.forEach(function(p){add(e.kind==="max"?3:R.isShadow(p.name)?2:0,row,p,e.kind==="max");});
      });
    }
    calendar("On now",function(s,e){return s<=now&&now<e;});
    // The calendar has exact times for 5-star and Mega bosses, so near those dates, trust it over the line-ups
    var dated={};events.forEach(function(e){
      if(e.kind==="raid"&&time(e.start)-864e5<=now&&now<time(e.end)+864e5)e.pokemon.forEach(function(p){dated[R.same(p.name)]=1;});
    });
    R.onNow(data,now,time).forEach(function(p){
      var low=p.star>0&&p.star<5;
      if(!low&&dated[R.same(p.name)])return;
      add(R.isShadow(p.name)?2:low?1:0,low?p.star+"-star":"On now",p);
    });
    calendar("Next up",function(s){return s>now&&s-now<7*864e5;});
    R.gaps(data,now,time).forEach(function(size){tabs[size==="5-star"||size==="Mega"?0:1].gaps.push(size);});
    tabs=tabs.filter(function(t){return Object.keys(t.rows).length||t.gaps.length;});
    if(!tabs.length)return;
    function open(tab){
      Array.prototype.forEach.call($("boss-tabs").children,function(b,i){b.setAttribute("aria-pressed",tabs[i]===tab);});
      var box=$("boss-rows");box.textContent="";
      ["On now","5-star","Mega","4-star","3-star","2-star","1-star","Next up"].forEach(function(row){
        var gap=tab.gaps.indexOf(row)>-1;
        if(!tab.rows[row]&&!gap)return;
        var d=document.createElement("div"),l=document.createElement("span");
        d.className="bosses";l.textContent=row+(gap?": not listed yet. If you know the boss, pick its types below.":":");d.appendChild(l);
        (tab.rows[row]||[]).forEach(function(p){
          var b=document.createElement("button");
          b.type="button";b.className="boss";b.textContent=p.name;b.setAttribute("data-boss",p.name);b.setAttribute("aria-pressed",p.name===bossName);
          b.addEventListener("click",function(){
            picked=p.types.slice();bossName=p.name;$("max").checked=!!p.max;show();
            $("result").scrollIntoView({block:"center",behavior:"smooth"});
          });
          d.appendChild(b);
        });
        box.appendChild(d);
      });
    }
    tabs.forEach(function(t){
      var b=document.createElement("button");
      b.type="button";b.className="tab";b.textContent=t.name;b.addEventListener("click",function(){open(t);});
      $("boss-tabs").appendChild(b);
    });
    open(tabs[0]);$("boss-box").hidden=false;
  }

  box.hidden=false;
  if(!fromLink())show();
  // No bosses to show (or no signal) just means that part stays hidden
  fetch("../data/events.json").then(function(r){return r.json();}).then(bosses).catch(function(){});
})();
