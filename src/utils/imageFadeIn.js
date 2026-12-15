// Fade photos in as they load, inside any element with the `jy-fade` class.
// An image that has not loaded yet gets `data-img-pending` (a tinted box);
// when it loads it sharpens in from a light blur. Without JavaScript nothing
// is hidden, and images that fail to load are simply left as they are.
//
// Runs from a MutationObserver, whose callbacks fire before the browser
// paints, so a not-yet-loaded image never flashes before being marked.

const SCOPE = ".jy-fade";

function shouldHandle(img) {
  const src = img.currentSrc || img.getAttribute("src") || "";
  if (!src || src.startsWith("data:") || /\.svg(\?|$)/i.test(src)) return false;
  if (img.closest("button")) return false;
  return Boolean(img.closest(SCOPE));
}

function settle(img, animate) {
  img.removeAttribute("data-img-pending");
  if (!animate) return;
  img.classList.add("jy-img-in");
  img.addEventListener("animationend", () => img.classList.remove("jy-img-in"), { once: true });
}

function track(img) {
  if (!shouldHandle(img) || (img.complete && img.naturalWidth > 0)) return;
  if (img.hasAttribute("data-img-pending")) return;
  img.setAttribute("data-img-pending", "");
  const done = (event) => {
    img.removeEventListener("load", done);
    img.removeEventListener("error", done);
    settle(img, event.type === "load");
  };
  img.addEventListener("load", done);
  img.addEventListener("error", done);
}

function scan(node) {
  if (node.nodeType !== 1) return;
  if (node.tagName === "IMG") track(node);
  else node.querySelectorAll?.("img").forEach(track);
}

export function initImageFadeIn() {
  if (typeof window === "undefined" || typeof MutationObserver === "undefined") return;

  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === "attributes") {
        if (m.target.tagName === "IMG") track(m.target);
      } else {
        m.addedNodes.forEach(scan);
      }
    }
  });

  const start = () => {
    document.querySelectorAll(`${SCOPE} img`).forEach(track);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["src"],
    });
  };

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start, { once: true });
}
