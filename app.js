"use strict";
/* BusGo Travel — bus tickets across Bangladesh. All data lives in this browser. */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){localStorage.setItem(k,JSON.stringify(v))}};
const taka=n=>"৳"+Math.round(n).toLocaleString("en-IN");
const esc=s=>String(s??"").replace(/[&<>\"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return Math.abs(h>>>0)}
async function hashPassword(pw,salt){
  const text=salt+"::"+pw;
  if(window.crypto&&crypto.subtle){try{const buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text));return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("")}catch(e){}}
  let out="",seed=text;for(let r=0;r<8;r++){seed=String(hashStr(seed+pw))+seed;out+=hashStr(seed).toString(16).padStart(8,"0")}return out;
}
function toast(msg){let t=$("#toast");if(!t){t=document.createElement("div");t.id="toast";t.className="toast";document.body.appendChild(t)}t.textContent=msg;t.classList.add("show");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("show"),3600)}
const todayISO=(add=0)=>{const d=new Date();d.setDate(d.getDate()+add);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const fmtDate=iso=>new Date(iso+"T00:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
const fmtTime=min=>{min=((min%1440)+1440)%1440;let h=Math.floor(min/60),m=min%60;const ap=h>=12?"PM":"AM";h=h%12||12;return h+":"+String(m).padStart(2,"0")+" "+ap};
const fmtDur=min=>Math.floor(min/60)+"h "+String(Math.round(min%60)).padStart(2,"0")+"m";
const validMobile=m=>/^01[3-9]\d{8}$/.test(String(m).replace(/[\s-]/g,""));
const validEmail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e).trim());

