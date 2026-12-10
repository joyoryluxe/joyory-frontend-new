// Calmer carousels: slower autoplay that stops on hover, pauses while the
// carousel is off screen, and is off entirely for prefers-reduced-motion.

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Swiper `autoplay` prop. Returns false when the visitor asked for less motion. */
export function calmAutoplay(delay = 5500) {
  if (prefersReducedMotion()) return false;
  return { delay, disableOnInteraction: false, pauseOnMouseEnter: true };
}

/** Swiper `onSwiper` handler: run autoplay only while the carousel is visible. */
export function pauseAutoplayOffscreen(swiper) {
  if (!swiper?.el || typeof IntersectionObserver === "undefined") return;

  const observer = new IntersectionObserver(([entry]) => {
    const autoplay = swiper.autoplay;
    if (swiper.destroyed || !autoplay || !swiper.params.autoplay?.enabled) return;
    if (entry.isIntersecting) {
      if (!autoplay.running) autoplay.start();
    } else if (autoplay.running) {
      autoplay.stop();
    }
  });

  observer.observe(swiper.el);
  swiper.on("destroy", () => observer.disconnect());
}
