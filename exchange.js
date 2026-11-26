const resaleSections = ["Floor", "Lower bowl", "Upper bowl"];
const offerPriorities = {
  safety: "Seller standing",
  price: "Lowest price",
  location: "Closest to stage"
};
const resaleMarketPrice = 720;
const matchingInterval = 20 * 1000;
const legacyPaymentWindow = 30 * 60 * 1000;
const paymentWindow = 12 * 60 * 60 * 1000;
const escrowAccount = "Platform@fake_account";
const initialWaitlistLength = 12;
const activeTradePhases = ["seller", "offered", "pending"];
const proofSamples = {
  valid: {reference: "HX-PROOF-42", description: "Booking confirmed", section: "Lower bowl", row: "E", seats: [4, 5, 6]},
  duplicate: {reference: "HX-PROOF-24", description: "Already listed", section: "Floor", row: "F", seats: [12, 13, 14]},
  invalid: {reference: "HX-PROOF-09", description: "Unmatched record", section: "Upper bowl", row: "J", seats: [8]}
};
const demoListings = [
  {id: "R-201", proof: "duplicate", section: "Floor", row: "F", seats: [12, 13, 14], price: 730, split: false, warning: "Previously dormant account", release: 1},
  {id: "R-202", section: "Lower bowl", row: "C", seats: [21], price: 500, split: true, warning: "New seller account", release: 1},
  {id: "R-203", section: "Upper bowl", row: "J", seats: [5], price: 430, split: true, release: 1},
  {id: "R-204", section: "Lower bowl", row: "D", seats: [12, 13], price: 640, split: true, release: 1},
  {id: "R-205", section: "Floor", row: "H", seats: [17, 18, 19, 20], price: 780, split: true, release: 2},
  {id: "R-206", section: "Upper bowl", row: "K", seats: [7, 8], price: 460, split: true, release: 2},
  {id: "R-207", section: "Lower bowl", row: "C", seats: [22], price: 510, split: true, release: 2},
  {id: "R-208", section: "Lower bowl", row: "G", seats: [14, 15], price: 670, split: true, release: 3}
];
const initialExchange = () => ({
  sellers: [], queue: null, requests: 0, round: 0, nextRoundAt: Date.now() + matchingInterval,
  buyersAhead: initialWaitlistLength, movedOn: {}, trades: []
});
const getExchange = () => state.exchange;
const listings = () => [...demoListings, ...getExchange().sellers];
const listingById = id => listings().find(listing => listing.id === id);
const tradeById = id => getExchange().trades.find(trade => trade.id === id);
const selectedTrade = () => tradeById(section) || activeTrade() || getExchange().trades.at(-1);
const disputeUnderReview = trade => ["review","referred"].includes(trade?.dispute?.status);
const activeTrade = () => {
  const {queue,trades} = getExchange();
  return queue && trades.find(trade => trade.request === queue.id && activeTradePhases.includes(trade.phase));
};
const sellerCanTransfer = trade => trade && !trade.seller && ["seller","pending"].includes(trade.phase);
const buyerCanPay = trade => trade?.phase === "pending" && trade.seller && !trade.buyer;
const paymentExpired = (trade, now=Date.now()) => trade.seller && !trade.buyer && trade.deadline && now >= trade.deadline;
let sellerDraft = null;
let cameraRequest = 0;
let stopHeadCheck = null;

function restoreExchange(saved) {
  if (!saved) return initialExchange();
  const {sellers=[], queue=null, requests=0, round=0, movedOn={}, trades=[]} = saved;
  const nextRoundAt = Number.isFinite(saved.nextRoundAt) ? saved.nextRoundAt : Date.now() + matchingInterval;
  const buyersAhead = saved.buyersAhead ?? (round ? 0 : initialWaitlistLength);
  const exchange = {sellers,queue,requests,round,nextRoundAt,buyersAhead,movedOn,trades};
  for (const trade of trades) {
    if (trade.phase === "held" && trade.buyer && trade.seller) issueTickets(trade,exchange);
    if (["offered","pending"].includes(trade.phase) && trade.seller && !trade.buyer && Number.isFinite(trade.deadline)) {
      trade.offeredAt = trade.offeredAt ?? (trade.deadline - legacyPaymentWindow);
      trade.deadline = trade.offeredAt + paymentWindow;
    }
  }
  const oldOffer = saved.offer;
  if (oldOffer && queue?.status === "offered") {
    const listing = [...demoListings,...sellers].find(item => item.id === oldOffer.listing);
    if (listing) addMatchedTrade(exchange,listing,oldOffer.available,oldOffer.suggested);
  }
  return exchange;
}

function hasAdjacentSeats(seats) {
  const ordered = [...seats].sort((a, b) => a - b);
  return ordered.every((seat, index) => index === 0 || seat === ordered[index - 1] + 1);
}

function availableSeats(listing) {
  const exchange = getExchange();
  const unavailable = new Set(exchange.movedOn[listing.id]);
  for (const trade of exchange.trades) {
    if (trade.listing === listing.id && trade.phase !== "cancelled") {
      (trade.available ?? trade.seats).forEach(seat => unavailable.add(seat));
    }
  }
  return listing.seats.filter(seat => !unavailable.has(seat));
}

function quote(listing, seats) {
  return listing.price * seats.length;
}

function seatLabel(listing, seats) {
  return `${listing.section} · Row ${listing.row} · ${seats.length === 1 ? "Seat" : "Seats"} ${seats.join(", ")}`;
}

function listingProofs() {
  const listed = new Set(listings().map(listing => listing.proof));
  if (!listed.has("valid")) return {selected:"valid", options:proofSamples, listed};

  let number = 43;
  while (listed.has(`demo-${number}`)) number++;
  const selected = `demo-${number}`;
  const firstSeat = 1 + (number - 43) * 3;
  const booking = {
    reference:`HX-PROOF-${number}`, description:"Fresh demo booking", section:"Lower bowl", row:"M",
    seats:[firstSeat,firstSeat + 1,firstSeat + 2]
  };
  return {selected, options:{[selected]:booking,...proofSamples}, listed};
}

function matchListing(listing, queue, round) {
  if (listing.release > round || (queue.section && listing.section !== queue.section)) return null;
  const available = availableSeats(listing);
  if (!available.length) return null;

  const wanted = queue.quantity - queue.fulfilled;
  let seats = listing.split ? available.slice(0, wanted) : available;
  if (queue.grouped) {
    const group = available.map((_, index) => available.slice(index, index + wanted))
      .find(selection => selection.length === wanted && hasAdjacentSeats(selection));
    if (!group) return null;
    if (listing.split) seats = group;
  }
  return {listing, available, seats};
}

function compareMatches(a, b, priority) {
  const cost = quote(a.listing, a.seats) - quote(b.listing, b.seats);
  const location = resaleSections.indexOf(a.listing.section) - resaleSections.indexOf(b.listing.section);
  const safety = Number(Boolean(a.listing.warning)) - Number(Boolean(b.listing.warning));
  if (priority === "price") return cost || safety || location;
  if (priority === "location") return location || safety || cost;
  return safety || cost || location;
}

function matchingRoundsDue(exchange, now) {
  return Math.max(0,Math.floor((now - exchange.nextRoundAt) / matchingInterval) + 1);
}