const CITIES=[
 {code:"DAC",name:"Dhaka",km:0,img:"images/dhaka.jpg",terminal:"Sayedabad & Gabtoli Terminals",note:"Capital hub · counters at Sayedabad, Gabtoli, Mohakhali & Arambagh",points:["Sayedabad Terminal","Gabtoli Terminal","Mohakhali Terminal","Arambagh Counter","Uttara (Airport Road)"]},
 {code:"CTG",name:"Chattogram",km:265,img:"images/citybus.jpg",terminal:"Dampara & AK Khan Terminals",note:"Port city gateway · Dampara counter row",points:["Dampara Terminal","AK Khan Counter","GEC Circle","Agrabad Counter"]},
 {code:"CXB",name:"Cox's Bazar",km:415,img:"images/coxbazar.jpg",terminal:"Cox's Bazar Central Terminal",note:"Beach town terminus · Kolatoli drop point",points:["Central Bus Terminal","Kolatoli Point","Link Road Counter"]},
 {code:"SYL",name:"Sylhet",km:240,img:"images/sylhet.jpg",terminal:"Kadamtali Terminal",note:"Tea-country gateway · Kadamtali",points:["Kadamtali Terminal","Humayun Rashid Chattar","Amberkhana Counter"]},
 {code:"RJH",name:"Rajshahi",km:260,img:"images/river.jpg",terminal:"Rajshahi Central Terminal",note:"Silk & mango city · Vodra counter",points:["Central Bus Terminal","Vodra Counter","Railgate Point"]},
 {code:"KHL",name:"Khulna",km:215,img:"images/river.jpg",terminal:"Sonadanga Terminal",note:"Sundarbans gateway · Sonadanga",points:["Sonadanga Terminal","Royal Mor Counter","Shibbari Point"]},
 {code:"BSL",name:"Barishal",km:180,img:"images/river.jpg",terminal:"Nathullabad Terminal",note:"River-port city · Nathullabad",points:["Nathullabad Terminal","Rupatali Counter","Launch Ghat Point"]},
 {code:"COM",name:"Cumilla",km:105,img:"images/citybus.jpg",terminal:"Cumilla Cantonment Counter",note:"Dhaka–Chattogram corridor stop",points:["Cantonment Counter","Paduar Bazar Point","Shashongacha Terminal"]},
 {code:"MYM",name:"Mymensingh",km:120,img:"images/greenhills.jpg",terminal:"Maskanda Terminal",note:"Brahmaputra bank city",points:["Maskanda Terminal","Charpara Counter","Town Hall Point"]},
 {code:"RGP",name:"Rangpur",km:330,img:"images/greenhills.jpg",terminal:"Rangpur Central Terminal",note:"Northern terminus · Kamarpara",points:["Central Bus Terminal","Kamarpara Counter","Modern Mor Point"]},
 {code:"BOG",name:"Bogura",km:215,img:"images/terminal.jpg",terminal:"Bogura Central Terminal",note:"Mahasthangarh gateway",points:["Central Bus Terminal","Charmatha Counter","Satmatha Point"]},
 {code:"JSR",name:"Jessore",km:165,img:"images/terminal.jpg",terminal:"Jessore Central Terminal",note:"South-western junction · Monihar",points:["Central Bus Terminal","Monihar Counter","Palbari Point"]},
 {code:"NAR",name:"Narail",km:150,img:"images/river.jpg",terminal:"Narail Town Counter",note:"Chitra river town · Rupganj bazar",points:["Narail Town Counter","Rupganj Bazar Point","Lohagara Counter"]},
 {code:"KUA",name:"Kuakata",km:320,img:"images/coxbazar.jpg",terminal:"Kuakata Sea Beach Counter",note:"Sunrise–sunset beach terminus",points:["Sea Beach Counter","Kuakata Zero Point"]},
 {code:"BND",name:"Bandarban",km:340,img:"images/hills.jpg",terminal:"Bandarban Town Terminal",note:"Hill district gateway · bus stand bazar",points:["Bandarban Town Terminal","Bus Stand Bazar Counter"]},
 {code:"TEK",name:"Teknaf (Saint Martin)",km:485,img:"images/coxbazar.jpg",terminal:"Teknaf Jetty Counter",note:"Ferry point for Saint Martin Island",points:["Teknaf Jetty Counter","Teknaf Town Terminal"]}
];
const cityByCode=c=>CITIES.find(x=>x.code===c)||CITIES[0];
const COACH=[
 {name:"Non-AC",rate:2.2,min:300,desc:"2+2 reclining seats · fan & window air",layout:"2+2"},
 {name:"AC",rate:3.4,min:500,desc:"2+2 air-conditioned · pushback seats",layout:"2+2"},
 {name:"Business Class",rate:4.8,min:800,desc:"2:1 wide leather seats · extra legroom",layout:"2+1"},
 {name:"Sleeper",rate:4.4,min:750,desc:"Lie-flat berths · blanket & pillow",layout:"berth"}
];
const coachByName=n=>COACH.find(c=>c.name===n)||COACH[1];
const OPERATORS=[
 {id:"padma",name:"Padma Paribahan",dep:360,speed:58,rating:4.7,reviews:5210,types:["AC","Non-AC","Business Class"],amen:["Wi-Fi","Charging point","Mineral water","Blanket"],factor:1.0},
 {id:"surma",name:"Surma Express",dep:420,speed:55,rating:4.6,reviews:3980,types:["AC","Non-AC"],amen:["Charging point","Mineral water","Reading light"],factor:.96},
 {id:"karnaphuli",name:"Karnaphuli Coaches",dep:480,speed:60,rating:4.8,reviews:6120,types:["AC","Business Class","Sleeper"],amen:["Wi-Fi","Charging point","Blanket","Snacks","Mineral water"],factor:1.08},
 {id:"jamuna",name:"Jamuna Link Travels",dep:540,speed:54,rating:4.5,reviews:2870,types:["Non-AC","AC"],amen:["Charging point","Mineral water"],factor:.92},
 {id:"meghna",name:"Meghna Moonlight",dep:1230,speed:57,rating:4.8,reviews:4410,types:["AC","Sleeper","Business Class"],amen:["Wi-Fi","Blanket","Pillow","Charging point","Mineral water"],factor:1.05},
 {id:"teesta",name:"Teesta Arrow",dep:600,speed:56,rating:4.4,reviews:2140,types:["Non-AC","AC"],amen:["Mineral water","Reading light"],factor:.9},
 {id:"barendra",name:"Barendra Runner",dep:660,speed:55,rating:4.5,reviews:1980,types:["AC","Non-AC"],amen:["Charging point","Snacks","Mineral water"],factor:.95},
 {id:"rupsha",name:"Rupsha Roadways",dep:720,speed:53,rating:4.6,reviews:2560,types:["AC","Business Class"],amen:["Wi-Fi","Charging point","Mineral water"],factor:1.0},
 {id:"coast",name:"Coastline Coaches",dep:1320,speed:59,rating:4.9,reviews:7040,types:["Business Class","Sleeper","AC"],amen:["Wi-Fi","Blanket","Pillow","Snacks","Charging point","Mineral water"],factor:1.14},
 {id:"haor",name:"Haor Queen Travels",dep:780,speed:52,rating:4.4,reviews:1720,types:["Non-AC","AC"],amen:["Mineral water","Charging point"],factor:.88},
 {id:"chalan",name:"Chalan Beel Express",dep:300,speed:54,rating:4.3,reviews:1490,types:["Non-AC","AC","Sleeper"],amen:["Blanket","Mineral water"],factor:.9},
 {id:"brahma",name:"Brahmaputra Mail Coaches",dep:1380,speed:51,rating:4.4,reviews:1610,types:["Non-AC","Sleeper"],amen:["Blanket","Mineral water","Reading light"],factor:.87},
 {id:"sangu",name:"Sangu Hills Travels",dep:840,speed:50,rating:4.7,reviews:2330,types:["AC","Non-AC"],amen:["Charging point","Snacks","Mineral water"],factor:.98},
 {id:"padmaraj",name:"Padma Rajdhani Coaches",dep:900,speed:61,rating:4.8,reviews:4890,types:["Business Class","AC"],amen:["Wi-Fi","Charging point","Snacks","Mineral water","Reading light"],factor:1.1}
];
const opById=id=>OPERATORS.find(o=>o.id===id)||OPERATORS[0];
function distanceKm(a,b){if(a===b)return 0;const A=cityByCode(a),B=cityByCode(b);if(a==="DAC")return B.km;if(b==="DAC")return A.km;let d=Math.abs(A.km-B.km);if(d<110)d+=170;return d}
function fareFor(from,to,type,op,date){const c=coachByName(type);const km=distanceKm(from,to);const f=0.94+(hashStr(from+to+op.id+type+date)%16)/100;return Math.max(c.min,Math.round(km*c.rate*op.factor*f/10)*10)}
function servicesFor(from,to,date,typeFilter){
  const km=distanceKm(from,to);const out=[];
  OPERATORS.forEach(op=>{
    op.types.forEach(type=>{
      if(typeFilter&&typeFilter!=="Any coach"&&type!==typeFilter)return;
      const h=hashStr(from+to+date+op.id+type);
      const dep=op.dep+(h%5)*35;
      const dur=Math.round(km/op.speed*60)+25+(h%4)*10;
      const total=coachByName(type).layout==="2+2"?40:24;
      const seatsLeft=Math.max(2,total-8-(h%22));
      out.push({opId:op.id,operator:op.name,type,dep,arr:dep+dur,dur,km,fare:fareFor(from,to,type,op,date),rating:op.rating,reviews:op.reviews,amen:op.amen,seatsLeft,totalSeats:total,coachNo:"BG-"+(100+(h%800))});
    });
  });
  return out;
}
const PROMOS={
 BUS10:{label:"10% off, up to ৳300",calc:s=>Math.min(300,Math.round(s*.10))},
 WELCOME500:{label:"Flat ৳500 off on fares over ৳1,500",calc:s=>s>=1500?500:0},
 STUDENT15:{label:"15% student discount, up to ৳400",calc:s=>Math.min(400,Math.round(s*.15))}
};
/* ---- theme + chrome ---- */
function applyTheme(){document.documentElement.dataset.theme=store.get("busgo_theme","light")}
applyTheme();
function currentUser(){const email=store.get("busgo_session",null);if(!email)return null;return store.get("busgo_users",[]).find(u=>u.email===email)||null}
function renderChrome(){
  const page=document.body.dataset.page||"";
  const links=[["index","Home"],["buses","Buses"],["routes","Routes"],["deals","Deals"],["manage","Manage booking"],["pricing","BusGo Club"],["about","About"],["faq","FAQ"],["contact","Contact"]];
  const user=currentUser();
  const auth=user?`<a class="icon-btn" href="dashboard.html">👋 ${esc(user.name.split(" ")[0])}</a><button class="icon-btn" id="logoutBtn">Log out</button>`
                 :`<a class="icon-btn" href="login.html">Log in</a><a class="icon-btn" href="signup.html">Sign up</a>`;
  const head=$("#siteHeader");
  if(head)head.innerHTML=`<header class="site"><div class="nav">
    <a class="logo" href="index.html"><span class="logo-mark">🚌</span><span>BusGo Travel<small>Bus tickets · Bangladesh</small></span></a>
    <nav class="links">${links.map(([p,l])=>`<a href="${p}.html" class="${p===page?"active":""}">${l}</a>`).join("")}</nav>
    <button class="icon-btn" id="themeBtn">${store.get("busgo_theme","light")==="dark"?"☀️ Light":"🌙 Dark"}</button>
    <span class="flex">${auth}</span></div></header>`;
  const foot=$("#siteFooter");
  if(foot)foot.innerHTML=`<footer class="site"><div class="foot">
    <div><a class="logo" href="index.html"><span class="logo-mark">🚌</span><span>BusGo Travel<small>Bus tickets · Bangladesh</small></span></a>
    <p>Coaches between 16 cities, from Dhaka's terminals to Cox's Bazar beach and the Bandarban hills. Book in minutes, travel with an instant e-ticket.</p>
    <p>📞 <a href="tel:+8809612001133">09612-001133</a> · ✉️ <a href="mailto:support@busgo.travel">support@busgo.travel</a></p></div>
    <div><h4>Book</h4><ul><li><a href="buses.html">Search buses</a></li><li><a href="routes.html">Popular routes</a></li><li><a href="deals.html">Deals &amp; promo codes</a></li><li><a href="manage.html">Manage booking</a></li><li><a href="pricing.html">BusGo Club</a></li></ul></div>
    <div><h4>Company</h4><ul><li><a href="about.html">About BusGo</a></li><li><a href="contact.html">Contact us</a></li><li><a href="faq.html">FAQ</a></li><li><a href="dashboard.html">My dashboard</a></li><li><a href="signup.html">Create account</a></li></ul></div>
    <div><h4>Fare drops, weekly</h4><p class="small">The cheapest seats on your favourite routes, every Thursday morning.</p>
    <form id="newsletterForm"><label for="nlEmail" style="color:#fff">Email address</label>
    <div class="flex"><input id="nlEmail" type="email" placeholder="you@example.com" style="flex:1;min-width:170px"><button class="btn small" type="submit">Join</button></div>
    <p class="error" id="nlErr"></p></form></div></div>
    <div class="copy">© ${new Date().getFullYear()} BusGo Travel · Sayedabad, Dhaka · Fares in ৳, inclusive of tolls &amp; terminal charges</div></footer>`;
  const tb=$("#themeBtn");
  if(tb)tb.onclick=()=>{const next=store.get("busgo_theme","light")==="dark"?"light":"dark";store.set("busgo_theme",next);applyTheme();renderChrome()};
  const lo=$("#logoutBtn");
  if(lo)lo.onclick=()=>{store.set("busgo_session",null);toast("Logged out. See you on the road!");setTimeout(()=>location.href="index.html",500)};
  const nf=$("#newsletterForm");
  if(nf)nf.onsubmit=e=>{e.preventDefault();const em=$("#nlEmail").value.trim();
    if(!validEmail(em)){$("#nlErr").textContent="Please enter a valid email address.";return}
    const list=store.get("busgo_newsletter",[]);if(!list.includes(em))list.push(em);store.set("busgo_newsletter",list);
    $("#nlErr").textContent="";$("#nlEmail").value="";toast("You're on the list — first fare-drop email lands Thursday.")};
}
function fillCitySelect(sel,selected){if(!sel)return;sel.innerHTML=CITIES.map(c=>`<option value="${c.code}" ${c.code===selected?"selected":""}>${c.name}</option>`).join("")}
function goSearch(from,to,date,pax,type){
  if(from===to){toast("Departure and destination are the same city — pick two different cities.");return false}
  if(!date||date<todayISO()){toast("Please choose today or a future journey date.");return false}
  const recent=store.get("busgo_recent",[]).filter(r=>!(r.from===from&&r.to===to));
  recent.unshift({from,to,date,pax,type});store.set("busgo_recent",recent.slice(0,4));
  const q=new URLSearchParams({from,to,date,pax,type});
  location.href="buses.html?"+q.toString();return true;
}
function routeCard(from,to,img){
  const svc=servicesFor(from,to,todayISO(1),"Any coach");
  const cheapest=Math.min(...svc.map(s=>s.fare));
  const fastest=Math.min(...svc.map(s=>s.dur));
  const favs=store.get("busgo_favs",[]);const key=from+"-"+to;const isFav=favs.includes(key);
  return `<article class="card route-card"><img src="${img}" alt="${esc(cityByCode(to).name)}">
  <div class="pad"><div class="flex" style="justify-content:space-between"><b>${cityByCode(from).name} → ${cityByCode(to).name}</b>
  <button class="tab fav-btn" data-fav="${key}" title="Save to favourites" style="padding:4px 12px">${isFav?"♥ Saved":"♡ Save"}</button></div>
  <span class="muted small">${distanceKm(from,to)} km · from ${fmtDur(fastest)} · ${svc.length} coaches daily</span>
  <div class="fare"><span class="small muted">Fares from</span><span class="price">${taka(cheapest)}</span></div>
  <a class="btn small" href="buses.html?from=${from}&to=${to}&date=${todayISO(1)}&pax=1&type=Any+coach">See buses</a></div></article>`;
}
function bindFavButtons(scope){
  (scope||document).querySelectorAll(".fav-btn").forEach(b=>b.onclick=()=>{
    const favs=store.get("busgo_favs",[]);const k=b.dataset.fav;const i=favs.indexOf(k);
    if(i>=0){favs.splice(i,1);toast("Removed from favourites.")}else{favs.push(k);toast("Saved to favourites — find it in your dashboard.")}
    store.set("busgo_favs",favs);b.textContent=i>=0?"♡ Save":"♥ Saved";
  });
}
function copyText(text,msg){
  const done=()=>toast(msg||("Copied: "+text));
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(done).catch(()=>fallbackCopy(text,done));
  else fallbackCopy(text,done);
}
function fallbackCopy(text,done){const ta=document.createElement("textarea");ta.value=text;document.body.appendChild(ta);ta.select();try{document.execCommand("copy")}catch(e){}ta.remove();done()}
function animateCounters(){
  $$("[data-count]").forEach(el=>{
    const target=+el.dataset.count,suffix=el.dataset.suffix||"";let cur=0;const step=Math.max(1,Math.round(target/60));
    const tick=()=>{cur+=step;if(cur>=target)cur=target;el.textContent=cur.toLocaleString("en-IN")+suffix;if(cur<target)requestAnimationFrame(tick)};
    tick();
  });
}

