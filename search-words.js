// Every search word the builder offers, and the code that turns a search into plain English ("Finds: ...").
// Shared by index.html and guides/copy.html, so both always describe a search the same way.
// Load it after pokemon-data.js and before the page's own code.

const TYPES=["normal","fire","water","grass","electric","ice","fighting","poison","ground","flying","psychic","bug","rock","ghost","dragon","dark","steel","fairy"];
const r=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const STAR_PCT=["0–49%","51–64%","67–80%","82–98%","100% (hundo)"];
const BAR_IV=["0","1–5","6–10","11–14","15"];

const GROUPS=[
 {name:"Pokémon type",terms:TYPES.map(t=>[t])},
 {name:"Region",terms:["kanto","johto","hoenn","sinnoh","unova","kalos","alola","galar","hisui","paldea"].map(t=>[t])},
 {name:"Special forms & variants",terms:[
   ["shiny"],["lucky"],["shadow"],["purified"],["costume","event costumes"],
   ["dynamax"],["gigantamax"],["maxmove1-","can join Max Battles"],["fusion","can fuse / fused"],
   ["background","any special background"],["locationbackground","location background"],["specialbackground","special background"]]},
 {name:"Rarity",terms:[["legendary"],["mythical"],["ultra beasts"]]},
 {name:"Evolution",terms:[
   ["evolve","can evolve now"],["evolvenew","new Pokédex entry"],["evolvequest","needs a task to evolve"],
   ["item","needs an item"],["tradeevolve","free evolve via trade"],
   ["megaevolve","can Mega Evolve"],["mega1","Mega level 1"],["mega2","Mega level 2"],["mega3","Mega level 3"],["mega4","Mega level 4"]]},
 {name:"Status",terms:[
   ["favorite"],["defender","in a gym"],["traded"],["hatched"],["eggsonly","only from eggs"],
   ["hypertraining","being hyper trained now"],["candyxl","powered up past level 40"],["#","has any tag"],["buddy1-","has ever been your buddy"]]},
 {name:"Where caught",terms:[
   ["raid"],["megaraid","Mega raid"],["remoteraid","remote raid"],["exraid","EX raid"],["research","research reward"],
   ["gbl","GO Battle League"],["rocket","Team GO Rocket"],["snapshot","photobomb"],["party","in a Party"]]},
 {name:"How many you have",terms:[["count2-","duplicates"],["count1","your only one"]],
  note:"Counts every form of a Pokémon together, e.g. Kanto and Alolan Vulpix."},
 {name:"Gender",terms:[["male"],["female"],["genderunknown","no gender"]]},
 {name:"Size",terms:[["xxs"],["xs"],["xl"],["xxl"]]},
 {name:"Appraisal – overall stars",terms:r(0,4).map(n=>[n+"*",STAR_PCT[n]]),
  note:"Only 4★ is 100%. 3★ covers everything from 82% to 98%."},
 {name:"Appraisal – Attack bars",terms:r(0,4).map(n=>[n+"attack","IV "+BAR_IV[n]])},
 {name:"Appraisal – Defense bars",terms:r(0,4).map(n=>[n+"defense","IV "+BAR_IV[n]])},
 {name:"Appraisal – HP bars",terms:r(0,4).map(n=>[n+"hp","IV "+BAR_IV[n]]),
  note:"Each bar section is 5 IV points (stats go 0–15). Ranges work too, e.g. 0-1attack means Attack IV 0–5."},
 {name:"Buddy level",terms:r(0,5).map(n=>["buddy"+n,["never your buddy","was your buddy, no level yet","Good","Great","Ultra","Best"][n]])},
 {name:"Buddy distance per candy",terms:[1,3,5,20].map(n=>["candykm"+n,n+" km"])},
 {name:"Year caught",terms:r(2016,new Date().getFullYear()).map(y=>["year"+y])},
 {name:"Moves – special",terms:[["@weather","weather-boosted move"],["@special","legacy / exclusive move"],["adventureeffect","has an Adventure Effect"],["@3move","no second charged move yet"]],
  note:"Exclude @3move to find Pokémon that do have a second charged move."},
 {name:"Moves – any move of type",terms:TYPES.map(t=>["@"+t])},
 {name:"Moves – fast move type",terms:TYPES.map(t=>["@1"+t])},
 {name:"Moves – charged move type",terms:TYPES.map(t=>["@2"+t])},
 {name:"Moves – second charged move type",terms:TYPES.map(t=>["@3"+t])},
 {name:"Battle – strong against",terms:TYPES.map(t=>[">"+t]),
  note:"Handy for raids: finds Pokémon with a move that does extra damage to that type. Only checks the fast move and first charged move."},
 {name:"Battle – weak to",terms:TYPES.map(t=>["<"+t]),
  note:"Finds Pokémon that take extra damage from that type. Exclude it to leave them out of a raid team."},
];

// Reads a search for the Attack, Defense or HP bars.
function ivBars(t){ // "0-1attack" -> {stat:"attack",bars:[0,1]}; also reads "-1attack" and "3-attack"
  const m=t.match(/^([0-4]?)(-?)([0-4]?)(attack|defense|hp)$/);if(!m||!(m[1]||m[3]))return null;
  const a=m[1]===""?0:+m[1],b=m[2]?(m[3]===""?4:+m[3]):a,bars=[];
  for(let i=a;i<=b;i++)bars.push(i);
  return bars.length?{stat:m[4],bars:bars}:null;
}