function advanceMatchingClock(exchange, now, simulate=false) {
  const rounds = Math.max(simulate ? 1 : 0,matchingRoundsDue(exchange,now));
  exchange.round += rounds;
  exchange.nextRoundAt = simulate ? now + matchingInterval : exchange.nextRoundAt + rounds * matchingInterval;
}

function placeInQueue(preferences) {
  const exchange = getExchange();
  advanceMatchingClock(exchange,Date.now());
  exchange.requests = (exchange.requests || 0) + 1;
  exchange.queue = {...preferences, id: exchange.requests, status: "queued", position: exchange.buyersAhead + 1, message: ""};
}

function addMatchedTrade(exchange, listing, available, seats) {
  const trade = {
    id: `HX-${1001 + exchange.trades.length}`, listing: listing.id, seats,
    available: listing.split ? available : seats, total: quote(listing,seats),
    request: exchange.queue.id, phase: "seller", buyer: false, seller: false, dispute: null
  };
  exchange.trades.push(trade);
  exchange.queue.status = "seller";
  exchange.queue.message = "";
}

function releaseListings(now=Date.now(),simulate=true) {
  const exchange = getExchange();
  const queue = exchange.queue;
  if (queue?.status !== "queued" || (!simulate && now < exchange.nextRoundAt)) return;
  advanceMatchingClock(exchange,now,simulate);
  exchange.buyersAhead = 0;
  queue.position = 1;
  const best = listings().map(listing => matchListing(listing, queue, exchange.round)).filter(Boolean)
    .sort((a, b) => compareMatches(a, b, queue.priority))[0];
  if (!best) {
    queue.message = queue.grouped
      ? "No matching adjacent seats in this round. You’re still in the queue."
      : "No listing matched in this round. You’re still in the queue.";
    refreshMatchingViews();
    return;
  }
  addMatchedTrade(exchange,best.listing,best.available,best.seats);
  refreshMatchingViews("Match found. The seller needs to transfer the tickets.");
}

function refreshMatchingViews(message) {
  if (page === "resale" || page === "transactions") {
    commit(message);
    return;
  }
  save();
  const sellerSidebar = document.querySelector("#seller-sidebar");
  if (sellerSidebar) sellerSidebar.innerHTML = renderSellerSidebar();
  const sellerNext = document.querySelector("#seller-next");
  if (sellerNext) sellerNext.innerHTML = renderSellerNext();
  if (message) notify(message);
}

function acceptSeats(trade, seats) {
  const exchange = getExchange();
  trade.seats = seats;
  trade.total = quote(listingById(trade.listing),seats);
  trade.phase = "pending";
  delete trade.available;
  exchange.queue.status = "checkout";
  navigate("transactions", trade.id);
  openDialog(`exchange-buyer-payment:${trade.id}`);
}

const cancellation = {
  expired: ["Payment window expired","The offer moved to the next buyer and your waitlist place expired."],
  declined: ["Offer declined","The offer moved to the next buyer. You kept your position."],
  withdrawn: ["One side withdrew","The exchange was cancelled. You’re back in the waitlist."]
};

function cancelTrade(trade, outcome="withdrawn") {
  if (!trade || !activeTradePhases.includes(trade.phase)) return false;
  const exchange = getExchange();
  const queue = exchange.queue;
  const [reason,message] = cancellation[outcome];
  trade.phase = "cancelled";
  trade.cancelledBy = reason;
  delete trade.available;
  if (outcome !== "withdrawn") {
    const retired = exchange.movedOn[trade.listing] || [];
    exchange.movedOn[trade.listing] = [...retired,...trade.seats];
  }
  if (queue?.id === trade.request) {
    queue.status = outcome === "expired" ? "expired" : "queued";
    queue.message = message;
    if (queue.status === "queued") advanceMatchingClock(exchange,Date.now());
  }
  return true;
}

function updateExchangeClock() {
  if (!signedIn) return;
  const exchange = getExchange();
  const trade = activeTrade();
  const now = Date.now();
  if (trade && paymentExpired(trade,now) && !modalBusy && savedStateIsCurrent()) {
    cancelTrade(trade,"expired");
    if (dialog.open && dialogParam === trade.id) closeDialog();
    commit("Payment window expired.");
  }
  if (exchange.queue?.status === "queued" && now >= exchange.nextRoundAt && !dialog.open && savedStateIsCurrent()) {
    releaseListings(now,false);
  }
  document.querySelectorAll("[data-deadline]").forEach(timer => {
    timer.textContent = paymentCountdownValue(Number(timer.dataset.deadline),now);
  });
  document.querySelectorAll("[data-round-countdown]").forEach(timer => {
    timer.textContent = roundCountdownValue(timer.dataset.roundCountdown,now);
  });
  document.querySelectorAll("[data-listing-release-at]").forEach(label => {
    if (now < Number(label.dataset.listingReleaseAt)) return;
    label.textContent = label.dataset.releasedLabel;
    delete label.dataset.listingReleaseAt;
    delete label.dataset.releasedLabel;
  });
}

function signTransfer(trade, role) {
  const isSeller = role === "seller";
  if (dialogView !== `exchange-${role}-sign` || dialogParam !== trade?.id) return;
  if (isSeller ? !sellerCanTransfer(trade) : !buyerCanPay(trade)) return;
  delay(`exchange-${role}-signature`,"Verifying the simulated iAM Smart signature…",() => {
    if (!isSeller && paymentExpired(trade)) {
      cancelTrade(trade,"expired");
      closeAndCommit("Payment window expired.");
      return;
    }
    trade[role] = true;
    if (trade.buyer && trade.seller) {
      completePayment(trade);
    } else {
      trade.offeredAt = Date.now();
      trade.deadline = trade.offeredAt + paymentWindow;
      if (trade.phase === "seller") {
        trade.phase = "offered";
        getExchange().queue.status = "offered";
      }
      closeAndCommit("Ticket transfer signed. The buyer’s offer is ready.");
      window.scrollTo(0,0);
    }
  },900);
}

async function completePayment(trade) {
  const generation = workGeneration;
  trade.record = {
    transaction: trade.id, listing: trade.listing, seats: [...trade.seats], escrowAccount,
    amountHKD: trade.total, buyerSignature: `IAM-SAMPLE-B-${trade.id}`,
    sellerSignature: `IAM-SAMPLE-S-${trade.id}`,
    buyerVectorRef: `VECTOR-SAMPLE-B-${trade.id}`, sellerVectorRef: `VECTOR-SAMPLE-S-${trade.id}`
  };
  trade.hash = await hashExchangeRecord(trade.record);
  if (generation !== workGeneration) return;
  issueTickets(trade,getExchange());
  navigate("tickets",trade.order);
  notify("Payment secured in escrow. Your tickets are ready.");
}

async function hashExchangeRecord(record) {
  if (!globalThis.crypto?.subtle) return null;
  try {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(record)));
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  } catch {
    return null;
  }
}

