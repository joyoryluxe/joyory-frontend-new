// Top of the homepage: hero and the "Not sure where to start?" row.
// Design source: Paper file "Friendly yonder", page "Top of page v2 · Joyory-led", option A.
// No images in the hero on purpose: the headline paints instantly, and the skin-tone
// swatches are plain CSS shapes, so the first screen costs no image download.
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../../../styles/HomeHero.css";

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
const BESTSELLERS_ANCHOR = "home-bestsellers";

// Scroll a section into view below the sticky header. On this site <body> is
// the scroll container (overflow-x: hidden in App.css), which mobile browsers,
// iOS Safari especially, handle badly with scrollIntoView. So scroll window,
// <html> and <body> (only the real scroller moves), like ScrollToTop does,
// and correct once afterwards in case sections above were still loading.
// The gap under the header comes from scroll-margin-top in HomeHero.css.
function scrollToSection(id) {
  const scrollOnce = (behavior) => {
    const target = document.getElementById(id);
    if (!target) return null;
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const delta = target.getBoundingClientRect().top - margin;
    if (Math.abs(delta) < 4) return 0;
    window.scrollTo({ top: window.scrollY + delta, behavior });
    for (const el of [document.documentElement, document.body]) {
      if (el.scrollHeight > el.clientHeight) el.scrollTo({ top: el.scrollTop + delta, behavior });
    }
    return delta;
  };

  if (scrollOnce(prefersReducedMotion() ? "auto" : "smooth") === null) return;
  window.setTimeout(() => scrollOnce("auto"), 1200);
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

// Art for the tester cards. Pure CSS shapes, no images.
const SHADE_ART = [0, 2, 3, 4, 5, 7, 9].map((i) => SWATCHES[i]);
// Real lipsticks from the Joyory catalogue, cropped to the bullet and sleeve
// and saved in public/home/lipsticks (2x size, WebP). The white background
// is blended away with mix-blend-mode in CSS. --y staggers them like the
// shade art.
const LIPSTICK_PHOTOS = [
  { name: "scarlet", y: 36 },
  { name: "nude", y: 16 },
  { name: "pink", y: 0 },
  { name: "mauve", y: 12 },
  { name: "berry", y: 32 },
];
const LIP_SWATCHES = ["#9E1B32", "#8A5A4A", "#B5175F", "#9C5B6B"];
const SHADE_CHIPS = [1, 3, 4, 6, 8].map((i) => SWATCHES[i].color);
const CREAM_SWATCHES = ["#FFFFFF", "#F6ECE3", "#EBDCCD"];
const CREAMS = [
  { x: "0px", size: 96 },
  { x: "76px", size: 72 },
  { x: "134px", size: 54 },
];

function ShadeArt() {
  return (
    <span className="jh-tool__art jh-art-shade" aria-hidden="true">
      {SHADE_ART.map((s, i) => (
        <i
          key={s.color}
          className={i === 3 ? "is-match" : undefined}
          style={{ "--c": s.color, "--h": `${s.height}px` }}
        />
      ))}
    </span>
  );
}

function LipsArt() {
  return (
    <span className="jh-tool__art jh-art-lips" aria-hidden="true">
      {LIPSTICK_PHOTOS.map((l) => (
        <img
          key={l.name}
          src={`/home/lipsticks/${l.name}.webp`}
          alt=""
          width="35"
          height="176"
          loading="lazy"
          decoding="async"
          style={{ "--y": `${l.y}px` }}
        />
      ))}
    </span>
  );
}

// Back-of-card "specimens": what each tool gives you.
function ShadeSpecimen() {
  return (
    <span className="jh-spec jh-spec--shade" aria-hidden="true">
      {SHADE_CHIPS.map((c, i) => (
        <i key={c} className={i === 2 ? "is-match" : undefined} style={{ "--c": c }} />
      ))}
    </span>
  );
}

function LipSpecimen() {
  return (
    <span className="jh-spec jh-spec--lips" aria-hidden="true">
      {LIP_SWATCHES.map((c) => (
        <i key={c} style={{ "--c": c }} />
      ))}
    </span>
  );
}

function CreamSpecimen() {
  return (
    <span className="jh-spec jh-spec--cream" aria-hidden="true">
      {CREAM_SWATCHES.map((c) => (
        <i key={c} style={{ "--c": c }} />
      ))}
    </span>
  );
}

function CreamArt() {
  return (
    <span className="jh-tool__art jh-art-cream" aria-hidden="true">
      {CREAMS.map((c) => (
        <i key={c.x} style={{ "--x": c.x, "--s": `${c.size}px` }} />
      ))}
    </span>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

// Front: the shopper's question. Back: what the tool does, and the button.
function ToolCard({ no, kicker, question, desc, cta, art, specimen }) {
  return (
    <span className="jh-tool__inner">
      <span className="jh-tool__face jh-tool__front">
        <span className="jh-tool__kicker">{kicker}</span>
        <span className="jh-tool__q">{question}</span>
        {art}
      </span>
      <span className="jh-tool__face jh-tool__back">
        <span className="jh-tool__top" aria-hidden="true">
          <span className="jh-tool__kicker">{kicker}</span>
          <span className="jh-tool__no">{no}</span>
        </span>
        <span className="jh-tool__desc">{desc}</span>
        {specimen}
        <span className="jh-tool__cta">
          {cta}
          <Arrow />
        </span>
      </span>
    </span>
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
    e.preventDefault();
    scrollToSection(SKIN_TYPES_ANCHOR);
  };

  const scrollToBestsellers = (e) => {
    e.preventDefault();
    scrollToSection(BESTSELLERS_ANCHOR);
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
              <a href={`#${BESTSELLERS_ANCHOR}`} className="jh-link" onClick={scrollToBestsellers}>
                Shop bestsellers
              </a>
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

      <section className="jh-start" aria-labelledby="jh-start-title">
        <h2 id="jh-start-title" className="jh-start__title">
          Not sure where to start?
        </h2>
        <div className="jh-tools">
          <Link to="/shadefinder" className="jh-tool">
            <ToolCard
              no="01"
              kicker="Shade finder"
              question="Which foundation shade is mine?"
              desc="Match foundation and concealer to your skin tone"
              cta="Find my shade"
              art={<ShadeArt />}
              specimen={<ShadeSpecimen />}
            />
          </Link>
          <Link to={TRY_ON_PATH} className="jh-tool">
            <ToolCard
              no="02"
              kicker="Virtual try-on"
              question="Will this lipstick suit me?"
              desc="See lipstick and makeup on your face with your camera"
              cta="Try it on"
              art={<LipsArt />}
              specimen={<LipSpecimen />}
            />
          </Link>
          <a href={`#${SKIN_TYPES_ANCHOR}`} className="jh-tool" onClick={scrollToSkinTypes}>
            <ToolCard
              no="03"
              kicker="Skin type"
              question="What actually works for my skin?"
              desc="Start with products picked for your skin type"
              cta="Shop by skin type"
              art={<CreamArt />}
              specimen={<CreamSpecimen />}
            />
          </a>
        </div>
      </section>
    </div>
  );
}
