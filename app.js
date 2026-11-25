const icons = {
  compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
  ticket:'<path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4V6Z"/><path d="M14 7v2m0 2v2m0 2v2"/>',
  repeat:'<path d="m16 3 4 4-4 4M4 11V9a2 2 0 0 1 2-2h14m-12 14-4-4 4-4m12 0v2a2 2 0 0 1-2 2H4"/>',
  shield:'<path d="M12 22s7-3.4 7-9.5V5l-7-3-7 3v7.5C5 18.6 12 22 12 22Z"/><path d="m9 12 2 2 4-4"/>',
  wallet:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M21 10h-6a2 2 0 0 0 0 4h6m-5-2h.1"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2"/>',
  sliders:'<path d="M4 6h16M4 12h16M4 18h16M9 4v4m6 2v4m-6 2v4"/>',
  guide:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6m-6 4h6m-6 4h4"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  chevron:'<path d="m9 6 6 6-6 6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18"/>',
  pin:'<path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  sparkle:'<path d="m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6L12 2Z"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  check:'<path d="m5 12 5 5L20 7"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  lock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  flag:'<path d="M5 21V4m0 1c6-5 8 5 14 0v10c-6 5-8-5-14 0"/>',
  scan:'<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4M3 12h18"/>'
};
function icon(name, size="") {
  return `<svg class="icon ${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

const events = {
  live:{name:"Afterglow Live",artist:"Luna Vale",date:"Sat 24 Apr · 8:00 PM",venue:"AsiaWorld-Expo, Hong Kong",policy:"limit",cost:680,limit:2,identity:true,trust:false,transfer:true,biometric:false},
  wait:{name:"Neon Harbour",artist:"The Tidal Club",date:"Fri 30 Apr · 7:30 PM",venue:"MacPherson Stadium",policy:"wait",cost:480,limit:2,identity:true,trust:false,transfer:false,biometric:false},
  lottery:{name:"Signal Festival",artist:"Signal Collective",date:"Sat 8 May · 5:00 PM",venue:"Central Harbourfront",policy:"lottery",cost:540,limit:2,identity:true,trust:false,transfer:false,biometric:false},
  fandom:{name:"Luna Vale: The Listening Room",artist:"Luna Vale",date:"Fri 14 May · 8:30 PM",venue:"West Kowloon Cultural District",policy:"fandom",cost:520,limit:2,identity:true,trust:true,transfer:false,biometric:false}
};
const policies = {fcfs:"First come, first served",limit:"Ticket purchasing limit",wait:"Waitlist only",lottery:"Ticket lottery",fandom:"Fandom verification gate"};
const sellers = {
  mei:{name:"Mei Lau",initials:"ML",age:"Member for 2 years",rating:"4.9",deals:24,status:"verified",review:"Seat and transfer details matched the listing.",seat:"Section A · Row F · Seat 12"},
  kai:{name:"Kai Wong",initials:"KW",age:"New account · 6 days",rating:"2.1",deals:2,status:"restricted",review:"Support is reviewing two buyer reports.",seat:"Section B · Row C · Seat 9"},
  sam:{name:"Sam Lee",initials:"SL",age:"New account · age reset after inactivity",rating:"1.0",deals:1,status:"banned",review:"Trading banned after a confirmed duplicate-ticket sale.",seat:"Section A · Row E · Seat 4"}
};
const features = [
  ["Ticket purchasing limit","event","live"],["Ticket waitlist system","event","wait"],["Verified reseller system","resale","mei"],
  ["Seller blacklist","resale","kai"],["Ticket integrity verification via metadata","verify"],["Account age verification","account"],
  ["Invitation-based ticketing","account","membership"],["Communication restriction","resale","mei"],["Ticket transfer code system","resale","transfer"],
  ["Ticket lottery system","event","lottery"],["Fandom verification gate","event","fandom"],["Proof of fandom verification","account","fandom"]
];
const pages = [
  ["home","Explore events","compass"],["event","Get tickets","ticket"],["resale","Official resale","repeat"],["verify","Verify a ticket","shield"],
  ["tickets","My tickets","wallet"],["account","My account","user"],["organizer","Organizer studio","sliders"],["guide","Demo guide","guide"]
];

const content = document.querySelector("#content");
const dialog = document.querySelector("#dialog");
const toast = document.querySelector("#toast");
const sidebar = document.querySelector("#sidebar");
const menu = document.querySelector("#mobile-menu");
const storageKey = "hexa-demo-v1";
let toastTimer, dialogView = "", dialogParam = "", dialogAlert = "", dialogAnchor;
let workGeneration = 0;
let modalBusy = false;
const pending = new Set();
const initialState = () => ({
  event:"live", counts:{}, approved:{}, orders:[], waits:{}, lotteries:{}, gate:{}, joined:false,
  identity:false, mfa:false, fans:74, history:[], reseller:false, reported:{}, appeals:{}, resale:"open", resaleMessages:[],
  watermark:null, ownership:null, feedback:[], exchange:initialExchange(), custom:{policy:"limit",limit:2,identity:true,trust:false,transfer:true,biometric:false}
});
function loadState() {
  try { return {...initialState(), ...JSON.parse(localStorage.getItem(storageKey) || "{}")}; }
  catch { return initialState(); }
}
let state = loadState();
let page = "home";
let sellerId = "mei";
let section = "";
const escape = (value="") => String(value).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money = (amount) => `HK$${Number(amount).toLocaleString("en-HK")}`;
const currentEvent = () => state.event === "custom" ? {...events.live,...state.custom,name:"Afterglow Live · Policy preview"} : events[state.event];
const pill = (text,tone="",symbol="") => `<span class="pill ${tone}">${symbol ? icon(symbol,"sm") : ""}${text}</span>`;
const notice = (text,tone="",symbol="info") => `<div class="notice ${tone}">${icon(symbol,"sm")}<span>${text}</span></div>`;
const button = (label, action, options={}) => {
  const {arg="",variant="",symbol="",disabled=false} = options;
  return `<button type="button" class="button ${variant}" data-action="${action}" data-arg="${escape(arg)}"${disabled ? " disabled" : ""}>${label}${symbol ? icon(symbol,"sm") : ""}</button>`;
};
const submit = (label,symbol="arrow") => `<button class="button" type="submit">${label}${symbol?icon(symbol,"sm"):""}</button>`;
const navButton = (label, route, arg="", variant="", symbol="arrow") =>
  `<button type="button" class="button ${variant}" data-nav="${route}" data-arg="${escape(arg)}">${label}${symbol ? icon(symbol,"sm") : ""}</button>`;
const heading = (eyebrow,title,body="",action="") =>
  `<div class="page-head"><div>${eyebrow?`<span class="eyebrow">${eyebrow}</span>`:""}<h1>${title}</h1>${body?`<p>${body}</p>`:""}</div>${action}</div>`;
const sectionHead = (title,body="",action="") =>
  `<div class="section-head"><div><h2>${title}</h2>${body?`<p>${body}</p>`:""}</div>${action}</div>`;
const form = (name, body) => `<form data-form="${name}">${body}</form>`;
const field = (id,label,control,hint="") => `<div class="field"><label for="${id}">${label}</label>${control}${hint?`<small>${hint}</small>`:""}</div>`;
const chosen = (condition) => condition ? " checked" : "";
const toneFor = (status) => status==="verified" ? "green" : status==="restricted" ? "orange" : "red";
const sellerStatus = (id) => state.reported[id]==="confirmed" ? "banned" : state.reported[id] ? "restricted" : sellers[id].status;
const sellerLabel = (status) => ({verified:"Verified reseller",restricted:"Trading restricted",banned:"Blacklisted"}[status]);
const tabs = () => `<div class="event-picker" role="group" aria-label="Demo events">${Object.entries(events).map(([id,event])=>`<button class="chip" data-nav="event" data-arg="${id}" aria-pressed="${state.event===id}">${event.name.split(":")[0]}</button>`).join("")}${state.event==="custom"?'<button class="chip" aria-pressed="true" type="button">Policy preview</button>':""}</div>`;

function home() {
  const cards = [
    ["wait","clock","Waitlist","orange","Sold out? Join the official queue.","#48312d","#ffac88"],
    ["lottery","ticket","Lottery","blue","Enter a draw for the right to buy.","#303153","#a7baff"],
    ["fandom","sparkle","Fan access","green","Unlock checkout with a fan challenge.","#23443f","#8ae1bb"]
  ];
  return `<section class="hero" aria-labelledby="hero-title"><div class="hero-content"><span class="eyebrow">Featured concert · Luna Vale</span>
    <h1 id="hero-title">Afterglow Live</h1><p>Buy official tickets or join the resale waitlist for a matched offer from a verified seller.</p>
    <div class="hero-meta"><span>${icon("calendar","sm")} Sat 24 Apr · 8:00 PM</span><span>${icon("pin","sm")} AsiaWorld-Expo, Hong Kong</span></div>
    <div class="actions">${navButton("Get tickets","event","live")}${navButton("Resale waitlist","resale","","secondary","")}</div>
  </div></section>
  <section class="section">${sectionHead("Explore ticket access","Try a different way to get into a show.",navButton("Demo guide","guide","","text"))}
    <div class="event-grid">${cards.map(([id,symbol,label,tone,desc,cover,color])=>`<article class="event-card"><div class="event-cover" style="--cover:${cover};--tone:${color}">${icon(symbol)}</div><div class="event-body">${pill(label,tone)}<h3>${events[id].name}</h3><p>${desc}</p>${navButton("Explore event","event",id,"text")}</div></article>`).join("")}</div>
  </section>
  <section class="section">${sectionHead("Ticket tools")}<div class="tiles">${[["verify","shield","Check a ticket"],["account","user","Verify your account"],["organizer","sliders","Configure event rules"]].map(([target,symbol,label])=>`<button class="tile" data-nav="${target}">${icon(symbol)}${label}${icon("chevron","sm")}</button>`).join("")}</div></section>`;
}

function eventPage() {
  const event = currentEvent();
  const flows = {limit:purchasePanel,fcfs:purchasePanel,wait:waitPanel,lottery:lotteryPanel,fandom:gatePanel};
  const policy = event.policy;
  return `${heading("Official tickets",event.name,`${event.artist} · ${event.date} · ${event.venue}`,navButton("My tickets","tickets","","secondary","wallet"))}
    ${tabs()}<div class="columns"><div class="stack">${flows[policy](event)}</div>
    <aside class="panel"><div class="row wrap"><h2>Event rules</h2>${pill(policies[policy],"blue")}</div>
      <div class="list-row"><strong>Face value</strong><small>${money(event.cost)} per ticket</small></div>
      <div class="list-row"><strong>Ticket binding</strong><small>${event.identity ? "Named attendees · identity check at the venue" : "Bound to the purchasing account"}</small></div>
      <div class="list-row"><strong>Account checks</strong><small>${event.trust ? "Fandom Trust Score required for purchase · minimum 70" : "No Fandom Trust Score requirement"}${event.biometric?" · biometric MFA option":""}${event.invite?" · invitation required":""}</small></div>
      <div class="list-row"><strong>Returns &amp; transfer</strong><small>${event.transfer ? "Official transfer with protected payment" : policy==="wait" ? "Full refund feeds the official waitlist · transfer disabled" : "Refunds and transfers disabled for this demo event"}</small></div>
      <div class="list-row"><strong>Authenticity</strong><small>Every issued ticket carries a demo watermark record.</small></div>
    </aside></div>`;
}
function purchasePanel(event) {
  const count = state.counts[state.event] || 0;
  const limit = state.approved[state.event] || event.limit;
  const remaining = Math.max(0,limit-count);
  const canOverload = event.policy==="limit" && !state.approved[state.event];
  return `<section class="panel"><div class="row wrap"><h2>Choose tickets</h2>${pill("On sale","green")}</div>
    <div class="list-row row"><div><strong>General admission</strong><small>Standard entry</small></div><div class="price">${money(event.cost)}</div></div>
    ${event.policy==="limit" ? notice(`<b>${limit} tickets per account.</b> ${count} purchased · ${remaining} remaining.`) : notice("Available tickets are issued in checkout order.")}
    ${remaining || event.policy==="fcfs" ? form("buy",`<div class="input-row">${field("quantity","Quantity",`<select id="quantity" name="quantity">${Array.from({length:event.policy==="fcfs"?4:remaining},(_,i)=>`<option value="${i+1}">${i+1} ticket${i?"s":""}</option>`).join("")}</select>`)}${submit("Continue to checkout")}</div>`) : notice("Your account has reached this event’s purchase limit.","orange")}
    ${canOverload ? `<div class="rule"></div><div class="row wrap"><div><h3>Coming with a larger group?</h3><p>Request up to ${event.limit+2} places with named attendees. Approved group tickets are non-transferable.</p></div>${button("Request a higher limit","open",{arg:"overload",variant:"secondary"})}</div>` : event.policy==="limit" ? notice("Group request approved. Additional tickets are bound to named attendees.","green","check") : ""}
  </section>`;
}
function waitPanel(event) {
  const wait=state.waits[state.event] || "idle";
  const phases = ["Join the queue","Ticket returned","Claim your offer"];
  const progress = {idle:0,queued:1,offer:2,claimed:3,expired:3}[wait];
  const descriptions = {
    idle:["This show is sold out","Join the official waitlist. A returned ticket is offered to the next fan at face value."],
    queued:["You’re first on the waitlist","A demo holder can return a ticket now. That holder receives a full refund."],
    offer:["A ticket is available for you","You have a simulated 12-hour window to buy it. If the offer expires, it goes to the next fan."],
    claimed:["Ticket claimed","Your ticket is named and ready in My tickets."],
    expired:["Offer passed to the next fan","Your offer expired. You can rejoin at the end of the queue."]
  };
  const [title,description] = descriptions[wait];
  const controls = {
    idle:button("Join waitlist","wait-join",{}),
    queued:button("Simulate a holder refund","wait-refund",{variant:"secondary",symbol:"repeat"}),
    offer:button(`Claim for ${money(event.cost)}`,"checkout",{arg:"wait"}) + button("Simulate expiry","wait-expire",{variant:"ghost"}),
    claimed:navButton("Open My tickets","tickets"),
    expired:button("Rejoin waitlist","wait-join",{})
  };
  return `<section class="panel"><div class="steps">${phases.map((label,i)=>`<span class="step ${i<progress?"done":i===progress?"current":""}">${label}</span>`).join("")}</div><h2>${title}</h2><p>${description}</p><div class="actions">${controls[wait]}</div></section>`;
}
function lotteryPanel(event) {
  const status = state.lotteries[state.event] || "idle";
  const title = {idle:"Enter the draw",entered:"Entry confirmed",won:"You won a purchase offer",lost:"Not drawn this round",claimed:"Lottery ticket issued",expired:"Purchase offer expired"}[status];
  const description = {
    idle:"Each eligible account gets one entry. The draw grants the right to purchase, and gives every entrant the same chance.",
    entered:"Your human check passed. Choose a result to show what happens after the draw.",
    won:"Purchase one named ticket within the simulated 12-hour window.",
    lost:"Any unclaimed purchase rights will be offered in the next round.",
    claimed:"Your ticket is identity-bound and cannot be refunded or transferred.",
    expired:"Your purchase right moved to the next round."
  }[status];
  const actions = {
    idle:form("lottery",`<label class="choice"><input type="checkbox" name="human" required> Complete the simulated human check</label><div class="form-actions">${submit("Enter lottery")}</div>`),
    entered:button("Simulate winning draw","lottery-win",{})+button("Simulate not selected","lottery-lose",{variant:"secondary"}),
    won:button(`Buy for ${money(event.cost)}`,"checkout",{arg:"lottery"})+button("Simulate expiry","lottery-expire",{variant:"ghost"}),
    lost:button("Run next draw","lottery-win",{}),
    claimed:navButton("Open My tickets","tickets"),
    expired:button("Run next draw","lottery-win",{})
  };
  return `<section class="panel"><div class="row wrap"><h2>${title}</h2>${pill("One entry per account","blue")}</div><p>${description}</p><div class="actions">${actions[status]}</div></section>`;
}
function gatePanel() {
  const passed = state.gate[state.event];
  return `<section class="panel"><div class="row wrap"><h2>Fandom verification gate</h2>${passed?pill("Verified","green","check"):pill("Check required","orange")}</div>
    <p>Answer a question about Luna Vale to unlock checkout. The demo simulates a live proctor and uses a question about a fictional discography.</p>
    ${currentEvent().trust?notice(state.fans>=70?"Your Fandom Trust Score qualifies you for priority presale.":"Priority presale requires a Fandom Trust Score of at least 70.",state.fans>=70?"green":"orange",state.fans>=70?"check":"info"):""}
    <div class="actions">${passed?button("Continue to checkout","checkout",{arg:"fandom"}):button("Start fan challenge","open",{arg:"challenge"})}${navButton("View Fandom Trust Score","account","fandom","secondary","")}</div>
  </section>`;
}

function resalePage() {
  const seller = sellers[sellerId];
  const status = sellerStatus(sellerId);
  const statusPill = pill(sellerLabel(status),toneFor(status),status==="verified"?"shield":"flag");
  const eligible = sellerId==="mei" && status==="verified";
  const stage = state.resale;
  const stageLabel = {open:"Available",requested:"Request sent",accepted:"Request accepted",coded:"Transfer code issued",validated:"Code accepted",paid:"Payment held",complete:"Transferred",rejected:"Request declined"}[stage];
  const allowed = {
    open:button("Request this ticket","resale-request",{}),
    requested:button("Simulate seller accepting","resale-accept",{symbol:"check"})+button("Simulate decline","resale-decline",{variant:"ghost"}),
    accepted:button("Issue single-use code","resale-code",{symbol:"lock"}),
    coded:button("Enter transfer code","open",{arg:"transfer"}),
    validated:button("Pay with demo escrow","resale-pay",{symbol:"lock"}),
    paid:button("Confirm delivery","resale-deliver",{symbol:"check"}),
    complete:navButton("View transferred ticket","tickets")+button("Rate seller","open",{arg:"review",variant:"secondary",disabled:!!state.review}),
    rejected:button("Request again","resale-request",{})
  };
  return `${heading("Earlier prototype","Official resale","Compare sample seller profiles and try the original transfer-code flow.",navButton("Verify a ticket","verify","","secondary","shield"))}
    <div class="event-picker" role="group" aria-label="Seller profiles">${Object.entries(sellers).map(([id,person])=>`<button class="chip" data-nav="resale" data-arg="${id}" aria-pressed="${sellerId===id}">${person.name}</button>`).join("")}</div>
    <div class="columns"><div class="stack">
      <section class="panel"><div class="row wrap"><div><span class="eyebrow">Afterglow Live</span><h2>${eligible?"Official resale ticket":"Trading status"}</h2></div>${eligible?pill(stageLabel,stage==="complete"?"green":"blue"):statusPill}</div>
      ${eligible?`<div class="list-row row"><div><strong>${seller.seat}</strong><small>Serial <span class="mono">HX-AL-201</span> · Fixed face value</small></div><div class="price">HK$680</div></div>
      ${stage==="coded" ? notice('One-time buyer code <b class="mono">HEXA-4821</b>. The buyer must validate the code before payment.','orange','lock') : ""}
      ${stage==="paid" ? notice("HK$680 held in demo escrow. Funds are released when delivery is confirmed.","blue","lock") : ""}
      ${stage==="complete" ? notice("Ownership changed to A.C. The code is spent and demo escrow has released the funds.","green","check") : ""}
      <div class="actions">${allowed[stage]}${navButton("Check ownership","verify","ownership","secondary","")}</div>` :
      `<p>${status==="banned"?"A confirmed fraud decision has blocked this seller from trading.":"This seller is under review. Listing and trading privileges are paused."}</p>${state.reported[sellerId]==="pending"?button("Simulate fraud review","resolve-report",{arg:sellerId,variant:"secondary",symbol:"flag"}):""}`}
      </section>
      ${eligible?`<section class="panel"><h2>Listing Q&amp;A</h2><p>Choose a platform-approved question. Requests and answers are recorded with the listing.</p>
      ${form("message",`<div class="input-row">${field("question","Choose a question",'<select id="question" name="question"><option value="seat">Where is the seat?</option><option value="entry">What do I need at entry?</option><option value="price">Is the price fixed?</option></select>')}${submit("Ask","")}</div>`)}
      ${state.resaleMessages.map(([q,a])=>`<div class="list-row"><strong>${q}</strong><p>${a}</p></div>`).join("")}</section>`:""}
      ${sellerId==="mei"?`<details class="panel"><summary>Have a transfer code?</summary><p>Codes unlock checkout once. A spent code is rejected.</p>${button("Enter a code","open",{arg:"transfer",variant:"secondary",symbol:"lock"})}</details>`:""}
    </div><aside class="stack"><section class="panel">
      <div class="row wrap"><h2>${seller.name}</h2>${statusPill}</div>
      <div class="list-row"><strong>${seller.age}</strong><small>${seller.deals} completed trades · ${seller.rating}/5 buyer rating</small></div>
      <div class="list-row"><strong>Activity</strong><p>${seller.review}</p></div>
      ${status==="verified"?`<div class="list-row"><strong>Verification</strong><small>ID checked · refundable deposit held · trusted seller list</small></div>`:""}
      ${state.review&&sellerId==="mei"?`<div class="list-row"><strong>Your verified review · ${state.review}/5</strong></div>`:""}
      <div class="actions form-actions">${button(state.reported[sellerId]?"Report submitted":"Report seller","open",{arg:"report",variant:"ghost",symbol:"flag",disabled:!!state.reported[sellerId] || stage==="paid"})}${status!=="verified"?button(state.appeals[sellerId]?"Appeal pending":"Simulate seller appeal","appeal",{arg:sellerId,variant:"ghost",disabled:!!state.appeals[sellerId]}):""}</div>
    </section><section class="panel"><h3>Become a verified reseller</h3><p>Complete the demo ID check and place a simulated refundable deposit. The sample trading history qualifies for the trusted seller list.</p>${state.reseller?pill("Verified reseller · deposit held","green","check"):button("Start reseller verification","open",{arg:"reseller",variant:"secondary",symbol:"shield"})}</section></aside></div>`;
}

function lookupSerial(serial) {
  const ticket=state.orders.find(order=>order.id===serial);
  if(!ticket) return {serial,owner:serial==="HX-AL-201"?"M.L.":null,status:"Original ticket"};
  const status=ticket.refunded?"Refunded":ticket.checked?"Checked in":ticket.source==="Official resale"?"Transferred":"Issued";
  const owner = ticket.refunded ? "—" : ticket.exchangeId ? "Verified buyer" : "A.C.";
  return {serial,owner,status};
}
function verifyPage() {
  const result = state.watermark;
  const lookup = section==="ownership" && state.ownership?.serial!=="HX-AL-201"
    ? lookupSerial("HX-AL-201") : state.ownership && lookupSerial(state.ownership.serial);
  const styles = {valid:["Verified","green","Watermark matches an active ticket record."],invalid:["Unverified","red","Watermark is missing or altered. The ticket has been flagged."],duplicate:["Duplicate detected","red","This watermark is linked to a duplicate copy. Check the official record before paying."]};
  const currentResult = result ? styles[result.kind] : null;
  return `${heading("Ticket protection","Verify a ticket","Check the sample watermark or look up a ticket’s current ownership status.")}
    <div class="two">
    <section class="panel" id="watermark"><h2>Watermark check</h2><p>Scan a sample ticket to see how a valid, altered or duplicate record appears.</p>
    <div class="chips">${[["valid","Genuine sample"],["invalid","Altered sample"],["duplicate","Duplicate sample"]].map(([id,label])=>button(label,"verify-sample",{arg:id,variant:"secondary",disabled:pending.has("watermark")})).join("")}</div>
    <details><summary>Choose a file from your device</summary>${form("watermark",`${field("ticket-file","Ticket file",'<input id="ticket-file" name="file" type="file" accept=".pdf,.png,.jpg,.jpeg" required>',"A file from your device returns Unverified in this demo. Use the sample buttons to compare the simulated outcomes.")}<div class="form-actions">${submit("Check file","scan")}</div>`)}</details>
    <div class="sample-result" aria-live="polite">${pending.has("watermark") ? notice('<span class="inline"><i class="spinner"></i> Checking demo watermark…</span>') : currentResult ? notice(`<b>${currentResult[0]}</b> · ${currentResult[2]}`,currentResult[1],currentResult[1]==="green"?"check":"flag") : ""}</div></section>
    <section class="panel" id="ownership"><h2>Ownership lookup</h2><p>Look up the public ticket serial. The result shows masked ownership details.</p>
    ${form("ownership",`<div class="input-row">${field("serial","Ticket serial",'<input id="serial" name="serial" placeholder="HX-AL-201" required autocomplete="off"'+(section==="ownership"?' value="HX-AL-201"':'')+'>')}${submit("Look up","")}</div>`)}
    <div class="actions form-actions">${button("Use sample serial","fill-serial",{variant:"text"})}</div>
    <div aria-live="polite">${lookup ? notice(lookup.owner ? `<b>${escape(lookup.serial)}</b> · Current owner ${lookup.owner} · ${lookup.status}` : "No ticket matches that serial.",lookup.owner?"green":"red",lookup.owner?"check":"flag"):""}</div></section></div>`;
}
function ticketsPage() {
  return `${heading("Ticket wallet","My tickets","Open a demo ticket to check in at the venue or review its transaction.",navButton("Explore events","home","","secondary"))}
    ${state.orders.length ? `<div class="two">${[...state.orders].reverse().map(ticketCard).join("")}</div>` :
    `<section class="panel empty">${icon("wallet","lg")}<h2>No tickets yet</h2><p>Accept a resale offer or try one of the official ticket flows.</p>${navButton("Open the resale waitlist","resale")}</section>`}`;
}
function ticketCard(order) {
  const trade = order.exchangeId ? tradeById(order.exchangeId) : null;
  const disputePending = disputeUnderReview(trade);
  const binding = order.identity ? order.attendees.join(", ") : trade ? "Bound to verified account" : "Alex Chan’s account";
  const cardStatus = order.checked ? "Checked in" : order.refunded ? "Refunded" : order.transferred ? "Transferred" : "Watermarked";
  const entry = trade ? `exchange-entry:${trade.id}` : `checkin:${order.id}`;
  const active = !order.checked && !order.refunded && !order.transferred;
  return `<article class="panel ticket" id="${order.id}"><div class="ticket-head"><div><span class="eyebrow">${order.source}</span><h2>${order.eventName}</h2></div>${pill(cardStatus,order.refunded||order.transferred?"orange":"green","ticket")}</div>
    ${order.seats?`<p>${order.seats}</p>`:""}
    <p>${order.seats?`${order.quantity} reserved seat${order.quantity===1?"":"s"}`:`${order.quantity} × general admission`} · ${money(order.cost)} total</p>
    <div class="ticket-body"><div class="row wrap"><span class="mono">${order.id}</span><span class="small">${escape(binding)}</span></div>
    <div class="actions form-actions">${active&&!disputePending?button("Simulate venue check-in","open",{arg:entry,variant:"secondary",symbol:"scan"}):""}
    ${order.refundable&&active?button("Refund to waitlist","refund-own",{arg:order.id,variant:"ghost"}):""}
    ${order.transferable&&active?navButton("View original resale demo","resale","mei","text","repeat"):""}
    ${trade?navButton("View transaction","transactions",trade.id,"text"):""}</div></div></article>`;
}
function accountPage() {
  return `${heading("Profile &amp; security","My account","Manage the sample account used for the exchange and the original ticketing demos.")}
    <div class="two"><div class="stack">
      <section class="panel"><div class="row wrap"><h2>Exchange identity</h2>${getExchange().buyerVerified?pill("Verified","green","check"):""}</div>
      <p>${getExchange().buyerVerified?"Sample account reference HX-0284. Counterparties see verification status only.":"Verify the sample account before joining the resale waitlist."}</p>
      ${!getExchange().buyerVerified?button("Verify your demo account","open",{arg:"exchange-account",variant:"secondary"}):""}</section>
      <section class="panel"><div class="row wrap"><h2>Alex Chan</h2>${state.identity?pill("Identity verified","green","check"):pill("ID check available","orange")}</div>
      <div class="list-row"><strong>Member for 18 months</strong><small>Account age is tracked by the platform. Long-inactive seller accounts can lose their established status.</small></div>
      <div class="list-row"><strong>Two-factor authentication</strong><small>${state.mfa?"Enabled · demo authenticator":"Available · protects your established account"}</small></div>
      <div class="actions form-actions">${button(state.identity?"Identity verified":"Verify demo identity","open",{arg:"identity",variant:"secondary",disabled:state.identity})}${button(state.mfa?"2FA enabled":"Set up demo 2FA","open",{arg:"mfa",variant:"secondary",disabled:state.mfa,symbol:"lock"})}</div></section>
      <section class="panel" id="membership"><div class="row wrap"><h2>Invitation-based membership</h2>${state.joined?pill("Verified","green","check"):pill("Pending","orange")}</div>
      <p>Activate access with a verified member’s invitation or an organizer review.</p>
      ${state.joined?notice("Account activated. Invite-only purchase access is now available.","green","check"):`<div class="actions">${button("Use an invite code","open",{arg:"invite"})}${button("Request organizer review","open",{arg:"member-review",variant:"secondary"})}</div>`}</section>
      <section class="panel"><h3>Seller account examples</h3><p>Account age appears alongside trading status on official listings.</p>${navButton("View new seller","resale","kai","secondary")}</section>
    </div><div class="stack"><section class="panel" id="fandom"><div class="row wrap"><h2>Proof of fandom</h2>${pill(state.fans>=70?"Priority eligible":"Below threshold",state.fans>=70?"green":"orange")}</div>
      <div class="stat">${state.fans}<span> / 100</span></div><p>Fandom Trust Score · Checked-in events raise it. Repeated resale lowers it. A score of 70 unlocks the Listening Room priority presale.</p>
      <ol class="timeline">${state.history.map(entry=>`<li><b>${escape(entry.title)}</b>${entry.points} points · simulated activity</li>`).join("")}<li><b>Summer Echoes · Venue check-in</b>Verified attendance</li><li><b>Harbour Sessions · Venue check-in</b>Verified attendance</li></ol>
      <div class="actions form-actions">${button("Simulate a past check-in","score-attend",{variant:"secondary",symbol:"check"})}${button("Simulate frequent resale","score-resell",{variant:"ghost",symbol:"repeat"})}</div></section></div></div>`;
}

function organizerPage() {
  const rules = state.custom;
  return `${heading("Event setup","Organizer studio","Change the policy for a separate Afterglow Live preview.")}
  <div class="columns"><section class="panel"><h2>Configure access</h2><p>Choose how buyers get tickets and what checks apply at checkout.</p>
    ${form("organizer",`${field("policy","Distribution method",`<select id="policy" name="policy">${Object.entries(policies).map(([id,label])=>`<option value="${id}"${rules.policy===id?" selected":""}>${label}</option>`).join("")}</select>`)}
    ${field("limit","Standard ticket limit",`<input id="limit" name="limit" type="number" min="1" max="6" value="${rules.limit}" required>`,"Used when Ticket purchasing limit is selected.")}
    <fieldset><legend class="field-title">Account and transfer rules</legend>
      <label class="choice"><input type="checkbox" name="identity"${chosen(rules.identity)}> Require named attendees and identity verification</label>
      <label class="choice"><input type="checkbox" name="trust"${chosen(rules.trust)}> Require Fandom Trust Score of 70 or higher</label>
      <label class="choice"><input type="checkbox" name="transfer"${chosen(rules.transfer)}> Allow official transfer and protected resale</label>
      <label class="choice"><input type="checkbox" name="biometric"${chosen(rules.biometric)}> Offer simulated biometric MFA at the venue</label>
      <label class="choice"><input type="checkbox" name="invite"${chosen(rules.invite)}> Require invitation-based membership</label>
    </fieldset><p>Waitlist-only and lottery tickets always use named attendees and disable transfers.</p><div class="form-actions">${submit("Save and preview event")}</div>`)}</section>
    <aside class="panel"><h2>Built-in safeguards</h2><div class="list-row"><strong>Ticket watermark</strong><small>Checked against the demo’s issued ticket record.</small></div><div class="list-row"><strong>Seller status</strong><small>Account age and trust labels show on listings.</small></div><div class="list-row"><strong>Protected payment</strong><small>Escrow applies to official resale when enabled.</small></div><div class="list-row"><strong>Alternative MFA</strong><small>Authenticator check remains available for venue check-in.</small></div></aside></div>`;
}

function guidePage() {
  const journeys = [
    ["ticket","Resale waitlist","Set seat preferences, run a matching round and compare the offer price and seller status.","Open the waitlist","resale"],
    ["shield","Verified listings","Check a sample booking against the issuer and listing pool before publishing it.","Open seller tools","sell"],
    ["wallet","Escrow and disputes","Deposit payment and tickets, confirm venue entry, or review evidence from a dispute.","Open transactions","transactions"]
  ];
  return `${heading("Team Hexa · EMIA2020","Demo guide","Follow a buyer and seller through private offers, ticket delivery and payment after venue entry.")}
  <div class="three">${journeys.map(([symbol,title,text,label,target])=>`<section class="panel route-card">${icon(symbol,"lg")}<span class="eyebrow">Presentation path</span><h3>${title}</h3><p>${text}</p>${navButton(label,target,"","text")}</section>`).join("")}</div>
  <section class="section">${sectionHead("Original 12 feature demos","Each link opens the relevant step from the Lucidspark board.")}<div class="feature-grid">${features.map(([label,target,arg],i)=>`<button class="feature-link" data-nav="${target}" data-arg="${arg||""}"><span class="number">${String(i+1).padStart(2,"0")}</span>${label}${icon("chevron","sm")}</button>`).join("")}</div></section>
  <section class="section two"><section class="panel"><h2>Record testing feedback</h2><p>Ask a tester to complete one path. Record where they hesitated and what you would change.</p>
  ${form("feedback",`${field("task","Scenario",'<select id="task" name="task"><option>Buyer waitlist</option><option>Seller listing</option><option>Escrow and disputes</option><option>Original 12 feature demos</option><option>Other</option></select>')}
  ${field("observation","What happened?",'<textarea id="observation" name="observation" required maxlength="300" placeholder="Where did the tester hesitate?"></textarea>')}
  ${field("iteration","What would you change?",'<input id="iteration" name="iteration" required maxlength="180" placeholder="Describe a change to test next">')}
  <div class="form-actions">${submit("Save feedback","")}</div>`)}
  ${state.feedback.map(note=>`<div class="list-row"><strong>${escape(note.task)}</strong><p>${escape(note.observation)}</p><small>Next iteration · ${escape(note.iteration)}</small></div>`).join("")}</section>
  <aside class="panel"><h2>Reset the demo</h2><p>Start over with the original event, ticket and account states. Testing notes stay in this browser.</p>${button("Reset demo progress","open",{arg:"reset",variant:"danger"})}</aside></section>`;
}

const renderers = {
  home, sell:exchangeSellerPage, transactions:transactionsPage,
  event:eventPage,
  resale:() => Object.hasOwn(sellers,section) || section === "transfer" ? resalePage() : exchangeBuyerPage(),
  verify:verifyPage, tickets:ticketsPage, account:accountPage, organizer:organizerPage, guide:guidePage
};
function render() {
  const resaleTitles = {sell:"Sell tickets",transactions:"Transactions"};
  const activePage = Object.hasOwn(resaleTitles,page) ? "resale" : page;
  const groups = [["Tickets",pages.slice(0,5)],["Workspace",pages.slice(5)]];
  document.querySelector("#nav").innerHTML = groups.map(([label,items])=>`<div class="nav-label">${label}</div>${items.map(([key,text,symbol])=>
    `<button class="nav-button" data-nav="${key}"${activePage===key?' aria-current="page"':""}>${icon(symbol)}${text}</button>`).join("")}`).join("");
  document.querySelector("#crumb").textContent = resaleTitles[page] || pages.find(item=>item[0]===page)[1];
  content.innerHTML = renderers[page]();
}
function save() {
  try { localStorage.setItem(storageKey,JSON.stringify(state)); }
  catch { /* The demo remains usable when browser storage is disabled. */ }
}
function notify(text) {
  clearTimeout(toastTimer);
  toast.textContent = text;
  toastTimer = setTimeout(()=>{toast.textContent="";},3800);
}
function commit(message="") {
  const active = document.activeElement;
  save();
  render();
  if (active && !active.isConnected && !dialog.open) {
    const equivalent = Array.from(document.querySelectorAll("[data-action],[data-form] button,[data-nav]"))
      .find(control=>!control.disabled && control.textContent.trim()===active.textContent.trim() && control.dataset.action===active.dataset.action);
    (equivalent || content).focus({preventScroll:true});
  }
  if(message) notify(message);
}
function navigate(route, arg="", writeHash=true, focus=true) {
  if(!Object.hasOwn(renderers,route)) route="home";
  if(modalBusy) return;
  if(dialog.open) closeDialog();
  page = route;
  section = arg;
  if (route==="event" && (Object.hasOwn(events,arg) || arg==="custom")) state.event = arg;
  if (route==="resale") sellerId = Object.hasOwn(sellers,arg) ? arg : "mei";
  const hash = route==="home" ? "#home" : `#${route}${arg?"/"+arg:""}`;
  if (writeHash && location.hash!==hash) history.pushState(null,"",hash);
  sidebar.classList.remove("open");
  menu.setAttribute("aria-expanded","false");
  save();
  render();
  window.scrollTo(0,0);
  if (focus) content.focus({preventScroll:true});
  if ((route==="account" && ["fandom","membership"].includes(section)) || (route==="verify" && section==="ownership")) {
    document.getElementById(section).scrollIntoView({block:"nearest"});
  }
  if (route==="tickets" && arg) document.getElementById(arg)?.scrollIntoView({block:"nearest"});
  if (route==="resale" && arg==="transfer" && ["coded","validated","paid","complete"].includes(state.resale)) openDialog("transfer");
}
function routeFromHash(focus=false) {
  const [target,arg] = location.hash.slice(1).split("/");
  if (target==="content") return;
  navigate(target || "home",arg || "",false,focus);
}
window.addEventListener("popstate",()=>routeFromHash(true));
menu.innerHTML = icon("menu","sm");
menu.addEventListener("click",()=>{
  menu.setAttribute("aria-expanded",String(sidebar.classList.toggle("open")));
});
document.addEventListener("keydown",event=>{
  if (event.key==="Escape" && sidebar.classList.contains("open")) {
    sidebar.classList.remove("open");
    menu.setAttribute("aria-expanded","false");
    menu.focus();
  }
});