function issueTickets(trade, exchange) {
  const {queue} = exchange;
  trade.phase = "issued";
  trade.order = `HX-RS-${trade.id.slice(3)}`;
  if (queue?.id === trade.request && queue.status === "checkout") {
    queue.fulfilled = Math.min(queue.quantity, queue.fulfilled + trade.seats.length);
    queue.status = queue.fulfilled < queue.quantity ? "queued" : "filled";
    queue.message = queue.status === "queued"
      ? "Tickets delivered. You’re still queued for the rest of your request."
      : "Your request is filled.";
    if (queue.status === "queued") advanceMatchingClock(exchange,Date.now());
  }
}

function finishExchangeCheckin(trade) {
  if (!trade || trade.phase !== "issued" || trade.admittedAt || disputeUnderReview(trade)) return;
  delay("exchange-entry", "Checking the sample ticket with the venue…", () => {
    trade.admittedAt = Date.now();
    closeAndCommit("Venue entry verified. Payout stays in escrow until the event ends.");
  }, 1200);
}

function finishEvent(trade) {
  if (trade?.phase !== "issued" || disputeUnderReview(trade)) return;
  delay("exchange-event","Closing the sample event and confirming venue admission…",() => {
    const completedAt = Date.now();
    trade.admittedAt ||= completedAt;
    trade.endedAt = completedAt;
    trade.awardAt = completedAt;
    trade.phase = "settled";
    closeAndCommit("Event complete. Seller payout released.");
  },1050);
}

function explainDispute(trade) {
  const dispute = trade.dispute;
  if (!dispute) return "";
  if (dispute.status === "review") {
    return dispute.kind === "entry"
      ? "Entry denied · waiting for the venue’s response."
      : "Unauthorized payment · waiting for a comparison with the signed record.";
  }
  return dispute.result;
}

function exchangeBuyerPage() {
  const {queue} = getExchange();
  const trade = activeTrade();
  const status = queue?.status || "start";
  return `<div class="columns">
      <section class="panel" aria-labelledby="buy-panel-title">
        ${queue?.message ? notice(queue.message,status==="expired"?"orange":"",status==="filled"?"check":"info") : ""}
        ${showBuyerStatus(queue,trade)}
      </section>
      <aside class="panel">
        <h2>About the waitlist</h2>
        <div class="list-row row"><strong>Sample market price</strong><strong>${money(resaleMarketPrice)} per ticket</strong></div>
        <div class="list-row"><strong>Private offers</strong><small>Only you see your position. You’ll see the seller’s verification status when an offer is ready.</small></div>
      </aside>
    </div>`;
}

function showBuyerStatus(queue, trade) {
  if (queue?.status === "queued") {
    const outstanding = queue.quantity - queue.fulfilled;
    return `<div class="row wrap"><div><h2 id="buy-panel-title">Your waitlist place</h2>
      <p>${quantityLabel(outstanding)} · ${queue.section || "Any section"}${queue.grouped ? " · Seats together" : ""}</p></div>
      <strong class="stat queue-position" aria-label="Position ${queue.position}">#${queue.position}</strong></div>
      <dl class="fact-list"><div><dt>First priority</dt><dd>${offerPriorities[queue.priority]}</dd></div>
      <div><dt>Tickets received</dt><dd>${queue.fulfilled} of ${queue.quantity}</dd></div></dl>
      <p class="panel-note">Next automatic matching round in ${roundCountdown("buyer")}. Your position is visible only to you.</p>
      <div class="actions">${button("Run a matching round","exchange-match")}${button("Leave waitlist","exchange-leave",{variant:"text"})}</div>`;
  }
  if (queue?.status === "seller" && trade) {
    return `<h2 id="buy-panel-title">Waiting for the seller</h2>
      <p class="panel-note">HEXA found a match. The buyer’s offer opens after the seller transfers and signs for the tickets.</p>
      ${navButton("Open seller offer","transactions",trade.id,"","")}`;
  }
  if (queue?.status === "offered" && trade) {
    return `<h2 id="buy-panel-title">Your offer is ready</h2><p class="panel-note">The seller transferred the tickets to HEXA. Review the seats and price before paying.</p>
      ${navButton("Review buyer offer","transactions",trade.id,"","")}`;
  }
  if (queue?.status === "checkout" && trade) {
    return `<h2 id="buy-panel-title">Your offer is in checkout</h2><p class="panel-note">Complete the buyer’s payment to claim the held tickets.</p>
      ${navButton("Resume payment","transactions",trade.id,"","")}`;
  }
  if (queue?.status === "filled") {
    return `<h2 id="buy-panel-title">Your tickets are ready</h2><p class="panel-note">You received ${queue.fulfilled} of ${queue.quantity} requested tickets. HEXA holds the seller’s payout until the event ends.</p>
      <div class="actions">${navButton("View tickets &amp; payout","tickets","","","")}${button("Request more tickets","exchange-leave",{variant:"secondary"})}</div>`;
  }
  return buyerForm(queue);
}

const selectOption = (value, label, selected) =>
  `<option value="${escape(value)}"${String(value) === String(selected) ? " selected" : ""}>${escape(label)}</option>`;
const quantityLabel = count => `${count} ticket${count === 1 ? "" : "s"}`;
const formatTime = value => new Intl.DateTimeFormat("en-HK", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Hong_Kong"
}).format(value);
const secondsUntil = (deadline, now) => Math.max(0,Math.ceil((deadline - now) / 1000));

function paymentCountdownValue(deadline, now=Date.now()) {
  const seconds = secondsUntil(deadline,now);
  const parts = [Math.floor(seconds / 3600),Math.floor(seconds / 60) % 60,seconds % 60];
  return parts.map(value => String(value).padStart(2,"0")).join(":");
}

const countdown = deadline => `<span class="price timer" aria-label="Time remaining" role="timer" data-deadline="${deadline}">${paymentCountdownValue(deadline)}</span>`;

function roundCountdownValue(view, now=Date.now()) {
  const exchange = getExchange();
  const rounds = view === "seller" ? matchingRoundsDue(exchange,now) : 0;
  return `${secondsUntil(exchange.nextRoundAt + rounds * matchingInterval,now)}s`;
}

const roundCountdown = view => `<strong class="timer" role="timer" aria-label="${view === "seller" ? "Next listing release" : "Next automatic matching round"}" data-round-countdown="${view}">${roundCountdownValue(view)}</strong>`;

function buyerForm(prefs) {
  const quantity = prefs?.quantity || 2;
  return `<h2 id="buy-panel-title">Ticket preferences</h2>
    ${form("exchange-queue", `<div class="two resale-fields">
      ${field("exchange-quantity","Tickets",`<select id="exchange-quantity" name="quantity">${[1,2,3,4].map(count => selectOption(count,quantityLabel(count),quantity)).join("")}</select>`)}
      ${field("exchange-section","Section",`<select id="exchange-section" name="section">${["",...resaleSections].map(area => selectOption(area,area || "Any section",prefs?.section || "")).join("")}</select>`)}
      </div>
      ${field("exchange-priority","First priority",`<select id="exchange-priority" name="priority">${Object.entries(offerPriorities).map(([value,label]) => selectOption(value,label,prefs?.priority || "safety")).join("")}</select>`,"Seller standing puts offers without account warnings first.")}
      <label class="choice seat-preference" id="seating-choice"${quantity === 1 ? " hidden" : ""}>
        <input type="checkbox" name="grouped"${chosen(prefs?.grouped ?? true)}>
        <span>Seats must be together<small>Leave this unchecked to receive tickets across multiple rounds.</small></span>
      </label>
      <div class="actions form-actions">${submit(prefs?.status === "expired" ? "Rejoin waitlist" : "Join waitlist")}
        <small class="small">You can review or decline any offer.</small>
      </div>`)}`;
}

