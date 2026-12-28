// Stops broken-image retry loops across the whole shop.
//
// Many images use `onError={(e) => (e.target.src = "/placeholder.png")}`. If that
// fallback can't load either, setting it again fires another error, and the image
// keeps re-requesting it forever (thousands of requests on a page with a few
// products that have no picture). This listener runs before any component's
// onError (capture phase on window). When the image that failed is already the
// placeholder, or the same address fails twice on the same <img>, it stops the
// event so no handler can set the src again. The image is simply left as it is.

const PLACEHOLDER = /\/placeholder\.png(\?|#|$)/i;
const lastFailed = new WeakMap(); // <img> -> address that last failed on it

export function initImageFallbackGuard() {
  if (typeof window === "undefined" || window.__jyImageGuard) return;
  window.__jyImageGuard = true;

  window.addEventListener(
    "error",
    (event) => {
      const img = event.target;
      if (!img || img.tagName !== "IMG") return;
      const src = img.currentSrc || img.src || img.getAttribute("src") || "";
      const repeat = lastFailed.get(img) === src;
      lastFailed.set(img, src);
      if (!repeat && !PLACEHOLDER.test(src)) return; // first failure: let the page show its fallback

      event.stopImmediatePropagation();
      img.onerror = null;
      img.removeAttribute("data-img-pending"); // don't leave the loading tint on it
    },
    true
  );
}
