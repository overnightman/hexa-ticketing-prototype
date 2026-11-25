const resaleSections = ["Floor", "Lower bowl", "Upper bowl"];
const offerPriorities = {
  safety: "Seller standing",
  price: "Lowest price",
  location: "Closest to stage"
};
const resaleMarketPrice = 720;
const paymentWindow = 30 * 60 * 1000;
const proofSamples = {
  valid: {label: "HX-PROOF-42 · Booking confirmed", section: "Lower bowl", row: "E", seats: [4, 5, 6]},
  duplicate: {label: "HX-PROOF-24 · Already listed", section: "Floor", row: "F", seats: [12, 13, 14]},
  invalid: {label: "HX-PROOF-09 · Unmatched record", section: "Upper bowl", row: "J", seats: [8]}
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
  buyerVerified: false, sellers: [], queue: null, requests: 0, offer: null, round: 0, movedOn: {}, trades: []
});
const getExchange = () => state.exchange;
const listings = () => [...demoListings, ...getExchange().sellers];
const listingById = id => listings().find(listing => listing.id === id);
const tradeById = id => getExchange().trades.find(trade => trade.id === id);
const selectedTrade = () => tradeById(section) || getExchange().trades.at(-1);
const disputeUnderReview = trade => ["review","referred"].includes(trade?.dispute?.status);
let queueDraft = null;
let sellerDraft = null;

function hasAdjacentSeats(seats) {
  const ordered = [...seats].sort((a, b) => a - b);
  return ordered.every((seat, index) => index === 0 || seat === ordered[index - 1] + 1);
}

