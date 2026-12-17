// Top of the homepage: hero and the "Not sure where to start?" row.
// Design source: Paper file "Friendly yonder", page "Top of page v2 · Joyory-led", option A.
// No images in the hero on purpose: the headline paints instantly, and the skin-tone
// swatches are plain CSS shapes, so the first screen costs no image download.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FlaskConical,
  MessageSquare,
  Palette,
  ScanFace,
  Sparkles,
  Wand2,
} from "lucide-react";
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
const SHADE_FINDER_PATH = "/shadefinder";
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
function ToolCard({ kicker, question, desc, cta, art, specimen }) {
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

const SLIDE_INTERVAL_MS = 6500;

const TRY_ON_SHADES = [
  { name: "Velvet Rose", hex: "#B5485D", finish: "Satin Matte" },
  { name: "Scarlet Silk", hex: "#9E1B32", finish: "Velvet Cream" },
  { name: "Warm Nude", hex: "#C28474", finish: "Soft Blur" },
  { name: "Berry Glaze", hex: "#8E244D", finish: "Luminous Gloss" },
];

const AI_LAB_TOOLS = [
  {
    id: "concierge",
    toolId: "ai-beauty-concierge",
    label: "24/7 Beauty Advisor",
    metric: "Instant chat guidance",
    status: "Online · Ready to assist",
    color: "#2563EB",
    bg: "#EFF6FF",
    icon: MessageSquare,
  },
  {
    id: "routine",
    toolId: "skincare-routine-builder",
    label: "AM/PM Regimen",
    metric: "4-step custom routine",
    status: "Tailored to combination skin",
    color: "#7C3AED",
    bg: "#F5F3FF",
    icon: Wand2,
  },
  {
    id: "ingredients",
    toolId: "ingredient-compatibility",
    label: "Allergen & Safety Scan",
    metric: "100% clean check",
    status: "Zero harsh irritants detected",
    color: "#059669",
    bg: "#ECFDF5",
    icon: FlaskConical,
  },
  {
    id: "tryon",
    toolId: "ai-virtual-try-on",
    label: "Live AR Try-On",
    metric: "60 FPS camera preview",
    status: "Real-time shade rendering",
    color: "#E11D48",
    bg: "#FFF1F2",
    icon: Camera,
  },
  {
    id: "shade",
    toolId: "foundation-shade-finder",
    label: "Precision Shade Match",
    metric: "98% tone accuracy",
    status: "Light-medium · Neutral undertone",
    color: "#D97706",
    bg: "#FFFBEB",
    icon: Palette,
  },
  {
    id: "quiz",
    toolId: "smart-beauty-quiz",
    label: "Skin Profile Quiz",
    metric: "60-second diagnostic",
    status: "Personalized picks unlocked",
    color: "#0D9488",
    bg: "#F0FDFA",
    icon: ClipboardList,
  },
];

function VirtualTryOnVisual() {
  const [activeShade, setActiveShade] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const id = window.setInterval(() => {
      setActiveShade((prev) => (prev + 1) % TRY_ON_SHADES.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, []);

  const current = TRY_ON_SHADES[activeShade];

  return (
    <div className="jh-visual jh-tryon-visual" aria-hidden="true">
      <div className="jh-ar-frame">
        <div className="jh-ar-corners" />
        <div className="jh-ar-scanline" />

        <div className="jh-ar-face-wrap">
          <svg
            className="jh-ar-face-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.15"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 7V5a2 2 0 0 1 2-2h2" />
            <path d="M17 3h2a2 2 0 0 1 2 2v2" />
            <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
            <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
          </svg>
          <motion.div
            className="jh-ar-lip-tint"
            animate={{ backgroundColor: current.hex }}
            transition={{ duration: 0.45 }}
          />
          <span className="jh-ar-node jh-ar-node--1" />
          <span className="jh-ar-node jh-ar-node--2" />
          <span className="jh-ar-node jh-ar-node--3" />
        </div>

        <div className="jh-ar-shades">
          {TRY_ON_SHADES.map((shade, idx) => (
            <span
              key={shade.name}
              className={`jh-ar-swatch${idx === activeShade ? " is-active" : ""}`}
              style={{ "--swatch": shade.hex }}
            />
          ))}
        </div>
      </div>

      <motion.div
        className="jh-match jh-ar-badge"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25, duration: 0.45 }}
      >
        <span className="jh-match__dot" style={{ background: current.hex }} />
        <span className="jh-match__text">
          <span className="jh-match__kicker">Live AR · {current.finish}</span>
          <span key={current.name} className="jh-match__label">
            {current.name}
          </span>
        </span>
      </motion.div>
    </div>
  );
}

function AiLabVisual({ onSelectTool }) {
  const [highlightIdx, setHighlightIdx] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const id = window.setInterval(() => {
      setHighlightIdx((prev) => (prev + 1) % AI_LAB_TOOLS.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, []);

  const activeTool = AI_LAB_TOOLS[highlightIdx];
  const ActiveIcon = activeTool.icon;

  return (
    <div className="jh-visual jh-ailab-visual">
      <div className="jh-orbit">
        <div className="jh-orbit-ring" aria-hidden="true" />

        <div className="jh-orbit-center" onClick={() => onSelectTool(activeTool.toolId)}>
          <span className="jh-orbit-center__badge">
            <Sparkles size={12} strokeWidth={2.2} />
            AI Lab
          </span>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTool.id}
              className="jh-orbit-center__inner"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.25 }}
            >
              <span
                className="jh-orbit-center__icon"
                style={{ background: activeTool.bg, color: activeTool.color }}
              >
                <ActiveIcon size={20} strokeWidth={1.9} />
              </span>
              <span className="jh-orbit-center__title">{activeTool.label}</span>
              <span className="jh-orbit-center__metric">{activeTool.metric}</span>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="jh-orbit-spinner">
          {AI_LAB_TOOLS.map((tool, idx) => {
            const Icon = tool.icon;
            const angle = idx * 60;
            const isHighlighted = idx === highlightIdx;
            return (
              <div
                key={tool.id}
                className="jh-orbit-arm"
                style={{
                  "--angle": `${angle}deg`,
                  "--bloom-delay": `${idx * 65}ms`,
                  "--node-color": tool.color,
                  "--node-bg": tool.bg,
                }}
              >
                <div className="jh-orbit-counter">
                  <button
                    type="button"
                    onClick={() => onSelectTool(tool.toolId)}
                    onMouseEnter={() => setHighlightIdx(idx)}
                    className={`jh-orbit-node${isHighlighted ? " is-active" : ""}`}
                    title={tool.label}
                  >
                    <span className="jh-orbit-node__icon">
                      <Icon size={15} strokeWidth={2} />
                    </span>
                    <span className="jh-orbit-node__label">{tool.label}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function HomeHero() {
  const navigate = useNavigate();
  const heroRef = useRef(null);
  const match = useRotatingMatch(heroRef);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isDotsHovered, setIsDotsHovered] = useState(false);

  const totalSlides = 3;

  const nextSlide = useCallback(() => {
    setActiveSlide((prev) => (prev + 1) % totalSlides);
  }, []);

  const prevSlide = useCallback(() => {
    setActiveSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion() || isDotsHovered) return undefined;
    const timer = window.setTimeout(() => {
      if (!document.hidden) {
        setActiveSlide((prev) => (prev + 1) % totalSlides);
      }
    }, SLIDE_INTERVAL_MS);

    return () => window.clearTimeout(timer);
  }, [activeSlide, isDotsHovered]);

  const openShadeFinder = (e) => {
    e.preventDefault();
    navigate(`/ai-beauty-lab#${SHADE_FINDER_ID}`);
    window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent("scroll-to-ai-tool", { detail: SHADE_FINDER_ID }));
    }, 100);
  };

  const openAiLab = (e) => {
    if (e) e.preventDefault();
    navigate("/ai-beauty-lab");
  };

  const openAiTool = (toolId) => {
    navigate(`/ai-beauty-lab#${toolId}`);
    window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent("scroll-to-ai-tool", { detail: toolId }));
    }, 100);
  };

  const openVirtualTryOn = (e) => {
    e.preventDefault();
    navigate(TRY_ON_PATH);
  };

  const scrollToSkinTypes = (e) => {
    e.preventDefault();
    scrollToSection(SKIN_TYPES_ANCHOR);
  };

  const scrollToBestsellers = (e) => {
    e.preventDefault();
    scrollToSection(BESTSELLERS_ANCHOR);
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowRight") nextSlide();
    if (e.key === "ArrowLeft") prevSlide();
  };

  const dragStartX = useRef(null);

  const handlePointerDown = (e) => {
    if (e.target.closest("a, button")) return;
    dragStartX.current = e.clientX;
  };

  const handlePointerUp = (e) => {
    if (dragStartX.current === null) return;
    const deltaX = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(deltaX) > 45) {
      if (deltaX < 0) nextSlide();
      else prevSlide();
    }
  };

  return (
    <div className="jh">
      <section
        className="jh-hero"
        ref={heroRef}
        aria-labelledby="jh-hero-title"
        aria-roledescription="carousel"
        onKeyDown={handleKeyDown}
      >
        <div
          className="jh-panel"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => { dragStartX.current = null; }}
        >
          <div className="jh-ambient-glow" aria-hidden="true" />

          <AnimatePresence mode="wait">
            {activeSlide === 0 && (
              <motion.div
                key="slide-shade"
                className="jh-slide"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
              >
                <div className="jh-copy">
                  <h2 id="jh-hero-title" className="jh-title">
                    Beauty that <em>understands</em> you.
                  </h2>
                  <p className="jh-sub">
                    Genuine beauty, sourced directly from the brands, and smart tools that match it to
                    your skin and shade.
                  </p>
                  <div className="jh-ctas">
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
              </motion.div>
            )}

            {activeSlide === 1 && (
              <motion.div
                key="slide-tryon"
                className="jh-slide"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
              >
                <div className="jh-copy">
                  <h2 id="jh-hero-title" className="jh-title">
                    Try it on <em>before</em> you buy.
                  </h2>
                  <p className="jh-sub">
                    Preview lipstick, foundation, and blush on your face in real time with your camera.
                  </p>
                  <div className="jh-ctas">
                    <a href={TRY_ON_PATH} className="jh-btn" onClick={openVirtualTryOn}>
                      <Camera size={15} strokeWidth={2} />
                      Launch Try-On
                    </a>
                    <a href="/ai-beauty-lab" className="jh-link" onClick={openAiLab}>
                      Explore AI Lab
                    </a>
                  </div>
                </div>

                <VirtualTryOnVisual />
              </motion.div>
            )}

            {activeSlide === 2 && (
              <motion.div
                key="slide-ailab"
                className="jh-slide"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
              >
                <div className="jh-copy">
                  <h2 id="jh-hero-title" className="jh-title">
                    Intelligence that <em>elevates</em> your ritual.
                  </h2>
                  <p className="jh-sub">
                    Personalized routines, ingredient checks, and smart beauty guidance built for your skin.
                  </p>
                  <div className="jh-ctas">
                    <a href="/ai-beauty-lab" className="jh-btn" onClick={openAiLab}>
                      <Sparkles size={15} strokeWidth={2} />
                      Open AI Beauty Lab
                    </a>
                    <a href={`#${BESTSELLERS_ANCHOR}`} className="jh-link" onClick={scrollToBestsellers}>
                      Shop bestsellers
                    </a>
                  </div>
                </div>

                <AiLabVisual onSelectTool={openAiTool} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="jh-slider-controls">
          <div
            className="jh-slider-dots"
            role="tablist"
            aria-label="Hero slides"
            onMouseEnter={() => setIsDotsHovered(true)}
            onMouseLeave={() => setIsDotsHovered(false)}
          >
            {["Shade Finder", "Virtual Try-On", "AI Beauty Lab"].map((label, idx) => (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={activeSlide === idx}
                aria-label={`Slide ${idx + 1}: ${label}`}
                className={`jh-slider-dot${activeSlide === idx ? " is-active" : ""}`}
                onClick={() => setActiveSlide(idx)}
              >
                {activeSlide === idx && !prefersReducedMotion() && (
                  <span
                    key={`prog-${activeSlide}`}
                    className="jh-slider-dot__progress"
                    style={{
                      "--duration": `${SLIDE_INTERVAL_MS}ms`,
                      animationPlayState: isDotsHovered ? "paused" : "running",
                    }}
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="jh-start" aria-labelledby="jh-start-title">
        <h2 id="jh-start-title" className="jh-start__title">
          Not sure where to start?
        </h2>
        <div className="jh-tools">
          <Link to={SHADE_FINDER_PATH} className="jh-tool">
            <ToolCard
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
