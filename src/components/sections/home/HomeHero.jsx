// Top of the homepage: hero, live offers strip and the "Not sure where to start?" row.
// Design source: Paper file "Friendly yonder", page "Top of page v2 · Joyory-led", option A.
// No images in the hero on purpose: the headline paints instantly, and the skin-tone
// swatches are plain CSS shapes, so the first screen costs no image download.
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "../../../styles/HomeHero.css";

const PROMOTIONS_URL = "https://beauty.joyory.com/api/user/promotions/active";

// Ten tones, light to deep. Heights are a share of the spectrum's height.
const SWATCHES = [
  { color: "#F4DCC8", height: 64 },
  { color: "#EBC9AE", height: 74 },
  { color: "#E0B693", height: 84 },
  { color: "#D2A27D", height: 92 },
  { color: "#C08A62", height: 100 },
  { color: "#A9754F", height: 100 },
  { color: "#8E5E3D", height: 92 },
  { color: "#744A2F", height: 84 },
  { color: "#5A3824", height: 74 },
  { color: "#41291B", height: 64 },
];

// The highlighted swatch walks across the range to show that every tone gets a match.
const MATCH_STOPS = [
  { index: 4, label: "Medium, warm" },
  { index: 6, label: "Tan, golden" },
  { index: 8, label: "Deep, warm" },
  { index: 1, label: "Light, cool" },
  { index: 3, label: "Light-medium, neutral" },
];

const MATCH_INTERVAL_MS = 2800;

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Same destinations the rest of the site uses for these tools.
const SHADE_FINDER_ID = "foundation-shade-finder";
const TRY_ON_PATH = "/Mainvirtualtryon";
const SKIN_TYPES_ANCHOR = "shop-by-skin-type";

function promotionPath({ scope, targetSlug, slug, _id }) {
  if (scope === "category" && targetSlug) return `/Products/category/${targetSlug}`;
  if (scope === "brand" && targetSlug) return `/brand/${targetSlug}`;
  if (scope === "product" && targetSlug) return `/product/${targetSlug}`;
  return `/promotion/${slug || _id}`;
}

// "The Derma Co - BUY 2 GET 2" -> { offer: "BUY 2 GET 2", who: "The Derma Co" }
function splitTitle(title = "") {
  const parts = title.split(/\s*-\s+/);
  if (parts.length < 2) return { offer: title.trim(), who: "" };
  return { offer: parts.slice(1).join(" - ").trim(), who: parts[0].trim() };
}

function useActivePromotions() {
  const [state, setState] = useState({ loading: true, items: [] });

  useEffect(() => {
    const controller = new AbortController();
    fetch(PROMOTIONS_URL, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const items = Array.isArray(data) ? data.filter((p) => p?.title) : [];
        setState({ loading: false, items });
      })
      .catch((err) => {
        if (err.name !== "AbortError") setState({ loading: false, items: [] });
      });
    return () => controller.abort();
  }, []);

  return state;
}

function useRotatingMatch(rootRef) {
  const [stop, setStop] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const root = rootRef.current;
    let visible = true;
    let timer = null;

    const tick = () => {
      if (visible && !document.hidden) setStop((s) => (s + 1) % MATCH_STOPS.length);
    };
    timer = window.setInterval(tick, MATCH_INTERVAL_MS);

    // Stop working when the hero is scrolled away.
    let observer;
    if (root && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
      });
      observer.observe(root);
    }

    return () => {
      window.clearInterval(timer);
      observer?.disconnect();
    };
  }, [rootRef]);

  return MATCH_STOPS[stop];
}

function OfferItems({ items, hidden }) {
  return items.map((promo) => {
    const { offer, who } = splitTitle(promo.title);
    return (
      <Link
        key={`${hidden ? "b" : "a"}-${promo._id || promo.slug}`}
        to={promotionPath(promo)}
        className="jh-offer"
        aria-hidden={hidden || undefined}
        tabIndex={hidden ? -1 : undefined}
      >
        <span className="jh-offer__deal">{offer}</span>
        {who && <span className="jh-offer__who">{who}</span>}
      </Link>
    );
  });
}

function OffersStrip() {
  const { loading, items } = useActivePromotions();

  // Keep the space while loading so nothing below jumps; hide when no offers run.
  if (loading) return <div className="jh-offers" aria-hidden="true" />;
  if (!items.length) return null;

  // Roughly constant reading speed whatever the number of offers.
  const duration = `${Math.max(24, items.length * 5)}s`;

  return (
    <nav className="jh-offers" aria-label="Current offers">
      <div className="jh-offers__track" style={{ "--jh-marquee": duration }}>
        <OfferItems items={items} />
        <OfferItems items={items} hidden />
      </div>
    </nav>
  );
}

function ShadeIcon() {
  return (
    <span className="jh-tool__art jh-tool__art--shade" aria-hidden="true">
      {[44, 58, 70, 58, 44].map((h, i) => (
        <i key={i} style={{ height: `${h}%`, background: ["#EBC9AE", "#D2A27D", "#C08A62", "#8E5E3D", "#5A3824"][i] }} />
      ))}
    </span>
  );
}

