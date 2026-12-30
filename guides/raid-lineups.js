// Works out which raid bosses are on at a given moment, and which sizes have none listed.
// Shared by the raid counters page (guides/raid-picker.js) and the event searches script
// (scripts/update-events.mjs), so the two always agree.
//
// Both functions take what's in data/events.json, the time now, and a function that turns a saved date into a time.
// Saved dates have no time zone, because raids change over on local time. The page reads them as the visitor's own time.
(function(root){
  var SIZES=[{star:1,name:"1-star"},{star:3,name:"3-star"},{star:5,name:"5-star"},{star:0,name:"Mega"}];

  function isShadow(name){return /^Shadow /.test(name);}
  // "Tornadus (Therian)" and "Therian Forme Tornadus" are the same boss
  function same(name){return name.toLowerCase().replace(/[()]/g," ").replace(/\bformes?\b/g," ").split(/\s+/).filter(Boolean).sort().join(" ");}

  // Everything on now, as {name, star, types}. "star" is 0 for Mega and other special raids.
  function onNow(data,now,toTime){
    var on=(data.lineups||[]).filter(function(l){return toTime(l.start)<=now&&now<toTime(l.end);}),out=[],seen={};
    function take(list,star,shadow){
      list.forEach(function(l){l.bosses.forEach(function(b){
        var id=star+same(b.name);
        if(b.star===star&&isShadow(b.name)===shadow&&!seen[id]){seen[id]=1;out.push(b);}
      });});
    }
    [5,0,4,3,2,1].forEach(function(star){
      var before=out.length;
      function has(tag){return on.filter(function(l){
        return !l.shadow&&(l.tag||"")===tag&&l.bosses.some(function(b){return b.star===star;});
      });}
      // During an event, the event's own bosses replace the usual ones. Raid Days add theirs on top.
      var event=has("event");
      take(event.length?event:has(""),star,false);
      take(has("day"),star,false);
      // "raids" is only there when LeekDuck's schedule couldn't be read. It has no dates, so it only fills what's empty.
      if(out.length===before)take([{bosses:data.raids||[]}],star,false);
    });
    [5,3,1].forEach(function(star){
      var before=out.length;
      take(on.filter(function(l){return l.shadow;}),star,true);
      if(out.length===before)take([{bosses:data.raids||[]}],star,true);
    });
    return out;
  }

  // Raids stop overnight, and line-ups change over then, so an empty size only counts from 6 am to 10 pm
  function daytime(now,toTime){
    return [-1,0,1].some(function(d){ // the date can be a day either side, depending on the time zone
      var day=new Date(now+d*864e5).toISOString().slice(0,10);
      return toTime(day+"T06:00:00")<=now&&now<toTime(day+"T22:00:00");
    });
  }
  // The sizes that should have a boss but don't. Pokémon GO normally runs all four, so an empty one means
  // LeekDuck hasn't listed it yet.
  function gaps(data,now,toTime){
    if(!(data.lineups||[]).length&&!(data.raids||[]).length||!daytime(now,toTime))return [];
    function on(x){return toTime(x.start)<=now&&now<toTime(x.end);}
    return SIZES.filter(function(size){
      function fits(b){return b.star===size.star&&!isShadow(b.name);}
      return !(data.lineups||[]).some(function(l){return !l.shadow&&on(l)&&l.bosses.some(fits);})&&
        !(data.raids||[]).some(fits)&&
        // The calendar's weekly raids are always 5-star or Mega
        !(data.events||[]).some(function(e){
          return e.kind==="raid"&&!/raid day/i.test(e.name)&&on(e)&&e.pokemon.some(function(p){
            return !isShadow(p.name)&&(/^(Mega|Primal) /.test(p.name)?0:5)===size.star;
          });
        });
    }).map(function(size){return size.name;});
  }

  root.PGS_RAIDS={onNow:onNow,gaps:gaps,same:same,isShadow:isShadow};
})(typeof window!=="undefined"?window:globalThis);