const standardAttendees = ["Alex Chan","Guest A","Guest B","Guest C","Guest D","Guest E","Guest F","Guest G"];
let draft = null;
function startCheckout(mode, quantity=1) {
  const event = currentEvent();
  if (event.invite && !state.joined) {
    openDialog("access:invite");
    return;
  }
  if (event.trust && state.fans<70) {
    openDialog("access:fandom");
    return;
  }
  const max = state.approved[state.event] || event.limit;
  if (mode==="buy" && event.policy==="limit" && (state.counts[state.event]||0)+quantity>max) {
    notify("That quantity exceeds the account limit.");
    return;
  }
  draft = {key:state.event,event,mode,quantity};
  openDialog("checkout");
}
const namesField = (quantity,group=false,aliases=standardAttendees.slice(0,quantity)) => field("attendees",group?"Attendee aliases (comma-separated)":"Attendee aliases",
  `<input id="attendees" name="attendees" required maxlength="120" value="${escape(aliases.join(", "))}">`,"Use fictional names for the presentation.");
const modalForm = (key, inner, label, symbol="") => form(key,`${inner}<div class="form-actions">${submit(label,symbol)}</div>`);
const codeField = (label,hint) => field("demo-code",label,'<input id="demo-code" name="code" required autocomplete="off" spellcheck="false" maxlength="20">',hint);
function describeDialog() {
  if (dialogView.startsWith("exchange-")) return exchangeDialog(dialogView,dialogParam);
  const order = state.orders.find(ticket=>ticket.id===dialogParam);
  switch(dialogView) {
    case "checkout": {
      const {event,mode,quantity,key} = draft;
      const group = (state.counts[key]||0)+quantity>event.limit && event.policy==="limit";
      const named = event.identity || group || mode==="wait" || mode==="lottery";
      return ["Demo checkout",modalForm("checkout",`<p>${quantity} × ${event.name} · <b>${money(event.cost*quantity)}</b></p>
        ${named?namesField(quantity,false,group?state.groupNames?.[key]?.slice(state.counts[key]||0,(state.counts[key]||0)+quantity):undefined):notice("This ticket will be bound to Alex Chan’s demo account.")}
        ${named&&!state.identity?'<label class="choice"><input type="checkbox" required> Verify the sample attendee credentials before payment</label>':""}
        ${notice("Payment uses a demo balance.","blue","lock")}`,"Confirm demo purchase","lock")];
    }
    case "overload": {
      const event = currentEvent();
      return ["Request a higher limit",modalForm("overload",`<p>Request an exception to the ${event.limit}-ticket limit. The demo runs screening and organizer review.</p>
        ${field("group-size","Requested account limit",`<select id="group-size" name="limit"><option>${event.limit+1}</option><option>${event.limit+2}</option></select>`)}
        ${namesField(event.limit+1,true)}
        <label class="choice"><input type="checkbox" required> Acknowledge that group tickets are named and non-transferable</label>`,"Submit for review")];
    }
    case "challenge":
      return ["Fandom verification gate",modalForm("challenge",`<p>Demo artist clue. Luna Vale released <em>Glass Horizon</em> before the Afterglow tour.</p>
      <fieldset><legend class="field-title">Which release came before the Afterglow tour?</legend>
      ${["Midnight Static","Glass Horizon","Tidal Waves"].map(answer=>`<label class="choice"><input type="radio" name="answer" value="${answer}" required> ${answer}</label>`).join("")}</fieldset>
      ${notice("Live proctoring is simulated for this challenge.")}`,"Submit answer","check")];
    case "identity":
      return ["Verify demo identity",`<p>Use the prefilled sample identity for Alex Chan.</p>${notice("Alex Chan · Sample identity record HX-DEMO-14")}${button("Run demo ID check","identity-run",{symbol:"shield"})}`];
    case "mfa":
      return ["Set up demo 2FA",modalForm("mfa",`<p>Enter the sample authenticator code to protect the account.</p>${codeField("Authenticator code",'Demo code <b class="mono">246810</b>.')}`,"Enable 2FA","lock")];
    case "invite":
      return ["Activate with an invitation",modalForm("invite",`<p>Use a code approved by a verified member. The demo invitation is linked to Mei Lau.</p>${codeField("Invitation code",'Demo code <b class="mono">HEXA-FAN</b>.')}`,"Verify invitation","check")];
    case "member-review":
      return ["Request organizer review",`<p>Submit the fictional profile for organizer review.</p>${notice("Alex Chan · alex@example.test")}${button("Submit sample profile","member-run",{})}`];
    case "reseller":
      return ["Verify reseller profile",`<p>Simulate an ID check, a review of sample trading history and a refundable HK$300 deposit.</p>${button("Verify and hold demo deposit","reseller-run",{symbol:"shield"})}`];
    case "transfer": {
      const help = state.resale==="coded" ? 'Demo code <b class="mono">HEXA-4821</b>.'
        : state.resale==="complete" ? 'Try the spent code <b class="mono">HEXA-4821</b>.' : "The seller issues a code after accepting your request.";
      return ["Enter a single-use transfer code",modalForm("transfer",codeField("Transfer code",help),"Validate code","lock")];
    }
    case "report":
      return ["Report a seller",modalForm("report",`<p>Submit a demo report about ${sellers[sellerId].name}. The account moves to review.</p>
        ${field("report-reason","Reason",'<select id="report-reason" name="reason"><option>Suspected duplicate ticket</option><option>Asked for off-platform payment</option><option>Listing details were misleading</option></select>')}`,"Submit report","flag")];
    case "review":
      return ["Rate a completed trade",modalForm("review",field("rating","Rating",'<select name="rating" id="rating"><option value="5">5 · Excellent</option><option value="4">4 · Good</option><option value="3">3 · Okay</option><option value="2">2 · Poor</option><option value="1">1 · Very poor</option></select>'),"Save verified review","check")];
    case "checkin":
      return ["Simulate venue check-in",order ? modalForm("checkin",`<p>Scan <b class="mono">${order.id}</b> and match the ${order.identity?"sample attendee names":"ticketing account"}.</p>
      ${field("check-method","MFA method",`<select name="method" id="check-method"><option>Demo authenticator</option><option>Simulated human check</option>${order.biometric?"<option>Simulated biometric match</option>":""}</select>`)}`,"Scan demo ticket","scan"):""];
    case "access":
      return dialogParam==="invite" ? ["Invitation required",`<p>Activate your demo membership before buying this event’s tickets.</p>${navButton("Verify membership","account","membership")}`] :
        ["Priority access required",`<p>This event requires a Fandom Trust Score of at least 70. Your score is ${state.fans}.</p>${navButton("View Fandom Trust Score","account","fandom")}`];
    case "reset":
      return ["Reset the demo?",`<p>Demo tickets, checkout progress and account changes will return to their starting states. Testing notes will stay in this browser.</p>${button("Reset demo progress","reset",{variant:"danger"})}`];
    default:
      return ["Demo",notice("Choose a feature from the demo guide.")];
  }
}
function renderDialog() {
  const [title,body] = describeDialog();
  dialog.innerHTML = `<div class="dialog-top"><h2 id="dialog-title">${title}</h2><button class="icon-button" data-action="close" aria-label="Close dialog">${icon("close","sm")}</button></div>
    <div class="dialog-body">${body}<div id="dialog-alert" aria-live="polite">${dialogAlert}</div></div>`;
}
function openDialog(arg) {
  if(!dialog.open) dialogAnchor = document.activeElement;
  [dialogView,dialogParam=""] = arg.split(":");
  dialogAlert = "";
  renderDialog();
  if(!dialog.open) dialog.showModal();
  dialog.querySelector("input:not([type=checkbox],[type=radio],[type=hidden]), select, .dialog-body button")?.focus();
}
function closeDialog() {
  if(modalBusy) return;
  dialog.close();
  if (dialogView === "exchange-account") queueDraft = null;
  dialogView = "";
  dialogParam = "";
  dialogAlert = "";
  if(dialogAnchor?.isConnected) dialogAnchor.focus();
}
dialog.addEventListener("cancel",event=>{event.preventDefault();closeDialog();});
function alertDialog(message,tone="red") {
  dialogAlert = notice(message,tone,tone==="green"?"check":"info");
  const alert = dialog.querySelector("#dialog-alert");
  if (alert) alert.innerHTML = dialogAlert;
}
function delay(key,message,finish,ms=1050) {
  if (pending.has(key)) return;
  pending.add(key);
  const generation = workGeneration;
  if(dialog.open) {
    modalBusy = true;
    dialog.querySelector("[data-action=close]").disabled = true;
    const body = dialog.querySelector(".dialog-body");
    body.querySelectorAll("button,input,select").forEach(control=>{control.disabled=true;});
    alertDialog(`<span class="inline"><i class="spinner"></i> ${message}</span>`,"blue");
  }
  if (key==="watermark") render();
  setTimeout(()=>{
    if(generation!==workGeneration) return;
    pending.delete(key);
    if(key!=="watermark") modalBusy = false;
    finish();
  },ms);
}
function closeAndCommit(message) {
  if(dialog.open) closeDialog();
  commit(message);
}
function checkedNames(fields,quantity) {
  const names = String(fields.get("attendees")||"").split(",").map(name=>name.trim()).filter(Boolean);
  if (names.length===quantity && new Set(names.map(name=>name.toLowerCase())).size===quantity) return names;
  alertDialog(`Enter ${quantity} different attendee aliases, separated by commas.`);
  return null;
}
function addOrder({event,key,quantity,mode,attendees,identity,transferable,refundable}) {
  const source = {buy:"Official purchase",wait:"Waitlist claim",lottery:"Lottery purchase",fandom:"Fan access",resale:"Official resale"};
  const id = mode==="resale" ? "HX-AL-201" : `HX-${key.toUpperCase().slice(0,2)}-${300+state.orders.length+1}`;
  state.orders.push({id,eventName:event.name,key,quantity,cost:quantity*event.cost,source:source[mode],attendees,identity,transferable,refundable,biometric:event.biometric});
}
function updateScore(title,delta) {
  const next = Math.min(100,Math.max(0,state.fans+delta));
  const change = next-state.fans;
  state.fans = next;
  state.history.unshift({title,points:change>0?`+${change}`:String(change)});
}
function checkWatermark(kind) {
  delay("watermark","Checking demo watermark…",()=>{state.watermark={kind};commit();},1250);
}
const questions = {
  seat:["Where is the seat?","Section A, Row F, Seat 12."],
  entry:["What do I need at entry?","Bring the ticket in My tickets and match the named attendee at the venue."],
  price:["Is the price fixed?","Yes. HK$680 is the original face value and the listed price."]
};

