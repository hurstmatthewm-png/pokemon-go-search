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
  // Copied from GROUPS in search-words.js: add new search words here too.
  var KNOWN="normal,fire,water,grass,electric,ice,fighting,poison,ground,flying,psychic,bug,rock,ghost,dragon,dark,steel,fairy,kanto,johto,hoenn,sinnoh,unova,kalos,alola,galar,hisui,paldea,shiny,lucky,shadow,purified,costume,dynamax,gigantamax,fusion,background,locationbackground,specialbackground,legendary,mythical,ultra beasts,evolve,evolvenew,evolvequest,item,tradeevolve,megaevolve,favorite,defender,traded,hatched,eggsonly,hypertraining,candyxl,buddy,raid,megaraid,remoteraid,exraid,research,gbl,rocket,snapshot,party,male,female,genderunknown,xxs,xs,xl,xxl,adventureeffect".split(",");

  var KEY="pgs-tradelist",ALLKEY="pgs-trade-allshiny",CANKEY="pgs-trade-tradable",ORDER=["alola","galar","hisui","paldea"];
  // "regular" is the form without a region. The game has no word for it, so it's searched for by leaving the others out.
  var FORMS=["regular"].concat(ORDER);
  var LABEL={regular:"Regular",alola:"Alolan",galar:"Galarian",hisui:"Hisuian",paldea:"Paldean"};
  var CODE={a:"alola",g:"galar",h:"hisui",p:"paldea"};
  var WORDS={alolan:"alola",alola:"alola",galarian:"galar",galar:"galar",hisuian:"hisui",hisui:"hisui",paldean:"paldea",paldea:"paldea"};
  // Only read next to a name ("regular arcanine", "kanto vulpix"). On their own, kanto and the rest are search words.
  var REGULAR=["regular","kantonian","kanto","johtonian","johto","hoennian","hoenn","unovan","unova"];
  // The "More" options. Ones in the same group are "either" (XXS or XXL); different groups must all be true.
  // Costume and background can't be narrowed to a particular one: the game has no search for that.
  var MORE=[["costume"],["background"],["gigantamax","dynamax"],["xxl","xxs"]],MORES=[].concat.apply([],MORE);
  var MORE_LABEL={costume:"Costume",background:"Background",gigantamax:"Gigantamax",dynamax:"Dynamax",xxl:"XXL",xxs:"XXS"};
  var MORE_WORDS={costume:"costume",costumed:"costume",background:"background",bg:"background",gigantamax:"gigantamax",gmax:"gigantamax","g-max":"gigantamax",dynamax:"dynamax",dmax:"dynamax",xxl:"xxl",xxs:"xxs"};
  function moreWord(w){return MORE_WORDS.hasOwnProperty(w)?MORE_WORDS[w]:"";}
  function moreGroup(x){for(var i=0;i<MORE.length;i++)if(MORE[i].indexOf(x)>-1)return i;return -1;}
  function moreOf(e,g){return MORE[g].filter(function(x){return (e.more||[]).indexOf(x)>-1;});}
  function tidyMore(a){return MORES.filter(function(x){return Array.isArray(a)&&a.indexOf(x)>-1;});}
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
  function formsAvail(e){var d=find(e.name);return d?(d.forms.length?["regular"].concat(d.forms):[]):ORDER;}
  // Every form picked is the same as "Any form"
  function tidyForms(name,forms){var a=formsAvail({name:name});return a.length&&find(name)&&a.every(function(f){return forms.indexOf(f)>-1;})?[]:forms;}
  // By name or Pokédex number: "mew", "151" and "#151" are all Mew
  function find(n){
    var k=norm(n).replace(/^#/,"");
    return /^\d+$/.test(k)?ALL[+k-1]||null:BY[k]||null;
  }
  function clean(n){return norm(n).replace(/[&,!;~:|#]/g,"").slice(0,30).trim();}
  ALL.forEach(function(e){BY[clean(e.key)]=e;}); // "Type: Null" loses its colon when tidied

  // One line of the list. shiny is only there when it's true: "shiny only". Without it, shiny or not.
  // more is the same: ["costume"] means only in a costume.
  function entry(name,forms,shiny,more){
    var e={name:clean(name),forms:forms},m=tidyMore(more);
    if(shiny)e.shiny=true;if(m.length)e.more=m;
    return e;
  }

  var list=recall(KEY,[]);
  if(!Array.isArray(list))list=[];
  // older saved lists used {name, form}
  list=list.map(function(e){
    var f=Array.isArray(e.forms)?e.forms:(e.form?[e.form]:[]);
    return entry(e.name,f.filter(function(x){return FORMS.indexOf(x)>-1;}),e.shiny,e.more);
  }).filter(function(e){return e.name;});
  // "All shiny": every Pokémon on the list, and every one added while it's on, is shiny only.
  // It goes off by itself as soon as one Pokémon isn't.
  var allShiny=recall(ALLKEY,false)===true&&list.every(function(e){return e.shiny;});

  // "Only ones I can trade": leaves out Pokémon that have been traded before, and Shadow Pokémon
  var canTrade=recall(CANKEY,false)===true;
  var opened={}; // which Pokémon have "More" open. Not saved.

  var nameIn=document.getElementById("tl-name"),sug=document.getElementById("tl-sug"),msg=document.getElementById("tl-msg");
  var box=document.getElementById("tl-list"),warn=document.getElementById("tl-warn"),out=document.getElementById("tl-out");
  var sec=document.getElementById("trade"),allBtn=document.getElementById("tl-all"),canBtn=document.getElementById("tl-can");

  // "hisuian voltorb" / "voltorb hisui" -> {name:"voltorb", forms:["hisui"]}; "shiny voltorb" adds shiny:true, "costume pikachu" adds more:["costume"]
  function parseOne(txt){
    var t=sparkle(txt).replace(/^\+/,"");
    var words=t.split(" "),forms=[],rest=[],shiny=false,more=[];
    words.forEach(function(w){if(w==="shiny")shiny=true;else if(moreWord(w))more.push(moreWord(w));else if(WORDS[w]&&forms.indexOf(WORDS[w])<0)forms.push(WORDS[w]);else if(REGULAR.indexOf(w)>-1){if(forms.indexOf("regular")<0)forms.push("regular");}else if(w)rest.push(w);});
    return entry(rest.join(" "),forms,shiny,more);
  }
  // People write ✨ for shiny
  function sparkle(txt){return norm(String(txt||"").replace(/✨/g," shiny "));}

  // Reads whatever is pasted: a plain list ("hisuian voltorb, 151, 1-9") or a whole search string
  // ("voltorb,19&hisui,alola"). Gives back:
  //   items: Pokémon to add   unknown: words that might be misspelt names
  //   left:  parts a trade list can't hold (4*, lucky, !25...), so nothing is dropped without saying so
  //   Two styles of search are understood: a rule per Pokémon ("&!voltorb,hisui"), which this builder makes, and
  //   the older "&hisui,flamigo" and "&shiny,flamigo", which it made until Dec 2026.
  //   tradable: the string leaves out traded and Shadow Pokémon
  //   settle(p): works out the forms for one Pokémon from the string's regions
  //   regions: that part of the string, kept so misspelt names can be fixed and read again
  var MAX_RANGE=200,NATIVE={alola:[722,807],galar:[810,898],hisui:[899,905],paldea:[906,1025]};
  function isTerm(t){
    return KNOWN.indexOf(t)>-1||/^[@#<>]/.test(t)||/^\d(-\d)?\*$/.test(t)||/^[\d-]+(attack|defense|hp)$/.test(t)||
      /^(cp|hp|age|year|distance|count|countcandy|countcandyxl|candykm|buddy|mega|maxmove|dynamax|gigantamax)[\d-]*$/.test(t);
  }
  function readPaste(raw){
    var left=[],no={},groups=String(raw).replace(/\|/g,"&").split("&").map(function(part){
      var g={raw:part.trim(),mons:[],unknown:[],regions:[],shiny:false,other:false};
      var toks=part.split(/[,;\n]+/).map(sparkle).filter(Boolean),nots=toks.filter(function(t){return t.charAt(0)==="!";});
      if(toks.length===1&&(toks[0]==="!traded"||toks[0]==="!shadow")){no[toks[0]]=1;return g;}
      // Leaving a region out: "&!hisui" for the whole list, or "&!arcanine,!hisui" for one Pokémon
      function notRegion(t){return t.charAt(0)==="!"?WORDS[t.slice(1)]||"":"";}
      if(toks.length===1&&notRegion(toks[0])){g.notAll=notRegion(toks[0]);return g;}
      if(toks.length===2&&nots.length===2&&!notRegion(toks[0])!==!notRegion(toks[1])){
        var ri=notRegion(toks[0])?0:1;
        g.rule={name:parseOne(toks[1-ri].slice(1)).name,ok:true,not:notRegion(toks[ri]),regions:[],shiny:false,more:[]};
        return g;
      }
      // What kind of condition each word is: a region, shiny, or one of the "More" groups
      function kind(t){return WORDS[t]?"region":t==="shiny"?"shiny":moreWord(t)?"more"+moreGroup(moreWord(t)):"";}
      var conds=toks.filter(kind),one=conds.length&&conds.every(function(t){return kind(t)===kind(conds[0]);});
      if(nots.length===1&&conds.length&&conds.length===toks.length-1){
        g.rule={name:parseOne(nots[0].slice(1)).name,ok:one,regions:conds.map(function(t){return WORDS[t];}).filter(Boolean),shiny:kind(conds[0])==="shiny",more:conds.map(moreWord).filter(Boolean)};
        return g;
      }
      if(one&&conds.length===toks.length&&moreWord(toks[0])){g.whole=toks.map(moreWord);return g;} // "&costume" for the whole list
      part.split(/[,;\n]+/).forEach(function(x){
        var t=sparkle(x),m;if(!t)return;
        if(t.charAt(0)==="!"){left.push(t);g.other=true;return;}
        if(t==="shiny"){g.shiny=true;return;}
        // "shiny 1-9" or "gigantamax 1-9": the words in front go with every number
        var lead=t.split(" ").filter(function(w){return w==="shiny"||moreWord(w);}),sh=lead.indexOf("shiny")>-1,mw=lead.map(moreWord).filter(Boolean);
        if((m=t.split(" ").filter(function(w){return lead.indexOf(w)<0;}).join(" ").match(/^#?(\d*)\s*[-–]\s*#?(\d*)$/))&&(m[1]||m[2])){
          var a=m[1]?+m[1]:1,b=m[2]?+m[2]:ALL.length,c;if(a>b){c=a;a=b;b=c;}
          if(a<1||b>ALL.length)left.push(t+" (numbers go from 1 to "+ALL.length+")");
          else if(b-a>=MAX_RANGE)left.push(t+" (too many: try up to "+MAX_RANGE+" at a time)");
          else for(;a<=b;a++)g.mons.push(entry(ALL[a-1].key,[],sh,mw));
          return;
        }
        if(WORDS[t]){g.regions.push(WORDS[t]);return;}
        var p=parseOne(t);if(!p.name){left.push(t);g.other=true;return;}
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
    function addMore(p,more){p.more=tidyMore((p.more||[]).concat(more));}
    groups.forEach(function(g){
      if(!g.whole)return;
      if(!groups.some(function(o){return o!==g&&o!==sg&&named(o);})){left.push(g.raw);return;}
      groups.forEach(function(o){if(o!==sg)o.mons.concat(o.unknown).forEach(function(p){addMore(p,g.whole);});});
    });
    function isFrom(d,region){return d&&d.num>=NATIVE[region][0]&&d.num<=NATIVE[region][1];}
    function leaveOut(p,region){
      var d=find(p.name);
      if(!d){p.forms=["regular"];return true;} // misspelt: keep the idea until the name is fixed
      if(d.forms.indexOf(region)<0)return false;
      p.forms=(p.forms.length?p.forms:["regular"].concat(d.forms)).filter(function(f){return f!==region;});
      return true;
    }
    groups.forEach(function(g){
      if(!g.notAll)return;
      var all=[],hit=false;
      groups.forEach(function(o){if(o!==sg)all=all.concat(o.mons,o.unknown);});
      // "!alola" would also hide a Pokémon that comes from Alola, which a trade list can't say
      if(!all.some(function(p){return isFrom(find(p.name),g.notAll);}))all.forEach(function(p){if(leaveOut(p,g.notAll))hit=true;});
      if(!hit)left.push(g.raw);
    });
    if(!no["!traded"]!==!no["!shadow"])left.push(no["!traded"]?"!traded":"!shadow");
    // Rules for one Pokémon, e.g. "&!voltorb,hisui" or "&!voltorb,shiny"
    function samePokemon(a,b){var d=find(a);return d?find(b)===d:a===b;}
    var shinyRule=false;
    groups.forEach(function(g){
      var u=g.rule,hit=false;if(!u)return;
      if(u.ok)groups.forEach(function(o){ // "Hisuian or shiny" can't be held
        if(o!==sg)o.mons.concat(o.unknown).forEach(function(p){
          if(!samePokemon(p.name,u.name))return;
          if(u.not){if(leaveOut(p,u.not))hit=true;return;}
          hit=true;
          if(u.shiny)p.shiny=shinyRule=true;
          else if(u.more.length)addMore(p,u.more);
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
      function as(forms){return {name:p.name,forms:forms,shiny:p.shiny,either:p.either,more:p.more};}
      if(!d)return as(regions.slice());
      if(!p.regions&&fg.mons.some(function(x){return find(x.name)===d;}))return p;
      var f=d.forms.filter(function(r){return regions.indexOf(r)>-1;});
      if(f.length)return as(f);
      if(regions.some(function(r){return d.num>=NATIVE[r][0]&&d.num<=NATIVE[r][1];}))return p; // comes from that region
      left.push(d.name+" (no "+regions.map(function(r){return LABEL[r];}).join(" or ")+" form)");
      return null;
    }
    return {items:items,unknown:unknown,left:left,tradable:!!(no["!traded"]&&no["!shadow"]),settle:settle,regions:fg?"&"+fg.raw:""};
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
    function regular(e){return e.forms.indexOf("regular")>-1;}
    function formKey(e){return regular(e)?"":ORDER.filter(function(x){return e.forms.indexOf(x)>-1;}).join(",");}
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
    // Regular: leave out each regional form that isn't picked too. "!arcanine,!hisui" = not an Arcanine, or not Hisuian.
    // Tested in the game, Dec 2026, with "Show Evolutionary Line" on and off.
    ORDER.forEach(function(f){add(function(e){var d=find(e.name);return regular(e)&&d&&d.forms.indexOf(f)>-1&&e.forms.indexOf(f)<0?"!"+f:"";});});
    add(function(e){return e.shiny?"shiny":"";});
    MORE.forEach(function(g,i){add(function(e){return moreOf(e,i).join(",");});});
    if(canTrade)rules.push("!traded","!shadow");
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
      // Same idea for each "More" group: if only one of the two asked for it, it's not needed
      var had=ex.more||[],want=e.more||[],keep=[];
      MORE.forEach(function(g,i){
        var a=moreOf(ex,i),b=moreOf({more:want},i);
        if(a.length&&b.length)keep=keep.concat(a,b);
        else if(a.length||b.length)addNote(displayName(ex)+" no longer has to be "+a.concat(b).map(function(x){return MORE_LABEL[x];}).join(" or ")+", which covers everything you asked for. Tap More below to narrow it down.");
      });
      if(had.length||want.length){keep=tidyMore(keep);if(keep.length)ex.more=keep;else delete ex.more;}
      if(!ex.forms.length!==!forms.length){
        ex.forms=[];
        addNote(displayName(ex)+" is now set to “Any form”, which covers every version you asked for. Tap a form below to narrow it down.");
      }else{
        forms.forEach(function(f){if(ex.forms.indexOf(f)<0)ex.forms.push(f);});
        ex.forms=tidyForms(ex.name,ex.forms);
      }
    }
    else list.push(entry(d?d.key:e.name,tidyForms(e.name,forms),shiny,e.more));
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
    if(r.tradable){canTrade=true;if(!r.items.length&&!unknown.length&&!r.left.length){nameIn.value="";save();return;}}
    if(!r.items.length&&!unknown.length&&!r.left.length){nameIn.focus();flash(document.getElementById("tl-add"),"Enter a name");return;}
    function add(p){p=r.settle(p);if(p)addEntry(p);}
    // If there's a mix-up over a name, the box keeps it, along with any regions, so it can be fixed and read again
    function keep(){nameIn.value=unknown.length?unknown.map(function(p){return (p.shiny?["shiny"]:[]).concat(p.more||[],p.forms.map(function(f){return LABEL[f].toLowerCase();})).concat([p.name]).join(" ");}).join(", ")+r.regions:"";}
    r.items.forEach(add);
    if(force){unknown.forEach(add);unknown=[];}
    if(r.left.length)addNote("Left out: "+r.left.filter(function(x,i,a){return a.indexOf(x)===i;}).join(", ")+"."+(r.items.length||r.unknown.length?"":" A trade list only holds Pokémon and the options you can tap for each one."));
    hideSug();
    if(unknown.length){
      keep();
      var first=unknown[0],isNum=/^\d+$/.test(first.name),sugg=isNum?[]:closest(first.name);
      var btns=sugg.map(function(s){return {label:s.name,go:function(){
        add({name:s.key,forms:first.forms,shiny:first.shiny,either:first.either,more:first.more});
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
        addEntry({name:e.key,forms:p.forms,shiny:p.shiny,more:p.more});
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
      var mw=document.createElement("div");mw.className="tl-forms";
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
            e.forms=tidyForms(e.name,e.forms);
            save();
          });
          fw.appendChild(c);
        });
      }
      // More: closed, it only shows what's picked
      var key=keyOf(e),picked=(e.more||[]).length;
      MORES.forEach(function(x){
        var on=(e.more||[]).indexOf(x)>-1;if(!on&&!opened[key])return;
        var c=document.createElement("button");c.type="button";c.className="fchip"+(on?" on":"");c.textContent=MORE_LABEL[x];
        c.setAttribute("aria-pressed",on?"true":"false");c.setAttribute("aria-label",MORE_LABEL[x]+" "+displayName(e)+" only");
        c.addEventListener("click",function(){
          var m=(e.more||[]).slice();
          if(on)m.splice(m.indexOf(x),1);else m.push(x);
          m=tidyMore(m);if(m.length)e.more=m;else delete e.more;
          save();
        });
        mw.appendChild(c);
      });
      if(fw.children.length)row.appendChild(fw);
      if(mw.children.length)row.appendChild(mw);
      var del=document.createElement("button");del.className="del";del.type="button";del.textContent="✕";
      del.setAttribute("aria-label","Remove "+displayName(e));
      del.addEventListener("click",function(){list.splice(i,1);save();});
      var sh=document.createElement("button");sh.type="button";sh.className="fchip"+(e.shiny?" on":"");sh.textContent="✨ Shiny";
      sh.setAttribute("aria-pressed",e.shiny?"true":"false");sh.setAttribute("aria-label","Shiny "+displayName(e)+" only");
      sh.addEventListener("click",function(){if(e.shiny){delete e.shiny;allShiny=false;}else e.shiny=true;save();});
      top.appendChild(sh);
      var mo=document.createElement("button");mo.type="button";mo.className="fchip more";mo.textContent=opened[key]?"Less":"More";
      mo.setAttribute("aria-expanded",opened[key]?"true":"false");mo.setAttribute("aria-label",(opened[key]?"Fewer":"More")+" options for "+displayName(e)+(picked?", "+picked+" picked":""));
      mo.addEventListener("click",function(){opened[key]=!opened[key];if(opened[key])track("trade-more","Opened More on a trade list");draw();});
      top.appendChild(mo);
      top.appendChild(del);
      box.appendChild(row);
    });
    var tauros=list.some(function(e){var d=find(e.name);return d&&d.key==="tauros"&&e.forms.indexOf("paldea")>-1;});
    var taurosNote=tauros?"Note: Paldean Tauros has three breeds (Combat, Blaze and Aqua), and the search can't tell them apart.":"";
    warn.textContent=taurosNote;
    out.textContent=tradeString()||"Add a Pokémon to start.";
    allBtn.classList.toggle("on",allShiny);allBtn.setAttribute("aria-pressed",allShiny?"true":"false");
    canBtn.classList.toggle("on",canTrade);canBtn.setAttribute("aria-pressed",canTrade?"true":"false");
  }
  function save(){store(KEY,list.length?list:null);store(ALLKEY,allShiny||null);store(CANKEY,canTrade||null);draw();}

  // share links: #t=voltorb~hisui,vulpix~alola+shiny,pikachu~shiny+costume,flamigo
  // A last item with no name, "~tradable", means "Only ones I can trade" was on.
  function shareCode(){return list.map(function(e){var x=e.forms.concat(e.shiny?["shiny"]:[],e.more||[]);return e.name+(x.length?"~"+x.join("+"):"");}).concat(canTrade?["~tradable"]:[]).join(",");}
  function loadShared(code){
    var items=String(code).split(",").slice(0,200).map(function(x){
      var bits=x.split("~");
      var t=(bits[1]||"").split("+");
      return entry(bits[0],t.filter(function(f){return FORMS.indexOf(f)>-1;}),t.indexOf("shiny")>-1,t);
    }).filter(function(e){return e.name;});
    if(!items.length)return;
    canTrade=/(^|,)~tradable(,|$)/.test(code);
    list=[];allShiny=false;opened={};items.forEach(addEntry);allShiny=list.every(function(e){return e.shiny;});takeNote();save();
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
    list=[];allShiny=false;opened={};b.textContent="Clear list";setMsg("");save();
  });
  allBtn.addEventListener("click",function(){
    allShiny=!allShiny;
    list.forEach(function(e){if(allShiny)e.shiny=true;else delete e.shiny;});
    save();
  });
  canBtn.addEventListener("click",function(){canTrade=!canTrade;if(canTrade)track("trade-only-tradable","Turned on Only ones I can trade");save();});
  document.getElementById("tl-copy").addEventListener("click",function(){
    var b=this,str=tradeString();if(!str){flash(b,"Add a Pokémon first");return;}
    track("trade-list-copy","Copied a trade list");
    if(list.some(function(e){return e.shiny;}))track("trade-list-copy-shiny","Copied a trade list with shinies");
    if(list.some(function(e){return e.forms.indexOf("regular")>-1;}))track("trade-list-copy-regular","Copied a trade list with regular forms");
    MORES.forEach(function(x){if(list.some(function(e){return (e.more||[]).indexOf(x)>-1;}))track("trade-list-copy-"+x,"Copied a trade list with "+MORE_LABEL[x]);});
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
