import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  SITE_ORIGIN,
  DEFAULT_TITLE,
  DEFAULT_DESCRIPTION,
  applyNoindex,
  applyIndexable,
  selfCanonical,
  removeJsonLd,
  setMeta,
} from "../../utils/seoHead";

// Route-level search engine rules for pages that don't use <SEOMeta>.
// Without this, a page keeps whatever title/canonical the previous page set,
// and private pages (cart, account, checkout...) are indexable.

// Pages that set their own tags with <SEOMeta>. Leave them alone here.
const SEOMETA_PREFIXES = ["/product/", "/category", "/brand/", "/blog", "/products"];
const SEOMETA_EXACT = new Set(["/", "/aboutus", "/vto-products", "/shopproduct"]);

// Account, checkout and other private or utility pages: keep out of search
// results, but let crawlers follow their links.
const NOINDEX_EXACT = {
  "/login": "Log in to Your Joyory Account | Joyory",
  "/signup": "Create Your Joyory Account | Joyory",
  "/otp": "Verify Your Account | Joyory",
  "/verifyotp": "Verify Your Account | Joyory",
  "/forgotpassword": "Forgot Password | Joyory",
  "/resetpassword": "Reset Password | Joyory",
  "/cart": "Your Bag | Joyory",
  "/cartpage": "Your Bag | Joyory",
  "/addtocard": "Your Bag | Joyory",
  "/wishlist": "Your Wishlist | Joyory",
  "/wallet": "Your Wallet | Joyory",
  "/addresssections": "Your Addresses | Joyory",
  "/addressselection": "Checkout | Joyory",
  "/paymentpage": "Checkout | Joyory",
  "/paymentprocess": "Checkout | Joyory",
  "/useraccount": "Your Account | Joyory",
  "/profile": "Your Account | Joyory",
  "/account": "Your Account | Joyory",
  "/myorders": "Your Orders | Joyory",
  "/orders": "Your Orders | Joyory",
  "/my-orders": "Your Orders | Joyory",
  "/ordersuccess": "Order Placed | Joyory",
  "/trackorder": "Track Your Order | Joyory",
  "/mygiftcard": "Your Gift Cards | Joyory",
  "/referral": "Refer a Friend | Joyory",
  "/affiliatelogin": "Affiliate Login | Joyory",
  "/affiliate-login": "Affiliate Login | Joyory",
  "/affiliatedashboard": "Affiliate Dashboard | Joyory",
  "/affiliate-dashboard": "Affiliate Dashboard | Joyory",
  "/search": "Search | Joyory",
  "/chatbot": "Joyory Beauty Assistant | Joyory",
  "/coming-soon": "Coming Soon | Joyory",
  "/bestsellers": "Bestsellers | Joyory",
  "/topcategories": "Top Categories | Joyory",
  // Building blocks of other pages that are also reachable as URLs.
  "/headersearchbar": DEFAULT_TITLE,
  "/bannerslider": DEFAULT_TITLE,
  "/productdetaildescription": DEFAULT_TITLE,
  "/productdetailshero": DEFAULT_TITLE,
  "/customerreviews": DEFAULT_TITLE,
  "/headercategories": DEFAULT_TITLE,
  "/build": DEFAULT_TITLE,
  "/certificate": DEFAULT_TITLE,
  "/mobileheaderview": DEFAULT_TITLE,
  "/variantoverlay": DEFAULT_TITLE,
  "/sidebarcomon": DEFAULT_TITLE,
  "/recommendationslider": DEFAULT_TITLE,
  "/offersslider": DEFAULT_TITLE,
  "/brandsslider": DEFAULT_TITLE,
  "/videoslider": DEFAULT_TITLE,
};

// Private pages whose URL carries an id (orders, shipments, shared routines).
const NOINDEX_PREFIXES = [
  ["/ordersuccess/", "Order Placed | Joyory"],
  ["/cancelorder/", "Cancel Order | Joyory"],
  ["/order-details/", "Order Details | Joyory"],
  ["/ordertrack/", "Track Your Order | Joyory"],
  ["/returnreplacedetails/", "Return Details | Joyory"],
  ["/routines/", "Your Skincare Routine | Joyory"],
];