/* ---- home ---- */
function initHome(){
  fillCitySelect($("#sFrom"),"DAC");fillCitySelect($("#sTo"),"CXB");
  const d=$("#sDate");d.min=todayISO();d.value=todayISO(1);
  $("#sSwap").onclick=()=>{const a=$("#sFrom").value;$("#sFrom").value=$("#sTo").value;$("#sTo").value=a;toast("Cities swapped.")};
  $("#searchBtn").onclick=()=>{
    if($("#sFrom").value===$("#sTo").value){$("#searchErr").textContent="Departure and destination are the same city.";return}
    $("#searchErr").textContent="";
    goSearch($("#sFrom").value,$("#sTo").value,d.value,$("#sPax").value,$("#sClass").value);
  };
  const recent=store.get("busgo_recent",[]);
  if(recent.length)$("#recentSearches").innerHTML=`<span class="small" style="color:#ffe0cd;font-weight:700">Recent:</span> `+
    recent.map(r=>`<button class="chip recent-chip" data-from="${r.from}" data-to="${r.to}">${cityByCode(r.from).name} → ${cityByCode(r.to).name}</button>`).join(" ");
  $$(".recent-chip").forEach(b=>b.onclick=()=>goSearch(b.dataset.from,b.dataset.to,todayISO(1),1,"Any coach"));
  const boardRoutes=[["DAC","CXB"],["DAC","SYL"],["DAC","CTG"],["DAC","RJH"],["DAC","KUA"],["DAC","BND"]];
  $("#liveBoard").innerHTML=boardRoutes.map(([f,t])=>{
    const svc=servicesFor(f,t,todayISO(),"Any coach").sort((a,b)=>a.dep-b.dep)[0];
    return `<div class="board-row"><span><b>${cityByCode(f).name} → ${cityByCode(t).name}</b><br><span class="small">${esc(svc.operator)} · ${svc.type}</span></span>
    <span class="time">${fmtTime(svc.dep)}</span><span class="badge good">${svc.seatsLeft} seats left</span>
    <a class="btn small" href="buses.html?from=${f}&to=${t}&date=${todayISO()}&pax=1&type=Any+coach">Book</a></div>`;
  }).join("");
  const popular=[["DAC","CXB","images/coxbazar.jpg"],["DAC","SYL","images/sylhet.jpg"],["DAC","CTG","images/citybus.jpg"],["DAC","BND","images/hills.jpg"],["DAC","KUA","images/coxbazar.jpg"],["DAC","RJH","images/river.jpg"],["DAC","KHL","images/river.jpg"],["DAC","NAR","images/dhaka.jpg"]];
  $("#homeRoutes").innerHTML=popular.map(([f,t,img])=>routeCard(f,t,img)).join("");
  bindFavButtons();
  const cheap=[];
  [["DAC","COM"],["DAC","MYM"],["DAC","NAR"],["DAC","JSR"]].forEach(([f,t])=>{
    const s=servicesFor(f,t,todayISO(2),"Non-AC").sort((a,b)=>a.fare-b.fare)[0];cheap.push({f,t,s});
  });
  $("#cheapRow").innerHTML=cheap.map(({f,t,s})=>`<article class="card"><span class="badge gold">Fare drop</span>
    <h3>${cityByCode(f).name} → ${cityByCode(t).name}</h3>
    <p class="muted small">${esc(s.operator)} · ${s.type} · departs ${fmtTime(s.dep)} · ${fmtDate(todayISO(2))}</p>
    <div class="fare flex" style="justify-content:space-between"><span class="price">${taka(s.fare)}</span>
    <a class="btn small" href="buses.html?from=${f}&to=${t}&date=${todayISO(2)}&pax=1&type=Non-AC">Grab seat</a></div></article>`).join("");
  const dests=[["CXB","images/coxbazar.jpg","120 km of beach, one night coach away"],["SYL","images/sylhet.jpg","Tea gardens & the Ratargul swamp forest"],["BND","images/hills.jpg","Cloud-level hills and hill-tribe markets"],["KUA","images/coxbazar.jpg","Sunrise and sunset over the same sea"],["TEK","images/coxbazar.jpg","Jetty for the Saint Martin ferry"],["RJH","images/river.jpg","Silk, mangoes and the Padma chars"]];
  $("#destGrid").innerHTML=dests.map(([c,img,note])=>`<article class="card route-card"><img src="${img}" alt="${esc(cityByCode(c).name)}">
    <div class="pad"><b>${cityByCode(c).name}</b><span class="muted small">${note}</span>
    <span class="small">From Dhaka · ${distanceKm("DAC",c)} km</span>
    <a class="btn small ghost mt" href="buses.html?from=DAC&to=${c}&date=${todayISO(1)}&pax=1&type=Any+coach">Buses to ${cityByCode(c).name}</a></div></article>`).join("");
  const testis=[
    ["Farhana Rahman","Dhaka → Cox's Bazar","Booked the night sleeper at 9 PM, boarded at Sayedabad at 11, woke up to the sea. The berth, blanket and charging point were exactly as listed."],
    ["Tanvir Ahmed","Dhaka → Sylhet","Changed my date from the manage page in two minutes when my meeting moved. Refund quote was clear before I confirmed anything."],
    ["Sharmin Akter","Khulna → Dhaka","Travelling with my mother, I picked the ladies seats up front and the Arambagh dropping point. The conductor had our names on his list."]];
  $("#testiGrid").innerHTML=testis.map(([n,r,t])=>`<article class="card"><div class="stars">★★★★★</div>
    <p class="testi">“${t}”</p><b>${n}</b><br><span class="muted small">${r}</span></article>`).join("");
  animateCounters();
}

/* ---- buses (results) ---- */
function initBuses(){
  const q=new URLSearchParams(location.search);
  let from=q.get("from")||"DAC",to=q.get("to")||"CXB",date=q.get("date")||todayISO(1);
  if(date<todayISO())date=todayISO();
  let pax=Math.min(6,Math.max(1,+q.get("pax")||1));
  let type=q.get("type")||"Any coach";
  fillCitySelect($("#mFrom"),from);fillCitySelect($("#mTo"),to);
  const md=$("#mDate");md.min=todayISO();md.value=date;$("#mPax").value=String(pax);$("#mClass").value=type;
  $("#mSwap").onclick=()=>{const a=$("#mFrom").value;$("#mFrom").value=$("#mTo").value;$("#mTo").value=a};
  $("#mSearch").onclick=()=>goSearch($("#mFrom").value,$("#mTo").value,md.value,$("#mPax").value,$("#mClass").value);
  $("#fOperator").innerHTML=OPERATORS.map(o=>`<label class="check"><input type="checkbox" class="f-op" value="${o.id}"> ${esc(o.name)}</label>`).join("");
  const amenList=["Wi-Fi","Charging point","Blanket","Snacks","Mineral water"];
  $("#fAmen").innerHTML=amenList.map(a=>`<label class="check"><input type="checkbox" class="f-amen" value="${a}"> ${a}</label>`).join("");
  function fareStrip(){
    const days=[];for(let i=0;i<7;i++){const d=todayISO(i);const svc=servicesFor(from,to,d,"Any coach");days.push({d,min:Math.min(...svc.map(s=>s.fare))})}
    const cheapest=Math.min(...days.map(x=>x.min));
    $("#fareStrip").innerHTML=days.map(x=>`<button class="fare-day ${x.d===date?"sel":""} ${x.min===cheapest?"cheapest":""}" data-date="${x.d}">
      <span class="small muted">${new Date(x.d+"T00:00:00").toLocaleDateString("en-GB",{weekday:"short"})}</span>
      <b>${new Date(x.d+"T00:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"})}</b>
      <span class="fp">${taka(x.min)}</span>${x.min===cheapest?'<br><span class="badge good">Cheapest</span>':""}</button>`).join("");
    $$(".fare-day").forEach(b=>b.onclick=()=>{date=b.dataset.date;md.value=date;fareStrip();render()});
  }
  function render(){
    let list=servicesFor(from,to,date,type);
    const ops=$$(".f-op:checked").map(x=>x.value);
    const types=$$(".f-type:checked").map(x=>x.value);
    const bands=$$(".f-band:checked").map(x=>x.value);
    const amens=$$(".f-amen:checked").map(x=>x.value);
    const maxPrice=+$("#fPrice").value;
    $("#fPriceVal").textContent=taka(maxPrice);
    list=list.filter(s=>
      (!ops.length||ops.includes(s.opId))&&
      (!types.length||types.includes(s.type))&&
      (!bands.length||bands.some(b=>{const[h1,h2]=b.split("-").map(Number);const h=Math.floor(s.dep/60)%24;return h>=h1&&h<h2}))&&
      s.fare<=maxPrice&&
      amens.every(a=>s.amen.includes(a))&&
      s.seatsLeft>=pax);
    const sort=$("#sortSel").value;
    if(sort==="cheap")list.sort((a,b)=>a.fare-b.fare);
    else if(sort==="fast")list.sort((a,b)=>a.dur-b.dur);
    else if(sort==="early")list.sort((a,b)=>a.dep-b.dep);
    else if(sort==="rated")list.sort((a,b)=>b.rating-a.rating||a.fare-b.fare);
    $("#resultMeta").innerHTML=`<b>${cityByCode(from).name} → ${cityByCode(to).name}</b> · ${fmtDate(date)} · ${pax} passenger${pax>1?"s":""} · ${list.length} coach${list.length===1?"":"es"} found`;
    if(!list.length){$("#results").innerHTML=`<div class="card empty"><div class="big">🚌</div><h3>No coaches match those filters</h3>
      <p>Try a higher fare limit or clear a filter or two — new seats open as counters release them.</p>
      <button class="btn" id="emptyClear">Clear all filters</button></div>`;
      $("#emptyClear").onclick=clearFilters;return}
    $("#results").innerHTML=list.map((s,i)=>`<article class="bus-card">
      <div class="bus-top"><div><b style="font-size:1.12rem">${esc(s.operator)}</b> <span class="badge">${s.type}</span>
      <span class="badge gold">★ ${s.rating} (${s.reviews.toLocaleString("en-IN")} reviews)</span>
      <div class="muted small">Coach ${s.coachNo} · ${coachByName(s.type).desc} · boarding ${cityByCode(from).points[0]}</div></div>
      <span class="badge ${s.seatsLeft<=6?"pink":"good"}">${s.seatsLeft} seats left</span></div>
      <div class="bus-times">
        <div><div class="t">${fmtTime(s.dep)}</div><div class="muted small">${cityByCode(from).name}<br>${fmtDate(date)}</div></div>
        <div class="dur">${fmtDur(s.dur)}<div class="line"></div>${s.km} km · 1 refreshment stop</div>
        <div><div class="t">${fmtTime(s.arr)}</div><div class="muted small">${cityByCode(to).name}${s.arr>=1440?"<br>next day":""}</div></div>
        <div class="farebox" style="text-align:right"><div class="price">${taka(s.fare)}</div>
        <div class="muted small">per seat · ${taka(s.fare*pax)} for ${pax}</div>
        <button class="btn small mt select-seat" data-i="${i}">Select seats</button></div>
      </div>
      <div class="amen">${s.amen.map(a=>`<span>✓ ${a}</span>`).join("")}</div>
    </article>`).join("");
    $$(".select-seat").forEach(b=>b.onclick=()=>{
      const s=list[+b.dataset.i];
      store.set("busgo_pending",{from,to,date,pax,...s});
      location.href="booking.html";
    });
  }
  function clearFilters(){
    $$(".f-op,.f-type,.f-band,.f-amen").forEach(x=>x.checked=false);
    $("#fPrice").value=6000;$("#sortSel").value="cheap";render();toast("Filters cleared.");
  }
  $("#clearFilters").onclick=clearFilters;
  $$(".f-op,.f-type,.f-band,.f-amen").forEach(x=>x.onchange=render);
  $("#fPrice").oninput=render;$("#sortSel").onchange=render;
  $("#saveRouteBtn").onclick=()=>{
    const routes=store.get("busgo_saved_routes",[]);
    if(routes.some(r=>r.from===from&&r.to===to)){toast("This route is already in your saved routes.");return}
    routes.push({from,to});store.set("busgo_saved_routes",routes);
    toast(`Saved ${cityByCode(from).name} → ${cityByCode(to).name} to your dashboard.`);
  };
  $("#alertBtn").onclick=()=>{
    const target=+$("#alertPrice").value;
    if(!target||target<100){toast("Enter a target fare of at least ৳100 for the price alert.");return}
    const alerts=store.get("busgo_alerts",[]);
    alerts.push({from,to,target,created:todayISO()});store.set("busgo_alerts",alerts);
    toast(`Price alert set: we'll flag ${cityByCode(from).name} → ${cityByCode(to).name} under ${taka(target)} in your dashboard.`);
  };
  fareStrip();render();
}

