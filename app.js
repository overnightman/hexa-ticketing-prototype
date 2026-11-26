const icons = {
  compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
  ticket:'<path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4V6Z"/><path d="M14 7v2m0 2v2m0 2v2"/>',
  repeat:'<path d="m16 3 4 4-4 4M4 11V9a2 2 0 0 1 2-2h14m-12 14-4-4 4-4m12 0v2a2 2 0 0 1-2 2H4"/>',
  shield:'<path d="M12 22s7-3.4 7-9.5V5l-7-3-7 3v7.5C5 18.6 12 22 12 22Z"/><path d="m9 12 2 2 4-4"/>',
  wallet:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M21 10h-6a2 2 0 0 0 0 4h6m-5-2h.1"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2"/>',
  guide:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6m-6 4h6m-6 4h4"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  chevron:'<path d="m9 6 6 6-6 6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18"/>',
  pin:'<path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  check:'<path d="m5 12 5 5L20 7"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  flag:'<path d="M5 21V4m0 1c6-5 8 5 14 0v10c-6 5-8-5-14 0"/>',
  scan:'<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4M3 12h18"/>'
};
function icon(name, size="") {
  return `<svg class="icon ${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

const resaleEvent = {name:"Afterglow Live", artist:"Luna Vale", date:"Sat 24 Apr · 8:00 PM", venue:"AsiaWorld-Expo, Hong Kong"};
const navigation = [
  ["Exchange", [
    ["home","Explore resale","compass"], ["resale","Resale waitlist","clock"], ["sell","Sell tickets","repeat"],
    ["transactions","Transactions","wallet"], ["tickets","My tickets","ticket"]
  ]],
  ["Workspace", [
    ["verify","Verify a ticket","shield"], ["account","My account","user"], ["guide","Demo guide","guide"]
  ]]
];
const pages = navigation.flatMap(([, links]) => links);
const journeys = [
  {route:"resale", symbol:"clock", audience:"For buyers", tone:"orange", title:"Resale waitlist",
    description:"Set your seat preferences and review a private offer when a listing matches.", label:"Open waitlist", cover:"#48312d", color:"#ffac88"},
  {route:"sell", symbol:"shield", audience:"For sellers", tone:"blue", title:"Verified listings",
    description:"Set your price, attach a ticket or proof, and complete the demo checks.", label:"Open seller tools", cover:"#303153", color:"#a7baff"},
  {route:"transactions", symbol:"wallet", audience:"For both sides", tone:"green", title:"Escrow and disputes",
    description:"Follow the seller’s ticket transfer, the buyer’s payment and the payout after the event.", label:"Open transactions", cover:"#23443f", color:"#8ae1bb"}
];
const feedbackTasks = ["Buyer waitlist","Seller listing","Escrow and disputes","Ticket verification","Other"];
const demoSerial = "HX-RS-DEMO";
const watermarkResults = {
  valid: ["Verified","green","The watermark matches a sample resale ticket record."],
  invalid: ["Unverified","red","The watermark could not be verified."],
  duplicate: ["Duplicate detected","red","This watermark appears on a duplicate ticket."]
};

const loginView = document.querySelector("#login-view");
const exchangeShell = document.querySelector("#exchange-shell");
const content = document.querySelector("#content");
const dialog = document.querySelector("#dialog");
const toast = document.querySelector("#toast");
const sidebar = document.querySelector("#sidebar");
const menu = document.querySelector("#mobile-menu");
const storageKey = "hexa-demo-v1";
const sessionKey = "hexa-demo-iam-session";
let toastTimer, dialogView = "", dialogParam = "", dialogAlert = "", dialogAnchor;
let workGeneration = 0;
let modalBusy = false;
let savedStateSnapshot;
const pending = new Set();
const initialState = () => ({exchange:initialExchange(), watermark:null, serial:"", feedback:[]});

function loadState() {
  const fresh = initialState();
  try {
    savedStateSnapshot = localStorage.getItem(storageKey);
    const saved = JSON.parse(savedStateSnapshot);
    if (!saved) return fresh;
    const exchange = restoreExchange(saved.exchange);
    const watermark = typeof saved.watermark === "string" ? saved.watermark : saved.watermark?.kind;
    const serial = saved.serial || saved.ownership?.serial;
    const savedSerial = serial && (serial === demoSerial || exchange.trades.some(trade => trade.order === serial)) ? serial : "";
    const feedback = (Array.isArray(saved.feedback) ? saved.feedback : []).filter(Boolean).map(note => ({
      task: feedbackTasks.includes(note.task) ? note.task : "Other",
      observation: note.observation,
      iteration: note.iteration
    }));
    return {exchange, watermark:Object.hasOwn(watermarkResults, watermark) ? watermark : null, serial:savedSerial, feedback};
  } catch {
    return fresh;
  }
}

let state = loadState();
let signedIn = readSession();
let page = "home";
let section = "";
const escape = (value="") => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money = amount => `HK$${Number(amount).toLocaleString("en-HK")}`;
const pill = (text,tone="",symbol="") => `<span class="pill ${tone}">${symbol ? icon(symbol,"sm") : ""}${text}</span>`;
const notice = (text,tone="",symbol="info") => `<div class="notice ${tone}">${icon(symbol,"sm")}<span>${text}</span></div>`;
const button = (label, action, options={}) => {
  const {arg="",variant="",symbol="",disabled=false} = options;
  return `<button type="button" class="button ${variant}" data-action="${action}" data-arg="${escape(arg)}"${disabled ? " disabled" : ""}>${label}${symbol ? icon(symbol,"sm") : ""}</button>`;
};
const submit = (label,symbol="arrow") => `<button class="button" type="submit">${label}${symbol ? icon(symbol,"sm") : ""}</button>`;
const navButton = (label, route, arg="", variant="", symbol="arrow") =>
  `<button type="button" class="button ${variant}" data-nav="${route}" data-arg="${escape(arg)}">${label}${symbol ? icon(symbol,"sm") : ""}</button>`;
const heading = (eyebrow,title,body="",action="") =>
  `<div class="page-head"><div>${eyebrow ? `<span class="eyebrow">${eyebrow}</span>` : ""}<h1>${title}</h1>${body ? `<p>${body}</p>` : ""}</div>${action}</div>`;
const sectionHead = (title,body="",action="") =>
  `<div class="section-head"><div><h2>${title}</h2>${body ? `<p>${body}</p>` : ""}</div>${action}</div>`;
const form = (name, body) => `<form data-form="${name}">${body}</form>`;
const field = (id,label,control,hint="") => `<div class="field"><label for="${id}">${label}</label>${control}${hint ? `<small>${hint}</small>` : ""}</div>`;
const chosen = condition => condition ? " checked" : "";

function home() {
  const {name,artist,date,venue} = resaleEvent;
  return `<section class="hero" aria-labelledby="hero-title"><div class="hero-content"><span class="eyebrow">Featured concert · ${artist}</span>
    <h1 id="hero-title">${name}</h1><p>Join the resale waitlist for a private offer from a verified seller, or list tickets you already hold.</p>
    <div class="hero-meta"><span>${icon("calendar","sm")} ${date}</span><span>${icon("pin","sm")} ${venue}</span></div>
    <div class="actions">${navButton("Join resale waitlist","resale")}${navButton("Sell tickets","sell","","secondary","")}</div>
  </div></section>
  <section class="section">${sectionHead("Resale exchange","",navButton("Demo guide","guide","","text"))}
    <div class="event-grid">${journeys.map(({route,symbol,audience,tone,title,description,label,cover,color}) => `
      <article class="event-card"><div class="event-cover" style="--cover:${cover};--tone:${color}">${icon(symbol)}</div>
        <div class="event-body">${pill(audience,tone)}<h3>${title}</h3><p>${description}</p>${navButton(label,route,"","text")}</div></article>`).join("")}</div>
  </section>
  <section class="section">${sectionHead("Ticket tools")}
    <div class="tiles">${[["verify","shield","Check a ticket"],["tickets","ticket","View my tickets"],["account","user","Verify your account"]].map(([target,symbol,label]) =>
      `<button type="button" class="tile" data-nav="${target}">${icon(symbol)}${label}${icon("chevron","sm")}</button>`).join("")}</div>
  </section>`;
}

function verifyPage() {
  const result = watermarkResults[state.watermark];
  const checking = pending.has("watermark");
  const trade = state.serial && getExchange().trades.find(item => item.order === state.serial);
  const match = trade || state.serial === demoSerial;
  const revoked = trade?.phase === "refunded";
  const status = revoked ? "Revoked after refund" : (trade?.admittedAt || trade?.phase === "settled") ? "Checked in" : "Verified resale ticket";
  return `${heading("Ticket protection","Verify a ticket","Check a sample watermark or look up the status of a resale ticket.")}
    <div class="two">
    <section class="panel"><h2>Watermark check</h2><p>Try a genuine, altered or duplicate resale ticket sample.</p>
    <div class="chips">${[["valid","Genuine sample"],["invalid","Altered sample"],["duplicate","Duplicate sample"]].map(([id,label]) =>
      button(label,"verify-sample",{arg:id,variant:"secondary",disabled:checking})).join("")}</div>
    <details><summary>Choose a file from your device</summary>${form("watermark",`${field("ticket-file","Ticket file",
      '<input id="ticket-file" name="file" type="file" accept=".pdf,.png,.jpg,.jpeg" required>',
      "File checks are simulated. Use the sample buttons to compare possible outcomes.")}<div class="form-actions">${submit("Check file","scan")}</div>`)}</details>
    <div class="sample-result" aria-live="polite">${checking ? notice('<span class="inline"><i class="spinner"></i> Checking sample watermark…</span>') :
      result ? notice(`<b>${result[0]}</b> · ${result[2]}`,result[1],result[1]==="green" ? "check" : "flag") : ""}</div></section>
    <section class="panel"><h2>Resale ticket record</h2><p>Use the serial from My tickets or try the sample.</p>
    ${form("ticket-lookup",`<div class="input-row">${field("serial","Ticket serial",`<input id="serial" name="serial" placeholder="${demoSerial}" value="${escape(state.serial)}" required autocomplete="off" maxlength="40">`)}${submit("Look up","")}</div>`)}
    <div class="actions form-actions">${button("Use sample serial","fill-serial",{variant:"text"})}</div>
    <div aria-live="polite">${state.serial ? (match
      ? notice(`<b>${escape(state.serial)}</b> · ${status}`,revoked ? "orange" : "green",revoked ? "flag" : "check")
      : notice("No resale ticket matches that serial.","red","flag")) : ""}</div></section></div>`;
}

function ticketsPage() {
  const tickets = getExchange().trades.filter(trade => trade.order).reverse();
  return `${heading("Ticket wallet","My tickets","Open a resale ticket to check in at the venue or review its transaction.")}
    ${tickets.length ? `<div class="two">${tickets.map(ticketCard).join("")}</div>` :
    `<section class="panel empty">${icon("ticket","lg")}<h2>No tickets yet</h2><p>Your resale tickets appear here as soon as your signed demo payment reaches HEXA.</p>${navButton("Open the resale waitlist","resale")}</section>`}`;
}

function ticketCard(trade) {
  const refunded = trade.phase === "refunded";
  const status = refunded ? "Refunded" : (trade.admittedAt || trade.phase === "settled") ? "Checked in" : "Watermarked";
  const canCheckIn = trade.phase === "issued" && !trade.admittedAt && !disputeUnderReview(trade);
  return `<article class="panel ticket" id="${trade.order}"><div class="ticket-head">
    <div><span class="eyebrow">Waitlist resale</span><h2>${resaleEvent.name}</h2></div>${pill(status,refunded ? "orange" : "green","ticket")}</div>
    <p>${seatLabel(listingById(trade.listing),trade.seats)}</p>
    <p>${quantityLabel(trade.seats.length)} · ${money(trade.total)} total</p>
    <div class="ticket-body"><div class="row wrap"><span class="mono">${trade.order}</span><span class="small">${refunded ? "Ticket access revoked" : "Bound to verified account"}</span></div>
    <div class="actions form-actions">${canCheckIn ? button("Simulate venue check-in","open",{arg:`exchange-entry:${trade.id}`,variant:"secondary",symbol:"scan"}) : ""}
    ${navButton("View transaction","transactions",trade.id,"text")}</div></div></article>`;
}

function accountPage() {
  return `${heading("Exchange identity","My account","You’re signed in to the resale exchange with a sample iAM Smart identity.")}
    <div class="two"><section class="panel">
      <div class="row wrap"><h2>Alex Chan</h2>${pill("iAM Smart verified","green","check")}</div>
      <p>Sample account reference HX-0284.</p>
      ${button("Sign out","sign-out",{variant:"secondary"})}
    </section><section class="panel"><h2>What sellers see</h2><p>Sellers see your verification status and the total number of buyers waiting. Your name and queue position stay private.</p></section></div>`;
}

function guidePage() {
  return `${heading("Team HEXA · EMIA2020","Demo guide","List a ticket, join the waitlist as a buyer, then complete the seller’s transfer and the buyer’s payment. Finish by simulating the event ending.")}
  <div class="three">${journeys.map(({symbol,title,description,label,route}) => `<section class="panel route-card">${icon(symbol,"lg")}<h3>${title}</h3><p>${description}</p>${navButton(label,route,"","text")}</section>`).join("")}</div>
  <section class="section two"><section class="panel"><h2>Record testing feedback</h2><p>Ask a tester to complete one path. Record where they hesitated and what you would change.</p>
  ${form("feedback",`${field("task","Scenario",`<select id="task" name="task">${feedbackTasks.map(task => `<option>${task}</option>`).join("")}</select>`)}
  ${field("observation","What happened?",'<textarea id="observation" name="observation" required maxlength="300" placeholder="Where did the tester hesitate?"></textarea>')}
  ${field("iteration","What would you change?",'<input id="iteration" name="iteration" required maxlength="180" placeholder="Describe a change to test next">')}
  <div class="form-actions">${submit("Save feedback","")}</div>`)}
  ${state.feedback.map(note => `<div class="list-row"><strong>${escape(note.task)}</strong><p>${escape(note.observation)}</p><small>Next iteration · ${escape(note.iteration)}</small></div>`).join("")}</section>
  <aside class="panel"><h2>Reset the demo</h2><p>Clear demo waitlist progress, listings and transactions. Testing notes stay in this browser.</p>${button("Reset demo progress","open",{arg:"reset",variant:"danger"})}</aside></section>`;
}

const renderers = {
  home, resale:exchangeBuyerPage, sell:exchangeSellerPage, transactions:transactionsPage,
  verify:verifyPage, tickets:ticketsPage, account:accountPage, guide:guidePage
};

function render() {
  if (!signedIn) return;
  loginView.hidden = true;
  exchangeShell.hidden = false;
  document.querySelector("#nav").innerHTML = navigation.map(([label, links]) => `<div class="nav-label">${label}</div>${links.map(([key,text,symbol]) =>
    `<button type="button" class="nav-button" data-nav="${key}"${page===key ? ' aria-current="page"' : ""}>${icon(symbol)}${text}</button>`).join("")}`).join("");
  document.querySelector("#crumb").textContent = pages.find(([route]) => route === page)[1];
  content.innerHTML = renderers[page]();
}

function save() {
  try {
    const snapshot = JSON.stringify(state);
    localStorage.setItem(storageKey,snapshot);
    savedStateSnapshot = snapshot;
  }
  catch { /* The demo remains usable when browser storage is disabled. */ }
}

function savedStateIsCurrent() {
  // Automatic writes must not replace newer progress saved by another tab.
  try { return localStorage.getItem(storageKey) === savedStateSnapshot; }
  catch { return true; }
}

function readSession() {
  try { return sessionStorage.getItem(sessionKey) === "verified"; }
  catch { return false; }
}

function setSession(verified) {
  signedIn = verified;
  try {
    if (verified) sessionStorage.setItem(sessionKey,"verified");
    else sessionStorage.removeItem(sessionKey);
  } catch { /* The session still works until this page closes. */ }
}

function showLogin(focus=false) {
  exchangeShell.hidden = true;
  content.replaceChildren();
  document.querySelector("#nav").replaceChildren();
  loginView.hidden = false;
  if (focus) loginView.querySelector("button").focus();
}

function simulateLogin() {
  if (!dialog.open || dialogView !== "iam-login" || signedIn) return;
  delay("iam-login","Checking the demo QR scan…",() => {
    setSession(true);
    closeDialog();
    routeFromHash(true);
    updateExchangeClock();
    notify("Signed in with demo iAM Smart.");
  },1050);
}

function signOut() {
  workGeneration++;
  pending.clear();
  clearTimeout(toastTimer);
  toast.textContent = "";
  setSession(false);
  history.replaceState(null,"",location.href.split("#")[0]);
  showLogin(true);
}

function notify(text) {
  clearTimeout(toastTimer);
  toast.textContent = text;
  toastTimer = setTimeout(() => { toast.textContent = ""; },3800);
}

function commit(message="") {
  const active = document.activeElement;
  save();
  render();
  if (active && !active.isConnected && !dialog.open) {
    const equivalent = Array.from(document.querySelectorAll("[data-action],[data-form] button,[data-nav]"))
      .find(control => !control.disabled && control.textContent.trim() === active.textContent.trim() && control.dataset.action === active.dataset.action);
    (equivalent || content).focus({preventScroll:true});
  }
  if (message) notify(message);
}

function navigate(route, arg="", writeHash=true, focus=true) {
  if (!signedIn || modalBusy) return;
  if (dialog.open) closeDialog();
  page = Object.hasOwn(renderers, route) ? route : "home";
  const knownSection = (page === "transactions" && tradeById(arg)) ||
    (page === "tickets" && getExchange().trades.some(trade => trade.order === arg));
  section = knownSection ? arg : "";
  const hash = `#${page}${section ? "/" + section : ""}`;
  if (location.hash !== hash) {
    if (writeHash) history.pushState(null,"",hash);
    else if (location.hash) history.replaceState(null,"",hash);
  }
  sidebar.classList.remove("open");
  menu.setAttribute("aria-expanded","false");
  save();
  render();
  window.scrollTo(0,0);
  if (focus) content.focus({preventScroll:true});
  if (page === "tickets" && section) document.getElementById(section)?.scrollIntoView({block:"nearest"});
}