const LOGIN_DESCRIPTION =
  "Sign in to your Joyory account to view orders, manage account details and continue shopping.";

// Public pages that don't use <SEOMeta>. Pages reachable at several URLs
// all point their canonical to one main URL.
const PUBLIC_PAGES = [
  {
    paths: ["/ai-beauty-lab"],
    canonical: "/ai-beauty-lab",
    title: "AI Beauty Tools: Virtual Try-On & Shade Finder | Joyory",
    description:
      "Explore Joyory beauty tools, including virtual makeup try-on, foundation shade suggestions, a beauty quiz, skincare routine builder and AI concierge.",
  },
  {
    paths: ["/offerlanding", "/offers"],
    canonical: "/offerlanding",
    title: "Beauty Offers & Deals Online in India | Joyory",
    description:
      "Explore current makeup and skincare offers at Joyory. Review eligible products, coupon conditions, validity dates and offer exclusions before checkout.",
  },
  { paths: ["/virtualtryon", "/virtual-try-on"], canonical: "/virtual-try-on" },
  { paths: ["/mainvirtualtryon", "/main-virtual-try-on"], canonical: "/main-virtual-try-on" },
  { paths: ["/shadefinder", "/shade-finder"], canonical: "/shade-finder" },
  { paths: ["/foundationshadefinder", "/foundation-shade-finder"], canonical: "/foundation-shade-finder" },
  { paths: ["/foryoulanding", "/quiz", "/beauty-quiz"], canonical: "/beauty-quiz" },
  { paths: ["/routines", "/routine-builder", "/skincare-routine-builder"], canonical: "/routine-builder" },
  { paths: ["/returnreplace", "/return-policy", "/returns"], canonical: "/return-policy" },
  { paths: ["/recommendations"], canonical: "/recommendations" },
  { paths: ["/help"], canonical: "/help" },
  { paths: ["/terms"], canonical: "/terms" },
  { paths: ["/privacy-policy"], canonical: "/privacy-policy" },
];

const PUBLIC_BY_PATH = new Map();
PUBLIC_PAGES.forEach((page) => page.paths.forEach((p) => PUBLIC_BY_PATH.set(p, page)));

// Works out what to do for a path. Exported so it can be unit-checked.
export const getRoutePolicy = (pathname) => {
  const path = (pathname || "/").replace(/\/+$/, "").toLowerCase() || "/";

  if (SEOMETA_EXACT.has(path) || SEOMETA_PREFIXES.some((p) => path.startsWith(p))) {
    return { kind: "seometa" };
  }

  if (NOINDEX_EXACT[path]) {
    return {
      kind: "noindex",
      title: NOINDEX_EXACT[path],
      description: path === "/login" ? LOGIN_DESCRIPTION : undefined,
    };
  }
  const prefixRule = NOINDEX_PREFIXES.find(([prefix]) => path.startsWith(prefix));
  if (prefixRule) return { kind: "noindex", title: prefixRule[1] };

  const page = PUBLIC_BY_PATH.get(path);
  if (page) {
    return {
      kind: "public",
      canonical: `${SITE_ORIGIN}${page.canonical}`,
      title: page.title,
      description: page.description,
    };
  }

  // Any other public page (and unknown URLs, which <PageNotFound> then marks
  // noindex): canonical to itself, default title until the page sets its own.
  return { kind: "public", canonical: selfCanonical(pathname) };
};

const RouteSeo = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const policy = getRoutePolicy(pathname);
    if (policy.kind === "seometa") return;

    if (policy.kind === "noindex") {
      applyNoindex(policy.title);
      setMeta("name", "description", policy.description || DEFAULT_DESCRIPTION);
      return;
    }

    removeJsonLd();
    applyIndexable({
      canonical: policy.canonical,
      title: policy.title || DEFAULT_TITLE,
      description: policy.description || DEFAULT_DESCRIPTION,
    });
  }, [pathname]);

  return null;
};

export default RouteSeo;