/* ---- booking ---- */
function seatLayout(type){
  const rows="ABCDEFGHIJ".split("");
  if(type==="Business Class")return rows.slice(0,8).map(r=>({row:r,seats:[r+"1",r+"2",null,r+"3"]}));
  if(type==="Sleeper")return rows.slice(0,8).map(r=>({row:r,seats:[r+"L1",r+"U1",null,r+"L2"]}));
  return rows.map(r=>({row:r,seats:[r+"1",r+"2",null,r+"3",r+"4"]}));
}
function initBooking(){
  const p=store.get("busgo_pending",null);
  const main=$("#bookMain");
  if(!p){main.innerHTML=`<div class="card empty"><div class="big">🎟️</div><h2>No coach selected yet</h2>
    <p>Search for your route first, then pick a coach to choose seats.</p><a class="btn" href="buses.html">Search buses</a></div>`;return}
  let pax=p.pax||1;
  const layout=seatLayout(p.type);
  const allSeats=layout.flatMap(r=>r.seats.filter(Boolean));
  const booked=new Set(allSeats.filter(s=>hashStr(p.from+p.to+p.date+p.opId+p.type+s)%10<3));
  const ladies=new Set(allSeats.slice(0,p.type==="Sleeper"?2:4));
  const selected=new Set();
  const user=currentUser();
  let promo=null,payMethod="bKash";
  const extras={meal:0,insurance:false,baggage:0};
  main.innerHTML=`
  <div class="section-head"><p class="eyebrow">Almost on board</p>
  <h2>${cityByCode(p.from).name} → ${cityByCode(p.to).name}</h2>
  <p class="muted">${esc(p.operator)} · ${p.type} · Coach ${p.coachNo} · ${fmtDate(p.date)} · departs ${fmtTime(p.dep)}, arrives ${fmtTime(p.arr)}${p.arr>=1440?" (next day)":""} · ${fmtDur(p.dur)}</p></div>
  <div class="seat-wrap"><div>
    <div class="card"><h3>1 · Choose your ${p.type==="Sleeper"?"berths":"seats"}</h3>
    <label>Passengers <select id="bkPax" style="width:auto;display:inline-block">${[1,2,3,4,5,6].map(n=>`<option ${n===pax?"selected":""}>${n}</option>`).join("")}</select></label>
    <div class="legend"><span><i style="background:#e9f8f1;border-color:var(--good)"></i>Available</span>
    <span><i style="background:var(--coral);border-color:#d94a28"></i>Selected</span>
    <span><i style="background:#e8e2ea;border-color:#c9bccf"></i>Booked</span>
    <span><i style="background:#fdeef4;border-color:var(--pink)"></i>Ladies ${p.type==="Sleeper"?"berths":"seats"}</span></div>
    <div class="coach"><div class="coach-front"><span>🚪 Entry</span><span>${p.type} · ${coachByName(p.type).layout}</span><span>🧑‍✈️ Driver</span></div>
    <div id="seatMap"></div>
    <p class="muted small" style="text-align:center">Front of coach at the top · window ${p.type==="Sleeper"?"berths":"seats"} on both sides</p></div>
    <p class="error" id="seatErr"></p></div>
    <div class="card mt"><h3>2 · Boarding &amp; dropping points</h3>
    <label>Boarding point in ${cityByCode(p.from).name}</label><select id="boardPoint"></select>
    <label>Dropping point in ${cityByCode(p.to).name}</label><select id="dropPoint"></select>
    <p class="muted small">Reach your boarding point 30 minutes early with your e-ticket reference and a photo ID.</p></div>
    <div class="card mt"><h3>3 · Passenger details</h3>
    <label>Lead passenger name</label><input id="bkName" placeholder="e.g. Farhana Rahman" value="${user?esc(user.name):""}">
    <label>Mobile number (ticket &amp; updates)</label><input id="bkMobile" placeholder="01XXXXXXXXX" value="${user?esc(user.mobile||""):""}">
    <label>Email for e-ticket</label><input id="bkEmail" type="email" placeholder="you@example.com" value="${user?esc(user.email):""}">
    <div id="savedPax"></div>
    <label class="check mt"><input type="checkbox" id="savePaxChk"> Save lead passenger for faster booking next time</label></div>
    <div class="card mt"><h3>4 · Extras</h3>
    <label>Refreshment meal (rice, chicken, salad &amp; water) — ৳250 each</label>
    <select id="exMeal">${[0,1,2,3,4,5,6].map(n=>`<option value="${n}">${n} meal${n===1?"":"s"}</option>`).join("")}</select>
    <label class="check mt"><input type="checkbox" id="exInsurance"> Travel insurance — ৳60 per passenger (delay, baggage &amp; medical cover)</label>
    <label>Extra baggage beyond 20 kg — ৳150 per bag</label>
    <select id="exBag">${[0,1,2,3,4].map(n=>`<option value="${n}">${n} extra bag${n===1?"":"s"}</option>`).join("")}</select></div>
    <div class="card mt"><h3>5 · Payment</h3>
    <div class="tabs" id="payTabs">${["bKash","Nagad","Card"].map(m=>`<button class="tab ${m==="bKash"?"sel":""}" data-pay="${m}">${m==="Card"?"💳 Card":m==="bKash"?"📱 bKash":"📱 Nagad"}</button>`).join("")}</div>
    <div id="payFields"></div>
    <p class="muted small">Payment is confirmed instantly and your e-ticket appears on the next screen. Card and PIN details are never stored.</p></div>
  </div>
  <aside class="card summary"><h3>Trip summary</h3><div id="sumBox"></div>
    <label>Promo code</label><div class="flex"><input id="promoInput" placeholder="BUS10" style="flex:1;text-transform:uppercase">
    <button class="btn small ghost" id="promoBtn">Apply</button></div>
    <p class="small" id="promoMsg"></p>
    <p class="small muted">Try BUS10, WELCOME500 or STUDENT15. <a href="deals.html">All deals</a></p>
    <button class="btn" id="payBtn" style="width:100%">Pay &amp; get e-ticket</button>
    <p class="error" id="payErr"></p>
    <p class="small muted">Free date change up to 12 hours before departure on BusGo Club. Cancellation refunds follow the policy in <a href="faq.html">FAQ</a>.</p>
  </aside></div>
  <div id="ticketBox" class="mt"></div>`;
  const bp=$("#boardPoint"),dp=$("#dropPoint");
  bp.innerHTML=cityByCode(p.from).points.map((pt,i)=>`<option value="${esc(pt)}">${esc(pt)} — ${fmtTime(p.dep+i*15)}</option>`).join("");
  dp.innerHTML=cityByCode(p.to).points.map((pt,i)=>`<option value="${esc(pt)}">${esc(pt)} — ${fmtTime(p.arr+i*10)}</option>`).join("");
  const saved=store.get("busgo_saved_passengers",[]);
  if(saved.length)$("#savedPax").innerHTML=`<label>Saved passengers</label><div class="flex">`+
    saved.map((s,i)=>`<button class="tab saved-pax" data-i="${i}">${esc(s.name)}</button>`).join("")+`</div>`;
  $$(".saved-pax").forEach(b=>b.onclick=()=>{const s=saved[+b.dataset.i];$("#bkName").value=s.name;$("#bkMobile").value=s.mobile;toast("Passenger details filled in.")});
  function renderSeats(){
    $("#seatMap").innerHTML=layout.map(r=>`<div class="seat-row">`+r.seats.map(s=>{
      if(!s)return `<span class="aisle">·</span>`;
      const cls=["seat",p.type==="Sleeper"?"berth":"",booked.has(s)?"booked":"",ladies.has(s)?"ladies":"",selected.has(s)?"selected":""].join(" ");
      return `<button class="${cls}" data-seat="${s}" ${booked.has(s)?"disabled":""} title="${ladies.has(s)?"Ladies ":""}${p.type==="Sleeper"?"Berth":"Seat"} ${s}${booked.has(s)?" (booked)":""}">${s}</button>`;
    }).join("")+`</div>`).join("");
    $$("#seatMap .seat:not(.booked)").forEach(b=>b.onclick=()=>{
      const s=b.dataset.seat;
      if(selected.has(s))selected.delete(s);
      else if(selected.size>=pax){$("#seatErr").textContent=`You have ${pax} passenger${pax>1?"s":""} — deselect a seat or increase passengers.`;return}
      else selected.add(s);
      $("#seatErr").textContent="";renderSeats();renderSummary();
    });
  }
  function totals(){
    const fare=p.fare*pax;
    const ex=extras.meal*250+(extras.insurance?60*pax:0)+extras.baggage*150;
    const discount=promo?PROMOS[promo].calc(fare):0;
    return {fare,ex,discount,total:fare+ex-discount};
  }
  function renderSummary(){
    const t=totals();
    $("#sumBox").innerHTML=`
    <div class="sum-row"><span>${esc(p.operator)} · ${p.type}</span><b>${fmtTime(p.dep)}</b></div>
    <div class="sum-row"><span>${cityByCode(p.from).name} → ${cityByCode(p.to).name}</span><span>${fmtDate(p.date)}</span></div>
    <div class="sum-row"><span>Seats (${selected.size}/${pax})</span><b>${selected.size?[...selected].sort().join(", "):"Not chosen"}</b></div>
    <div class="sum-row"><span>Fare ${taka(p.fare)} × ${pax}</span><span>${taka(t.fare)}</span></div>
    ${t.ex?`<div class="sum-row"><span>Extras</span><span>${taka(t.ex)}</span></div>`:""}
    ${t.discount?`<div class="sum-row"><span>Promo ${promo}</span><span class="success">−${taka(t.discount)}</span></div>`:""}
    <div class="sum-row total"><span>Total payable</span><span>${taka(t.total)}</span></div>
    <p class="small muted">You will earn <b>${Math.round(t.total/20)} GoPoints</b> on this trip.</p>`;
    $("#payBtn").textContent=`Pay ${taka(t.total)} & get e-ticket`;
  }
  function renderPayFields(){
    const box=$("#payFields");
    if(payMethod==="Card")box.innerHTML=`
      <label>Card number</label><input id="cardNo" inputmode="numeric" placeholder="1234 5678 9012 3456" maxlength="19">
      <div class="flex"><div style="flex:1"><label>Expiry (MM/YY)</label><input id="cardExp" placeholder="08/28" maxlength="5"></div>
      <div style="flex:1"><label>CVV</label><input id="cardCvv" type="password" inputmode="numeric" placeholder="123" maxlength="4"></div></div>
      <label>Name on card</label><input id="cardName" placeholder="As printed on the card">`;
    else box.innerHTML=`
      <label>${payMethod} account number</label><input id="walletNo" inputmode="numeric" placeholder="01XXXXXXXXX" maxlength="11">
      <label>${payMethod} PIN</label><input id="walletPin" type="password" inputmode="numeric" placeholder="4–5 digit PIN" maxlength="5">
      <p class="muted small">A payment request will be confirmed against this ${payMethod} account.</p>`;
  }
  $$("#payTabs .tab").forEach(b=>b.onclick=()=>{payMethod=b.dataset.pay;$$("#payTabs .tab").forEach(x=>x.classList.toggle("sel",x===b));renderPayFields()});
  $("#bkPax").onchange=e=>{pax=+e.target.value;while(selected.size>pax)selected.delete([...selected].pop());renderSeats();renderSummary()};
  $("#exMeal").onchange=e=>{extras.meal=+e.target.value;renderSummary()};
  $("#exInsurance").onchange=e=>{extras.insurance=e.target.checked;renderSummary()};
  $("#exBag").onchange=e=>{extras.baggage=+e.target.value;renderSummary()};
  $("#promoBtn").onclick=()=>{
    const code=$("#promoInput").value.trim().toUpperCase();const msg=$("#promoMsg");
    if(!PROMOS[code]){promo=null;msg.innerHTML=`<span class="error">That code is not valid. Check Deals for current codes.</span>`;renderSummary();return}
    const disc=PROMOS[code].calc(p.fare*pax);
    if(disc<=0){promo=null;msg.innerHTML=`<span class="error">${code} needs a fare over ৳1,500 on this trip.</span>`;renderSummary();return}
    promo=code;msg.innerHTML=`<span class="success">✓ ${code} applied — ${PROMOS[code].label}, saving ${taka(disc)}.</span>`;renderSummary();
  };
  $("#payBtn").onclick=()=>{
    const err=$("#payErr");err.textContent="";
    const name=$("#bkName").value.trim(),mobile=$("#bkMobile").value.trim(),email=$("#bkEmail").value.trim();
    if(selected.size<pax){err.textContent=`Please select ${pax} seat${pax>1?"s":""} (${selected.size} chosen so far).`;window.scrollTo({top:0,behavior:"smooth"});return}
    if(name.length<3){err.textContent="Please enter the lead passenger's full name.";return}
    if(!validMobile(mobile)){err.textContent="Please enter a valid 11-digit mobile number starting 01.";return}
    if(!validEmail(email)){err.textContent="Please enter a valid email for the e-ticket.";return}
    if(payMethod==="Card"){
      const no=$("#cardNo").value.replace(/\s/g,""),exp=$("#cardExp").value.trim(),cvv=$("#cardCvv").value.trim();
      if(!/^\d{15,16}$/.test(no)){err.textContent="Card number must be 15–16 digits.";return}
      const m=exp.match(/^(\d{2})\/(\d{2})$/);
      if(!m||+m[1]<1||+m[1]>12){err.textContent="Expiry must be MM/YY.";return}
      const expDate=new Date(2000+ +m[2],+m[1],0);
      if(expDate<new Date()){err.textContent="That card has expired.";return}
      if(!/^\d{3,4}$/.test(cvv)){err.textContent="CVV must be 3–4 digits.";return}
      if($("#cardName").value.trim().length<3){err.textContent="Please enter the name on the card.";return}
    }else{
      if(!validMobile($("#walletNo").value.trim())){err.textContent=`Enter a valid 11-digit ${payMethod} number.`;return}
      if(!/^\d{4,5}$/.test($("#walletPin").value.trim())){err.textContent=`${payMethod} PIN must be 4–5 digits.`;return}
    }
    const t=totals();
    const ref="BG-"+Array.from({length:6},()=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random()*32)]).join("");
    const booking={ref,from:p.from,to:p.to,date:p.date,dep:p.dep,arr:p.arr,dur:p.dur,operator:p.operator,opId:p.opId,type:p.type,coachNo:p.coachNo,
      seats:[...selected].sort(),pax,board:bp.value,drop:dp.value,name,mobile,email,fare:p.fare,extras:{...extras},promo,discount:t.discount,total:t.total,
      payMethod,status:"Confirmed",points:Math.round(t.total/20),bookedAt:new Date().toISOString(),owner:user?user.email:email};
    const bookings=store.get("busgo_bookings",[]);bookings.unshift(booking);store.set("busgo_bookings",bookings);
    if(user){const pts=store.get("busgo_points",{});pts[user.email]=(pts[user.email]||0)+booking.points;store.set("busgo_points",pts)}
    if($("#savePaxChk").checked){
      const list=store.get("busgo_saved_passengers",[]);
      if(!list.some(s=>s.mobile===mobile))list.push({name,mobile});
      store.set("busgo_saved_passengers",list);
    }
    store.set("busgo_pending",null);
    $("#ticketBox").innerHTML=ticketHTML(booking)+`
      <div class="flex mt no-print"><button class="btn" onclick="window.print()">🖨️ Print e-ticket</button>
      <a class="btn ghost" href="manage.html">Manage this booking</a>
      <a class="btn ghost" href="dashboard.html">Go to dashboard</a></div>`;
    toast(`Booking confirmed — reference ${ref}. E-ticket sent to ${email}.`);
    $("#ticketBox").scrollIntoView({behavior:"smooth"});
  };
  renderSeats();renderSummary();renderPayFields();
}
function ticketHTML(b){
  return `<div class="ticket"><div class="ticket-head">
    <div><span class="eyebrow">BusGo Travel e-ticket</span><div class="ref">${esc(b.ref)}</div></div>
    <span class="badge ${b.status==="Confirmed"?"good":"pink"}" style="font-size:.9rem">${esc(b.status)}</span></div>
    <div class="kv">
      <div><span>Passenger</span><b>${esc(b.name)}</b></div>
      <div><span>Route</span><b>${cityByCode(b.from).name} → ${cityByCode(b.to).name}</b></div>
      <div><span>Operator · Coach</span><b>${esc(b.operator)} · ${esc(b.type)} · ${esc(b.coachNo)}</b></div>
      <div><span>Date</span><b>${fmtDate(b.date)}</b></div>
      <div><span>Departs</span><b>${fmtTime(b.dep)}</b></div>
      <div><span>Arrives</span><b>${fmtTime(b.arr)}${b.arr>=1440?" (next day)":""}</b></div>
      <div><span>Seats</span><b>${b.seats.join(", ")}</b></div>
      <div><span>Boarding</span><b>${esc(b.board)}</b></div>
      <div><span>Dropping</span><b>${esc(b.drop)}</b></div>
      <div><span>Paid via</span><b>${esc(b.payMethod)} · ${taka(b.total)}</b></div>
      <div><span>Mobile</span><b>${esc(b.mobile)}</b></div>
      <div><span>GoPoints earned</span><b>${b.points}</b></div>
    </div><div class="barcode"></div>
    <p class="muted small">Show this reference with a photo ID at the counter 30 minutes before departure. Keep your mobile reachable for delay updates.</p></div>`;
}

