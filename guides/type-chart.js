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
  root.PGS_TYPES={CHART:CHART,TYPES:TYPES,weaknesses:weaknesses,moveSearch:moveSearch};
})(typeof window!=="undefined"?window:globalThis);
