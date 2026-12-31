// Works out the final title, description, canonical, share tags and JSON-LD
// for a page from the SEO API answer (`data`) plus the site's own overrides.
// Pure (no DOM), so the browser (SEOMeta) and the build script
// (scripts/prerender-seo.mjs) produce exactly the same tags.
import { getBlogSeoMeta } from "../data/blogSeoData.js";
import { selfCanonical, DEFAULT_TITLE, DEFAULT_DESCRIPTION } from "./seoHead.js";

// Fallback metadata for robustness
export const FALLBACKS = {
  home: {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    canonical: "https://joyory.com",
    image: "https://joyory.com/logo.png",
    type: "website",
    // Same as the SEO API's home data, used only if the API can't be reached.
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "OnlineStore",
        "@id": "https://joyory.com/#organization",
        "name": "Joyory",
        "alternateName": "Joyory Luxe",
        "legalName": "Joyory Luxe Private Limited",
        "url": "https://joyory.com",
        "logo": "https://joyory.com/logo.png",
        "email": "hello@joyory.com",
        "telephone": "+91-9601177701",
        "address": {
          "@type": "PostalAddress",
          "addressLocality": "Ahmedabad",
          "addressRegion": "Gujarat",
          "addressCountry": "IN"
        },
        "sameAs": [
          "https://www.instagram.com/joyory_luxe/",
          "https://www.facebook.com/61578381750346/",
          "https://www.linkedin.com/company/joyory-luxe-pvt-ltd"
        ]
      },
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": "https://joyory.com/#website",
        "name": "Joyory",
        "url": "https://joyory.com",
        "publisher": { "@id": "https://joyory.com/#organization" }
      }
    ]
  },
  product: {
    title: "Buy Premium Beauty Products Online | Joyory",
    description: "Shop authentic cosmetics, luxury makeup, clean skincare, and haircare online at Joyory. 100% genuine products, free delivery on eligible orders.",
    canonical: null, // the product's own URL (see selfCanonical below)
    image: "https://joyory.com/logo.png",
    type: "product"
  }, 
  category: {
    title: "Buy Beauty Products Online | Joyory",
    description: "Explore the best beauty and cosmetic collections at Joyory. Authentic global brands, best prices, fast delivery.",
    canonical: null, // the page's own URL
    image: "https://joyory.com/logo.png",
    type: "website"
  },
  brand: {
    title: "Shop Premium Beauty Brands Online | Joyory",
    description: "Discover luxury makeup and skincare brands online at Joyory. Shop 100% authentic cosmetics with easy returns.",
    canonical: null, // the page's own URL
    image: "https://joyory.com/logo.png",
    type: "website"
  },
  bloglist: {
    title: "Joyory Beauty Blog - Makeup & Skincare Tips",
    description: "Get the latest expert beauty guides, clean skincare tips, makeup tutorials, and product advice from the Joyory Beauty Blog.",
    canonical: "https://joyory.com/blog",
    image: "https://joyory.com/logo.png",
    type: "website"
  },
  blog: {
    title: "Joyory Beauty Blog - Makeup & Skincare Tips",
    description: "Discover expert skincare advice, makeup tips, foundation matching guides, and beauty tutorials on the Joyory Blog.",
    canonical: "https://joyory.com/blog",
    image: "https://joyory.com/logo.png",
    type: "article"
  },
  vtoproducts: {
    title: "Virtual Try-On Products | Try Makeup Online | Joyory",
    description: "Browse beauty and makeup products compatible with our AI Virtual Try-On tool. Try lipsticks, eyeshadows, and foundations in real-time.",
    canonical: "https://joyory.com/vto-products",
    image: "https://joyory.com/logo.png",
    type: "website"
  },
  aboutus: {
    title: "About Joyory | Beauty, Skincare & AI Beauty Tools",
    description: "Learn about Joyory, its beauty shopping experience, selected product brands and tools designed to make beauty discovery more personal.",
    canonical: "https://joyory.com/aboutus",
    image: "https://joyory.com/logo.png",
    type: "website"
  }
};

// What to use when the SEO API can't be reached.
export const getFallbackData = (type, slug) => {
  let fallback = FALLBACKS[type] || FALLBACKS.home;
  if (type === "blog" && slug) {
    const blogMeta = getBlogSeoMeta(slug);
    if (blogMeta) {
      fallback = {
        title: blogMeta.title,
        description: blogMeta.description,
        canonical: blogMeta.canonical,
        image: blogMeta.image || "https://joyory.com/logo.png",
        type: "article"
      };
    }
  }
  return fallback;
};