/* ---- manage ---- */
function refundQuote(b){
  const depAt=new Date(b.date+"T00:00:00").getTime()+b.dep*60000;
  const hours=(depAt-Date.now())/3600000;
  let pct=0;if(hours>48)pct=90;else if(hours>24)pct=75;else if(hours>12)pct=50;else if(hours>6)pct=25;
  return {hours,pct,amount:Math.round(b.total*pct/100)};
}
function initManage(){
  const bookings=store.get("busgo_bookings",[]);
  if(bookings.length)$("#mgHint").innerHTML=`Your most recent reference on this device: <button class="tab" id="mgFill">${esc(bookings[0].ref)}</button> — tap to fill.`;
  const fill=$("#mgFill");
  if(fill)fill.onclick=()=>{$("#mgRef").value=bookings[0].ref;$("#mgMobile").value=bookings[0].mobile;toast("Reference and mobile filled in.")};
  function show(b){
    const q=refundQuote(b);
    const canChange=b.status==="Confirmed"&&b.date>=todayISO();
    $("#mgResult").innerHTML=ticketHTML(b)+`
    <div class="card mt no-print"><h3>Change or cancel</h3>
    ${b.status!=="Confirmed"?`<p class="muted">This booking is ${esc(b.status.toLowerCase())} and can no longer be changed. <a href="buses.html">Book a new trip</a>.</p>`:`
    <p>Cancelling now (${q.hours>0?Math.floor(q.hours)+" hours before departure":"after departure time"}) refunds
    <b>${q.pct}% = ${taka(q.amount)}</b> to your ${esc(b.payMethod)} account within 3–5 working days.
    Policy: over 48h 90% · 24–48h 75% · 12–24h 50% · 6–12h 25% · under 6h no refund.</p>
    <div class="flex"><label style="margin:0">New date <input type="date" id="mgNewDate" min="${todayISO()}" value="${todayISO(1)}" style="width:auto;display:inline-block"></label>
    <button class="btn ghost" id="mgChange">Change date (৳100 fee)</button>
    <button class="btn plum" id="mgCancel">Cancel &amp; refund ${taka(q.amount)}</button>
    <button class="btn ghost" onclick="window.print()">🖨️ Print ticket</button></div>
    <p class="error" id="mgActErr"></p>`}
    </div>`;
    if(!canChange)return;
    $("#mgChange").onclick=()=>{
      const nd=$("#mgNewDate").value;
      if(!nd||nd<todayISO()){$("#mgActErr").textContent="Choose today or a future date.";return}
      if(nd===b.date){$("#mgActErr").textContent="That is the same date as your current booking.";return}
      const all=store.get("busgo_bookings",[]);const rec=all.find(x=>x.ref===b.ref);
      rec.date=nd;rec.total+=100;store.set("busgo_bookings",all);
      toast(`Date changed to ${fmtDate(nd)}. ৳100 change fee added — new total ${taka(rec.total)}.`);
      show(rec);
    };
    $("#mgCancel").onclick=()=>{
      if(!confirm(`Cancel booking ${b.ref} and refund ${taka(q.amount)} (${q.pct}%)?`))return;
      const all=store.get("busgo_bookings",[]);const rec=all.find(x=>x.ref===b.ref);
      rec.status="Cancelled";rec.refund=q.amount;store.set("busgo_bookings",all);
      toast(`Booking ${b.ref} cancelled. ${taka(q.amount)} refund is on its way to your ${b.payMethod} account.`);
      show(rec);
    };
  }
  $("#mgBtn").onclick=()=>{
    const ref=$("#mgRef").value.trim().toUpperCase(),mobile=$("#mgMobile").value.trim();
    if(!/^BG-[A-Z0-9]{6}$/.test(ref)){$("#mgErr").textContent="Reference looks like BG-XXXXXX — check your e-ticket.";return}
    if(!validMobile(mobile)){$("#mgErr").textContent="Enter the 11-digit mobile used for the booking.";return}
    const b=store.get("busgo_bookings",[]).find(x=>x.ref===ref&&x.mobile===mobile);
    if(!b){$("#mgErr").textContent="No booking matches that reference and mobile on this device. Check both and try again, or call 09612-001133.";$("#mgResult").innerHTML="";return}
    $("#mgErr").textContent="";show(b);
  };
}