function viewOffer(trade) {
  const {queue} = getExchange();
  const listing = listingById(trade.listing);
  const wanted = queue.quantity - queue.fulfilled;
  const extra = !listing.split && trade.seats.length > wanted;
  const seatControls = listing.split && trade.available.length > 1
    ? `<fieldset class="seat-choices"><legend>Choose seats</legend><div class="seat-list">
        ${trade.available.map(seat => `<label class="choice"><input type="checkbox" name="seat" value="${seat}"${chosen(trade.seats.includes(seat))}> Seat ${seat}</label>`).join("")}
      </div></fieldset>`
    : `<strong>${seatLabel(listing, trade.seats)}</strong>`;
  return `<div class="row wrap"><div><h2 id="buy-panel-title">Offer received (buyer)</h2>
      <p>${listing.section} · Row ${listing.row}</p></div>
      <div class="offer-clock"><small class="small">Time to pay</small>${countdown(trade.deadline)}</div></div>
    ${listing.warning ? notice(escape(listing.warning) + " · Identity verified","orange","flag") : '<p class="verified-text inline">'+icon("check","sm")+' Seller identity verified</p>'}
    <p>The seller’s signed transfer is held by HEXA. Review the seats and price before paying.</p>
    ${form("exchange-accept", `<div class="form-actions">${seatControls}</div>
      ${extra ? notice(`You asked for ${wanted}, but these ${trade.seats.length} seats are sold as a group. You would pay ${money(trade.total)} in total.`,"orange") : ""}
      <dl class="fact-list">
        <div><dt>Listing price per ticket</dt><dd>${money(listing.price)}</dd></div>
        <div><dt>Sample market price per ticket</dt><dd>${money(resaleMarketPrice)}</dd></div>
        <div class="total"><dt>Total</dt><dd id="offer-total" aria-live="polite">${money(trade.total)}</dd></div>
      </dl><div id="offer-error" aria-live="polite"></div>
      <div class="actions">${submit("Continue to payment")}${button("Decline offer","exchange-decline",{variant:"secondary"})}</div>
      <div class="form-actions">${button("Simulate expiry","exchange-expire",{variant:"text"})}</div>`)}
    `;
}

function exchangeSellerPage() {
  const {selected,options,listed} = listingProofs();
  const booking = options[selected];
  return `<div id="seller-next">${renderSellerNext()}</div>
    <div class="columns">
      <section class="panel"><h2>List tickets for resale</h2>
      ${form("exchange-listing", `
        ${field("exchange-proof","Sample proof of purchase",`<select id="exchange-proof" name="proof">${Object.entries(options).map(([key,sample]) =>
          selectOption(key,`${sample.reference} · ${listed.has(key) ? "Already listed" : sample.description}`,selected)).join("")}</select>`,"The demo selects an unused booking each time you publish a listing.")}
        ${field("exchange-file","Upload proof or ticket",'<input id="exchange-file" name="file" type="file" accept=".pdf,.png,.jpg,.jpeg">',"Attachments use the unused demo booking.")}
        <p id="seller-seat-preview" class="inline seat-preview">${icon("ticket","sm")} ${seatLabel(booking,booking.seats)}</p>
        ${field("exchange-price","Price per ticket (HKD)",'<input id="exchange-price" name="price" type="number" min="1" max="5000" step="1" value="620" required>')}
        ${field("exchange-split","How to sell the seats",'<select id="exchange-split" name="split"><option value="split">Sell separately or together</option><option value="bundle">Sell as one group</option></select>')}
        <div class="actions form-actions">${submit("Check proof with issuer")}<small class="small">The issuer check is simulated.</small></div>
      `)}
      </section>
      <aside class="stack" id="seller-sidebar">${renderSellerSidebar()}</aside>
    </div>`;
}

function renderSellerNext() {
  const exchange = getExchange();
  const trade = activeTrade();
  const listing = exchange.sellers.at(-1);
  let title, description, action;
  if (trade) {
    title = sellerCanTransfer(trade) ? "A buyer matched" : "The buyer can continue";
    description = sellerCanTransfer(trade) ? "Transfer your matched tickets to HEXA to open the buyer’s offer." : "The seller’s tickets are held in escrow.";
    action = navButton(sellerCanTransfer(trade) ? "Open seller offer" : "Open buyer offer","transactions",trade.id,"","");
  } else if (exchange.queue?.status === "queued") {
    title = "The waitlist is active";
    description = "The next matching round runs automatically.";
    action = navButton("View waitlist","resale","","","");
  } else if (listing) {
    title = `Listing ${escape(listing.id)} published`;
    description = `${seatLabel(listing,listing.seats)} · ${money(listing.price)} each`;
    action = exchange.queue?.status === "filled" ? button("Start another request","exchange-new-request") :
      navButton("Set buyer preferences","resale","","","");
  } else return "";
  return `<section class="next-action"><div><h2>${title}</h2><p>${description}</p></div>${action}</section>`;
}

function renderSellerSidebar() {
  const exchange = getExchange();
  const active = ["queued","seller","offered","checkout"].includes(exchange.queue?.status);
  const waitlistLength = exchange.buyersAhead + Number(active);
  return `<section class="panel"><h2>Waitlist length</h2>
      <div class="row list-row"><strong>Buyers waiting for ${resaleEvent.name}</strong><span class="stat queue-position" aria-live="polite">${waitlistLength}</span></div>
      <p>Sellers see the simulated total only.</p></section>
      <section class="panel"><h2>Your listings</h2>
        <p>Next listing release in ${roundCountdown("seller")}.</p>
        ${exchange.sellers.length ? exchange.sellers.map(listing => {
          const seats = availableSeats(listing);
          const reference = listing.reference ?? proofSamples[listing.proof]?.reference;
          const releaseAt = exchange.nextRoundAt + (listing.release - exchange.round - 1) * matchingInterval;
          const releasedLabel = `${listing.id} · ${seats.length ? quantityLabel(seats.length)+" available" : "All seats allocated"}`;
          const availability = releaseAt > Date.now()
            ? `<strong data-listing-release-at="${releaseAt}" data-released-label="${escape(releasedLabel)}">${listing.id} · Releases next round</strong>`
            : `<strong>${escape(releasedLabel)}</strong>`;
          return `<div class="list-row">${availability}
            <p>${seatLabel(listing, listing.seats)}<br>${money(listing.price)} each · ${listing.split ? "Can split" : "Group only"}</p>
            ${reference ? `<small>${escape(reference)}</small>` : ""}</div>`;
        }).join("") : '<p>Your verified listings appear here after publishing.</p>'}
      </section>`;
}

const dealStatus = {
  seller: "Awaiting seller transfer", offered: "Buyer offer ready", pending: "Awaiting buyer payment", issued: "Tickets delivered",
  settled: "Seller paid", cancelled: "Cancelled", refunded: "Buyer refunded"
};

