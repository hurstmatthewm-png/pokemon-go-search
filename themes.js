// Light, dark and any future themes, on every page. The colours are in themes.css.
// Loaded at the top of each page, before anything is drawn, so a page never flashes the wrong colours.
// Read "Themes" in CLAUDE.md before changing this.
(function(){
  // Each theme is based on Light or Dark, and only changes some of its colours.
  // To add one, put a line here and its colours in themes.css. Its button then appears on every page by itself.
  var THEMES=[
    {id:"light",name:"Light",base:"light"},
    {id:"dark",name:"Dark",base:"dark"}
  ];
  var KEY="pgs-theme"; // what's saved on the phone: a theme's id, or nothing at all for Automatic
  var page=document.documentElement,box=null;
  var phone=window.matchMedia?matchMedia("(prefers-color-scheme: dark)"):{matches:false};

  function find(id){return THEMES.filter(function(t){return t.id===id;})[0];}
  // A saved theme that no longer exists counts as Automatic
  function saved(){try{var t=find(JSON.parse(localStorage.getItem(KEY)));return t?t.id:"";}catch(e){return "";}}
  var choice=saved();

  function show(){
    var t=find(choice)||find(phone.matches?"dark":"light"); // Automatic follows the phone
    page.setAttribute("data-look",t.id);
    page.setAttribute("data-base",t.base);
    if(!box)return; // the rest of the page isn't ready yet
    box.querySelectorAll("button").forEach(function(b){b.setAttribute("aria-pressed",b.getAttribute("data-pick")===choice);});
    var strip=document.querySelector('meta[name="theme-color"]'),colour=getComputedStyle(page).getPropertyValue("--phone-bar").trim();
    if(strip&&colour&&strip.content!==colour)strip.content=colour;
  }
  function pick(id){
    choice=id;
    try{if(id)localStorage.setItem(KEY,JSON.stringify(id));else localStorage.removeItem(KEY);}catch(e){} // still works for this page
    show();
    try{window.goatcounter.count({path:"theme-"+(id||"automatic"),title:"Picked a look: "+(id||"automatic"),event:true});}catch(e){}
  }
  function again(){choice=saved();show();}

  show();

  // Follow the phone if it changes while the page is open, such as at sunset
  if(phone.addEventListener)phone.addEventListener("change",show);else if(phone.addListener)phone.addListener(show);
  // Follow a change made on another page: in another tab, or before coming back here with the Back button
  window.addEventListener("storage",function(e){if(e.key===KEY||e.key===null)again();});
  window.addEventListener("pageshow",function(e){if(e.persisted)again();});

  // The Appearance buttons, at the top of the footer
  function draw(){
    var foot=document.querySelector("footer");
    if(!foot||box)return;
    box=document.createElement("div");box.className="looks";
    box.setAttribute("role","group");box.setAttribute("aria-labelledby","looks-name");
    var name=document.createElement("b"),row=document.createElement("div");
    name.id="looks-name";name.textContent="Appearance";
    [{id:"",name:"Automatic"}].concat(THEMES).forEach(function(t){
      var b=document.createElement("button");
      b.type="button";b.textContent=t.name;b.setAttribute("data-pick",t.id);
      b.addEventListener("click",function(){pick(t.id);});
      row.appendChild(b);
    });
    box.appendChild(name);box.appendChild(row);
    foot.insertBefore(box,foot.firstChild);
    show();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",draw);else draw();
})();
