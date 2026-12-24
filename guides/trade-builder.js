// The trade list builder on the trading page. Pick Pokémon, their regional forms and shiny, and get one search.
(function(){
  if(!document.getElementById("trade"))return;
  // Small helpers, the same as the ones in index.html
  function track(path,title,tries){
    tries=tries||0;
    try{
      if(window.goatcounter&&window.goatcounter.count){window.goatcounter.count({path:path,title:title,event:true});return;}
    }catch(e){return;}
    if(tries<20)setTimeout(function(){track(path,title,tries+1);},500);
  }
  function store(k,v){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
  function recall(k,def){try{var v=localStorage.getItem(k);return v===null?def:JSON.parse(v);}catch(e){return def;}}
  function flash(b,msg){var o=b.getAttribute("data-label")||b.textContent;b.setAttribute("data-label",o);b.textContent=msg;setTimeout(function(){b.textContent=o;},1200);}
  // Search words that aren't Pokémon names, so they're reported as left out instead of misspelt.
  // Copied from GROUPS in index.html: add new search words here too.
  var KNOWN="normal,fire,water,grass,electric,ice,fighting,poison,ground,flying,psychic,bug,rock,ghost,dragon,dark,steel,fairy,kanto,johto,hoenn,sinnoh,unova,kalos,alola,galar,hisui,paldea,shiny,lucky,shadow,purified,costume,dynamax,gigantamax,fusion,background,locationbackground,specialbackground,legendary,mythical,ultra beasts,evolve,evolvenew,evolvequest,item,tradeevolve,megaevolve,favorite,defender,traded,hatched,eggsonly,hypertraining,candyxl,buddy,raid,megaraid,remoteraid,exraid,research,gbl,rocket,snapshot,party,male,female,genderunknown,xxs,xs,xl,xxl,adventureeffect".split(",");

  var KEY="pgs-tradelist",ALLKEY="pgs-trade-allshiny",ORDER=["alola","galar","hisui","paldea"];
  var LABEL={alola:"Alolan",galar:"Galarian",hisui:"Hisuian",paldea:"Paldean"};
  var CODE={a:"alola",g:"galar",h:"hisui",p:"paldea"};
  var WORDS={alolan:"alola",alola:"alola",galarian:"galar",galar:"galar",hisuian:"hisui",hisui:"hisui",paldean:"paldea",paldea:"paldea"};
  // dex lookup: lowercase name -> {num, name, forms[]}
  var DEX=Array.isArray(window.PGS_DEX)?window.PGS_DEX:[],BY={},ALL=[];
  function norm(n){return String(n||"").toLowerCase().replace(/[’‘`]/g,"'").replace(/\s+/g," ").trim();}
  var FAM={};
  DEX.forEach(function(d,i){
    var e={num:i+1,name:d[0],key:norm(d[0]),forms:d[1].split("").map(function(c){return CODE[c];}),chain:d[2]};
    BY[e.key]=e;ALL.push(e);(FAM[e.chain]=FAM[e.chain]||[]).push(e);
  });
  // The game matches the start of a name ("mew" also finds Mewtwo). Work out which names are exact.
  ALL.forEach(function(e){
    e.safe=/^[a-z0-9-]+$/.test(e.key);
    e.clashAny=false;e.clashOther=false;
    ALL.forEach(function(o){if(o!==e&&o.key.indexOf(e.key)===0){e.clashAny=true;if(o.chain!==e.chain)e.clashOther=true;}});
  });
  // What to put in the search for one entry: the name, unless it would also match a Pokémon
  // from a different evolution family (e.g. "mew" finds Mewtwo) or has spaces/punctuation;
  // then the Pokédex number. Names keep the game's "Show Evolutionary Line" option working.
  function termsOf(e){
    var d=find(e.name);if(!d)return [e.name];
    return (d.safe&&!d.clashOther)?[d.key]:[String(d.num)];
  }
  function formsAvail(e){var d=find(e.name);return d?d.forms:ORDER;}
  // By name or Pokédex number: "mew", "151" and "#151" are all Mew
  function find(n){
    var k=norm(n).replace(/^#/,"");
    return /^\d+$/.test(k)?ALL[+k-1]||null:BY[k]||null;
  }
  function clean(n){return norm(n).replace(/[&,!;~:|#]/g,"").slice(0,30).trim();}
  ALL.forEach(function(e){BY[clean(e.key)]=e;}); // "Type: Null" loses its colon when tidied

  // One line of the list. shiny is only there when it's true: "shiny only". Without it, shiny or not.
  function entry(name,forms,shiny){var e={name:clean(name),forms:forms};if(shiny)e.shiny=true;return e;}

  var list=recall(KEY,[]);
  if(!Array.isArray(list))list=[];
  // older saved lists used {name, form}
  list=list.map(function(e){
    var f=Array.isArray(e.forms)?e.forms:(e.form?[e.form]:[]);
    return entry(e.name,f.filter(function(x){return ORDER.indexOf(x)>-1;}),e.shiny);
  }).filter(function(e){return e.name;});
  // "All shiny": every Pokémon on the list, and every one added while it's on, is shiny only.
  // It goes off by itself as soon as one Pokémon isn't.
  var allShiny=recall(ALLKEY,false)===true&&list.every(function(e){return e.shiny;});

  var nameIn=document.getElementById("tl-name"),sug=document.getElementById("tl-sug"),msg=document.getElementById("tl-msg");
  var box=document.getElementById("tl-list"),warn=document.getElementById("tl-warn"),out=document.getElementById("tl-out");
  var sec=document.getElementById("trade"),allBtn=document.getElementById("tl-all");

  // "hisuian voltorb" / "voltorb hisui" -> {name:"voltorb", forms:["hisui"]}; "shiny voltorb" adds shiny:true
  function parseOne(txt){
    var t=sparkle(txt).replace(/^\+/,"");
    var words=t.split(" "),forms=[],rest=[],shiny=false;
    words.forEach(function(w){if(w==="shiny")shiny=true;else if(WORDS[w]&&forms.indexOf(WORDS[w])<0)forms.push(WORDS[w]);else if(w)rest.push(w);});
    return entry(rest.join(" "),forms,shiny);
  }
  // People write ✨ for shiny
  function sparkle(txt){return norm(String(txt||"").replace(/✨/g," shiny "));}

  // Reads whatever is pasted: a plain list ("hisuian voltorb, 151, 1-9") or a whole search string
  // ("voltorb,19&hisui,alola"). Gives back:
  //   items: Pokémon to add   unknown: words that might be misspelt names
  //   left:  parts a trade list can't hold (4*, lucky, !25...), so nothing is dropped without saying so
  //   Two styles of search are understood: a rule per Pokémon ("&!voltorb,hisui"), which this builder makes, and
  //   the older "&hisui,flamigo" and "&shiny,flamigo", which it made until Dec 2026.
  //   settle(p): works out the forms for one Pokémon from the string's regions
  //   regions: that part of the string, kept so misspelt names can be fixed and read again
  var MAX_RANGE=200,NATIVE={alola:[722,807],galar:[810,898],hisui:[899,905],paldea:[906,1025]};
  function isTerm(t){
    return KNOWN.indexOf(t)>-1||/^[@#<>]/.test(t)||/^\d(-\d)?\*$/.test(t)||/^[\d-]+(attack|defense|hp)$/.test(t)||
      /^(cp|hp|age|year|distance|count|countcandy|countcandyxl|candykm|buddy|mega|maxmove|dynamax|gigantamax)[\d-]*$/.test(t);
  }
  function readPaste(raw){
    var left=[],groups=String(raw).split("&").map(function(part){
      var g={raw:part.trim(),mons:[],unknown:[],regions:[],shiny:false,other:false};
      var toks=part.split(/[,;\n]+/).map(sparkle).filter(Boolean),nots=toks.filter(function(t){return t.charAt(0)==="!";});
      var conds=toks.filter(function(t){return WORDS[t]||t==="shiny";});
      if(nots.length===1&&conds.length&&conds.length===toks.length-1){
        var regs=conds.filter(function(t){return WORDS[t];}).map(function(t){return WORDS[t];});
        g.rule={name:parseOne(nots[0].slice(1)).name,regions:regs,shiny:regs.length<conds.length};
        return g;
      }
      part.split(/[,;\n]+/).forEach(function(x){
        var t=sparkle(x),m;if(!t)return;
        if(t.charAt(0)==="!"){left.push(t);g.other=true;return;}
        if(t==="shiny"){g.shiny=true;return;}
        var sh=/^shiny /.test(t);
        if((m=t.replace(/^shiny /,"").match(/^#?(\d*)\s*[-–]\s*#?(\d*)$/))&&(m[1]||m[2])){
          var a=m[1]?+m[1]:1,b=m[2]?+m[2]:ALL.length,c;if(a>b){c=a;a=b;b=c;}
          if(a<1||b>ALL.length)left.push(t+" (numbers go from 1 to "+ALL.length+")");
          else if(b-a>=MAX_RANGE)left.push(t+" (too many: try up to "+MAX_RANGE+" at a time)");
          else for(;a<=b;a++)g.mons.push(entry(ALL[a-1].key,[],sh));
          return;
        }
        if(WORDS[t]){g.regions.push(WORDS[t]);return;}
        var p=parseOne(t);if(!p.name){if(p.shiny)left.push(t);return;}
        // "151 mew" or "mew #151", if the two agree
        if(!find(p.name)&&(m=p.name.match(/^(\d+) (.+)$/)||p.name.match(/^(.+) (\d+)$/))&&find(m[1])&&find(m[1])===find(m[2]))p.name=find(m[1]).key;
        if(find(p.name))g.mons.push(p);
        else if(isTerm(t)){left.push(t);g.other=true;}
        else g.unknown.push(p);
      });
      return g;
    });
    // The part with shiny in it, e.g. "&shiny" or "&shiny,flamigo". Pokémon named there are wanted shiny or not.
    function named(g){return g.mons.length||g.unknown.length;}
    var sg=null;
    groups.forEach(function(g){if(!sg&&g.shiny&&!g.other&&!g.regions.length&&groups.some(function(o){return o!==g&&named(o);}))sg=g;});
    groups.forEach(function(g){
      if(g===sg)return;
      if(g.shiny)left.push("shiny");
      if(sg)g.mons.concat(g.unknown).forEach(function(p){
        var d=find(p.name);
        if(sg.mons.concat(sg.unknown).some(function(x){return d?find(x.name)===d:x.name===p.name;}))p.either=true;
        else p.shiny=true;
      });
    });
    // Rules for one Pokémon, e.g. "&!voltorb,hisui" or "&!voltorb,shiny"
    function samePokemon(a,b){var d=find(a);return d?find(b)===d:a===b;}
    var shinyRule=false;
    groups.forEach(function(g){
      var u=g.rule,hit=false;if(!u)return;
      if(!(u.regions.length&&u.shiny))groups.forEach(function(o){ // "Hisuian or shiny" can't be held
        if(o!==sg)o.mons.concat(o.unknown).forEach(function(p){
          if(!samePokemon(p.name,u.name))return;
          hit=true;
          if(u.shiny)p.shiny=shinyRule=true;
          else if(find(p.name))p.regions=u.regions;
          else p.forms=u.regions.slice();
        });
      });
      if(!hit)left.push(g.raw);
    });
    if(shinyRule)groups.forEach(function(g){g.mons.concat(g.unknown).forEach(function(p){if(!p.shiny)p.either=true;});});
    // The part with the regions in it, e.g. "&alola,hisui,flamigo". Pokémon named there are wanted in any form.
    var fg=null;
    groups.forEach(function(g){if(!fg&&g.regions.length&&groups.some(function(o){return o!==g&&o!==sg&&named(o);}))fg=g;});
    var items=[],unknown=[];
    groups.forEach(function(g){
      if(g===fg||g===sg)return;
      items=items.concat(g.mons);unknown=unknown.concat(g.unknown);left=left.concat(g.regions);
    });
    function settle(p){
      var d=find(p.name),regions=p.regions||(fg?fg.regions:null);
      if(!regions||p.forms.length)return p;
      function as(forms){return {name:p.name,forms:forms,shiny:p.shiny,either:p.either};}
      if(!d)return as(regions.slice());
      if(!p.regions&&fg.mons.some(function(x){return find(x.name)===d;}))return p;
      var f=d.forms.filter(function(r){return regions.indexOf(r)>-1;});
      if(f.length)return as(f);
      if(regions.some(function(r){return d.num>=NATIVE[r][0]&&d.num<=NATIVE[r][1];}))return p; // comes from that region
      left.push(d.name+" (no "+regions.map(function(r){return LABEL[r];}).join(" or ")+" form)");
      return null;
    }
    return {items:items,unknown:unknown,left:left,settle:settle,regions:fg?"&"+fg.raw:""};
  }

  function keyOf(e){var d=find(e.name);return d?String(d.num):e.name;}
  function pushAll(arr,items){items.forEach(function(x){if(arr.indexOf(x)<0)arr.push(x);});}
  function displayName(e){var d=find(e.name);return d?d.name:e.name;}

  // Each Pokémon with a condition gets its own rule: "!moltres,galar" = not a Moltres, or Galarian.
  // Never name a Pokémon a second time without the "!" (e.g. "&galar,snorlax,pikachu"): the game then leaves
  // out the evolutions found by "Show Evolutionary Line", such as Pichu. Tested in the game, Dec 2026.
  function tradeString(){
    if(!list.length)return "";
    var g1=[],rules=[];
    list.forEach(function(e){pushAll(g1,termsOf(e));});
    function same(f){return list.every(function(e){return f(e)===f(list[0]);});}
    function formKey(e){return ORDER.filter(function(x){return e.forms.indexOf(x)>-1;}).join(",");}
    // "!porygon" would also cover Porygon2, so use the number if both are listed
    function not(e){
      var d=find(e.name),clash=d&&list.some(function(x){var o=find(x.name);return o&&o!==d&&o.key.indexOf(d.key)===0;});
      return "!"+(clash?d.num:termsOf(e)[0]);
    }
    // One condition for the whole list if everything shares it ("&alola"), otherwise a rule each
    function add(cond){
      if(same(cond)){if(cond(list[0]))rules.push(cond(list[0]));}
      else list.forEach(function(e){if(cond(e))rules.push(not(e)+","+cond(e));});
    }
    add(formKey);
    add(function(e){return e.shiny?"shiny":"";});
    return [g1.join(",")].concat(rules).join("&");
  }

  // spelling help: closest names by edit distance
  function dist(a,b){
    var m=a.length,n=b.length,prev=[],cur=[],i,j;
    for(j=0;j<=n;j++)prev[j]=j;
    for(i=1;i<=m;i++){cur=[i];for(j=1;j<=n;j++)cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=cur;}
    return prev[n];
  }
  function closest(n){
    n=norm(n);
    return ALL.map(function(e){return {e:e,d:dist(n,e.key)};})
      .filter(function(x){return x.d<=Math.max(2,Math.floor(n.length/3));})
      .sort(function(a,b){return a.d-b.d;}).slice(0,3).map(function(x){return x.e;});
  }

  // A Pokémon already on the list is updated rather than added twice. A plain name means "any form",
  // which also covers the regional forms, so mixing the two gives "Any form", with a note to say so.
  // Notes gather here until they're shown.
  var notes=[];
  function addNote(n){if(notes.indexOf(n)<0)notes.push(n);}
  function takeNote(){var n=notes.join(" ");notes=[];return n;}
  // either: a pasted search asked for this one shiny or not, so "All shiny" can't stay on
  function addEntry(e){
    if(!e.name)return;
    var ex=null;list.forEach(function(x){if(keyOf(x)===keyOf(e))ex=x;});
    var d=find(e.name);
    var avail=formsAvail({name:e.name});
    var forms=e.forms.filter(function(f){return avail.indexOf(f)>-1;});
    if(ex&&e.forms.length&&!forms.length)return; // asked for a form this Pokémon doesn't have
    if(e.either)allShiny=false;
    var shiny=allShiny||!!e.shiny;
    if(ex){
      if(!ex.shiny!==!shiny){
        delete ex.shiny;allShiny=false;
        addNote(displayName(ex)+" is now set to shiny or not, which covers everything you asked for. Tap ✨ Shiny below to narrow it down.");
      }
      if(!ex.forms.length!==!forms.length){
        ex.forms=[];
        addNote(displayName(ex)+" is now set to “Any form”, which covers every version you asked for. Tap a form below to narrow it down.");
      }else forms.forEach(function(f){if(ex.forms.indexOf(f)<0)ex.forms.push(f);});
    }
    else list.push(entry(d?d.key:e.name,forms,shiny));
  }
  function setMsg(text,buttons){
    msg.innerHTML="";if(!text)return;
    var t=document.createElement("span");t.textContent=text+" ";msg.appendChild(t);
    (buttons||[]).forEach(function(b){
      var el=document.createElement("button");el.type="button";el.textContent=b.label;
      el.addEventListener("click",b.go);msg.appendChild(el);
    });
  }

  // Add whatever is in the box. Unknown names are held back with spelling suggestions.
  function addFromBox(force){
    var raw=nameIn.value;
    var r=readPaste(raw),unknown=r.unknown;
    if(!r.items.length&&!unknown.length&&!r.left.length){nameIn.focus();flash(document.getElementById("tl-add"),"Enter a name");return;}
    function add(p){p=r.settle(p);if(p)addEntry(p);}
    // If there's a mix-up over a name, the box keeps it, along with any regions, so it can be fixed and read again
    function keep(){nameIn.value=unknown.length?unknown.map(function(p){return (p.shiny?["shiny"]:[]).concat(p.forms.map(function(f){return LABEL[f].toLowerCase();})).concat([p.name]).join(" ");}).join(", ")+r.regions:"";}
    r.items.forEach(add);
    if(force){unknown.forEach(add);unknown=[];}
    if(r.left.length)addNote("Left out: "+r.left.filter(function(x,i,a){return a.indexOf(x)===i;}).join(", ")+"."+(r.items.length||r.unknown.length?"":" A trade list only holds Pokémon, their forms and shiny."));
    hideSug();
    if(unknown.length){
      keep();
      var first=unknown[0],isNum=/^\d+$/.test(first.name),sugg=isNum?[]:closest(first.name);
      var btns=sugg.map(function(s){return {label:s.name,go:function(){
        add({name:s.key,forms:first.forms,shiny:first.shiny,either:first.either});
        unknown.shift();
        keep();
        save();if(unknown.length)addFromBox(false);else setMsg(takeNote());
      }};});
      btns.push({label:"Add anyway",go:function(){addFromBox(true);}});
      var n=takeNote();
      setMsg((n?n+" ":"")+(isNum?"There's no Pokémon number "+first.name+" on this site's list, which goes up to "+ALL.length+".":"“"+first.name+"” isn't a Pokémon name."+(sugg.length?" Did you mean:":"")),btns);
    }else{nameIn.value="";setMsg(takeNote());}
    save();
  }

  // suggestions while typing (works on the last item when pasting a list)
  function hideSug(){sug.classList.remove("show");sug.innerHTML="";}
  function showSug(){
    var seg=nameIn.value.split(/[,;\n&]/).pop(),p=parseOne(seg),q=p.name;
    if(!q||/[&!]/.test(nameIn.value)){hideSug();return;} // a pasted search string is read as a whole
    var starts=[],contains=[],isNum=/^\d+$/.test(q);
    if(isNum&&find(q))starts.push(find(q));
    if(!isNum)ALL.forEach(function(e){var i=e.key.indexOf(q);if(i===0)starts.push(e);else if(i>0&&q.length>=3)contains.push(e);});
    var hits=starts.concat(contains).slice(0,6);
    if(!hits.length||(hits.length===1&&hits[0].key===q)){hideSug();return;}
    sug.innerHTML="";
    hits.forEach(function(e){
      var b=document.createElement("button");b.type="button";b.setAttribute("role","option");
      b.textContent=e.name;
      if(isNum)b.textContent="#"+e.num+" "+e.name;
      if(e.forms.length){var s=document.createElement("small");s.textContent=e.forms.map(function(f){return LABEL[f];}).join(" / ")+" form";b.appendChild(s);}
      b.addEventListener("pointerdown",function(ev){ev.preventDefault();});
      b.addEventListener("click",function(){
        var segs=nameIn.value.split(/([,;\n&])/);segs.pop();
        var before=segs.join("");
        addEntry({name:e.key,forms:p.forms,shiny:p.shiny});
        nameIn.value=before.replace(/[,;\n&\s]+$/,"");
        if(nameIn.value)addFromBox(false);else{save();setMsg(takeNote());}
        hideSug();nameIn.focus();
      });
      sug.appendChild(b);
    });
    sug.classList.add("show");
  }

  function draw(){
    box.innerHTML="";
    list.forEach(function(e,i){
      var d=find(e.name);
      var row=document.createElement("div");row.className="tl-item";
      var nm=document.createElement("span");nm.className="nm";nm.textContent=displayName(e);
      if(d){var n=document.createElement("small");n.textContent="#"+d.num;nm.appendChild(n);}
      else{var bad=document.createElement("span");bad.className="bad";bad.textContent="Not a Pokémon name – check the spelling";nm.appendChild(bad);}
      var top=document.createElement("div");top.className="tl-top";top.appendChild(nm);row.appendChild(top);
      var avail=formsAvail(e);
      var fw=document.createElement("div");fw.className="tl-forms";
      if(avail.length){
        [""].concat(avail).forEach(function(f){
          var c=document.createElement("button");c.type="button";c.className="fchip";
          var on=f?e.forms.indexOf(f)>-1:!e.forms.length;
          if(on)c.classList.add("on");
          c.textContent=f?LABEL[f]:"Any form";
          c.setAttribute("aria-pressed",on?"true":"false");
          c.addEventListener("click",function(){
            if(!f)e.forms=[];
            else if(e.forms.indexOf(f)>-1)e.forms.splice(e.forms.indexOf(f),1);
            else e.forms.push(f);
            save();
          });
          fw.appendChild(c);
        });
      }
      if(fw.children.length)row.appendChild(fw);
      var del=document.createElement("button");del.className="del";del.type="button";del.textContent="✕";
      del.setAttribute("aria-label","Remove "+displayName(e));
      del.addEventListener("click",function(){list.splice(i,1);save();});
      var sh=document.createElement("button");sh.type="button";sh.className="fchip"+(e.shiny?" on":"");sh.textContent="✨ Shiny";
      sh.setAttribute("aria-pressed",e.shiny?"true":"false");sh.setAttribute("aria-label","Shiny "+displayName(e)+" only");
      sh.addEventListener("click",function(){if(e.shiny){delete e.shiny;allShiny=false;}else e.shiny=true;save();});
      top.appendChild(sh);
      top.appendChild(del);
      box.appendChild(row);
    });
    var tauros=list.some(function(e){var d=find(e.name);return d&&d.key==="tauros"&&e.forms.indexOf("paldea")>-1;});
    var taurosNote=tauros?"Note: Paldean Tauros has three breeds (Combat, Blaze and Aqua), and the search can't tell them apart.":"";
    warn.textContent=taurosNote;
    out.textContent=tradeString()||"Add a Pokémon to start.";
    allBtn.classList.toggle("on",allShiny);allBtn.setAttribute("aria-pressed",allShiny?"true":"false");
  }
  function save(){store(KEY,list.length?list:null);store(ALLKEY,allShiny||null);draw();}

  // share links: #t=voltorb~hisui,vulpix~alola+shiny,groudon~shiny,flamigo
  function shareCode(){return list.map(function(e){var x=e.forms.concat(e.shiny?["shiny"]:[]);return e.name+(x.length?"~"+x.join("+"):"");}).join(",");}
  function loadShared(code){
    var items=String(code).split(",").slice(0,200).map(function(x){
      var bits=x.split("~");
      var t=(bits[1]||"").split("+");
      return entry(bits[0],t.filter(function(f){return ORDER.indexOf(f)>-1;}),t.indexOf("shiny")>-1);
    }).filter(function(e){return e.name;});
    if(!items.length)return;
    list=[];allShiny=false;items.forEach(addEntry);allShiny=list.every(function(e){return e.shiny;});takeNote();save();
    setMsg("Loaded a shared trade list with "+list.length+" Pokémon. Tap Copy, then paste it into the game.");
    setTimeout(function(){sec.scrollIntoView({behavior:"smooth",block:"start"});},300);
  }
  function readHash(){
    var m=location.hash.match(/^#t=(.*)$/);if(!m)return;
    try{loadShared(decodeURIComponent(m[1]));}catch(e){}
    // The list is saved now, so take it out of the address. Otherwise a refresh, or coming back from the
    // main builder, would load the shared list again and lose any changes.
    try{history.replaceState(null,"",location.pathname+location.search);}catch(e){}
  }

  // One Pokémon per line: a text box drops line breaks, which would run the names together
  nameIn.addEventListener("paste",function(ev){
    var t=ev.clipboardData&&ev.clipboardData.getData("text");
    if(!t||!/[\r\n]/.test(t.trim()))return;
    ev.preventDefault();
    nameIn.setRangeText(t.trim().replace(/\s*[\r\n]+\s*/g,", "),nameIn.selectionStart,nameIn.selectionEnd,"end");
    showSug();
  });
  nameIn.addEventListener("input",showSug);
  nameIn.addEventListener("focus",showSug);
  nameIn.addEventListener("blur",function(){setTimeout(hideSug,150);});
  nameIn.addEventListener("keydown",function(e){
    if(e.key==="Enter"){e.preventDefault();addFromBox(false);}
    else if(e.key==="Escape")hideSug();
  });
  document.getElementById("tl-add").addEventListener("click",function(){addFromBox(false);});
  document.getElementById("tl-clear").addEventListener("click",function(){
    var b=this;if(!list.length)return;
    if(b.textContent!=="Sure?"){b.textContent="Sure?";setTimeout(function(){b.textContent="Clear list";},2500);return;}
    list=[];allShiny=false;b.textContent="Clear list";setMsg("");save();
  });
  allBtn.addEventListener("click",function(){
    allShiny=!allShiny;
    list.forEach(function(e){if(allShiny)e.shiny=true;else delete e.shiny;});
    save();
  });
  document.getElementById("tl-copy").addEventListener("click",function(){
    var b=this,str=tradeString();if(!str){flash(b,"Add a Pokémon first");return;}
    track("trade-list-copy","Copied a trade list");
    if(list.some(function(e){return e.shiny;}))track("trade-list-copy-shiny","Copied a trade list with shinies");
    if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(str).then(function(){flash(b,"Copied!");},function(){prompt("Copy this:",str);});
    else prompt("Copy this:",str);
  });
  document.getElementById("tl-share").addEventListener("click",function(){
    var b=this;if(!list.length){flash(b,"Add a Pokémon first");return;}
    var url=location.origin+location.pathname+"#t="+encodeURIComponent(shareCode());
    track("trade-list-share","Shared a trade list");
    if(navigator.share)navigator.share({text:tradeString(),url:url}).catch(function(){}); // only the search, as with Share link
    else if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(url).then(function(){flash(b,"Link copied!");},function(){prompt("Copy this link:",url);});
    else prompt("Copy this link:",url);
  });
  // Both go to the main builder. "Add to my search" only shows if there's already a search there to add to.
  var useBtn=document.getElementById("tl-use"),addBtn=document.getElementById("tl-stack");
  useBtn.addEventListener("click",function(){
    var str=tradeString();if(!str){flash(this,"Add a Pokémon first");return;}
    track("trade-list-open","Opened a trade list in the builder");
    location.href="../#s="+encodeURIComponent(str);
  });
  addBtn.addEventListener("click",function(){
    var str=tradeString();if(!str){flash(this,"Add a Pokémon first");return;}
    location.href="../#add="+encodeURIComponent(str);
  });
  function showAdd(){addBtn.hidden=!recall("pgs-last","");}
  showAdd();window.addEventListener("pageshow",showAdd);
  window.addEventListener("hashchange",readHash);
  sec.hidden=false;
  draw();
  if(/^#t=/.test(location.hash))track("arrived-shared-trade-list","Arrived from a shared trade list link");
  readHash();
})();