function tradeHistory(trades, selected, route) {
  if (trades.length < 2) return "";
  const key = route === "tickets" ? "order" : "id";
  const label = route === "tickets" ? "Ticket history" : "Transaction history";
  return `<div class="event-picker" role="group" aria-label="${label}">
    ${[...trades].reverse().map(item => `<button type="button" class="chip" data-nav="${route}" data-arg="${item[key]}" aria-pressed="${item.id === selected.id}">${item[key]}</button>`).join("")}</div>`;
}

function transactionsPage() {
  const trade = selectedTrade();
  if (!trade) {
    return `<section class="panel empty">${icon("ticket","lg")}<h2>No offers yet</h2>
      <p>Join the waitlist. The seller’s transfer appears here when a listing matches.</p>
      ${navButton("Open the waitlist","resale","","","")}</section>`;
  }
  const history = tradeHistory(getExchange().trades,trade,"transactions");
  if (trade.order) {
    return `${history}<section class="panel empty">${icon("ticket","lg")}<h2>${dealStatus[trade.phase]}</h2>
      <p>Open the ticket, seller payout, and transaction details together.</p>
      ${navButton("View tickets &amp; payout","tickets",trade.order,"","")}</section>`;
  }
  if (trade.phase === "offered" && trade === activeTrade()) {
    return `${history}<div class="columns">
      <section class="panel" aria-labelledby="buy-panel-title">${viewOffer(trade)}</section>
      <aside class="panel"><h2>Escrow</h2><p class="mono">${trade.id}</p>
        ${escrowTimeline(trade)}
        <div class="actions form-actions">${button("Simulate a withdrawal","open",{arg:`exchange-withdraw:${trade.id}`,variant:"text"})}</div>
      </aside></div>`;
  }

  const canTransfer = sellerCanTransfer(trade);
  const canPay = buyerCanPay(trade);
  const status = canTransfer ? "Awaiting seller transfer" : dealStatus[trade.phase];
  const title = canTransfer ? "Offer made (seller)" : canPay ? "Pay for your tickets" : "Offer details";
  const listing = listingById(trade.listing);
  return `${history}
    <div class="columns">
      <section class="panel" aria-labelledby="escrow-title">
          <div class="row wrap spread-heading"><div><h2 id="escrow-title">${title}</h2><p>${trade.id} · ${status}</p></div>
            ${canPay ? `<div class="offer-clock"><small>Time to pay</small>${countdown(trade.deadline)}</div>` : ""}</div>
          ${canTransfer ? `<p>Transfer ${quantityLabel((trade.available ?? trade.seats).length)} to <code class="escrow-account">${escrowAccount}</code>, then complete the biometric check and sign with iAM Smart.</p>` : ""}
          ${canPay ? `<p>Send ${money(trade.total)} to <code class="escrow-account">${escrowAccount}</code> to receive your tickets after signing.</p>` : ""}
          ${escrowTimeline(trade)}
          <div class="actions form-actions">
            ${canTransfer ? button("Transfer tickets to HEXA","open",{arg:`exchange-seller-transfer:${trade.id}`}) : ""}
            ${canPay ? button("Pay to HEXA escrow","open",{arg:`exchange-buyer-payment:${trade.id}`}) : ""}
            ${trade.phase === "cancelled" ? navButton("Return to waitlist","resale","","","") : ""}
            ${activeTradePhases.includes(trade.phase) ? button("Simulate a withdrawal","open",{arg:`exchange-withdraw:${trade.id}`,variant:"text"}) : ""}
          </div>
      </section>
      <aside class="stack"><section class="panel"><h2>Seats and total</h2>
        <p>${seatLabel(listing, trade.seats)}</p>
        <dl class="fact-list"><div><dt>Quantity</dt><dd>${trade.seats.length}</dd></div>
          <div class="total"><dt>Order total</dt><dd>${money(trade.total)}</dd></div></dl></section>
        ${transactionRecordPanel(trade)}
      </aside>
    </div>`;
}

function disputePanel(trade) {
  const reviewPending = disputeUnderReview(trade);
  const canDispute = !trade.dispute && trade.record && ["issued","settled"].includes(trade.phase);
  if (!canDispute && !trade.dispute) return "";
  return `<section class="panel"><h2>Disputes</h2>
    ${trade.dispute ? notice(escape(explainDispute(trade)),reviewPending ? "orange" : trade.phase === "refunded" ? "green" : "") :
      '<p>Report a ticket rejected at the venue or a payment you didn’t authorize.</p>'}
    <div class="actions">${canDispute ? button("Open a dispute","open",{arg:`exchange-dispute:${trade.id}`,variant:"secondary"}) : ""}
      ${reviewPending ? button("Review sample evidence","open",{arg:`exchange-review:${trade.id}`}) : ""}</div></section>`;
}

function transactionRecordPanel(trade) {
  if (!trade.record && !trade.hash) return "";
  const canPurge = trade.record && trade.hash && !disputeUnderReview(trade) && ["settled","cancelled","refunded"].includes(trade.phase);
  return `<section class="panel" id="transaction-record"><h2>Transaction record</h2>
    <p>${trade.record ? "HEXA keeps the sample signing record and its SHA-256 hash in this browser." :
      "Sample signing details were cleared. The hash is still available."}</p>
    ${trade.hash ? `<code class="mono digest" title="${trade.hash}">${trade.hash}</code>` : ""}
    <div class="actions form-actions">
      ${trade.record && trade.hash ? button("Check record integrity","open",{arg:`exchange-record:${trade.id}`,variant:"secondary"}) : ""}
      ${canPurge ? button("Simulate retention cleanup","open",{arg:`exchange-purge:${trade.id}`,variant:"text"}) : ""}
    </div></section>`;
}

function payoutPanel(trade) {
  const reviewPending = disputeUnderReview(trade);
  const payouts = getExchange().trades.filter(item => item.phase === "settled");
  const totalPaid = payouts.reduce((sum,item) => sum + item.total,0);
  return `<section class="panel"><h2>Seller payout</h2>
    ${trade.phase === "settled" ? `<span class="price wallet-value">${money(trade.total)}</span><p>Released to the seller after the event.</p>
      ${payouts.length > 1 ? `<div class="list-row"><strong>Total paid across sales</strong><p>${money(totalPaid)}</p></div>` : ""}` :
      trade.phase === "refunded" ? "<p>The buyer received a refund.</p>" :
      `<p>${reviewPending ? "Held while HEXA reviews the dispute." : "Held by HEXA until the event ends."}</p>
      ${reviewPending ? "" : button("Simulate event ending","open",{arg:`exchange-event:${trade.id}`})}`}
    </section>`;
}

function escrowTimeline(trade) {
  const cancelled = trade.phase === "cancelled";
  const refunded = trade.phase === "refunded";
  const delivered = Boolean(trade.order) && !refunded;
  const paid = trade.phase === "settled";
  const moneyState = cancelled ? (trade.buyer ? "Returned to buyer" : "No payment deposited") : refunded
    ? "Refunded to buyer" : paid ? "Released to seller" : trade.buyer ? "Held by HEXA · buyer signed" : "Awaiting buyer signature";
  const seatState = cancelled ? (trade.seller ? "Returned to seller" : "No tickets deposited") : refunded
    ? "Ticket access revoked" : delivered ? "In Tickets &amp; payout" : trade.seller ? "Held by HEXA · seller signed" : "Awaiting signed seller transfer";
  const entryState = cancelled ? trade.cancelledBy : refunded ? "Venue denied entry" : paid
    ? `Event complete · ${formatTime(trade.awardAt)}` : trade.admittedAt ? "Admission verified · awaiting event end" : "Payout after the event";
  return `<ol class="timeline">
    ${escrowStep("Tickets", seatState, trade.seller && !cancelled && !refunded)}
    ${escrowStep("Payment", moneyState, trade.buyer && !cancelled && !refunded)}
    ${escrowStep("Event & seller payout", entryState, paid)}
  </ol>`;
}