function TryOnIcon() {
  return (
    <span className="jh-tool__art" aria-hidden="true">
      <svg viewBox="0 0 52 52" fill="none">
        <path
          d="M6 16V8a2 2 0 0 1 2-2h8M36 6h8a2 2 0 0 1 2 2v8M46 36v8a2 2 0 0 1-2 2h-8M16 46H8a2 2 0 0 1-2-2v-8"
          stroke="#1F4E79"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path d="M17 31c3 4 15 4 18 0-3 1.5-15 1.5-18 0z" fill="#B23A48" />
        <circle cx="20" cy="21" r="2" fill="#14171A" />
        <circle cx="32" cy="21" r="2" fill="#14171A" />
      </svg>
    </span>
  );
}

function SkinIcon() {
  return (
    <span className="jh-tool__art jh-tool__art--skin" aria-hidden="true">
      {["#DCE4EB", "#B9CCDD", "#7D9DBB", "#1F4E79"].map((c) => (
        <i key={c} style={{ background: c }} />
      ))}
    </span>
  );
}

function Chevron() {
  return (
    <svg className="jh-tool__chevron" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

export default function HomeHero() {
  const navigate = useNavigate();
  const heroRef = useRef(null);
  const match = useRotatingMatch(heroRef);

  const openShadeFinder = (e) => {
    e.preventDefault();
    navigate(`/ai-beauty-lab#${SHADE_FINDER_ID}`);
    window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent("scroll-to-ai-tool", { detail: SHADE_FINDER_ID }));
    }, 100);
  };

  const scrollToSkinTypes = (e) => {
    const target = document.getElementById(SKIN_TYPES_ANCHOR);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  };

  return (
    <div className="jh">
      <section className="jh-hero" ref={heroRef} aria-labelledby="jh-hero-title">
        <div className="jh-panel">
          <div className="jh-copy">
            <h2 id="jh-hero-title" className="jh-title jh-reveal" style={{ "--d": "0ms" }}>
              Beauty that <em>understands</em> you.
            </h2>
            <p className="jh-sub jh-reveal" style={{ "--d": "120ms" }}>
              Genuine beauty, sourced directly from the brands, and smart tools that match it to
              your skin and shade.
            </p>
            <div className="jh-ctas jh-reveal" style={{ "--d": "220ms" }}>
              <a href={`/ai-beauty-lab#${SHADE_FINDER_ID}`} className="jh-btn" onClick={openShadeFinder}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8z" />
                </svg>
                Find my shade
              </a>
              <Link to="/bestsellers" className="jh-link">
                Shop bestsellers
              </Link>
            </div>
          </div>

          <div className="jh-spectrum" aria-hidden="true">
            {SWATCHES.map((s, i) => (
              <span
                key={s.color}
                className={`jh-swatch${i === match.index ? " is-match" : ""}`}
                style={{ "--h": `${s.height}%`, "--c": s.color, "--i": i }}
              >
                <i />
              </span>
            ))}
            <div className="jh-match">
              <span className="jh-match__dot" style={{ background: SWATCHES[match.index].color }} />
              <span className="jh-match__text">
                <span className="jh-match__kicker">Your shade match</span>
                <span key={match.label} className="jh-match__label">
                  {match.label}
                </span>
              </span>
            </div>
          </div>
        </div>
      </section>

      <OffersStrip />

      <section className="jh-start" aria-labelledby="jh-start-title">
        <h2 id="jh-start-title" className="jh-start__title">
          Not sure where to start?
        </h2>
        <div className="jh-tools">
          <a href={`/ai-beauty-lab#${SHADE_FINDER_ID}`} className="jh-tool" onClick={openShadeFinder}>
            <ShadeIcon />
            <span className="jh-tool__body">
              <span className="jh-tool__name">Find your shade</span>
              <span className="jh-tool__desc">Match foundation and concealer to your skin tone.</span>
              <span className="jh-tool__cta">Shade finder →</span>
            </span>
            <Chevron />
          </a>
          <Link to={TRY_ON_PATH} className="jh-tool">
            <TryOnIcon />
            <span className="jh-tool__body">
              <span className="jh-tool__name">Try it on first</span>
              <span className="jh-tool__desc">See lipstick and makeup on your face with your camera.</span>
              <span className="jh-tool__cta">Virtual try-on →</span>
            </span>
            <Chevron />
          </Link>
          <a href={`#${SKIN_TYPES_ANCHOR}`} className="jh-tool" onClick={scrollToSkinTypes}>
            <SkinIcon />
            <span className="jh-tool__body">
              <span className="jh-tool__name">Shop for your skin</span>
              <span className="jh-tool__desc">Start with products picked for your skin type.</span>
              <span className="jh-tool__cta">Shop by skin type →</span>
            </span>
            <Chevron />
          </a>
        </div>
      </section>
    </div>
  );
}