function availableSeats(listing) {
  const exchange = getExchange();
  const unavailable = new Set(exchange.movedOn[listing.id]);
  for (const trade of exchange.trades) {
    if (trade.listing === listing.id && trade.phase !== "cancelled") {
      trade.seats.forEach(seat => unavailable.add(seat));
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

function placeInQueue(preferences) {
  const exchange = getExchange();
  exchange.requests = (exchange.requests || 0) + 1;
  exchange.queue = {...preferences, id: exchange.requests, status: "queued", position: exchange.round ? 1 : 3, message: ""};
  exchange.offer = null;
}

function releaseListings() {
  const exchange = getExchange();
  const queue = exchange.queue;
  if (queue?.status !== "queued") return;
  exchange.round += 1;
  queue.position = 1;
  const best = listings().map(listing => matchListing(listing, queue, exchange.round)).filter(Boolean)
    .sort((a, b) => compareMatches(a, b, queue.priority))[0];
  if (!best) {
    queue.message = queue.grouped
      ? "No matching adjacent seats in this round. You’re still in the queue."
      : "No listing matched in this round. You’re still in the queue.";
    commit();
    return;
  }
  exchange.offer = {
    listing: best.listing.id, available: best.available, suggested: best.seats,
    deadline: Date.now() + paymentWindow
  };
  queue.status = "offered";
  queue.message = "";
  commit("A matching offer is ready to review.");
}

function passOffer(expired) {
  const exchange = getExchange();
  const offer = exchange.offer;
  if (!offer) return;
  const retired = exchange.movedOn[offer.listing] || [];
  exchange.movedOn[offer.listing] = [...retired, ...offer.suggested];
  exchange.offer = null;
  exchange.queue.status = expired ? "expired" : "queued";
  exchange.queue.message = expired
    ? "The offer moved to the next buyer and your waitlist place expired."
    : "The offer moved to the next buyer. You kept your position.";
}

function lockListing(offer, seats) {
  const exchange = getExchange();
  const listing = listingById(offer.listing);
  const trade = {
    id: `HX-${1001 + exchange.trades.length}`, listing: listing.id, seats,
    total: quote(listing, seats), request: exchange.queue.id, phase: "pending", deadline: offer.deadline,
    buyer: false, seller: false, awardAt: null, dispute: null
  };
  exchange.offer = null;
  exchange.queue.status = "checkout";
  exchange.trades.push(trade);
  navigate("transactions", trade.id);
}

function cancelTrade(trade, expired = false) {
  if (!["pending", "held"].includes(trade.phase)) return;
  const exchange = getExchange();
  const queue = exchange.queue;
  trade.phase = "cancelled";
  trade.cancelledBy = expired ? "Payment window expired" : "One side withdrew";
  if (expired) {
    const retired = exchange.movedOn[trade.listing] || [];
    exchange.movedOn[trade.listing] = [...retired,...trade.seats];
  }
  if (queue?.status !== "checkout") return;
  queue.status = expired ? "expired" : "queued";
  queue.message = expired
    ? "The payment window ended and your waitlist place expired."
    : "The exchange was cancelled. You’re back in the waitlist.";
}

function updateExchangeClock() {
  const exchange = getExchange();
  const now = Date.now();
  const active = exchange.trades.find(trade => trade.phase === "pending" && !trade.buyer);
  if (exchange.offer && now >= exchange.offer.deadline) {
    passOffer(true);
    commit("Offer expired.");
  } else if (active && now >= active.deadline && !modalBusy) {
    cancelTrade(active, true);
    commit("Payment window expired.");
  }
  document.querySelectorAll("[data-deadline]").forEach(timer => {
    const seconds = Math.max(0, Math.ceil((Number(timer.dataset.deadline) - now) / 1000));
    timer.textContent = `${String(Math.floor(seconds / 60)).padStart(2,"0")}:${String(seconds % 60).padStart(2,"0")}`;
  });
}

function depositTrade(trade, role) {
  if (!trade || trade.phase !== "pending" || trade[role]) return;
  if (!trade.buyer && Date.now() >= trade.deadline) {
    cancelTrade(trade, true);
    closeAndCommit("Payment window expired.");
    return;
  }
  delay(`exchange-${role}-deposit`, "Checking the sample biometric reference and iAM Smart signature…", async () => {
    const generation = workGeneration;
    if (trade.phase !== "pending") return;
    if (!trade.buyer && Date.now() >= trade.deadline) {
      cancelTrade(trade, true);
      closeAndCommit("Payment window expired.");
      return;
    }
    trade[role] = true;
    if (trade.buyer && trade.seller) {
      trade.phase = "held";
      trade.record = {
        transaction: trade.id, listing: trade.listing, seats: [...trade.seats],
        amountHKD: trade.total, buyerSignature: `IAM-SAMPLE-B-${trade.id}`,
        sellerSignature: `IAM-SAMPLE-S-${trade.id}`,
        buyerVectorRef: `VECTOR-SAMPLE-B-${trade.id}`, sellerVectorRef: `VECTOR-SAMPLE-S-${trade.id}`
      };
      trade.hash = await hashExchangeRecord(trade.record);
    }
    if (generation !== workGeneration) return;
    closeAndCommit(trade.phase === "held" ? "Both deposits are held in escrow." : "Deposit held in demo escrow.");
  }, 1150);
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

function deliverExchangeTickets(trade) {
  if (trade?.phase !== "held") return;
  const listing = listingById(trade.listing);
  const queue = getExchange().queue;
  trade.phase = "issued";
  trade.order = `HX-RS-${trade.id.slice(3)}`;
  state.orders.push({
    id: trade.order, exchangeId: trade.id, eventName: events.live.name, key: "live",
    quantity: trade.seats.length, cost: trade.total, source: "Waitlist resale",
    seats: seatLabel(listing, trade.seats), attendees: [], identity: false,
    transferable: false, refundable: false
  });
  if (queue?.status === "checkout") {
    queue.fulfilled = Math.min(queue.quantity, queue.fulfilled + trade.seats.length);
    queue.status = queue.fulfilled < queue.quantity ? "queued" : "filled";
    queue.message = queue.status === "queued"
      ? "Tickets delivered. You’re still queued for the rest of your request."
      : "Your request is filled.";
  }
  commit("Tickets delivered. Payout stays in escrow until check-in.");
}

function finishExchangeCheckin(trade) {
  if (!trade || trade.phase !== "issued" || disputeUnderReview(trade)) return;
  const order = state.orders.find(ticket => ticket.id === trade.order);
  if (!order || order.checked || order.refunded) return;
  delay("exchange-entry", "Checking the sample ticket with the venue…", () => {
    order.checked = true;
    trade.phase = "settled";
    trade.awardAt = Date.now();
    updateScore("Afterglow Live · Venue check-in", 8);
    closeAndCommit("Attendance confirmed. Seller payout released.");
    navigate("transactions", trade.id);
  }, 1200);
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

const exchangeHeading = (title, description, action = "") => heading("", title, description, action);

function eventStub(showPrice) {
  const event = events.live;
  return `<aside class="event-stub" aria-label="Event details">
    <div class="event-photo" role="img" aria-label="Crowd and amber stage lighting at a concert"></div>
    <div class="stub-main">
      <h2>${event.name}</h2><p class="event-artist">${event.artist}</p>
      <div class="stub-details">
        <span>${icon("calendar","sm")} Sat 24 Apr 2027, 8:00 PM</span>
        <span>${icon("pin","sm")} ${event.venue}</span>
      </div>
    </div>
    ${showPrice ? `<div class="stub-price"><span>Sample market price<small>Per ticket</small></span><strong>${money(resaleMarketPrice)}</strong></div>` : ""}
  </aside>`;
}

function exchangeBuyerPage() {
  const {queue, buyerVerified} = getExchange();
  return `${exchangeHeading("Buy resale tickets", "Join the waitlist for Afterglow Live. HEXA finds a listing that fits your preferences and gives you time to review the offer.")}
    <div class="exchange-layout">
      <section class="exchange-paper" aria-labelledby="buy-panel-title">
        ${queue?.message ? notice(queue.message, queue.status === "expired" ? "orange" : "", queue.status === "filled" ? "check" : "info") : ""}
        ${queue?.status === "offered" ? viewOffer() : showBuyerStatus(queue)}
      </section>
      <div class="exchange-aside">${eventStub(queue?.status !== "offered")}
        <p class="aside-note">${icon("lock","sm")} <span>Buyer and seller identities are private. HEXA handles the offer and payment.</span></p>
        ${buyerVerified ? '<p class="aside-note verified-text">'+icon("check","sm")+' <span>Your demo account is verified</span></p>' : ""}
      </div>
    </div>`;
}

function showBuyerStatus(queue) {
  if (queue?.status === "queued") {
    const outstanding = queue.quantity - queue.fulfilled;
    return `<div class="wait-summary"><div><h2 id="buy-panel-title">Your waitlist place</h2>
      <p>${quantityLabel(outstanding)} · ${queue.section || "Any section"}${queue.grouped ? " · Seats together" : ""}</p></div>
      <strong class="queue-position" aria-label="Position ${queue.position}">#${queue.position}</strong></div>
      <dl class="fact-list"><div><dt>First priority</dt><dd>${offerPriorities[queue.priority]}</dd></div>
      <div><dt>Tickets received</dt><dd>${queue.fulfilled} of ${queue.quantity}</dd></div></dl>
      <p class="panel-note">You’ll see an offer here when a released listing matches. Your place is visible only to you.</p>
      <div class="actions">${button("Run a matching round","exchange-match")}${button("Leave waitlist","exchange-leave",{variant:"text"})}</div>`;
  }
  if (queue?.status === "checkout") {
    const trade = selectedTrade();
    return `<h2 id="buy-panel-title">Your offer is in checkout</h2><p class="panel-note">Review the signatures and deposits on the transaction page.</p>
      ${navButton("Open transaction","transactions",trade?.id || "")}`;
  }
  if (queue?.status === "filled") {
    return `<h2 id="buy-panel-title">Your tickets are ready</h2><p class="panel-note">You received ${queue.fulfilled} of ${queue.quantity} requested tickets. Seller payout is tied to venue admission.</p>
      <div class="actions">${navButton("View my tickets","tickets")}${button("Request more tickets","exchange-leave",{variant:"secondary"})}</div>`;
  }
  return buyerForm(queue);
}

const selectOption = (value, label, selected) =>
  `<option value="${escape(value)}"${String(value) === String(selected) ? " selected" : ""}>${escape(label)}</option>`;
const quantityLabel = count => `${count} ticket${count === 1 ? "" : "s"}`;
const formatTime = value => new Intl.DateTimeFormat("en-HK", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Hong_Kong"
}).format(value);
const countdown = deadline => `<span class="timer" aria-label="Time remaining" role="timer" data-deadline="${deadline}">30:00</span>`;

function buyerForm(prefs) {
  const quantity = prefs?.quantity || 2;
  return `<h2 id="buy-panel-title">Ticket preferences</h2>
    ${form("exchange-queue", `<div class="form-grid">
      ${field("exchange-quantity","Tickets",`<select id="exchange-quantity" name="quantity">${[1,2,3,4].map(count => selectOption(count,quantityLabel(count),quantity)).join("")}</select>`)}
      ${field("exchange-section","Section",`<select id="exchange-section" name="section">${["",...resaleSections].map(area => selectOption(area,area || "Any section",prefs?.section || "")).join("")}</select>`)}
      </div>
      ${field("exchange-priority","First priority",`<select id="exchange-priority" name="priority">${Object.entries(offerPriorities).map(([value,label]) => selectOption(value,label,prefs?.priority || "safety")).join("")}</select>`,"Seller standing puts offers without account warnings first.")}
      <label class="choice seat-preference" id="seating-choice"${quantity === 1 ? " hidden" : ""}>
        <input type="checkbox" name="grouped"${chosen(prefs?.grouped ?? true)}>
        <span>Seats must be together<small>Leave this unchecked to receive tickets across multiple rounds.</small></span>
      </label>
      <div class="form-end">${submit(prefs?.status === "expired" ? "Rejoin waitlist" : "Join waitlist")}
        <small>${getExchange().buyerVerified ? "You can review or decline any offer." : "A sample iAM Smart check is required."}</small>
      </div>`)}`;
}

function viewOffer() {
  const {offer, queue} = getExchange();
  const listing = listingById(offer.listing);
  const wanted = queue.quantity - queue.fulfilled;
  const total = quote(listing, offer.suggested);
  const extra = !listing.split && offer.suggested.length > wanted;
  const seatControls = listing.split && offer.available.length > 1
    ? `<fieldset class="seat-choices"><legend>Choose seats</legend><div class="seat-list">
        ${offer.available.map(seat => `<label class="choice"><input type="checkbox" name="seat" value="${seat}"${chosen(offer.suggested.includes(seat))}> Seat ${seat}</label>`).join("")}
      </div></fieldset>`
    : `<strong>${seatLabel(listing, offer.suggested)}</strong>`;
  return `<div class="row wrap spread-heading"><div><h2 id="buy-panel-title">Review your offer</h2>
      <p>${listing.section} · Row ${listing.row}</p></div>
      <div class="offer-clock"><small>Time to pay</small>${countdown(offer.deadline)}</div></div>
    ${listing.warning ? notice(escape(listing.warning) + " · Identity verified","orange","flag") : '<p class="verified-text inline">'+icon("check","sm")+' Seller identity verified</p>'}
    ${form("exchange-accept", `<div class="offer-seats">${seatControls}</div>
      ${extra ? notice(`You asked for ${wanted}, but these ${offer.suggested.length} seats are sold as a group. You would pay ${money(total)} in total.`,"orange") : ""}
      <dl class="fact-list">
        <div><dt>Listing price per ticket</dt><dd>${money(listing.price)}</dd></div>
        <div><dt>Sample market price per ticket</dt><dd>${money(resaleMarketPrice)}</dd></div>
        <div class="total"><dt>Total</dt><dd id="offer-total" aria-live="polite">${money(total)}</dd></div>
      </dl><div id="offer-error" aria-live="polite"></div>
      <div class="actions">${submit("Continue to payment")}${button("Decline offer","exchange-decline",{variant:"secondary"})}</div>
      <div class="presentation-control">${button("Simulate expiry","exchange-expire",{variant:"text"})}</div>`)}
    `;
}

function exchangeSellerPage() {
  const exchange = getExchange();
  const active = ["queued","offered","checkout"].includes(exchange.queue?.status);
  const waitlistLength = (exchange.round ? 1 : 2) + Number(active);
  return `${exchangeHeading("List tickets for resale", "Verify your purchase, set your price and choose whether the seats can sell separately.")}
    <div class="exchange-layout">
      <section class="exchange-paper"><h2>Listing details</h2>
      ${form("exchange-listing", `
        ${field("exchange-proof","Proof of purchase",`<select id="exchange-proof" name="proof">${Object.entries(proofSamples).map(([key, sample]) => selectOption(key,sample.label,"valid")).join("")}</select>`,"Choose a sample booking record for the issuer and duplicate checks.")}
        <p id="seller-seat-preview" class="inline seat-preview">${icon("ticket","sm")} ${seatLabel(proofSamples.valid,proofSamples.valid.seats)}</p>
        ${field("exchange-price","Price per ticket (HKD)",'<input id="exchange-price" name="price" type="number" min="1" max="5000" step="1" value="620" required>')}
        ${field("exchange-split","How to sell the seats",'<select id="exchange-split" name="split"><option value="split">Sell separately or together</option><option value="bundle">Sell as one group</option></select>')}
        <div class="form-end">${submit("Verify and list tickets")}<small>Account and biometric checks are simulated.</small></div>
      `)}
      </section>
      <aside class="exchange-aside"><section class="aside-panel"><h2>Waitlist length</h2><div class="queue-position" aria-live="polite">${waitlistLength}</div><p>Buyers waiting for Afterglow Live. Sellers see the total only.</p></section>
      <section class="aside-panel"><h2>Your listings</h2>
        ${exchange.sellers.length ? exchange.sellers.map(listing => {
          const seats = availableSeats(listing);
          return `<div class="list-row"><strong>${listing.id} · ${seats.length ? quantityLabel(seats.length)+" available" : "All seats allocated"}</strong>
            <p>${seatLabel(listing, listing.seats)}<br>${money(listing.price)} each · ${listing.split ? "Can split" : "Group only"}</p></div>`;
        }).join("") : '<p>Your verified listings appear here when they enter the matching pool.</p>'}
      </section></aside>
    </div>`;
}

const dealStatus = {
  pending: "Awaiting deposits", held: "Both deposits held", issued: "Tickets delivered",
  settled: "Seller paid", cancelled: "Cancelled", refunded: "Buyer refunded"
};

function transactionsPage() {
  const trade = selectedTrade();
  if (!trade) {
    return `${exchangeHeading("Transactions","Follow a resale offer from payment to venue entry.")}
      <section class="exchange-paper empty">${icon("ticket","lg")}<h2>No transactions yet</h2>
        <p>Accept a waitlist offer to see the deposits and ticket delivery here.</p>
        ${navButton("Open the waitlist","home")}</section>`;
  }
  const listing = listingById(trade.listing);
  const reviewPending = disputeUnderReview(trade);
  const status = reviewPending ? "In dispute review" : dealStatus[trade.phase];
  const canDispute = !trade.dispute && trade.record && ["issued","settled"].includes(trade.phase);
  const canPurge = trade.record && trade.hash && !reviewPending && ["settled","cancelled","refunded"].includes(trade.phase);
  const canCheckin = trade.phase === "issued" && !reviewPending;
  return `${exchangeHeading("Transactions","Both sides sign and deposit through HEXA. Seller payout follows verified venue entry.")}
    ${getExchange().trades.length > 1 ? `<div class="event-picker" role="group" aria-label="Transaction history">
      ${[...getExchange().trades].reverse().map(item=>`<button class="chip" data-nav="transactions" data-arg="${item.id}" aria-pressed="${item.id === trade.id}">${item.id}</button>`).join("")}</div>` : ""}
    <div class="exchange-layout">
      <div class="stack">
        <section class="exchange-paper" aria-labelledby="escrow-title">
          <div class="row wrap spread-heading"><div><h2 id="escrow-title">Escrow &amp; delivery</h2><p>${trade.id} · ${status}</p></div>
            ${trade.phase === "pending" && !trade.buyer ? `<div class="offer-clock"><small>Time to pay</small>${countdown(trade.deadline)}</div>` : ""}</div>
          ${escrowTimeline(trade)}
          <div class="actions escrow-actions">
            ${trade.phase === "pending" && !trade.buyer ? button("Sign and deposit payment","open",{arg:`exchange-sign-buyer:${trade.id}`}) : ""}
            ${trade.phase === "pending" && !trade.seller ? button("Simulate seller deposit","open",{arg:`exchange-sign-seller:${trade.id}`,variant:trade.buyer ? "" : "secondary"}) : ""}
            ${trade.phase === "held" ? button("Release tickets to buyer","exchange-deliver",{arg:trade.id}) : ""}
            ${canCheckin ? button("Simulate venue check-in","open",{arg:`exchange-entry:${trade.id}`}) : ""}
            ${trade.order ? navButton("View my tickets","tickets",trade.order,"secondary") : ""}
            ${["pending","held"].includes(trade.phase) ? button("Simulate a withdrawal","open",{arg:`exchange-withdraw:${trade.id}`,variant:"text"}) : ""}
          </div>
          ${["cancelled","refunded"].includes(trade.phase) ? navButton("Return to waitlist","home","","text") : ""}
        </section>
        ${canDispute || trade.dispute ? `<section class="exchange-paper"><h2>Disputes</h2>
          ${trade.dispute ? notice(escape(explainDispute(trade)),reviewPending ? "orange" : trade.phase === "refunded" ? "green" : "") : '<p>Use this demo to compare a venue denial with an unauthorized-payment claim.</p>'}
          <div class="actions">${canDispute ? button("Open a dispute","open",{arg:`exchange-dispute:${trade.id}`,variant:"secondary"}) : ""}
          ${reviewPending ? button("Review sample evidence","open",{arg:`exchange-review:${trade.id}`}) : ""}</div>
        </section>` : ""}
      </div>
      <aside class="exchange-aside"><section class="aside-panel"><h2>Order details</h2>
        <p><strong>${events.live.name}</strong><br>${seatLabel(listing, trade.seats)}</p>
        <dl class="fact-list"><div><dt>Quantity</dt><dd>${trade.seats.length}</dd></div>
          <div class="total"><dt>Order total</dt><dd>${money(trade.total)}</dd></div></dl></section>
        ${trade.record || trade.hash ? `<section class="aside-panel" id="transaction-record"><h2>Transaction record</h2>
          ${trade.record ? `<p>Both sample signatures and biometric references are recorded. A separate hash represents the blockchain entry.</p>` :
            "<p>Sample signing details were cleared after the event. The hash is still available.</p>"}
          ${trade.hash ? `<code class="digest" title="${trade.hash}">${trade.hash}</code>` : ""}
          <div class="actions record-actions">
            ${trade.record && trade.hash ? button("Check record integrity","open",{arg:`exchange-record:${trade.id}`,variant:"secondary"}) : ""}
            ${canPurge ? button("Simulate retention cleanup","open",{arg:`exchange-purge:${trade.id}`,variant:"text"}) : ""}
          </div></section>` : ""}
      </aside>
    </div>`;
}

function escrowTimeline(trade) {
  const cancelled = trade.phase === "cancelled";
  const refunded = trade.phase === "refunded";
  const delivered = Boolean(trade.order) && !refunded;
  const paid = trade.phase === "settled";
  const moneyState = cancelled ? (trade.buyer ? "Returned to buyer" : "No payment deposited") : refunded
    ? "Refunded to buyer" : paid ? "Released to seller" : trade.buyer ? "Held by HEXA · buyer signed" : "Awaiting buyer signature";
  const seatState = cancelled ? (trade.seller ? "Returned to seller" : "No tickets deposited") : refunded
    ? "Ticket access revoked" : delivered ? "In My tickets" : trade.seller ? "Held by HEXA · seller signed" : "Awaiting seller signature";
  const entryState = cancelled ? trade.cancelledBy : refunded ? "Venue denied entry" : paid
    ? `Admission verified · ${formatTime(trade.awardAt)}` : "Payout after successful check-in";
  return `<ol class="escrow-timeline">
    ${escrowStep("Payment", moneyState, trade.buyer && !cancelled && !refunded)}
    ${escrowStep("Tickets", seatState, trade.seller && !cancelled && !refunded)}
    ${escrowStep("Venue entry & payout", entryState, paid)}
  </ol>`;
}

const escrowStep = (label, description, complete) =>
  `<li><span class="escrow-icon ${complete ? "complete" : ""}">${icon(complete ? "check" : "clock","sm")}</span>
    <div><strong>${label}</strong><span>${description}</span></div></li>`;

function exchangeDialog(view, id) {
  const trade = tradeById(id);
  switch(view) {
    case "exchange-account":
      return ["Verify your demo account", `<p>In the proposed flow, iAM Smart returns a unique account reference. Other buyers and sellers see a verification status.</p>
        ${button("Verify with demo iAM Smart","exchange-verify-account")}`];
    case "exchange-proof":
      return ["Check proof of purchase",`<p>Checking the sample booking against its issuer and the listing pool.</p>`];
    case "exchange-list-proof-failed":
      return ["Listing could not be verified", notice(sellerDraft?.error || "Check the sample booking record.","red","flag")];
    case "exchange-list-verified":
      return ["Verify seller and publish", `<p>The booking matches the sample issuer record and its seats are available to list.</p>
        <p>Sample liveness prompt: blink, then turn left. The demo records a fictional biometric reference.</p>
        ${button("Simulate biometric check and publish","exchange-publish")}`];
    case "exchange-sign-buyer":
    case "exchange-sign-seller": {
      if (!trade) break;
      const isBuyer = view === "exchange-sign-buyer";
      return [isBuyer ? "Sign and deposit payment" : "Sign and deposit tickets", `
        <p>${isBuyer ? `${money(trade.total)} from your demo balance` : `${quantityLabel(trade.seats.length)} from the anonymous sample seller`} will go into escrow.</p>
        <p>This step simulates a liveness check, an encrypted biometric reference and an iAM Smart signature.</p>
        ${button(isBuyer ? "Simulate buyer signature" : "Simulate seller signature",isBuyer ? "exchange-buyer-sign" : "exchange-seller-sign",{arg:trade.id})}`];
    }
    case "exchange-entry":
      if (!trade) break;
      return ["Verify venue entry", `<p>Check the sample ticket against the venue record. Successful entry releases ${money(trade.total)} to the seller.</p>
        ${button("Confirm demo admission","exchange-check-in",{arg:trade.id})}`];
    case "exchange-withdraw":
      if (!trade) break;
      return ["Simulate a withdrawal?", `<p>Any held payment returns to the buyer. Reserved seats return to the seller’s listing.</p>
        ${button("Return the held assets","exchange-withdraw-confirm",{arg:trade.id,variant:"danger"})}`];
    case "exchange-dispute":
      if (!trade) break;
      return ["Open a dispute", modalForm("exchange-dispute", `
        <input type="hidden" name="trade" value="${trade.id}">
        ${field("dispute-type","Reason",`<select id="dispute-type" name="reason">${trade.phase === "issued" ? '<option value="entry">Ticket was rejected at the venue</option>' : ""}<option value="payment">I didn’t authorize the payment</option></select>`)}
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

function beginListing(data) {
  const proof = String(data.get("proof"));
  const price = Number(data.get("price"));
  if (!Object.hasOwn(proofSamples, proof) || !Number.isInteger(price) || price < 1 || price > 5000) {
    notify("Choose a sample booking and an asking price between HK$1 and HK$5,000.");
    return;
  }
  sellerDraft = {proof, price, split: data.get("split") === "split"};
  openDialog("exchange-proof");
  delay("exchange-proof", "Checking the sample issuer record and duplicate listings…", () => {
    if (proof === "invalid") sellerDraft.error = "The issuer could not verify this sample booking.";
    if (listings().some(listing => listing.proof === proof)) {
      sellerDraft.error = "These tickets are already in the listing pool. Duplicate listings are blocked.";
    }
    openDialog(sellerDraft.error ? "exchange-list-proof-failed" : "exchange-list-verified");
  }, 850);
}

function publishListing() {
  if (!sellerDraft || sellerDraft.error) return;
  const draft = sellerDraft;
  delay("exchange-publish", "Running the simulated liveness and biometric checks…", () => {
    const exchange = getExchange();
    const {section, row, seats} = proofSamples[draft.proof];
    exchange.sellers.push({
      id: `R-${301 + exchange.sellers.length}`, proof: draft.proof, section, row, seats,
      price: draft.price, split: draft.split, release: exchange.round + 1
    });
    sellerDraft = null;
    closeAndCommit("Listing verified and added to the matching pool.");
  }, 1250);
}

function acceptExchangeOffer(data) {
  const {offer, queue} = getExchange();
  if (!offer) return;
  if (Date.now() >= offer.deadline) {
    passOffer(true);
    commit("Offer expired.");
    return;
  }
  const listing = listingById(offer.listing);
  const want = queue.quantity - queue.fulfilled;
  const seats = listing.split && offer.available.length > 1
    ? Array.from(new Set(data.getAll("seat").map(Number))).sort((a,b) => a-b)
    : offer.suggested;
  const valid = seats.length > 0 && seats.every(seat => offer.available.includes(seat));
  const fits = !listing.split || seats.length <= want;
  const grouped = !queue.grouped || ((listing.split ? seats.length === want : seats.length >= want) && hasAdjacentSeats(seats));
  if (!valid || !fits || !grouped) {
    const explanation = queue.grouped ? `Choose ${want} adjacent seats.` : `Choose between 1 and ${want} seats.`;
    document.querySelector("#offer-error").innerHTML = notice(explanation,"red");
    return;
  }
  lockListing(offer, seats);
}

function evaluateDispute(trade, evidence) {
  if (!trade?.dispute || !["review","referred"].includes(trade.dispute.status)) return;
  const dispute = trade.dispute;
  const entry = dispute.kind === "entry";
  delay("exchange-review",entry ? "Checking the sample venue admission log…" : "Comparing the sample signature, biometric reference and record hash…", async () => {
    const generation = workGeneration;
    let result, status = "resolved";
    if (entry && evidence === "denied") {
      const order = state.orders.find(ticket => ticket.id === trade.order);
      order.refunded = true;
      trade.phase = "refunded";
      const queue = getExchange().queue;
      if (queue?.id === trade.request) {
        queue.fulfilled = Math.max(0, queue.fulfilled - trade.seats.length);
        if (queue.status === "filled") {
          queue.status = "queued";
          queue.message = "You’re back in the queue for replacement seats.";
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

const exchangeActions = {
  "exchange-match": releaseListings,
  "exchange-leave": () => {
    getExchange().queue = null;
    commit();
  },
  "exchange-decline": () => { passOffer(false); commit("Offer declined. You’re still in the waitlist."); },
  "exchange-expire": () => { passOffer(true); commit("Offer expired."); },
  "exchange-verify-account": () => delay("exchange-account", "Verifying the sample iAM Smart account…", () => {
    const queue = queueDraft;
    queueDraft = null;
    getExchange().buyerVerified = true;
    if (queue) placeInQueue(queue);
    closeAndCommit(queue ? "Account verified. You joined the waitlist." : "Demo iAM Smart account verified.");
  }, 1100),
  "exchange-publish": publishListing,
  "exchange-buyer-sign": id => depositTrade(tradeById(id), "buyer"),
  "exchange-seller-sign": id => depositTrade(tradeById(id), "seller"),
  "exchange-deliver": id => deliverExchangeTickets(tradeById(id)),
  "exchange-check-in": id => finishExchangeCheckin(tradeById(id)),
  "exchange-withdraw-confirm": id => {
    const trade = tradeById(id);
    if (!trade) return;
    cancelTrade(trade);
    closeAndCommit("Exchange cancelled. Each held asset was returned.");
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
    const preferences = {quantity, section, priority, grouped: quantity > 1 && data.has("grouped"), fulfilled: 0};
    if (getExchange().buyerVerified) {
      placeInQueue(preferences);
      commit("You joined the waitlist.");
    } else {
      queueDraft = preferences;
      openDialog("exchange-account");
    }
  },
  "exchange-listing": beginListing,
  "exchange-accept": acceptExchangeOffer,
  "exchange-dispute": data => {
    const trade = tradeById(data.get("trade"));
    const kind = data.get("reason");
    if (!trade?.record || trade.dispute || !["issued","settled"].includes(trade.phase)) return;
    if (kind !== "payment" && !(kind === "entry" && trade.phase === "issued")) return;
    trade.dispute = {kind, status: "review"};
    closeAndCommit("Dispute opened for sample review.");
  },
  "exchange-review": data => evaluateDispute(tradeById(data.get("trade")), data.get("evidence"))
};

function handleExchangeChange(target) {
  if (target.id === "exchange-quantity") {
    document.querySelector("#seating-choice").hidden = target.value === "1";
  }
  if (target.id === "exchange-proof") {
    const proof = proofSamples[target.value];
    document.querySelector("#seller-seat-preview").innerHTML = icon("ticket","sm") + " " + seatLabel(proof,proof.seats);
  }
  if (target.name === "seat" && target.form?.dataset.form === "exchange-accept") {
    const count = new FormData(target.form).getAll("seat").length;
    document.querySelector("#offer-total").textContent = money(listingById(getExchange().offer.listing).price * count);
    document.querySelector("#offer-error").replaceChildren();
  }
}
