// Shared Razorpay checkout settings for every online payment
// (orders, wallet top-up, gift cards), so they all behave the same.

// Public key id (safe in the browser). The server creates every Razorpay
// order with the matching live account, so a different key here makes the
// payment window fail to open.
export const RAZORPAY_KEY_ID = "rzp_live_V7ncMRhIoJhW2N";

// Pay Later is never offered. Every other method (UPI, cards, netbanking,
// wallets) stays as Razorpay shows it.
export const RAZORPAY_CHECKOUT_CONFIG = {
  display: {
    hide: [{ method: "paylater" }],
    preferences: { show_default_blocks: true },
  },
};

// Opens Razorpay straight on the method the customer picked on our page
// ("card" or "upi"; UPI includes the QR code and UPI apps). Anything else gets
// the normal window. Pay Later stays hidden either way.
const METHOD_BLOCKS = {
  card: { name: "Pay with Card", instruments: [{ method: "card" }] },
  upi: { name: "Pay with UPI", instruments: [{ method: "upi" }] },
};
export const razorpayConfigFor = (methodKey) => {
  const block = METHOD_BLOCKS[methodKey];
  if (!block) return RAZORPAY_CHECKOUT_CONFIG;
  return {
    display: {
      blocks: { chosen: block },
      sequence: ["block.chosen"],
      hide: [{ method: "paylater" }],
      preferences: { show_default_blocks: false },
    },
  };
};

// Loads checkout.js once; resolves true when window.Razorpay is ready.
export const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
