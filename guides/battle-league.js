// The Battle League page: a search for every league and cup that's on now.
// Reads data/pvp.json, which .github/workflows/pvp-data.yml refreshes every few hours from
// LeekDuck's league calendar (via ScrapedDuck) and PvPoke's rankings.
(function(){
  if(!document.getElementById("pvp-list"))return;
  // Small helpers, the same as the ones in index.html
  function track(path,title,tries){
    tries=tries||0;
    try{
      if(window.goatcounter&&window.goatcounter.count){window.goatcounter.count({path:path,title:title,event:true});return;}
    }catch(e){return;}
    if(tries<20)setTimeout(function(){track(path,title,tries+1);},500);
  }
  function flash(b,msg){var o=b.getAttribute("data-label")||b.textContent;b.setAttribute("data-label",o);b.textContent=msg;setTimeout(function(){b.textContent=o;},1200);}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  // Is there a search on the main page to add to?
  function hasSearch(){try{return !!JSON.parse(localStorage.getItem("pgs-last")||'""');}catch(e){return false;}}
  var STALE_MS=2*864e5,RELOAD_MS=10*6e4;
  var statusEl=document.getElementById("pvp-status"),listEl=document.getElementById("pvp-list"),nextEl=document.getElementById("pvp-next");
  var data=null,loadedAt=0,loading=false,shown=[],sent={};
  // The rank range typed for each league, e.g. {"Master League":{from:"1",to:"50"}}. Starts blank (= all) each visit.
  var ranges={};
  // Each league's switch: "all" = everything that can enter (the default), "ranked" = PvPoke's rankings
  var modes={};
  try{localStorage.removeItem("pgs-pvp-top");}catch(e){} // tidy away the old Top 15/50/100 setting
  var LEAGUE={500:"Little Cup",1500:"Great League",2500:"Ultra League",10000:"Master League"};

  // What to search for each Pokédex number: the name, unless it would also find a Pokémon from another
  // evolution family (the game matches the start of a name, e.g. "mew" finds Mewtwo) or has spaces or
  // punctuation; then the number. Names keep the game's "Show Evolutionary Line" option working.
  var DEXL=(Array.isArray(window.PGS_DEX)?window.PGS_DEX:[]).map(function(d){return {key:String(d[0]).toLowerCase().replace(/\s+/g," ").trim(),chain:d[2]};});
  var TERM={};
  function term(n){
    if(TERM[n])return TERM[n];
    var e=DEXL[n-1],t=String(n);
    if(e&&/^[a-z0-9-]+$/.test(e.key)&&!DEXL.some(function(o){return o!==e&&o.chain!==e.chain&&o.key.indexOf(e.key)===0;}))t=e.key;
    return TERM[n]=t;
  }

  function once(path,title){if(sent[path])return;sent[path]=1;track(path,title);}
  function slug(s){return String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60);}
  function when(ms){
    try{return new Date(ms).toLocaleString(undefined,{weekday:"short",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});}
    catch(e){return new Date(ms).toString();}
  }
  function day(ms){
    try{return new Date(ms).toLocaleDateString(undefined,{day:"numeric",month:"short"});}catch(e){return new Date(ms).toDateString();}
  }
  function ago(ms){
    var h=Math.floor((Date.now()-ms)/36e5);
    if(h<1)return "less than an hour ago";
    if(h<48)return h+(h===1?" hour ago":" hours ago");
    return Math.floor(h/24)+" days ago";
  }
  function setStatus(html,warn){statusEl.innerHTML=html||"";statusEl.classList.toggle("warn",!!warn);}

  // Catch cups count Pokémon caught since the season started: "age0-81" means caught in the last 81 days.
  function catchStart(lg){var t=lg.catchFrom?new Date(lg.catchFrom).getTime():NaN;return isFinite(t)?t:null;}
  function catchDays(lg){var t=catchStart(lg);if(t===null)return null;var d=Math.floor((Date.now()-t)/864e5);return d<0?null:d;}

  function ranking(lg){var r=lg.rank&&data.rankings&&data.rankings[lg.rank];return r&&Array.isArray(r.dex)&&r.dex.length?r:null;}
  // The cup's entry rules as search clauses (made by the data job from PvPoke's cup rules)
  function entry(lg){var e=lg.rules&&data.rules&&data.rules[lg.rules];return e&&Array.isArray(e.clauses)?e:null;}
  // Default: everything that can enter, unless the cup's rules aren't known yet (then PvPoke's list is the better guide)
  function mode(lg){return modes[lg.name]||(entry(lg)||lg.kind!=="cup"?"all":"ranked");}
  function ranked(lg){return mode(lg)==="ranked"&&!!ranking(lg);}
  // The ranks to use for a league: blank "from" = 1, blank "to" = the last ranked Pokémon.
  // Typed the wrong way round? Use them the right way round. Past the end of the list? Stop at the end.
  function span(lg){
    var r=ranking(lg);if(!r)return null;
    var n=r.dex.length,st=ranges[lg.name]||{},a=parseInt(st.from,10),b=parseInt(st.to,10);
    var lo=a>0?a:1,hi=b>0?b:n,capped=false;
    if(lo>hi){var t=lo;lo=hi;hi=t;}
    if(hi>n){hi=n;capped=true;}
    if(lo>n){lo=n;capped=true;}
    return {lo:lo,hi:hi,n:n,all:lo===1&&hi===n,capped:capped};
  }
  function capNote(s){return s&&s.capped?"Only "+s.n+" are ranked for this one, so the range stops at "+s.n+".":"";}
  function build(lg){
    var r=ranking(lg),s=span(lg),parts=[],e=entry(lg);
    if(ranked(lg))parts.push(r.dex.slice(s.lo-1,s.hi).map(term).join(","));
    else if(e&&lg.kind!=="catch")e.clauses.forEach(function(c){
      parts.push(c.map(function(t){return t.replace(/#(\d+)/,function(m,n){return term(Number(n));});}).join(","));
    });
    if(lg.cp&&lg.cp<10000)parts.push("cp-"+lg.cp);
    if(lg.kind==="catch"){var a=catchDays(lg);if(a!==null)parts.push("age0-"+a);parts.push("!mythical");}
    return parts.join("&");
  }
  function rules(lg){
    var bits=[lg.cp>=10000?"No CP limit":"Up to "+Number(lg.cp).toLocaleString("en")+" CP"+(lg.cpGuess?" (usual limit, check in game)":"")];
    if(lg.megas)bits.push("Megas allowed");
    var e=entry(lg);if(e&&e.text)bits.push(e.text);
    if(lg.kind==="catch"){var t=catchStart(lg);bits.push(t!==null?"Caught since "+day(t):"Caught this season");bits.push("No Mythical Pokémon");}
    return bits.join(" · ");
  }
  function meta(lg){
    var r=ranking(lg),out=[],e=entry(lg);
    if(!ranked(lg)){
      if(lg.kind==="catch")out.push("Every Pokémon that can enter, whether or not PvPoke ranks it.");
      else if(e||lg.kind==="league")out.push("Every Pokémon that can enter, whether or not PvPoke ranks it."+(e&&e.notes&&e.notes.length?" Check in the game: "+e.notes.join(" "):""));
      else out.push("This search only checks the CP limit. Check the other rules in the game.");
      if(r&&r.top&&r.top.length)out.push("PvPoke's top picks: "+r.top.join(", ")+".");
      return out.join(" ");
    }
    var s=span(lg),n=s.n;
    var which=s.all?"All "+n+" ranked Pokémon":(s.lo===s.hi?"Rank "+s.lo:"Ranks "+s.lo+"–"+s.hi)+" of "+n+" ranked Pokémon";
    out.push(which+(r.top&&r.top.length?". PvPoke's top picks: "+r.top.join(", "):"")+".");
    if(lg.kind==="catch"){var t=catchStart(lg);out.push("Ranked with PvPoke's "+(LEAGUE[lg.cp]||"league")+" list"+(lg.megas?" (Megas allowed)":"")+", then limited to Pokémon caught "+(t!==null?"since "+day(t):"this season")+".");}
    return out.join(" ");
  }

  function liveLeagues(now){
    var seen={},out=[];
    (data.weeks||[]).forEach(function(w){
      var s=Date.parse(w.start),e=Date.parse(w.end);
      if(!(s<=now&&now<e))return;
      (w.leagues||[]).forEach(function(lg){if(seen[lg.name])return;seen[lg.name]=1;out.push({lg:lg,end:e});});
    });
    return out;
  }
  function nextWeek(now){
    var n=null;
    (data.weeks||[]).forEach(function(w){var s=Date.parse(w.start);if(s>now&&(!n||s<Date.parse(n.start)))n=w;});
    return n;
  }

  // Refresh one card's text and search after its range changes (without redrawing the boxes being typed in)
  function updateCard(card,x){
    var lg=x.lg,str=build(lg),note=card.querySelector(".pvp-note");
    card.querySelector(".pvp-meta").textContent=meta(lg);
    if(note)note.textContent=capNote(span(lg));
    card.querySelector(".pvp-out").textContent=str||"(nothing to filter: every Pokémon can enter)";
  }
  function modeSwitch(lg){
    if(!ranking(lg))return "";
    var on=ranked(lg);
    function btn(m,label,pressed){return '<button type="button" class="fchip'+(pressed?' on':'')+'" data-mode="'+m+'" aria-pressed="'+(pressed?'true':'false')+'">'+label+'</button>';}
    return '<div class="pvp-mode" role="group" aria-label="What to include">'+btn("all","Everything that can enter",!on)+btn("ranked","PvPoke ranked",on)+'</div>';
  }
  function rangeBoxes(lg,i){
    var r=ranking(lg);if(!r||!ranked(lg))return "";
    var st=ranges[lg.name]||{from:"",to:""},n=r.dex.length;
    function box(which,hint,label){
      return '<input id="pvp-'+which+'-'+i+'" data-r="'+which+'" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="'+hint+'" value="'+esc(st[which]||"")+'" aria-label="'+label+'">';
    }
    return '<div class="pvp-range"><label for="pvp-from-'+i+'">Ranks</label>'+box("from","1","From rank")+'<span>to</span>'+box("to",n,"To rank (up to "+n+")")+'</div>'+
      '<div class="pvp-note">'+esc(capNote(span(lg)))+'</div>';
  }
  function render(){
    if(!data)return;
    var now=Date.now(),live=liveLeagues(now);
    shown=live;
    // How fresh the information is
    var c=data.checked||{},times=[Date.parse(c.leagues),Date.parse(c.rankings)].filter(function(x){return isFinite(x);});
    var oldest=times.length===2?Math.min(times[0],times[1]):0;
    if(!oldest||now-oldest>STALE_MS){
      setStatus("Heads up: this was last refreshed "+(oldest?ago(oldest):"a while ago")+", so it may be out of date. Check the leagues in the game.",true);
      once("pvp-stale","Saw out-of-date Battle League data");
    }else if(!live.length){
      setStatus('This week’s leagues aren’t confirmed yet. Check the game, or <a href="https://leekduck.com/events/" target="_blank" rel="noopener">LeekDuck’s event list</a>.',true);
      once("pvp-none-live","No live Battle League found");
    }else setStatus("Checked "+ago(oldest)+".");
    // One card per league that's on now
    listEl.innerHTML=live.map(function(x,i){
      var lg=x.lg,str=build(lg);
      return '<div class="pvp-card" data-i="'+i+'">'+
        '<div class="pvp-head"><h2>'+esc(lg.name)+'</h2><small>Until '+esc(when(x.end))+'</small></div>'+
        '<div class="pvp-rules">'+esc(rules(lg))+'</div>'+
        modeSwitch(lg)+
        rangeBoxes(lg,i)+
        '<div class="pvp-meta">'+esc(meta(lg))+'</div>'+
        '<div class="pvp-out">'+(str?esc(str):"(nothing to filter: every Pokémon can enter)")+'</div>'+
        (str?'<div class="pvp-btns"><button type="button" data-act="copy">Copy</button><button type="button" class="second" data-act="open">Open in builder</button><button type="button" class="second" data-act="add"'+(hasSearch()?'':' hidden')+'>Add to my search</button></div>':'')+
        '</div>';
    }).join("");
    // What's next
    var nw=nextWeek(now);
    nextEl.textContent=nw?"Next, from "+when(Date.parse(nw.start))+": "+(nw.leagues||[]).map(function(l){return l.name;}).join(", ")+".":"";
  }

  function load(){
    if(loading)return;loading=true;
    if(!data)setStatus("Loading this week’s leagues…");
    fetch("../data/pvp.json",{cache:"no-cache"})
      .then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.json();})
      .then(function(d){
        if(!d||!Array.isArray(d.weeks))throw new Error("bad data");
        data=d;loadedAt=Date.now();loading=false;render();
      })
      .catch(function(){
        loading=false;
        if(data){render();return;} // keep showing what we had
        setStatus('Couldn’t load the Battle League leagues. Check your connection, then <button type="button" data-act="retry">Try again</button>',true);
        once("pvp-load-failed","Couldn't load Battle League data");
      });
  }

  function cardOf(el){var card=el&&el.closest(".pvp-card"),x=card&&shown[Number(card.getAttribute("data-i"))];return x?{card:card,x:x}:null;}
  // Typing in a rank box: numbers only, and the card updates as you type
  listEl.addEventListener("input",function(e){
    var inp=e.target.closest("input[data-r]"),c=cardOf(inp);if(!c)return;
    var clean=inp.value.replace(/\D/g,"").slice(0,4);if(clean!==inp.value)inp.value=clean;
    var st=ranges[c.x.lg.name]||(ranges[c.x.lg.name]={from:"",to:""});
    st[inp.getAttribute("data-r")]=clean;
    updateCard(c.card,c.x);
  });
  // Leaving a rank box: tidy it (0 means blank; past the end of the list becomes the last rank)
  listEl.addEventListener("change",function(e){
    var inp=e.target.closest("input[data-r]"),c=cardOf(inp),r=c&&ranking(c.x.lg);if(!r)return;
    var v=parseInt(inp.value,10),fixed=v>0?String(Math.min(v,r.dex.length)):"";
    if(fixed===inp.value)return;
    inp.value=fixed;
    (ranges[c.x.lg.name]||(ranges[c.x.lg.name]={from:"",to:""}))[inp.getAttribute("data-r")]=fixed;
    updateCard(c.card,c.x);
  });
  statusEl.addEventListener("click",function(e){if(e.target.closest('[data-act="retry"]'))load();});
  listEl.addEventListener("click",function(e){
    // The switch: redraw the cards, then put focus back on the switch
    var m=e.target.closest("button[data-mode]"),mc=cardOf(m);
    if(mc){
      var want=m.getAttribute("data-mode");if(mode(mc.x.lg)===want)return;
      modes[mc.x.lg.name]=want;render();
      var again=listEl.querySelector('.pvp-card[data-i="'+mc.card.getAttribute("data-i")+'"] button[data-mode="'+want+'"]');if(again)again.focus();
      return;
    }
    var b=e.target.closest("button[data-act]"),card=b&&b.closest(".pvp-card");if(!card)return;
    var x=shown[Number(card.getAttribute("data-i"))];if(!x)return;
    var lg=x.lg,str=build(lg);if(!str)return;
    if(b.getAttribute("data-act")==="copy"){
      track("pvp-copy-"+slug(lg.name),"Copied Battle League search: "+lg.name);
      track(ranked(lg)?"pvp-copy-ranked":"pvp-copy-eligible",ranked(lg)?"Copied a PvPoke ranked search":"Copied an everything-that-can-enter search");
      // Range used, in broad groups rather than exact numbers (like the CP and HP ranges)
      var s=ranked(lg)&&span(lg);
      if(s){
        var size=s.hi-s.lo+1,g=s.all?["all","all ranked"]:size<=15?["1-15","1–15"]:size<=50?["16-50","16–50"]:size<=100?["51-100","51–100"]:size<=250?["101-250","101–250"]:["251-plus","251+"];
        track("pvp-range-size-"+g[0],"Battle League range size: "+g[1]);
        if(s.lo>1)track("pvp-range-skips-top","Battle League range skips the top ranks");
      }
      if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(str).then(function(){flash(b,"Copied!");},function(){prompt("Copy this:",str);});
      else prompt("Copy this:",str);
    }else if(b.getAttribute("data-act")==="add")location.href="../#add="+encodeURIComponent(str); // joins the search on the main page
    else{
      track("pvp-open-builder","Opened a Battle League search in the builder");
      location.href="../#s="+encodeURIComponent(str);
    }
  });
  // Load straight away. Coming back to the page later refreshes the times, and the data if it's been a while.
  load();
  function comeBack(){
    if(document.hidden||!data||listEl.contains(document.activeElement)&&document.activeElement.tagName==="INPUT")return;
    if(Date.now()-loadedAt>RELOAD_MS)load();else render();
  }
  document.addEventListener("visibilitychange",comeBack);
  window.addEventListener("pageshow",function(e){if(e.persisted)comeBack();});
})();