function routeFromHash(focus=false) {
  if (!signedIn) return showLogin(focus);
  const [target,arg] = location.hash.slice(1).split("/");
  if (target === "content" && content.hasChildNodes()) return;
  navigate(target || "home",arg || "",false,focus);
}

window.addEventListener("popstate",() => routeFromHash(true));
menu.innerHTML = icon("menu","sm");
menu.addEventListener("click",() => {
  menu.setAttribute("aria-expanded",String(sidebar.classList.toggle("open")));
});
document.addEventListener("keydown",event => {
  if (event.key === "Escape" && sidebar.classList.contains("open")) {
    sidebar.classList.remove("open");
    menu.setAttribute("aria-expanded","false");
    menu.focus();
  }
});

const modalForm = (key, inner, label, symbol="") => form(key,`${inner}<div class="form-actions">${submit(label,symbol)}</div>`);

function renderDialog() {
  stopBiometricCamera();
  let title, body;
  if (dialogView === "iam-login") {
    title = "Scan the iAM Smart QR code";
    body = `<p>Simulate a scan to approve this demo sign-in.</p>
      <img class="iam-qr" src="data:image/png;base64,/* IAM_DEMO_QR */" width="232" height="232" alt="Demo iAM Smart sign-in QR code">
      ${button("Simulate scanning QR code","iam-scan")}`;
  } else if (dialogView === "reset") {
    title = "Reset the demo?";
    body = `<p>Your demo exchange progress will be cleared. Testing notes will stay in this browser.</p>${button("Reset demo progress","reset",{variant:"danger"})}`;
  } else {
    [title, body] = exchangeDialog(dialogView,dialogParam);
  }
  dialog.innerHTML = `<div class="dialog-top"><h2 id="dialog-title">${title}</h2><button type="button" class="icon-button" data-action="close" aria-label="Close dialog">${icon("close","sm")}</button></div>
    <div class="dialog-body">${body}<div id="dialog-alert" aria-live="polite">${dialogAlert}</div></div>`;
}