/* ---- routes ---- */
function initRoutes(){
  const popular=[["DAC","CXB","images/coxbazar.jpg"],["DAC","SYL","images/sylhet.jpg"],["DAC","CTG","images/citybus.jpg"],["DAC","BND","images/hills.jpg"],
    ["DAC","KUA","images/coxbazar.jpg"],["DAC","RJH","images/river.jpg"],["DAC","KHL","images/river.jpg"],["DAC","BSL","images/river.jpg"],
    ["DAC","RGP","images/greenhills.jpg"],["DAC","TEK","images/coxbazar.jpg"],["CTG","CXB","images/coxbazar.jpg"],["DAC","NAR","images/dhaka.jpg"]];
  $("#popularRoutes").innerHTML=popular.map(([f,t,img])=>routeCard(f,t,img)).join("");
  bindFavButtons();
  function renderTerminals(filter){
    const list=CITIES.filter(c=>!filter||(c.name+" "+c.terminal+" "+c.note).toLowerCase().includes(filter.toLowerCase()));
    $("#terminalGrid").innerHTML=list.length?list.map(c=>`<article class="card route-card"><img src="${c.img}" alt="${esc(c.name)}">
      <div class="pad"><b>${c.name}</b><span class="badge">${esc(c.terminal)}</span>
      <span class="muted small">${esc(c.note)}</span>
      <span class="small">Boarding: ${c.points.join(" · ")}</span>
      <div class="flex mt"><a class="btn small" href="buses.html?from=DAC&to=${c.code}&date=${todayISO(1)}&pax=1&type=Any+coach">Dhaka → ${c.name}</a>
      <a class="btn small ghost" href="buses.html?from=${c.code}&to=DAC&date=${todayISO(1)}&pax=1&type=Any+coach">${c.name} → Dhaka</a></div>
      </div></article>`).join("")
      :`<div class="card empty"><div class="big">🔍</div><h3>No city matches “${esc(filter)}”</h3><p>Try Dhaka, Sylhet, Cox's Bazar or Narail.</p></div>`;
  }
  renderTerminals("");
  $("#routeSearch").oninput=e=>renderTerminals(e.target.value.trim());
}

/* ---- deals ---- */
function initDeals(){
  const deals=[
    {code:"BUS10",title:"10% off every coach",body:"Up to ৳300 off any AC, Non-AC, Business or Sleeper fare, every day of the week.",tag:"Most used"},
    {code:"WELCOME500",title:"৳500 off your first long trip",body:"Flat ৳500 off fares over ৳1,500 — perfect for Cox's Bazar, Bandarban and Teknaf runs.",tag:"New travellers"},
    {code:"STUDENT15",title:"15% student discount",body:"Up to ৳400 off with a student ID shown at boarding. Weekday and weekend departures included.",tag:"Students"}];
  $("#dealGrid").innerHTML=deals.map(d=>`<article class="card"><span class="badge gold">${d.tag}</span>
    <h3>${d.title}</h3><p class="muted">${d.body}</p>
    <div class="flex"><span class="badge" style="font-size:1rem;padding:8px 16px">${d.code}</span>
    <button class="btn small copy-code" data-code="${d.code}">Copy code</button></div>
    <p class="small muted mt">Paste it in the promo box on the booking page before paying.</p></article>`).join("");
  $$(".copy-code").forEach(b=>b.onclick=()=>copyText(b.dataset.code,`Promo code ${b.dataset.code} copied — paste it at booking.`));
  const rows=[];
  [["DAC","COM"],["DAC","MYM"],["DAC","NAR"],["DAC","JSR"],["DAC","BOG"],["DAC","CTG"],["DAC","SYL"],["DAC","CXB"]].forEach(([f,t])=>{
    const s=servicesFor(f,t,todayISO(2),"Any coach").sort((a,b)=>a.fare-b.fare)[0];rows.push({f,t,s});
  });
  rows.sort((a,b)=>a.s.fare-b.s.fare);
  $("#cheapGrid").innerHTML=rows.map(({f,t,s})=>`<article class="card"><b>${cityByCode(f).name} → ${cityByCode(t).name}</b>
    <p class="muted small">${esc(s.operator)} · ${s.type} · ${fmtDate(todayISO(2))} · departs ${fmtTime(s.dep)}</p>
    <div class="flex" style="justify-content:space-between"><span class="price">${taka(s.fare)}</span>
    <a class="btn small" href="buses.html?from=${f}&to=${t}&date=${todayISO(2)}&pax=1&type=Any+coach">Book</a></div></article>`).join("");
}

/* ---- pricing / BusGo Club ---- */
const PLANS=[
 {id:"go",name:"Go",monthly:0,yearly:0,tag:"For occasional trips",features:["Book any coach, any day","Instant e-ticket & SMS updates","GoPoints on every trip","Standard cancellation policy"]},
 {id:"plus",name:"Go Plus",monthly:299,yearly:2990,tag:"For monthly travellers",pop:true,features:["Everything in Go","5% off every fare, automatically","Free date change up to 12h before","Priority counter & helpline","Double GoPoints on weekends"]},
 {id:"pro",name:"Go Pro",monthly:599,yearly:5990,tag:"For road warriors & families",features:["Everything in Go Plus","10% off every fare, automatically","Free cancellation up to 24h before","Lounge access at Sayedabad & Gabtoli","4× GoPoints, birthday trip free seat draw"]}];
