// Turns an order's (or shipment's) status and history into the 5 "Track Your Order" steps.
// Admins move orders through many statuses (order level and per shipment); each one maps to a step.

export const TRACKING_STEPS = [
  { key: "confirmed", title: "Order Confirmed", upcoming: "We received your order", done: "We received your order" },
  { key: "processing", title: "Processing", upcoming: "We’re preparing your order", current: "We’re preparing your order", done: "Your order was prepared" },
  { key: "packed", title: "Packed", upcoming: "Your order is being packed", current: "Packed and waiting for the courier", done: "Handed over for shipping" },
  { key: "shipped", title: "Shipped", upcoming: "On its way to you", current: "On its way to you", done: "On its way to you" },
  { key: "delivered", title: "Delivered", upcoming: "At your doorstep", current: "Delivered to your doorstep", done: "Delivered to your doorstep" },
];

// Status → step index. -1 = placed but not confirmed yet.
const STEP_OF = {
  pending: -1,
  "awaiting admin confirmation": -1,
  "awaiting payment": -1,
  paid: -1,
  "order placed": -1,
  "admin confirmed": 1,
  confirmed: 1,
  processing: 1,
  created: 1,
  "awaiting pickup": 2,
  "shipment created": 2,
  "pickup scheduled": 2,
  packed: 2,
  "picked up": 3,
  shipped: 3,
  "partially shipped": 3,
  "in transit": 3,
  "out for delivery": 3,
  delivered: 4,
  "partially delivered": 4,
  // sent back: RTO happens after shipping; "Returned" after delivery
  "rto initiated": 3,
  "rto delivered": 3,
  returned: 4,
};

// A shipment is cancelled by its own status; an order only when the whole order is cancelled
// ("Partially Cancelled" means another brand's items were cancelled).
const CANCELLED = ["cancelled", "cancelled by seller"];
const RETURNED = ["returned", "rto initiated", "rto delivered"];

export const stepOfStatus = (status) => {
  const k = String(status || "").trim().toLowerCase();
  return k in STEP_OF ? STEP_OF[k] : null;
};

// Messages saved automatically ("Status updated to: Shipped") aren't worth showing; a note
// typed by the team is.
const isAutoMessage = (text) =>
  !text ||
  /^status updated to/i.test(text) ||
  /synced from order/i.test(text) ||
  /^(admin confirmed|shipment created)/i.test(text) ||
  /\badmin\b/i.test(text); // internal wording such as "Shipment created manually by admin"

/**
 * @param {object} p
 * @param {string} p.status        current status (shipment status, or order status before shipments)
 * @param {string} [p.orderStatus] order status, used for the early steps of a shipment
 * @param {Date|string} [p.placedAt]
 * @param {Array} [p.history]      [{status, timestamp, description}] from order and/or shipment
 * @param {string} [p.cancellationReason]
 */
export function buildTracking({ status, orderStatus, placedAt, history = [], cancellationReason } = {}) {
  const events = (history || [])
    .filter((e) => e && e.status)
    .map((e) => ({ ...e, step: stepOfStatus(e.status), time: e.timestamp ? new Date(e.timestamp) : null }))
    .sort((a, b) => (a.time?.getTime() || 0) - (b.time?.getTime() || 0));

  const key = String(status || "").trim().toLowerCase();
  const cancelled = CANCELLED.includes(key) || String(orderStatus || "").trim().toLowerCase() === "cancelled";
  const returned = !cancelled && RETURNED.includes(key);

  // How far it got. Once shipped, a shipment follows its own status (other brands may differ).
  // Before that, the order status and history fill in Confirmed / Processing / Packed.
  const own = stepOfStatus(status);
  let reached;
  if (own !== null && own >= 3) {
    reached = own;
  } else {
    const early = [own, stepOfStatus(orderStatus), ...events.map((e) => e.step)].filter((n) => n !== null && n !== undefined);
    reached = early.length ? Math.max(...early) : -1;
    if (own !== null) reached = Math.min(reached, 2);
  }

  const delivered = reached >= 4 && !cancelled && !returned;
  const lastEvent = events[events.length - 1] || null;
  const outForDelivery = !delivered && (key === "out for delivery" || (reached === 3 && /out for delivery/i.test(lastEvent?.status || "")));
  const placed = placedAt ? new Date(placedAt) : null;
  const firstAt = (i) => events.find((e) => e.step === i)?.time || null;

  // The team's latest typed note goes under the step it belongs to.
  const note = [...events].reverse().find((e) => !isAutoMessage(e.description));
  const noteStep = note ? Math.max(note.step ?? reached, 0) : null;

  const steps = TRACKING_STEPS.map((s, i) => {
    let state;
    if (i === 0) state = reached === -1 ? "current" : "done";
    else if (delivered || i < reached) state = "done";
    else if (i === reached) state = "current";
    else state = "upcoming";

    let title = s.title;
    let subtitle = state === "done" ? s.done : state === "current" ? s.current || s.upcoming : s.upcoming;
    if (i === 0 && reached === -1) {
      title = "Order Placed";
      subtitle = "We’re confirming your order";
    }
    if (i === 3 && outForDelivery) subtitle = "Out for delivery today";
    if (note && state !== "upcoming" && noteStep === i) subtitle = note.description;

    const at = state === "upcoming" ? null : i === 0 ? placed : firstAt(i);
    return { ...s, title, subtitle, state, at };
  });

  return {
    steps,
    currentIndex: Math.max(reached, 0),
    delivered,
    cancelled,
    returned,
    outForDelivery,
    endedAt: cancelled || returned ? lastEvent?.time || null : null,
    endReason: cancelled
      ? cancellationReason || (lastEvent && !isAutoMessage(lastEvent.description) ? lastEvent.description : "")
      : returned
        ? lastEvent?.description || ""
        : "",
  };
}

export const formatTrackingTime = (d) =>
  d
    ? new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
    : "";