const escrowStep = (label, description, complete) =>
  `<li class="escrow-step"><b>${label}${complete ? icon("check","sm") : ""}</b><span>${description}</span></li>`;

function exchangeDialog(view, id) {
  const trade = tradeById(id);
  switch(view) {
    case "exchange-proof":
      return ["Checking the ticket",`<p>The demo issuer API compares the booking with the ticket record and the listing pool.</p>`];
    case "exchange-list-proof-failed":
      return ["Listing could not be verified", `${notice(sellerDraft?.error || "Check the sample booking record.","red","flag")}
        ${sellerDraft?.duplicate ? button("Use fresh demo proof","exchange-fresh-proof") : ""}`];
    case "exchange-listing-biometric":
      return biometricDialog("The sample issuer API verified the booking.");
    case "exchange-listing-ready":
      return ["Publish verified listing", `${biometricResult()}
        <p>Add the verified tickets to the waitlist’s matching pool.</p>
        ${button("Publish listing","exchange-publish")}`];
    case "exchange-seller-transfer":
      if (!sellerCanTransfer(trade)) break;
      return ["Transfer tickets to HEXA",`<p>Send ${quantityLabel((trade.available ?? trade.seats).length)} to <code class="escrow-account">${escrowAccount}</code>. HEXA holds the tickets after your biometric check and signature.</p>
        ${button("Confirm demo ticket transfer","open",{arg:`exchange-seller-biometric:${id}`})}`];
    case "exchange-buyer-payment":
      if (!buyerCanPay(trade)) break;
      return ["Payment to HEXA escrow", `<p>Send ${money(trade.total)} to <code class="escrow-account">${escrowAccount}</code>. The seller’s tickets are already held by HEXA.</p>
        ${button("Confirm demo payment details","open",{arg:`exchange-buyer-biometric:${id}`})}`];
    case "exchange-seller-biometric":
      if (!sellerCanTransfer(trade)) break;
      return biometricDialog("Verify the seller’s biometric check before signing the transfer.");
    case "exchange-buyer-biometric":
      if (!buyerCanPay(trade)) break;
      return biometricDialog("Verify the buyer’s biometric check before signing the payment.");
    case "exchange-seller-sign":
      if (!sellerCanTransfer(trade)) break;
      return ["Sign the ticket transfer",`${biometricResult()}
        <p>Your demo signature confirms the ticket transfer to HEXA.</p>
        ${button("Sign with iAM Smart","exchange-sign-seller",{arg:id})}`];
    case "exchange-buyer-sign":
      if (!buyerCanPay(trade)) break;
      return ["Sign the escrow payment",`${biometricResult()}
        <p>Your demo signature confirms payment to HEXA and releases the held tickets to you.</p>
        ${button("Sign with iAM Smart","exchange-sign-buyer",{arg:id})}`];
    case "exchange-entry":
      if (!trade) break;
      return ["Verify venue entry", `<p>Check the sample ticket against the venue record. HEXA holds the payout until the event ends.</p>
        ${button("Confirm demo admission","exchange-check-in",{arg:trade.id})}`];
    case "exchange-event":
      if (trade?.phase !== "issued" || disputeUnderReview(trade)) break;
      return ["Simulate the event ending",`<p>Close the sample event, confirm venue admission and release the held payment to the seller.</p>
        ${button("Confirm event ended","exchange-end-event",{arg:id})}`];
    case "exchange-withdraw":
      if (!trade) break;
      return ["Simulate a withdrawal?", `<p>Any held payment returns to the buyer. Reserved seats return to the seller’s listing.</p>
        ${button("Return the held assets","exchange-withdraw-confirm",{arg:trade.id,variant:"danger"})}`];
    case "exchange-dispute":
      if (!trade) break;
      return ["Open a dispute", modalForm("exchange-dispute", `
        <input type="hidden" name="trade" value="${trade.id}">
        ${field("dispute-type","Reason",`<select id="dispute-type" name="reason">${trade.phase === "issued" && !trade.admittedAt ? '<option value="entry">Ticket was rejected at the venue</option>' : ""}<option value="payment">I didn’t authorize the payment</option></select>`)}
        <p>HEXA checks the venue’s entry record or the signed payment record, depending on the claim.</p>`,"Submit demo dispute","")];
    case "exchange-review": {
      if (!trade?.dispute) break;
      const entry = trade.dispute.kind === "entry";
      return [entry ? "Review venue evidence" : "Review payment evidence", modalForm("exchange-review", `
        <input type="hidden" name="trade" value="${trade.id}">
        <p>${entry ? "The buyer attaches a sample entry notice. The venue compares it with the admission record." : "Compare a sample biometric reference and iAM Smart signature against the recorded transaction."}</p>
        ${field("evidence-sample",entry ? "Sample venue response" : "Sample identity comparison",
          `<select id="evidence-sample" name="evidence">${entry
            ? '<option value="denied">Venue confirms entry was denied</option><option value="unconfirmed">Venue could not confirm denial</option>'
            : '<option value="matches">Reference and signature match</option><option value="different">Reference does not match</option>'}</select>`)}`,"Run demo review","")];
    }
    case "exchange-record":
      if (!trade?.record) break;
      return ["Check record integrity", `<p>Recalculate the SHA-256 fingerprint and compare it with the stored reference.</p>
        <div class="actions">${button("Check original record","exchange-hash-original",{arg:trade.id})}
          ${button("Check edited sample","exchange-hash-edited",{arg:trade.id,variant:"secondary"})}</div>`];
    case "exchange-purge":
      if (!trade?.record) break;
      return ["Simulate post-event cleanup?", `<p>Clear the sample signatures and biometric references. The SHA-256 reference remains as a fingerprint.</p>
        ${button("Clear sample evidence","exchange-purge-confirm",{arg:trade.id,variant:"danger"})}`];
  }
  return ["Demo transaction","<p>Open a transaction to use this control.</p>"];
}

function biometricDialog(description) {
  return ["Biometric check",`<p>${description}</p>
    <div class="camera-preview">
      <video class="camera-feed" autoplay muted playsinline hidden aria-label="Live camera preview"></video>
      <span class="face-frame" aria-hidden="true">${icon("user","lg")}</span>
    </div>
    <p>Follow four random head prompts, with three seconds for each. Frames are checked live on this device and discarded. Identity verification is simulated.</p>
    <p id="camera-status" class="small" role="status"></p>
    <p id="head-timer" class="small" role="timer" hidden></p>
    <div class="actions">
      ${button("Open camera","exchange-camera")}
      <button type="button" class="button" data-action="exchange-biometric" hidden>Run demo check</button>
    </div>`];
}