function initPricing(){
  let bill="monthly";
  const user=currentUser();
  const current=store.get("busgo_club",{});
  function render(){
    $("#planGrid").innerHTML=PLANS.map(p=>{
      const price=bill==="monthly"?p.monthly:p.yearly;
      const mine=user&&current[user.email]===p.id;
      return `<article class="card plan ${p.pop?"pop":""}">${p.pop?'<span class="badge" style="align-self:flex-start">Most popular</span>':""}
      <h3>BusGo ${p.name}</h3><p class="muted">${p.tag}</p>
      <div><span class="amount">${price===0?"Free":taka(price)}</span> <span class="muted">${price===0?"forever":"/ "+(bill==="monthly"?"month":"year")}</span></div>
      ${bill==="yearly"&&price?`<p class="small success">Two months free versus monthly billing.</p>`:""}
      <ul>${p.features.map(f=>`<li>${f}</li>`).join("")}</ul>
      <button class="btn ${p.pop?"":"ghost"} plan-btn" data-plan="${p.id}" ${mine?"disabled":""}>${mine?"✓ Your current plan":price===0?"Start free":"Choose "+p.name}</button></article>`;
    }).join("");
    $$(".plan-btn").forEach(b=>b.onclick=()=>checkout(PLANS.find(p=>p.id===b.dataset.plan)));
  }
  function checkout(plan){
    if(!user){toast("Log in first so your BusGo Club plan is saved to your account.");setTimeout(()=>location.href="login.html",700);return}
    const base=bill==="monthly"?plan.monthly:plan.yearly;
    $("#checkoutBox").innerHTML=`<div class="card mt"><h3>Join BusGo ${plan.name} — ${bill} billing</h3>
    <div class="sum-row"><span>BusGo ${plan.name} (${bill})</span><span>${taka(base)}</span></div>
    <div class="sum-row"><span>Promo discount</span><span class="success" id="clubDisc">−${taka(0)}</span></div>
    <div class="sum-row total"><span>Total today</span><span id="clubTotal">${taka(base)}</span></div>
    <label>Promo code</label><div class="flex"><input id="clubPromo" placeholder="BUS10" style="flex:1;text-transform:uppercase">
    <button class="btn small ghost" id="clubPromoBtn">Apply</button></div><p class="small" id="clubPromoMsg"></p>
    <label>bKash / Nagad number</label><input id="clubWallet" placeholder="01XXXXXXXXX" maxlength="11">
    <p class="error" id="clubErr"></p>
    <button class="btn" id="clubPay">Confirm ${plan.name}</button>
    <p class="small muted">Cancel anytime from your dashboard; benefits run to the end of the paid period.</p></div>`;
    let total=base;
    $("#clubPromoBtn").onclick=()=>{
      const code=$("#clubPromo").value.trim().toUpperCase();
      if(!PROMOS[code]){$("#clubPromoMsg").innerHTML='<span class="error">That code is not valid.</span>';return}
      const disc=Math.min(base,PROMOS[code].calc(base)||Math.round(base*.1));
      total=base-disc;$("#clubDisc").textContent="−"+taka(disc);$("#clubTotal").textContent=taka(total);
      $("#clubPromoMsg").innerHTML=`<span class="success">✓ ${code} applied.</span>`;
    };
    $("#clubPay").onclick=()=>{
      if(base>0&&!validMobile($("#clubWallet").value.trim())){$("#clubErr").textContent="Enter a valid 11-digit bKash or Nagad number.";return}
      const club=store.get("busgo_club",{});club[user.email]=plan.id;store.set("busgo_club",club);
      $("#checkoutBox").innerHTML=`<div class="card mt"><h3>🎉 Welcome to BusGo ${plan.name}, ${esc(user.name.split(" ")[0])}!</h3>
      <p>Your benefits are active now${base?` — ${taka(total)} charged for ${bill} billing`:""}. Fare discounts apply automatically at booking.</p>
      <div class="flex"><a class="btn" href="buses.html">Book with ${plan.name}</a><a class="btn ghost" href="dashboard.html">View dashboard</a></div></div>`;
      toast(`BusGo ${plan.name} activated.`);
      render();
    };
    $("#checkoutBox").scrollIntoView({behavior:"smooth"});
  }
  $$("#billSwitch button").forEach(b=>b.onclick=()=>{bill=b.dataset.bill;$$("#billSwitch button").forEach(x=>x.classList.toggle("sel",x===b));render()});
  render();
}

/* ---- dashboard ---- */
function initDashboard(){
  const user=currentUser();const main=$("#dashMain");
  if(!user){main.innerHTML=`<div class="card empty"><div class="big">👋</div><h2>Log in to see your dashboard</h2>
    <p>Your bookings, GoPoints, saved routes and price alerts live here.</p>
    <div class="flex" style="justify-content:center"><a class="btn" href="login.html">Log in</a><a class="btn ghost" href="signup.html">Create account</a></div></div>`;return}
  const bookings=store.get("busgo_bookings",[]).filter(b=>b.owner===user.email||b.email===user.email);
  const points=(store.get("busgo_points",{}))[user.email]||0;
  const clubId=(store.get("busgo_club",{}))[user.email]||"go";
  const club=PLANS.find(p=>p.id===clubId)||PLANS[0];
  const routes=store.get("busgo_saved_routes",[]);
  const passengers=store.get("busgo_saved_passengers",[]);
  const alerts=store.get("busgo_alerts",[]);
  const favs=store.get("busgo_favs",[]);
  main.innerHTML=`
  <div class="section-head"><p class="eyebrow">My BusGo</p><h2>Assalamu alaikum, ${esc(user.name.split(" ")[0])} 👋</h2>
  <p class="muted">BusGo ${club.name} member · ${esc(user.email)} · ${esc(user.mobile||"")}</p></div>
  <div class="dash-grid">
    <div class="dash-stat"><b>${bookings.filter(b=>b.status==="Confirmed").length}</b><span>Upcoming / confirmed trips</span></div>
    <div class="dash-stat"><b>${points.toLocaleString("en-IN")}</b><span>GoPoints balance (≈ ${taka(points)} off fares)</span></div>
    <div class="dash-stat"><b>${routes.length+favs.length}</b><span>Saved &amp; favourite routes</span></div>
    <div class="dash-stat"><b>${alerts.length}</b><span>Active price alerts</span></div>
  </div>
  <div class="two-col"><div>
    <div class="card"><h3>My bookings</h3><div id="dashBookings">
    ${bookings.length?bookings.map(b=>`<div class="board-row" style="border-color:var(--line)">
      <span><b style="color:var(--ink)">${cityByCode(b.from).name} → ${cityByCode(b.to).name}</b><br>
      <span class="muted small">${esc(b.ref)} · ${fmtDate(b.date)} · ${fmtTime(b.dep)} · seats ${b.seats.join(", ")} · ${esc(b.operator)}</span></span>
      <span class="badge ${b.status==="Confirmed"?"good":"pink"}">${esc(b.status)}</span>
      <a class="btn small ghost" href="manage.html">Manage</a></div>`).join("")
      :`<p class="muted">No trips yet — your next journey starts with a search.</p><a class="btn" href="buses.html">Search buses</a>`}
    </div></div>
    <div class="card mt"><h3>Saved routes &amp; favourites</h3>
    ${routes.length||favs.length?`<div class="flex">${routes.map((r,i)=>`<span class="badge" style="font-size:.9rem;padding:8px 14px">
      <a href="buses.html?from=${r.from}&to=${r.to}&date=${todayISO(1)}&pax=1&type=Any+coach">${cityByCode(r.from).name} → ${cityByCode(r.to).name}</a>
      <button class="del-route" data-i="${i}" title="Remove" style="border:0;background:none;cursor:pointer;color:var(--bad);font-weight:900">✕</button></span>`).join("")}
      ${favs.map(k=>{const[f,t]=k.split("-");return `<span class="badge gold" style="font-size:.9rem;padding:8px 14px">♥ <a href="buses.html?from=${f}&to=${t}&date=${todayISO(1)}&pax=1&type=Any+coach">${cityByCode(f).name} → ${cityByCode(t).name}</a></span>`}).join("")}</div>`
      :`<p class="muted">Save a route from the results page, or tap ♡ on any route card.</p>`}
    </div>
    <div class="card mt"><h3>Price alerts</h3>
    ${alerts.length?alerts.map((a,i)=>{const s=servicesFor(a.from,a.to,todayISO(1),"Any coach").sort((x,y)=>x.fare-y.fare)[0];
      const hit=s.fare<=a.target;
      return `<div class="board-row" style="border-color:var(--line)"><span><b style="color:var(--ink)">${cityByCode(a.from).name} → ${cityByCode(a.to).name}</b><br>
      <span class="muted small">Target ${taka(a.target)} · cheapest tomorrow ${taka(s.fare)}</span></span>
      <span class="badge ${hit?"good":"gold"}">${hit?"✓ Below target — book now":"Watching"}</span>
      <button class="tab del-alert" data-i="${i}">Remove</button></div>`}).join("")
      :`<p class="muted">Set a target fare on the results page and we will watch it here.</p>`}
    </div>
  </div><div>
    <div class="card"><h3>Saved passengers</h3>
    ${passengers.length?passengers.map((s,i)=>`<div class="board-row" style="border-color:var(--line)">
      <span><b style="color:var(--ink)">${esc(s.name)}</b><br><span class="muted small">${esc(s.mobile)}</span></span>
      <button class="tab del-pax" data-i="${i}">Remove</button></div>`).join(""):`<p class="muted">Tick “save lead passenger” at booking to add people here.</p>`}
    <label>Name</label><input id="dpName" placeholder="Passenger name">
    <label>Mobile</label><input id="dpMobile" placeholder="01XXXXXXXXX">
    <button class="btn small mt" id="dpAdd">Add passenger</button><p class="error" id="dpErr"></p></div>
    <div class="card mt"><h3>Profile settings</h3>
    <label>Full name</label><input id="pfName" value="${esc(user.name)}">
    <label>Mobile</label><input id="pfMobile" value="${esc(user.mobile||"")}">
    <label>Email</label><input value="${esc(user.email)}" disabled>
    <button class="btn small mt" id="pfSave">Save profile</button><p class="error" id="pfErr"></p>
    <hr style="border:0;border-top:1px solid var(--line);margin:20px 0">
    <h3>BusGo Club</h3><p class="muted">Current plan: <b>BusGo ${club.name}</b></p>
    <a class="btn small ghost" href="pricing.html">Compare plans</a></div>
    <div class="card mt"><h3>GoPoints</h3>
    <p>You earn 1 GoPoint for every ৳20 of fare. <b>${points.toLocaleString("en-IN")} points</b> is worth about <b>${taka(points)}</b> off a future trip — mention your reference at any BusGo counter to redeem.</p>
    <a class="btn small" href="deals.html">See today's deals</a></div>
  </div></div>`;
  $$(".del-route").forEach(b=>b.onclick=()=>{const r=store.get("busgo_saved_routes",[]);r.splice(+b.dataset.i,1);store.set("busgo_saved_routes",r);toast("Saved route removed.");initDashboard()});
  $$(".del-alert").forEach(b=>b.onclick=()=>{const r=store.get("busgo_alerts",[]);r.splice(+b.dataset.i,1);store.set("busgo_alerts",r);toast("Price alert removed.");initDashboard()});
  $$(".del-pax").forEach(b=>b.onclick=()=>{const r=store.get("busgo_saved_passengers",[]);r.splice(+b.dataset.i,1);store.set("busgo_saved_passengers",r);toast("Passenger removed.");initDashboard()});
  $("#dpAdd").onclick=()=>{
    const name=$("#dpName").value.trim(),mobile=$("#dpMobile").value.trim();
    if(name.length<3){$("#dpErr").textContent="Enter the passenger's full name.";return}
    if(!validMobile(mobile)){$("#dpErr").textContent="Enter a valid 11-digit mobile number.";return}
    const list=store.get("busgo_saved_passengers",[]);list.push({name,mobile});store.set("busgo_saved_passengers",list);
    toast(`${name} saved for faster booking.`);initDashboard();
  };
  $("#pfSave").onclick=()=>{
    const name=$("#pfName").value.trim(),mobile=$("#pfMobile").value.trim();
    if(name.length<3){$("#pfErr").textContent="Name must be at least 3 characters.";return}
    if(!validMobile(mobile)){$("#pfErr").textContent="Enter a valid 11-digit mobile number.";return}
    const users=store.get("busgo_users",[]);const rec=users.find(u=>u.email===user.email);
    rec.name=name;rec.mobile=mobile;store.set("busgo_users",users);
    toast("Profile updated.");renderChrome();initDashboard();
  };
}