export const resolveSeo = ({ type = "home", slug = "", page = "", data = {}, pathname } = {}) => {
  let fallback = FALLBACKS[type] || FALLBACKS.home;
  const pageNum = parseInt(page, 10) || 1;

  // Check category pages for custom skincare, makeup, face, and lips metadata
  if (type === "category") {
    const cleanSlug = (slug || "").toLowerCase().replace(/\/+$/, "");
    if (cleanSlug === "skincare" || cleanSlug === "skin") {
      fallback = {
        title: "Shop Skincare Products Online in India | Joyory",
        description: "Explore skincare products at Joyory, including serums, cleansers, moisturizers and sunscreens from selected beauty brands. Check product details and availability.",
        canonical: "https://joyory.com/category/skin",
        image: "https://joyory.com/logo.png",
        type: "website"
      };
    } else if (cleanSlug === "makeup") {
      fallback = {
        title: "Buy Makeup Products Online in India: Face & Lips | Joyory",
        description: "Shop makeup products online at Joyory, from face and lip makeup to more beauty essentials. Browse the full range and find your next favourite look.",
        canonical: "https://joyory.com/category/makeup",
        image: "https://joyory.com/logo.png",
        type: "website"
      };
    } else if (cleanSlug === "face" || cleanSlug === "makeup/face") {
      fallback = {
        title: "Buy Face Makeup Online in India | Foundation, Blush & More",
        description: "Shop face makeup online in India at Joyory: foundation, compact, blush, bronzer, concealer, contour, highlighter & primer from top beauty brands. Order now.",
        canonical: "https://joyory.com/category/makeup/face",
        image: "https://joyory.com/logo.png",
        type: "website"
      };
    } else if (cleanSlug === "lips" || cleanSlug === "makeup/lips") {
      fallback = {
        title: "Buy Lipsticks, Lip Gloss & Lip Care Online | Joyory",
        description: "Shop lipsticks, lip gloss, lip liners, lip balms, lip oils & lip stains from top brands like Pilgrim, Dot & Key, Swiss Beauty. Prices from ₹229. Shop now.",
        canonical: "https://joyory.com/category/makeup/lips",
        image: "https://joyory.com/logo.png",
        type: "website"
      };
    }
  } else if (type === "blog" && slug) {
    const blogMeta = getBlogSeoMeta(slug);
    if (blogMeta) {
      fallback = {
        title: blogMeta.title,
        description: blogMeta.description,
        canonical: blogMeta.canonical,
        image: blogMeta.image || "https://joyory.com/logo.png",
        type: "article"
      };
    }
  } else if (type === "blog" && !slug) {
    fallback = {
      title: "Beauty Blog & Makeup Tips | Joyory",
      description: "Discover expert skincare advice, makeup tips, foundation matching guides, and beauty tutorials on the Joyory Blog.",
      canonical: "https://joyory.com/blog",
      image: "https://joyory.com/logo.png",
      type: "website"
    };
  }

  let title = data.title || fallback.title;
  let description = data.description || fallback.description;
  // No canonical from the API: use this page's own URL (never a generic
  // /product, /category or /brand URL, which would merge pages together).
  let canonical = data.canonical || fallback.canonical || selfCanonical(pathname);

  const cleanSlug = (slug || "").toLowerCase().replace(/\/+$/, "");
  if (type === "home") {
    title = DEFAULT_TITLE;
    description = DEFAULT_DESCRIPTION;
  } else if (type === "category") {
    if (cleanSlug === "skin" || cleanSlug === "skincare") {
      title = "Shop Skincare Products Online in India | Joyory";
      description = "Explore skincare products at Joyory, including serums, cleansers, moisturizers and sunscreens from selected beauty brands. Check product details and availability.";
      canonical = "https://joyory.com/category/skin";
    } else if (cleanSlug === "makeup") {
      title = "Buy Makeup Products Online in India: Face & Lips | Joyory";
      description = "Shop makeup products online at Joyory, from face and lip makeup to more beauty essentials. Browse the full range and find your next favourite look.";
      canonical = "https://joyory.com/category/makeup";
    } else if (cleanSlug === "face" || cleanSlug === "makeup/face") {
      title = "Buy Face Makeup Online in India | Foundation, Blush & More";
      description = "Shop face makeup online in India at Joyory: foundation, compact, blush, bronzer, concealer, contour, highlighter & primer from top beauty brands. Order now.";
      canonical = "https://joyory.com/category/makeup/face";
    } else if (cleanSlug === "lips" || cleanSlug === "makeup/lips") {
      title = "Buy Lipsticks, Lip Gloss & Lip Care Online | Joyory";
      description = "Shop lipsticks, lip gloss, lip liners, lip balms, lip oils & lip stains from top brands like Pilgrim, Dot & Key, Swiss Beauty. Prices from ₹229. Shop now.";
      canonical = "https://joyory.com/category/makeup/lips";
    }
  } else if (type === "brand" && cleanSlug === "the-derma-co") {
    title = "Buy The Derma Co Products Online | 100% Authentic | Joyory";
    description = "Shop 102+ authentic The Derma Co products online at Joyory. Serums, sunscreen, face wash & more with best prices and free delivery on eligible orders.";
    canonical = "https://joyory.com/brand/the-derma-co";
  } else if (type === "brand" && cleanSlug === "asaya") {
    title = "Buy Asaya Skincare Online – Serums, Sunscreen | Joyory";
    description = "Shop Asaya skincare online at Joyory: serums, sunscreen, moisturizers, face washes & more for dark spots and tan. 100% authentic. Free delivery on every Asaya order.";
    canonical = "https://joyory.com/brand/asaya";
  } else if (type === "brand" && cleanSlug === "dot-key") {
    title = "Dot & Key Products Online: Sunscreen & Skincare | Joyory";
    description = "Shop Dot & Key sunscreens, moisturisers, face serums, face washes and lip balms at Joyory. 100% authentic, with free shipping above ₹499.";
    canonical = data.canonical || "https://joyory.com/brand/dot-key";
  }

  // Handle Paginated Canonical & Title (Document 1 requirements)
  if (canonical) {
    try {
      const urlObj = new URL(canonical, "https://joyory.com");
      if (pageNum > 1) {
        urlObj.searchParams.set("page", String(pageNum));
      } else {
        urlObj.searchParams.delete("page");
      }
      canonical = urlObj.toString();
    } catch (_) {}
  }

  if (pageNum > 1) {
    const cleanBaseTitle = title
      .replace(/\s*\|\s*Joyory.*$/i, "")
      .replace(/\s*-\s*Page\s*\d+.*$/i, "")
      .trim();
    title = `${cleanBaseTitle} - Page ${pageNum} | Joyory`;
  }

  // Pages whose title/description are set here: keep og/twitter text the same.
  const useOwnText =
    type === "home" ||
    (type === "category" && ["makeup", "skin", "skincare"].includes(cleanSlug)) ||
    (type === "brand" && cleanSlug === "dot-key");
  const ogTitle = useOwnText ? title : (data.openGraph?.title || title);
  const ogDescription = useOwnText ? description : (data.openGraph?.description || description);
  const ogImage = data.openGraph?.image || fallback.image;
  const ogType = data.openGraph?.type || fallback.type;

  // 7. JSON-LD Structured Data
  let finalJsonLd = data.jsonLd || fallback.jsonLd;
  if (type === "category" && slug?.toLowerCase() === "makeup") {
    const makeupItemList = {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "name": "Shop Makeup Products Online",
      "description": "Shop Joyory's collection of makeup essentials including face makeup, eye makeup, and lip makeup.",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Makeup for Every Look and Skin Tone",
          "description": "Explore Joyory's makeup collection for every occasion, from everyday looks to special events. Discover your essentials in our face makeup range.",
          "url": "https://joyory.com/category/makeup/face"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "Eye Makeup to Define Your Look",
          "description": "Add definition and colour with eye makeup, whether you want a natural daytime look or something more dramatic for the evening.",
          "url": "https://joyory.com/category/makeup/eyes"
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": "Lip Makeup to Match Your Look",
          "description": "Complete your look with lip makeup in a shade that suits your skin tone, from soft everyday colours to something bolder.",
          "url": "https://joyory.com/category/makeup/lips"
        }
      ]
    };

    if (Array.isArray(finalJsonLd)) {
      finalJsonLd = [...finalJsonLd.filter(item => item["@type"] !== "ItemList"), makeupItemList];
    } else {
      finalJsonLd = [makeupItemList];
    }
  }

  // Inject FAQ schema for blogs if FAQs exist
  if (type === "blog" && slug) {
    const blogMeta = getBlogSeoMeta(slug);
    if (blogMeta?.faqs && blogMeta.faqs.length > 0) {
      const faqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": blogMeta.faqs.map(f => ({
          "@type": "Question",
          "name": f.question,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": f.answer
          }
        }))
      };
      if (Array.isArray(finalJsonLd)) {
        finalJsonLd = [...finalJsonLd.filter(item => item["@type"] !== "FAQPage"), faqSchema];
      } else if (finalJsonLd) {
        finalJsonLd = [finalJsonLd, faqSchema];
      } else {
        finalJsonLd = [faqSchema];
      }
    }
  }

  return { title, description, canonical, ogTitle, ogDescription, ogImage, ogType, jsonLd: finalJsonLd };
};