function openDialog(arg) {
  if (!dialog.open) dialogAnchor = document.activeElement;
  [dialogView,dialogParam=""] = arg.split(":");
  dialogAlert = "";
  renderDialog();
  if (!dialog.open) dialog.showModal();
  dialog.querySelector("input:not([type=checkbox],[type=radio],[type=hidden]), select, .dialog-body button")?.focus();
}

function closeDialog() {
  if (modalBusy) return;
  stopBiometricCamera();
  dialog.close();
  dialogView = "";
  dialogParam = "";
  dialogAlert = "";
  if (dialogAnchor?.isConnected) dialogAnchor.focus();
}

dialog.addEventListener("cancel",event => { event.preventDefault(); closeDialog(); });
window.addEventListener("pagehide",stopBiometricCamera);
window.addEventListener("pageshow",event => {
  if (event.persisted && dialog.open && !modalBusy && dialog.querySelector(".camera-feed")) renderDialog();
});

function alertDialog(message,tone="red") {
  dialogAlert = notice(message,tone,tone==="green" ? "check" : "info");
  const alert = dialog.querySelector("#dialog-alert");
  if (alert) alert.innerHTML = dialogAlert;
}

function delay(key,message,finish,ms=1050) {
  if (pending.has(key)) return;
  pending.add(key);
  const generation = workGeneration;
  if (dialog.open) {
    modalBusy = true;
    dialog.querySelector("[data-action=close]").disabled = true;
    dialog.querySelectorAll(".dialog-body button,.dialog-body input,.dialog-body select").forEach(control => { control.disabled = true; });
    alertDialog(`<span class="inline"><i class="spinner"></i> ${message}</span>`,"blue");
  }
  if (key === "watermark") render();
  setTimeout(() => {
    if (generation !== workGeneration) return;
    pending.delete(key);
    if (key !== "watermark") modalBusy = false;
    finish();
  },ms);
}