const actions = {
  open:openDialog, close:closeDialog,
  checkout:(mode)=>startCheckout(mode),
  "wait-join":()=>{state.waits[state.event]="queued";commit("You joined the waitlist.");},
  "wait-refund":()=>{state.waits[state.event]="offer";commit("Refund complete. You have a waitlist offer.");},
  "wait-expire":()=>{state.waits[state.event]="expired";commit("The offer moved to the next fan.");},
  "lottery-win":()=>{state.lotteries[state.event]="won";commit("You received a purchase offer.");},
  "lottery-lose":()=>{state.lotteries[state.event]="lost";commit("This entry remains eligible for the next round.");},
  "lottery-expire":()=>{state.lotteries[state.event]="expired";commit("The purchase right went to the next round.");},
  "identity-run":()=>delay("identity","Matching the sample credentials…",()=>{state.identity=true;closeAndCommit("Identity verified.");}),
  "member-run":()=>delay("membership","Organizer reviewing sample profile…",()=>{state.joined=true;closeAndCommit("Membership verified.");},1500),
  "reseller-run":()=>delay("reseller","Checking sample ID and transaction history…",()=>{state.reseller=true;closeAndCommit("Verified reseller. The demo deposit is held.");},1450),
  "score-attend":()=>{updateScore("Demo venue check-in",8);commit("Verified attendance added.");},
  "score-resell":()=>{updateScore("Frequent resale detected",-12);commit("Your Fandom Trust Score changed.");},
  "resale-request":()=>{state.resale="requested";commit("Fixed-price request sent through HEXA.");},
  "resale-accept":()=>{state.resale="accepted";commit("Seller accepted at HK$680.");},
  "resale-decline":()=>{state.resale="rejected";commit("The seller declined this request.");},
  "resale-code":()=>{state.resale="coded";commit("Single-use code issued.");},
  "resale-pay":()=>{state.resale="paid";commit("Demo payment held in escrow.");},
  "resale-deliver":()=>{
    addOrder({event:events.live,key:"live",quantity:1,mode:"resale",attendees:["Alex Chan"],identity:true,transferable:true,refundable:false});
    state.resale="complete";
    if (state.ownership?.serial==="HX-AL-201") state.ownership={serial:"HX-AL-201",owner:"A.C.",status:"Transferred"};
    commit("Ticket transferred. Escrow released.");
  },
  "resolve-report":(id)=>{state.reported[id]="confirmed";commit("Fraud confirmed. Seller blacklisted.");},
  appeal:(id)=>{state.appeals[id]=true;commit("Appeal submitted for review.");},
  "verify-sample":checkWatermark,
  "fill-serial":()=>{const input=document.querySelector("#serial");input.value="HX-AL-201";input.focus();},
  "refund-own":(id)=>{
    const ticket=state.orders.find(order=>order.id===id);
    if(!ticket?.refundable || ticket.checked || ticket.refunded) return;
    ticket.refunded=true;
    if (state.ownership?.serial===id) state.ownership={serial:id,owner:"—",status:"Refunded"};
    commit("Full demo refund issued. Ticket offered to the next fan.");
  },
  reset:()=>{
    workGeneration++;
    pending.clear();
    draft=null;
    queueDraft=null;
    sellerDraft=null;
    state={...initialState(),feedback:state.feedback};
    closeAndCommit("Demo reset. Your feedback was kept.");
  }
};
const forms = {
  buy:(data)=>startCheckout("buy",Number(data.get("quantity"))),
  checkout:(data)=>{
    const {event,key,mode,quantity} = draft;
    const overLimit=event.policy==="limit" && (state.counts[key]||0)+quantity>event.limit;
    const identity=event.identity || overLimit || mode==="wait" || mode==="lottery";
    const attendees=identity ? checkedNames(data,quantity) : [];
    if (!attendees) return;
    const approvedAliases = state.groupNames?.[key];
    if (overLimit && approvedAliases && attendees.some(name=>!approvedAliases.includes(name))) {
      alertDialog("Use attendee aliases from the approved group request.");
      return;
    }
    const purchase=()=>{
      if(identity) state.identity=true;
      if(mode==="buy") state.counts[key]=(state.counts[key]||0)+quantity;
      if(mode==="wait") state.waits[key]="claimed";
      if(mode==="lottery") state.lotteries[key]="claimed";
      addOrder({event,key,quantity,mode,attendees,identity,transferable:event.transfer&&!overLimit&&mode!=="wait"&&mode!=="lottery",refundable:mode==="wait"});
      closeAndCommit("Demo purchase complete. Find your ticket in My tickets.");
      navigate("tickets");
    };
    delay("checkout",identity?"Verifying attendee credentials and issuing tickets…":"Issuing watermarked tickets…",purchase);
  },
  overload:(data)=>{
    const key=state.event;
    const limit=Number(data.get("limit"));
    const names=checkedNames(data,limit);
    if(!names) return;
    delay("overload","Running automated screening and organizer review…",()=>{
      state.approved[key]=limit;
      state.groupNames ||= {};
      state.groupNames[key]=names;
      closeAndCommit(`Group request approved. Your new limit is ${limit}.`);
    },1500);
  },
  lottery:()=>{state.lotteries[state.event]="entered";commit("Lottery entry confirmed.");},
  challenge:(data)=>{
    if(data.get("answer")!=="Glass Horizon") return alertDialog("Answer didn’t match. Read the artist clue and try again.");
    const key=state.event;
    delay("challenge","Simulating the live fan check…",()=>{state.gate[key]=true;closeAndCommit("Verified. Fan checkout unlocked.");},1400);
  },
  mfa:(data)=>{
    if(String(data.get("code")).trim()!=="246810") return alertDialog("That code didn’t match. Use the demo authenticator code.");
    delay("mfa","Checking the authenticator code…",()=>{state.mfa=true;closeAndCommit("Demo 2FA is enabled.");});
  },
  invite:(data)=>{
    if(state.joined) return alertDialog("Membership is already active.","green");
    if(String(data.get("code")).trim().toUpperCase()!=="HEXA-FAN") return alertDialog("This invitation code is invalid.");
    delay("membership","Validating the verified member’s invitation…",()=>{state.joined=true;closeAndCommit("Membership verified.");},1400);
  },
  transfer:(data)=>{
    const code=String(data.get("code")).trim().toUpperCase();
    if(code==="HEXA-4821" && ["validated","paid","complete"].includes(state.resale)) return alertDialog("This transfer code has already been used.");
    if(code!=="HEXA-4821" || state.resale!=="coded" || sellerStatus("mei")!=="verified") return alertDialog("Invalid transfer code. Payment is locked.");
    delay("transfer","Checking the code against the ticket record…",()=>{state.resale="validated";closeAndCommit("Code accepted. Demo escrow payment is available.");});
  },
  report:()=>{state.reported[sellerId]="pending";closeAndCommit("Report logged. Trading is restricted during review.");},
  review:(data)=>{if(state.resale!=="complete") return;state.review=Number(data.get("rating"));closeAndCommit("Verified buyer rating saved.");},
  message:(data)=>{
    const question=questions[data.get("question")];
    if(!state.resaleMessages.some(([title])=>title===question[0])) state.resaleMessages.push(question);
    commit("Platform answer added.");
  },
  watermark:()=>checkWatermark("invalid"),
  ownership:(data)=>{
    const serial=String(data.get("serial")).trim().toUpperCase();
    section="";
    state.ownership=lookupSerial(serial);
    commit();
  },
  checkin:()=>{
    const ticket=state.orders.find(order=>order.id===dialogParam);
    if(!ticket || ticket.checked || ticket.refunded) return;
    delay("checkin","Checking the watermark and matching the attendee…",()=>{
      ticket.checked=true;
      if (state.ownership?.serial===ticket.id) state.ownership={serial:ticket.id,owner:"A.C.",status:"Checked in"};
      updateScore(ticket.eventName+" · Venue check-in",8);
      closeAndCommit("Checked in. Verified attendance added to your Fandom Trust Score.");
    },1200);
  },
  organizer:(data)=>{
    const policy=String(data.get("policy"));
    const namedOnly=policy==="wait" || policy==="lottery";
    state.custom={policy,limit:Number(data.get("limit")),identity:namedOnly||data.has("identity"),trust:data.has("trust"),
      transfer:!namedOnly&&data.has("transfer"),biometric:data.has("biometric"),invite:data.has("invite")};
    navigate("event","custom");
    notify("Event rules saved for this preview.");
  },
  feedback:(data)=>{
    const observation=String(data.get("observation")).trim();
    const iteration=String(data.get("iteration")).trim();
    if(!observation || !iteration) return notify("Enter an observation and a proposed change.");
    state.feedback.push({task:String(data.get("task")),observation,iteration});
    commit("Feedback saved in this browser.");
  }
};
document.addEventListener("click",event=>{
  const control=event.target.closest("[data-nav],[data-action]");
  if(!control || control.disabled) return;
  if(control.dataset.nav) navigate(control.dataset.nav,control.dataset.arg||"");
  else (exchangeActions[control.dataset.action] || actions[control.dataset.action])?.(control.dataset.arg||"");
});
document.addEventListener("submit",event=>{
  const key = event.target.dataset.form;
  const handler = exchangeForms[key] || forms[key];
  if(!handler) return;
  event.preventDefault();
  handler(new FormData(event.target));
});
document.addEventListener("change",event=>{
  handleExchangeChange(event.target);
  if(event.target.id!=="group-size") return;
  const names=dialog.querySelector("#attendees");
  if(names.value===standardAttendees.slice(0,Number(event.target.value)-1).join(", ")) names.value=standardAttendees.slice(0,Number(event.target.value)).join(", ");
  else if(names.value===standardAttendees.slice(0,Number(event.target.value)+1).join(", ")) names.value=standardAttendees.slice(0,Number(event.target.value)).join(", ");
});
routeFromHash();
updateExchangeClock();
window.setInterval(updateExchangeClock, 1000);