// ---------- plain-English description of the current string ----------
const LABEL_OF={};GROUPS.forEach(g=>g.terms.forEach(([t,l])=>{LABEL_OF[t]=l;}));
const REGIONS=["kanto","johto","hoenn","sinnoh","unova","kalos","alola","galar","hisui","paldea"];
const cap=w=>w.charAt(0).toUpperCase()+w.slice(1);
function rng(x){ // "5-10" -> "5–10", "-10" -> "up to 10", "5-" -> "5 or more"
  const m=String(x).match(/^(\d*)-(\d*)$/);if(!m)return x;
  if(m[1]&&m[2])return m[1]+"–"+m[2];return m[1]?m[1]+" or more":"up to "+m[2];
}
function barRange(x){
  const lo=[0,1,6,11,15],hi=[0,5,10,14,15];const m=String(x).match(/^(\d)(?:-(\d))?$/);
  if(!m)return x;const a=+m[1],b=m[2]!==undefined?+m[2]:a;if(a>4||b>4)return x;
  return lo[a]===hi[b]?String(lo[a]):lo[a]+"–"+hi[b];
}
// Terms without a button that people may paste
const MORE={ultrabeast:"Ultra Beast",favourite:"favorite",candyxl:"powered up past level 40",languagetag:"has a language tag",
  profilebackground:"background you can show on your profile",primalraid:"from a Primal Raid",count:"you have 2 or more"};
function DEX_LIST(){return window.PGS_DEX||[];}
function describe(t){
  let m;
  if((m=t.match(/^([0-4])\*$/)))return m[1]+"★ "+STAR_PCT[+m[1]].replace(/ \(.*/,"");
  if((m=ivBars(t)))return (m.stat==="hp"?"HP":cap(m.stat))+" IV "+barRange(m.bars[0]+"-"+m.bars[m.bars.length-1]);
  if((m=t.match(/^cp([\d-]+)$/)))return "CP "+rng(m[1]);
  if((m=t.match(/^hp([\d-]+)$/)))return "HP "+rng(m[1]);
  if((m=t.match(/^age([\d-]+)$/)))return "caught "+rng(m[1])+" days ago";
  if((m=t.match(/^distance(\d+)$/)))return "within "+m[1]+" km";
  if((m=t.match(/^distance([\d-]+)$/)))return rng(m[1])+" km away";
  if((m=t.match(/^countcandyxl([\d-]+)$/)))return rng(m[1])+" XL candy";
  if((m=t.match(/^countcandy([\d-]+)$/)))return rng(m[1])+" candy";
  if((m=t.match(/^year(\d{4})$/)))return "caught in "+m[1];
  if((m=t.match(/^year([\d-]+)$/)))return "caught in "+rng(m[1]);
  if(/^\d+$/.test(t)&&DEX_LIST()[t-1])return DEX_LIST()[t-1][0]+" (#"+t+")";
  if((m=t.match(/^[\d-]+$/)))return "Pokédex #"+rng(t);
  if((m=t.match(/^@([123])(\w+)$/))&&TYPES.includes(m[2]))return ["","fast","charged","second charged"][+m[1]]+" move is "+cap(m[2]);
  if((m=t.match(/^@(\w+)$/))&&TYPES.includes(m[1]))return "has a "+cap(m[1])+" move";
  if((m=t.match(/^([<>])(\w+)$/))&&TYPES.includes(m[2]))return (m[1]===">"?"strong against ":"weak to ")+cap(m[2]);
  if((m=t.match(/^candykm([\d-]+)$/)))return rng(m[1])+" km per buddy candy";
  if(/^@3mov/.test(t))return "has no second charged move";
  if(MORE[t])return MORE[t];
  if((m=t.match(/^(dynamax|gigantamax)([\d-]+)$/)))return cap(m[1])+" with "+rng(m[2])+" Max Moves unlocked";
  if((m=t.match(/^max(move|guard|spirit)([\d-]+)$/))&&t!=="maxmove1-")return "Max "+cap(m[1])+" level "+rng(m[2]);
  if((m=t.match(/^(mega|buddy)([\d-]*-[\d-]*)$/))&&!LABEL_OF[t])return (m[1]==="mega"?"Mega":"buddy")+" level "+rng(m[2]);
  if(t==="count1")return "your only one";
  if(t==="maxmove1-")return "can join Max Battles";
  if((m=t.match(/^count([\d-]+)$/)))return "you have "+rng(m[1]);
  if(TYPES.includes(t))return cap(t)+" type";
  if(REGIONS.includes(t))return "from "+cap(t);
  if(t==="#")return "has a tag";
  if(t.charAt(0)==="#")return "tagged “"+t.slice(1)+"”";
  if(t.charAt(0)==="+")return cap(t.slice(1))+" family";
  if(LABEL_OF[t]&&!/^buddy\d$/.test(t))return t.charAt(0)==="@"?LABEL_OF[t]:LABEL_OF[t];
  if((m=t.match(/^buddy(\d)$/)))return (+m[1]>1?"buddy level: ":"")+LABEL_OF[t];
  if(t.charAt(0)==="@")return "knows "+cap(t.slice(1));
  return t;
}
function explain(str){
  if(!str)return "";
  const parts=str.split("&").filter(Boolean).map(p=>{
    if(p.includes(","))return "("+p.split(",").map(say).join(" or ")+")";
    return say(p);
  });
  return parts.join(", ");
}
function say(x){
  if(x.charAt(0)!=="!")return describe(x);
  return /^!@3mov/.test(x)?"has a second charged move":"not "+describe(x.slice(1));
}