function closeAndCommit(message) {
  if (dialog.open) closeDialog();
  commit(message);
}

function checkWatermark(kind) {
  delay("watermark","Checking sample watermark…",() => {
    state.watermark = kind;
    commit();
  },1250);
}

const actions = {
  open:openDialog, close:closeDialog,
  "sign-out":signOut,
  "verify-sample":checkWatermark,
  "fill-serial":() => {
    const input = document.querySelector("#serial");
    input.value = demoSerial;
    input.focus();
  },
  reset:() => {
    workGeneration++;
    pending.clear();
    sellerDraft = null;
    state = {...initialState(),feedback:state.feedback};
    closeAndCommit("Demo reset. Your feedback was kept.");
  }
};

const forms = {
  watermark:() => checkWatermark("invalid"),
  "ticket-lookup":data => {
    state.serial = String(data.get("serial")).trim().toUpperCase();
    commit();
  },
  feedback:data => {
    const observation = String(data.get("observation")).trim();
    const iteration = String(data.get("iteration")).trim();
    if (!observation || !iteration) return notify("Enter an observation and a proposed change.");
    state.feedback.push({task:String(data.get("task")),observation,iteration});
    commit("Feedback saved in this browser.");
  }
};

document.addEventListener("click",event => {
  const control = event.target.closest("[data-nav],[data-action]");
  if (!control || control.disabled) return;
  if (!signedIn) {
    const action = control.dataset.action;
    if (action === "iam-login") openDialog("iam-login");
    if (action === "iam-scan") simulateLogin();
    if (action === "close") closeDialog();
    return;
  }
  if (control.dataset.nav) navigate(control.dataset.nav,control.dataset.arg || "");
  else (exchangeActions[control.dataset.action] || actions[control.dataset.action])?.(control.dataset.arg || "");
});
document.addEventListener("submit",event => {
  const key = event.target.dataset.form;
  const handler = exchangeForms[key] || forms[key];
  if (!handler) return;
  event.preventDefault();
  if (!signedIn) return;
  handler(new FormData(event.target));
});
document.addEventListener("change",event => {
  if (signedIn) handleExchangeChange(event.target);
});

routeFromHash();
updateExchangeClock();
window.setInterval(updateExchangeClock, 1000);
