// Small helpers for the tags in <head> that search engines read.
// Shared by SEOMeta, RouteSeo and PageNotFound so they all change the same tags.

export const SITE_ORIGIN = "https://joyory.com";

export const DEFAULT_TITLE = "Shop Makeup & Skincare Online in India | Joyory";
export const DEFAULT_DESCRIPTION =
  "Discover makeup, skincare and beauty essentials at Joyory. Explore selected beauty brands and personalized tools to help find products for your routine.";

export const NOT_FOUND_TITLE = "Page Not Found | Joyory";

export const setMeta = (attr, name, content) => {
  if (typeof document === "undefined" || !content) return;
  let el = document.querySelector(`meta[${attr}="${name}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
};

export const removeMeta = (attr, name) => {
  if (typeof document === "undefined") return;
  document.querySelectorAll(`meta[${attr}="${name}"]`).forEach((el) => el.remove());
};

export const setCanonical = (href) => {
  if (typeof document === "undefined" || !href) return;
  let el = document.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
};

export const removeCanonical = () => {
  if (typeof document === "undefined") return;
  document.querySelectorAll('link[rel="canonical"]').forEach((el) => el.remove());
};

export const setRobots = (value) => setMeta("name", "robots", value);

export const removeJsonLd = () => {
  if (typeof document === "undefined") return;
  document.querySelectorAll(".joyory-jsonld").forEach((el) => el.remove());
};

// The canonical URL for the page being shown: our domain + path, without
// query strings (filters, sort, tracking) and without a trailing slash.
export const selfCanonical = (pathname) => {
  const path =
    pathname ?? (typeof window !== "undefined" ? window.location.pathname : "/");
  const clean = path.replace(/\/+$/, "");
  return clean ? `${SITE_ORIGIN}${clean}` : SITE_ORIGIN;
};

// A page that should stay out of search results but whose links can be followed.
export const applyNoindex = (title) => {
  setRobots("noindex, follow");
  removeCanonical();
  removeMeta("property", "og:url");
  removeJsonLd();
  if (title) document.title = title;
};

// A "not found" page: tell search engines not to index it.
export const applyNotFound = () => {
  applyNoindex(NOT_FOUND_TITLE);
  setMeta("name", "description", "The page you are looking for could not be found on Joyory.");
};

// A normal, indexable page with its own canonical, title and description.
export const applyIndexable = ({ title, description, canonical }) => {
  setRobots("index, follow");
  if (canonical) {
    setCanonical(canonical);
    setMeta("property", "og:url", canonical);
  }
  if (title) {
    document.title = title;
    setMeta("property", "og:title", title);
    setMeta("name", "twitter:title", title);
  }
  if (description) {
    setMeta("name", "description", description);
    setMeta("property", "og:description", description);
    setMeta("name", "twitter:description", description);
  }
};