function biometricResult() {
  return notice("Head movement detected. Demo check passed.","green","check");
}

function stopBiometricCamera() {
  stopHeadCheck?.();
  stopHeadCheck = null;
  cameraRequest++;
  const preview = dialog.querySelector(".camera-feed");
  preview?.parentElement.removeAttribute("data-head-step");
  const timer = dialog.querySelector("#head-timer");
  if (timer) timer.hidden = true;
  if (!preview?.srcObject) return;
  preview.srcObject.getTracks().forEach(track => track.stop());
  preview.srcObject = null;
}

async function openBiometricCamera() {
  const preview = dialog.querySelector(".camera-feed");
  if (!dialog.open || !preview) return;

  const request = ++cameraRequest;
  const isCurrent = () => cameraRequest === request && preview.isConnected && dialog.open;
  const start = dialog.querySelector("[data-action=exchange-camera]");
  const finish = dialog.querySelector("[data-action=exchange-biometric]");
  const status = dialog.querySelector("#camera-status");
  const showUnavailable = message => {
    stopBiometricCamera();
    preview.hidden = true;
    preview.parentElement.classList.remove("live");
    start.hidden = false;
    start.disabled = false;
    start.textContent = "Try camera again";
    finish.hidden = true;
    finish.disabled = false;
    status.textContent = message;
    start.focus();
  };

  start.disabled = true;
  finish.hidden = true;
  status.textContent = "Waiting for camera permission…";
  if (!navigator.mediaDevices?.getUserMedia) {
    showUnavailable("Camera access is unavailable here. Open the demo directly in Chrome to use your camera.");
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"user"}},audio:false});
    if (!isCurrent()) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    preview.muted = true;
    preview.srcObject = stream;
    preview.hidden = false;
    preview.parentElement.classList.add("live");
    await preview.play();
    if (!isCurrent()) return;
    start.hidden = true;
    finish.hidden = false;
    finish.textContent = "Run demo check";
    status.textContent = "Camera is on.";
    finish.focus();
    for (const track of stream.getVideoTracks()) {
      track.addEventListener("ended",() => {
        if (isCurrent()) showUnavailable("The camera switched off. Open it to start a new sequence.");
      },{once:true});
    }
  } catch (error) {
    if (!isCurrent()) return;
    const messages = {
      NotAllowedError:"Camera access was blocked. Check the browser’s camera permission or open the demo directly in Chrome.",
      NotFoundError:"No camera was found on this device.",
      NotReadableError:"The camera is unavailable. Close any app using it and try again."
    };
    showUnavailable(messages[error.name] || "The camera could not start. Try opening it again.");
  }
}

function runBiometric() {
  const [,role,step] = dialogView.split("-");
  const control = dialog.querySelector("[data-action=exchange-biometric]");
  if (step !== "biometric" || !control || control.hidden) return;
  const id = dialogParam;
  const trade = tradeById(id);
  const eligible = {listing:sellerDraft?.verified, seller:sellerCanTransfer(trade), buyer:buyerCanPay(trade)};
  if (!eligible[role]) return;
  const preview = dialog.querySelector(".camera-feed");
  const frame = preview.parentElement;
  const status = dialog.querySelector("#camera-status");
  const timer = dialog.querySelector("#head-timer");
  if (!preview.srcObject?.getVideoTracks().some(track => track.readyState === "live")) {
    const start = dialog.querySelector("[data-action=exchange-camera]");
    stopBiometricCamera();
    preview.hidden = true;
    frame.classList.remove("live");
    control.hidden = true;
    start.disabled = false;
    start.hidden = false;
    status.textContent = "Open the camera to start a new sequence.";
    start.focus();
    return;
  }
  control.disabled = true;
  control.textContent = "Checking head movement…";
  const report = (direction,message,timing) => {
    frame.dataset.headStep = direction;
    if (status.textContent !== message) status.textContent = message;
    timer.hidden = !timing;
    if (timer.textContent !== timing) timer.textContent = timing;
  };
  const complete = (passed,message) => {
    stopHeadCheck = null;
    frame.removeAttribute("data-head-step");
    timer.hidden = true;
    if (passed) {
      status.textContent = "Head movement detected.";
      finishBiometric(role,id,trade);
    } else {
      status.textContent = message;
      control.textContent = "Retry head movement";
      control.disabled = false;
    }
  };
  try {
    stopHeadCheck = watchHeadMovement(preview,report,complete);
  } catch {
    complete(false,"The head movement check couldn’t start. Let the camera load and try again.");
  }
}

function finishBiometric(role,id,trade) {
  dialog.querySelector(".camera-preview")?.classList.add("scanning");
  delay("exchange-biometric","Completing the simulated biometric check…",() => {
    if (role === "listing") {
      sellerDraft.biometric = true;
      openDialog("exchange-listing-ready");
    } else if (role === "buyer" && paymentExpired(trade)) {
      cancelTrade(trade,"expired");
      closeAndCommit("Payment window expired.");
    } else {
      openDialog(`exchange-${role}-sign:${id}`);
    }
  },650);
}

function beginListing(data) {
  const {selected,options,listed} = listingProofs();
  const proof = data.get("file")?.name ? selected : String(data.get("proof"));
  const price = Number(data.get("price"));
  if (!Object.hasOwn(options, proof) || !Number.isInteger(price) || price < 1 || price > 5000) {
    notify("Choose a sample booking and an asking price between HK$1 and HK$5,000.");
    return;
  }
  sellerDraft = {proof, booking:options[proof], price, split:data.get("split") === "split"};
  openDialog("exchange-proof");
  delay("exchange-proof", "Running the simulated issuer API and duplicate check…", () => {
    if (proof === "invalid") sellerDraft.error = "The issuer could not verify this sample booking.";
    if (listed.has(proof)) {
      sellerDraft.duplicate = true;
      sellerDraft.error = "These tickets are already in the listing pool. Duplicate listings are blocked. Choose the fresh demo proof for another listing.";
    }
    sellerDraft.verified = !sellerDraft.error;
    openDialog(sellerDraft.verified ? "exchange-listing-biometric" : "exchange-list-proof-failed");
  }, 850);
}

function publishListing() {
  if (dialogView !== "exchange-listing-ready" || !sellerDraft?.biometric) return;
  const exchange = getExchange();
  const {proof,price,split} = sellerDraft;
  const {reference,section,row,seats} = sellerDraft.booking;
  const release = exchange.round + matchingRoundsDue(exchange,Date.now()) + 1;
  exchange.sellers.push({
    id: `R-${301 + exchange.sellers.length}`, proof, reference, section, row, seats, price, split, release
  });
  sellerDraft = null;
  closeAndCommit("Listing verified. It releases in the next round.");
  window.scrollTo(0,0);
  document.querySelector("#seller-next button")?.focus({preventScroll:true});
}

function chooseFreshProof() {
  const select = document.querySelector("#exchange-proof");
  if (!select) return;
  select.value = listingProofs().selected;
  handleExchangeChange(select);
  closeDialog();
  select.focus();
}

