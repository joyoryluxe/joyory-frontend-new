// "Track Your Order" steps: Order Confirmed → Processing → Packed → Shipped → Delivered.
// Fed by the order/shipment status and the history the team updates from the admin panel.
import React, { useEffect, useMemo, useState } from "react";
import { FaCheck, FaTimes, FaTruck } from "react-icons/fa";
import { buildTracking, formatTrackingTime } from "../../utils/orderTracking";
import "../../styles/OrderTrackingStepper.css";

const STEP = 0.45; // seconds per stretch of the animation

export default function OrderTrackingStepper({ status, orderStatus, placedAt, history, cancellationReason, courierName, trackingUrl }) {
  const t = useMemo(
    () => buildTracking({ status, orderStatus, placedAt, history, cancellationReason }),
    [status, orderStatus, placedAt, history, cancellationReason],
  );

  // One continuous sequence after the first paint: each dot lights up, then the line to the
  // next dot fills, then that dot lights up, and so on; the truck rolls out on the last stretch.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const ended = t.cancelled || t.returned;

  return (
    <div className={`ot-wrap ${ended ? "ot-ended" : ""}`} data-testid="order-tracking">
      {ended && (
        <div className="ot-ended-banner" role="status">
          <FaTimes className="me-2" />
          <div>
            <strong>{t.cancelled ? "This order was cancelled" : "This order was returned"}</strong>
            {t.endedAt && <span className="ot-ended-time"> · {formatTrackingTime(t.endedAt)}</span>}
            {t.endReason && <div className="ot-ended-reason">{t.endReason}</div>}
          </div>
        </div>
      )}

      <ol className="ot-steps" aria-label="Order progress">
        {t.steps.map((s, i) => {
          const isLast = i === t.steps.length - 1;
          const stopped = ended && i === t.currentIndex;
          const state = stopped ? "stopped" : s.state;
          // Line to the next step: full when the next step is reached, half (with the truck)
          // after the current step.
          let fill = 0;
          if (!ended && !isLast) {
            if (t.steps[i + 1].state !== "upcoming") fill = 100;
            else if (s.state === "current" || (s.state === "done" && t.steps[i + 1].state === "upcoming")) fill = 50;
          } else if (ended && !isLast && i < t.currentIndex) fill = 100;
          const showTruck = !ended && !t.delivered && !isLast && fill === 50;
          // Until the sequence reaches this step it looks like an upcoming one.
          const shown = ready || i === 0 ? state : "upcoming";
          const delay = `${i * STEP}s`;

          return (
            <li
              key={s.key}
              className={`ot-step ot-${shown}`}
              style={{ "--ot-delay": delay }}
              aria-current={s.state === "current" ? "step" : undefined}
            >
              {!isLast && (
                <span className="ot-line" aria-hidden="true">
                  <span className="ot-fill" style={{ "--ot-fill": `${ready ? fill : 0}%` }} />
                  {showTruck && ready && (
                    <span className="ot-truck" style={{ "--ot-fill": `${fill}%` }}>
                      <FaTruck />
                    </span>
                  )}
                </span>
              )}
              <span className="ot-dot">
                {shown === "done" && <FaCheck className="ot-icon" />}
                {shown === "stopped" && <FaTimes className="ot-icon" />}
                {shown === "current" && <span className="ot-icon ot-pulse-wrap"><span className="ot-pulse" /></span>}
              </span>
              <span className="ot-text">
                <span className="ot-title">{stopped ? (t.cancelled ? "Cancelled" : "Returned") : s.title}</span>
                <span className="ot-subtitle">{stopped ? (t.cancelled ? "Order cancelled" : "Sent back to the brand") : s.subtitle}</span>
                {shown !== "upcoming" && (stopped ? t.endedAt : s.at) && <span className="ot-time">{formatTrackingTime(stopped ? t.endedAt : s.at)}</span>}
                {s.key === "shipped" && shown !== "upcoming" && !ended && (courierName || trackingUrl) && (
                  <span className="ot-courier">
                    {courierName}
                    {trackingUrl && (
                      <>
                        {courierName ? " · " : ""}
                        <a href={trackingUrl} target="_blank" rel="noopener noreferrer">Track parcel</a>
                      </>
                    )}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
