// Which types beat which in Pokémon GO, and the raid searches made from them.
// Shared by the raid counters page (guides/raid-picker.js) and the event searches script
// (scripts/update-events.mjs), so the two always agree.
(function(root){
  var SUPER=1.6,RESIST=0.625,BARELY=0.390625;
  var CHART={ // defending type: [takes extra damage from, resists, barely affected by]
    normal:["fighting","","ghost"],
    fire:["water ground rock","fire grass ice bug steel fairy",""],
    water:["grass electric","fire water ice steel",""],
    grass:["fire ice poison flying bug","water electric grass ground",""],
    electric:["ground","electric flying steel",""],
    ice:["fire fighting rock steel","ice",""],
    fighting:["flying psychic fairy","bug rock dark",""],
    poison:["ground psychic","grass fighting poison bug fairy",""],
    ground:["water grass ice","poison rock","electric"],
    flying:["electric ice rock","grass fighting bug","ground"],
    psychic:["bug ghost dark","fighting psychic",""],
    bug:["fire flying rock","grass fighting ground",""],
    rock:["water grass fighting ground steel","normal fire poison flying",""],
    ghost:["ghost dark","poison bug","normal fighting"],
    dragon:["ice dragon fairy","fire water grass electric",""],
    dark:["fighting bug fairy","ghost dark","psychic"],
    steel:["fire fighting ground","normal grass ice flying psychic bug rock dragon steel fairy","poison"],
    fairy:["poison steel","fighting bug dark","dragon"]
  };
  var TYPES=Object.keys(CHART);
  // What a boss with one or two types is weak to. "double" is the part of "all" that both types are weak to.
  function weaknesses(types){
    var all=[],dbl=[];
    TYPES.forEach(function(a){
      var x=1;
      types.forEach(function(d){
        var in_=CHART[d].map(function(l){return l.split(" ").indexOf(a)>-1;});
        x*=in_[0]?SUPER:in_[1]?RESIST:in_[2]?BARELY:1;
      });
      if(x>1.01)all.push(a);
      if(x>2)dbl.push(a);
    });
    return {all:all,double:dbl};
  }
  // Pokémon with a fast move and a charged move (first or second) from these types
  function moveSearch(types){
    return types.map(function(t){return "@1"+t;}).join(",")+"&"+types.map(function(t){return "@2"+t+",@3"+t;}).join(",");
  }
  // Max Battles. The game can't search by Max move type, but it can be worked out:
  // - a Dynamax Pokémon's Max attack takes its type from its fast move
  // - a Gigantamax Pokémon's G-Max attack never changes type, whatever its fast move is
  // - Crowned Zacian, Crowned Zamazenta and Eternatus can join in too, and also have fixed attacks
  // Every known G-Max attack is listed, including ones not in Pokémon GO yet, so new arrivals work straight away.
  // Urshifu has a Dark and a Water style that share a name, so it's listed under both.
  var GMAX={
    normal:"meowth eevee snorlax",fire:"charizard cinderace centiskorch",water:"blastoise kingler inteleon drednaw urshifu",
    grass:"venusaur rillaboom flapple appletun",electric:"pikachu toxtricity",ice:"lapras",fighting:"machamp",poison:"garbodor",
    ground:"sandaconda",flying:"corviknight",psychic:"orbeetle",bug:"butterfree",rock:"coalossal",ghost:"gengar",dragon:"duraludon",
    dark:"grimmsnarl urshifu",steel:"melmetal copperajah",fairy:"hatterene alcremie"
  };
  var FIXED={steel:"zacian zamazenta",dragon:"eternatus"};
  function names(from,types){
    var out=[];
    types.forEach(function(t){(from[t]||"").split(" ").forEach(function(n){if(n&&out.indexOf(n)<0)out.push(n);});});
    return out;
  }
  // Pokémon that can join a Max Battle and whose Max attack is one of these types. Reads as:
  // can join, AND (is Dynamax OR is one of the named ones), AND (has the right fast move OR is Gigantamax OR has a fixed attack)
  function maxSearch(types){
    var fixed=names(FIXED,types);
    return "maxmove1-&"+["dynamax"].concat(names(GMAX,types),fixed).join(",")+"&"+
      types.map(function(t){return "@1"+t;}).concat("gigantamax",fixed).join(",");
  }
  root.PGS_TYPES={CHART:CHART,TYPES:TYPES,GMAX:GMAX,FIXED:FIXED,weaknesses:weaknesses,moveSearch:moveSearch,maxSearch:maxSearch};
})(typeof window!=="undefined"?window:globalThis);