/* ---- auth ---- */
function initSignup(){
  $("#signupForm").onsubmit=async e=>{
    e.preventDefault();
    const name=$("#suName").value.trim(),email=$("#suEmail").value.trim().toLowerCase(),
          mobile=$("#suMobile").value.trim(),pw=$("#suPass").value,pw2=$("#suPass2").value,err=$("#suErr");
    if(name.length<3){err.textContent="Please enter your full name.";return}
    if(!validEmail(email)){err.textContent="Please enter a valid email address.";return}
    if(!validMobile(mobile)){err.textContent="Please enter a valid 11-digit mobile number.";return}
    if(pw.length<8){err.textContent="Password must be at least 8 characters.";return}
    if(pw!==pw2){err.textContent="Passwords do not match.";return}
    const users=store.get("busgo_users",[]);
    if(users.some(u=>u.email===email)){err.textContent="An account with this email already exists — log in instead.";return}
    const salt=Math.random().toString(36).slice(2)+Date.now().toString(36);
    users.push({name,email,mobile,salt,hash:await hashPassword(pw,salt),created:todayISO()});
    store.set("busgo_users",users);store.set("busgo_session",email);
    toast(`Welcome aboard, ${name.split(" ")[0]}! Your BusGo account is ready.`);
    setTimeout(()=>location.href="dashboard.html",700);
  };
}
function initLogin(){
  $("#loginForm").onsubmit=async e=>{
    e.preventDefault();
    const email=$("#liEmail").value.trim().toLowerCase(),pw=$("#liPass").value,err=$("#liErr");
    if(!validEmail(email)){err.textContent="Please enter a valid email address.";return}
    const user=store.get("busgo_users",[]).find(u=>u.email===email);
    if(!user||(await hashPassword(pw,user.salt))!==user.hash){err.textContent="Email or password is incorrect. New here? Create an account below.";return}
    store.set("busgo_session",email);
    toast(`Welcome back, ${user.name.split(" ")[0]}!`);
    setTimeout(()=>location.href="dashboard.html",600);
  };
}
function initForgot(){
  $("#forgotForm").onsubmit=e=>{
    e.preventDefault();
    const email=$("#fpEmail").value.trim().toLowerCase();
    if(!validEmail(email)){$("#fpMsg").innerHTML='<span class="error">Please enter a valid email address.</span>';return}
    const user=store.get("busgo_users",[]).find(u=>u.email===email);
    $("#fpMsg").innerHTML=user
      ?`<span class="success">✓ Password reset link sent to ${esc(email)}. It stays valid for 30 minutes — check your inbox and spam folder.</span>`
      :`<span class="success">✓ If an account exists for ${esc(email)}, a reset link is on its way. New to BusGo? <a href="signup.html">Create an account</a>.</span>`;
    toast("Reset email sent.");
  };
}

/* ---- about / contact / faq ---- */
function initAbout(){animateCounters()}
function initContact(){
  $("#contactForm").onsubmit=e=>{
    e.preventDefault();
    const name=$("#ctName").value.trim(),email=$("#ctEmail").value.trim(),
          subject=$("#ctSubject").value,msg=$("#ctMsg").value.trim(),err=$("#ctErr");
    if(name.length<3){err.textContent="Please enter your name.";return}
    if(!validEmail(email)){err.textContent="Please enter a valid email so we can reply.";return}
    if(msg.length<10){err.textContent="Tell us a little more (at least 10 characters).";return}
    const list=store.get("busgo_messages",[]);list.push({name,email,subject,msg,at:new Date().toISOString()});
    store.set("busgo_messages",list);
    err.textContent="";e.target.reset();
    toast(`Thanks ${name.split(" ")[0]} — your ${subject.toLowerCase()} message is with our team. Reply within one working day.`);
  };
}
const FAQS=[
 ["How do I board with an e-ticket?","Show your BG- reference and a photo ID at the boarding counter 30 minutes before departure. The conductor's list carries your name and seat numbers — no printed ticket is required, though the print button is there if you like paper."],
 ["What is the cancellation refund policy?","Over 48 hours before departure: 90% refund. 24–48 hours: 75%. 12–24 hours: 50%. 6–12 hours: 25%. Under 6 hours: no refund. Refunds return to the bKash, Nagad or card account you paid with, within 3–5 working days. BusGo Go Pro members cancel free up to 24 hours before."],
 ["Can I change my journey date?","Yes — open Manage booking with your reference and mobile, pick a new date and confirm. The change fee is ৳100; BusGo Go Plus and Go Pro members change free up to 12 hours before departure."],
 ["Which payment methods do you accept?","bKash, Nagad and debit/credit cards (Visa, Mastercard, Amex). Payment confirms instantly and your e-ticket appears immediately, with a copy emailed to you."],
 ["What are ladies seats?","The front-row seats on every coach are reserved for women travelling alone or with children. They are marked pink on the seat map and can be selected like any other seat."],
 ["How much baggage can I carry?","20 kg in the luggage hold plus one cabin bag is included. Extra bags up to 20 kg each can be added at booking for ৳150 per bag."],
 ["What happens if my coach is delayed?","We SMS and email updates to the mobile and address on your booking. Delays over 2 hours on AC, Business and Sleeper coaches include a complimentary refreshment at the next stop."],
 ["How do GoPoints work?","You earn 1 GoPoint for every ৳20 of fare, automatically on every confirmed trip. Points are worth ৳1 each toward future fares at BusGo counters, and Go Plus / Go Pro members earn double or quadruple points."],
 ["Do coaches stop for food and prayers?","Long routes include one 20–30 minute refreshment stop at a highway restaurant, timed around prayer breaks on night services. Sleeper and Business coaches also carry drinking water and snacks."],
 ["Can I book for someone else?","Yes. Enter their name and mobile as the lead passenger — the e-ticket and updates go to them, and they board with the reference and their own photo ID."]];
function initFaq(){
  $("#faqList").innerHTML=FAQS.map(([q,a],i)=>`<div class="faq-item ${i===0?"open":""}">
    <button class="faq-q">${q}<span>${i===0?"−":"+"}</span></button><div class="faq-a">${a}</div></div>`).join("");
  $$(".faq-item").forEach(item=>{
    item.querySelector(".faq-q").onclick=()=>{
      const open=item.classList.contains("open");
      $$(".faq-item").forEach(x=>{x.classList.remove("open");x.querySelector(".faq-q span").textContent="+"});
      if(!open){item.classList.add("open");item.querySelector(".faq-q span").textContent="−"}
    };
  });
}

/* ---- boot ---- */
document.addEventListener("DOMContentLoaded",()=>{
  renderChrome();
  const page=document.body.dataset.page;
  const init={index:initHome,buses:initBuses,booking:initBooking,manage:initManage,routes:initRoutes,
    deals:initDeals,pricing:initPricing,dashboard:initDashboard,login:initLogin,signup:initSignup,
    forgot:initForgot,about:initAbout,contact:initContact,faq:initFaq}[page];
  if(init)init();
});