function acceptExchangeOffer(data) {
  const {queue} = getExchange();
  const trade = activeTrade();
  if (trade?.phase !== "offered" || !trade.seller) return;
  if (paymentExpired(trade)) {
    cancelTrade(trade,"expired");
    commit("Offer expired.");
    return;
  }
  const listing = listingById(trade.listing);
  const want = queue.quantity - queue.fulfilled;
  const seats = listing.split && trade.available.length > 1
    ? Array.from(new Set(data.getAll("seat").map(Number))).sort((a,b) => a-b)
    : trade.seats;
  const valid = seats.length > 0 && seats.every(seat => trade.available.includes(seat));
  const fits = !listing.split || seats.length <= want;
  const grouped = !queue.grouped || ((listing.split ? seats.length === want : seats.length >= want) && hasAdjacentSeats(seats));
  if (!valid || !fits || !grouped) {
    const explanation = queue.grouped ? `Choose ${want} adjacent seats.` : `Choose between 1 and ${want} seats.`;
    document.querySelector("#offer-error").innerHTML = notice(explanation,"red");
    return;
  }
  acceptSeats(trade,seats);
}

function evaluateDispute(trade, evidence) {
  if (!trade?.dispute || !["review","referred"].includes(trade.dispute.status)) return;
  const dispute = trade.dispute;
  const entry = dispute.kind === "entry";
  delay("exchange-review",entry ? "Checking the sample venue admission log…" : "Comparing the sample signature, biometric reference and record hash…", async () => {
    const generation = workGeneration;
    let result, status = "resolved";
    if (entry && evidence === "denied") {
      trade.phase = "refunded";
      const queue = getExchange().queue;
      if (queue?.id === trade.request) {
        queue.fulfilled = Math.max(0, queue.fulfilled - trade.seats.length);
        if (queue.status === "filled") {
          queue.status = "queued";
          queue.message = "You’re back in the queue for replacement seats.";
          advanceMatchingClock(getExchange(),Date.now());
        }
      }
      result = "The venue confirmed the ticket was rejected. The buyer was refunded and ticket access was revoked.";
    } else if (entry) {
      result = "The venue could not confirm the denial. Payout remains held until admission is verified.";
    } else {
      const match = trade.hash && await hashExchangeRecord(trade.record) === trade.hash;
      if (match && evidence === "matches") {
        result = "The original record matched. The sample biometric reference and signature support the payment authorization.";
      } else {
        status = "referred";
        result = "The sample evidence needs manual review. HEXA made no automatic decision on the claim.";
      }
    }
    if (generation !== workGeneration) return;
    trade.dispute = {...dispute,status,result};
    closeAndCommit("Sample dispute review complete.");
  }, 1300);
}

function compareExchangeRecord(trade, edited) {
  if (!trade?.record || !trade.hash) return;
  delay("exchange-record", "Calculating the sample record hash…", async () => {
    const record = edited ? {...trade.record, amountHKD: trade.record.amountHKD + 50} : trade.record;
    const digest = await hashExchangeRecord(record);
    if (dialogView !== "exchange-record" || dialogParam !== trade.id) return;
    renderDialog();
    alertDialog(digest === trade.hash ? "Hash matches the stored reference." : "Hash mismatch. The edited sample differs from the original record.",
      digest === trade.hash ? "green" : "red");
    dialog.querySelector(".dialog-body button")?.focus();
  }, 500);
}

function respondToOffer(outcome) {
  const trade = activeTrade();
  if (trade?.phase !== "offered") return;
  if (paymentExpired(trade)) outcome = "expired";
  if (cancelTrade(trade,outcome)) {
    navigate("resale");
    notify(outcome === "expired" ? "Offer expired." : "Offer declined. You’re still in the waitlist.");
  }
}

const exchangeActions = {
  "exchange-match": () => releaseListings(),
  "exchange-leave": () => {
    if (activeTrade()) return;
    getExchange().queue = null;
    commit();
  },
  "exchange-new-request": () => {
    if (activeTrade()) return;
    getExchange().queue = null;
    navigate("resale");
  },
  "exchange-decline": () => respondToOffer("declined"),
  "exchange-expire": () => respondToOffer("expired"),
  "exchange-camera": openBiometricCamera,
  "exchange-biometric": runBiometric,
  "exchange-publish": publishListing,
  "exchange-fresh-proof": chooseFreshProof,
  "exchange-sign-buyer": id => signTransfer(tradeById(id), "buyer"),
  "exchange-sign-seller": id => signTransfer(tradeById(id), "seller"),
  "exchange-check-in": id => finishExchangeCheckin(tradeById(id)),
  "exchange-end-event": id => finishEvent(tradeById(id)),
  "exchange-withdraw-confirm": id => {
    if (cancelTrade(tradeById(id))) closeAndCommit("Exchange cancelled. The held assets were returned.");
  },
  "exchange-hash-original": id => compareExchangeRecord(tradeById(id), false),
  "exchange-hash-edited": id => compareExchangeRecord(tradeById(id), true),
  "exchange-purge-confirm": id => {
    const trade = tradeById(id);
    if (!trade?.hash || disputeUnderReview(trade) || !["settled","cancelled","refunded"].includes(trade.phase)) return;
    delete trade.record;
    closeAndCommit("Sample signing details cleared. The hash was kept.");
  }
};

const exchangeForms = {
  "exchange-queue": data => {
    const quantity = Number(data.get("quantity"));
    const section = String(data.get("section"));
    const priority = String(data.get("priority"));
    if (![1,2,3,4].includes(quantity) || (section && !resaleSections.includes(section)) || !Object.hasOwn(offerPriorities,priority)) return;
    if (activeTrade()) return;
    const preferences = {quantity, section, priority, grouped: quantity > 1 && data.has("grouped"), fulfilled: 0};
    placeInQueue(preferences);
    commit("You joined the waitlist.");
  },
  "exchange-listing": beginListing,
  "exchange-accept": acceptExchangeOffer,
  "exchange-dispute": data => {
    const trade = tradeById(data.get("trade"));
    const kind = data.get("reason");
    if (!trade?.record || trade.dispute || !["issued","settled"].includes(trade.phase)) return;
    if (kind !== "payment" && !(kind === "entry" && trade.phase === "issued" && !trade.admittedAt)) return;
    trade.dispute = {kind, status: "review"};
    closeAndCommit("Dispute opened for sample review.");
  },
  "exchange-review": data => evaluateDispute(tradeById(data.get("trade")), data.get("evidence"))
};

function handleExchangeChange(target) {
  if (target.name === "quantity" && target.form?.dataset.form === "exchange-queue") {
    document.querySelector("#seating-choice").hidden = target.value === "1";
  }
  if (target.id === "exchange-proof" || target.id === "exchange-file") {
    const {file,proof} = target.form.elements;
    const {selected,options} = listingProofs();
    proof.disabled = file.files.length > 0;
    if (proof.disabled) proof.value = selected;
    const booking = options[proof.value];
    document.querySelector("#seller-seat-preview").innerHTML = icon("ticket","sm") + " " + seatLabel(booking,booking.seats);
  }
  if (target.name === "seat" && target.form?.dataset.form === "exchange-accept") {
    const count = new FormData(target.form).getAll("seat").length;
    document.querySelector("#offer-total").textContent = money(listingById(activeTrade().listing).price * count);
    document.querySelector("#offer-error").replaceChildren();
  }
}
