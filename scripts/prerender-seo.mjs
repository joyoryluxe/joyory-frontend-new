// Runs after `vite build` (see "build" in package.json).
//
// 1. Writes dist/seo-pages/<path>.html for every product, category, brand,
//    blog post and main page. Each file is the normal index.html with that
//    page's title, description, canonical, robots, share tags and JSON-LD
//    already in <head>, so crawlers and link previews that don't run
//    JavaScript still get them. .htaccess serves the file for its URL; React
//    then loads exactly as before (nothing visible changes).
// 2. Rebuilds dist/sitemap*.xml from the same list, so the sitemap always
//    matches the live catalogue and only lists canonical, indexable URLs.
//
// Price and stock are left out of the files on purpose: they change between
// builds and would go stale. The page adds them live when it loads.
//
// If the backend can't be reached, the build still succeeds: the site works
// as before and the sitemaps from /public are kept.

import fs from "node:fs";
import path from "node:path";
import { loadEnv } from "vite";
import { resolveSeo, getFallbackData } from "../src/utils/seoResolve.js";
import { NOINDEX_EXACT, PUBLIC_PAGES } from "../src/utils/routeSeoPolicy.js";
import { SITE_ORIGIN, DEFAULT_TITLE, DEFAULT_DESCRIPTION } from "../src/utils/seoHead.js";

const ROOT = process.cwd();
const DIST = path.join(ROOT, "dist");
const OUT = path.join(DIST, "seo-pages");
const TODAY = new Date().toISOString().slice(0, 10);

const env = loadEnv("production", ROOT, "VITE_");
const API = (
  process.env.SEO_API_URL ||
  (env.VITE_BACKEND_URL && !env.VITE_BACKEND_URL.includes("localhost") ? env.VITE_BACKEND_URL : "") ||
  "https://beauty.joyory.com"
).replace(/\/+$/, "");

const log = (...a) => console.log("[prerender-seo]", ...a);

// ── helpers ──────────────────────────────────────────────────────────────────

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// GET JSON with a long timeout and retries (the backend may be waking up).
const getJson = async (url, { tries = 3 } = {}) => {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(90_000) });
      if (res.status >= 400 && res.status < 500) {
        const err = new Error(`HTTP ${res.status}`);
        err.status = res.status;
        throw err;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      lastErr = err;
      if (err.status) break; // 4xx: retrying won't help
      await sleep(3000 * (i + 1));
    }
  }
  throw lastErr;
};

const escAttr = (v) =>
  String(v ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escText = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escXml = (v) =>
  String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
// JSON inside <script>: make "</script>" and "<!--" impossible.
const jsonForScript = (obj) =>
  JSON.stringify(obj).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");

// Price and stock go stale between builds; the live page adds them.
const withoutPrices = (jsonLd) => {
  if (!Array.isArray(jsonLd)) return [];
  return jsonLd.map((item) => {
    if (item && item["@type"] === "Product") {
      const { offers, ...rest } = item; // eslint-disable-line no-unused-vars
      return rest;
    }
    return item;
  });
};

// "https://joyory.com/x/" and "https://joyory.com/x" are the same URL here.
const sameUrl = (a, b) => String(a || "").replace(/\/+$/, "") === String(b || "").replace(/\/+$/, "");

const SAFE_PATH = /^\/[A-Za-z0-9/_.%-]*$/;

let template = "";

// Build one HTML file from index.html with the page's head tags.
const renderPage = (tags) => {
  const robots = tags.robots || "index, follow";
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escText(tags.title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/?>/i,
    `<meta name="description" content="${escAttr(tags.description)}" />`
  );

  const head = [];
  head.push(`<meta name="robots" content="${escAttr(robots)}" />`);
  if (tags.canonical) head.push(`<link rel="canonical" href="${escAttr(tags.canonical)}" />`);
  if (tags.ogTitle) {
    head.push(`<meta property="og:title" content="${escAttr(tags.ogTitle)}" />`);
    head.push(`<meta property="og:description" content="${escAttr(tags.ogDescription || tags.description)}" />`);
    if (tags.ogImage) head.push(`<meta property="og:image" content="${escAttr(tags.ogImage)}" />`);
    head.push(`<meta property="og:type" content="${escAttr(tags.ogType || "website")}" />`);
    if (tags.canonical) head.push(`<meta property="og:url" content="${escAttr(tags.canonical)}" />`);
    head.push(`<meta property="og:site_name" content="Joyory" />`);
    head.push(`<meta name="twitter:card" content="summary_large_image" />`);
    head.push(`<meta name="twitter:title" content="${escAttr(tags.ogTitle)}" />`);
    head.push(`<meta name="twitter:description" content="${escAttr(tags.ogDescription || tags.description)}" />`);
    if (tags.ogImage) head.push(`<meta name="twitter:image" content="${escAttr(tags.ogImage)}" />`);
  }
  for (const item of withoutPrices(tags.jsonLd)) {
    // Same class SEOMeta uses, so the live page replaces these on load.
    head.push(`<script type="application/ld+json" class="joyory-jsonld">${jsonForScript(item)}</script>`);
  }
  return html.replace(/<\/head>/i, `    ${head.join("\n    ")}\n  </head>`);
};

let written = 0;
const writePage = (urlPath, tags) => {
  if (!SAFE_PATH.test(urlPath) || urlPath.includes("..")) return;
  const rel = urlPath === "/" ? "index" : urlPath.replace(/^\/+|\/+$/g, "");
  const file = path.join(OUT, `${rel}.html`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, renderPage(tags));
  written++;
};

// SEO tags exactly as SEOMeta would set them in the browser.
const seoTags = (type, slug, data, urlPath) => resolveSeo({ type, slug, page: "", data, pathname: urlPath });

// ── 1. main pages handled by SEOMeta ─────────────────────────────────────────

const MAIN_PAGES = [
  { path: "/", type: "home", slug: "" },
  { path: "/blog", type: "blog", slug: "" },
  { path: "/aboutus", type: "aboutus", slug: "" },
  { path: "/vto-products", type: "vtoproducts", slug: "" },
];

const sitemapPages = new Set();

const renderMainPages = async () => {
  for (const page of MAIN_PAGES) {
    let data;
    try {
      data = await getJson(`${API}/api/seo?type=${page.type}`);
    } catch {
      data = getFallbackData(page.type, page.slug); // what SEOMeta does too
    }
    const tags = seoTags(page.type, page.slug, data, page.path);
    writePage(page.path, tags);
    if (sameUrl(tags.canonical, `${SITE_ORIGIN}${page.path}`)) sitemapPages.add(page.path);
  }
};

// ── 2. pages handled by RouteSeo (no API call) ───────────────────────────────

const renderRoutePages = () => {
  for (const [p, title] of Object.entries(NOINDEX_EXACT)) {
    writePage(p, {
      title,
      description: p === "/login"
        ? "Sign in to your Joyory account to view orders, manage account details and continue shopping."
        : DEFAULT_DESCRIPTION,
      robots: "noindex, follow",
    });
  }
  for (const page of PUBLIC_PAGES) {
    const canonical = `${SITE_ORIGIN}${page.canonical}`;
    const title = page.title || DEFAULT_TITLE;
    const description = page.description || DEFAULT_DESCRIPTION;
    for (const p of page.paths) {
      writePage(p, { title, description, canonical, ogTitle: title, ogDescription: description, ogImage: `${SITE_ORIGIN}/logo.png` });
    }
    sitemapPages.add(page.canonical);
  }
};

// ── 3. products, categories, brands, blog posts (bulk API) ───────────────────

const fetchAll = async (type) => {
  const items = [];
  for (let page = 1; page < 500; page++) {
    const res = await getJson(`${API}/api/seo/prerender?type=${type}&page=${page}`);
    items.push(...(res.items || []));
    if (!res.hasMore) break;
  }
  return items;
};

const slugFor = (type, urlPath) => {
  if (type === "product") return urlPath.replace(/^\/product\//, "");
  if (type === "category") return urlPath.replace(/^\/category\//, "");
  if (type === "brand") return urlPath.replace(/^\/brand\//, "");
  if (type === "blog") return urlPath.replace(/^\/blog\//, "");
  return "";
};

// Exclude corrupted/copy-pasted product slugs (e.g. >200 chars or scraper/error text) from sitemaps.
const CORRUPTED_PRODUCT_SLUG =
  /skip-to-product-information|cant-create-edit-or-upload|turn-on-screen-reader-support|previous-slidenext-slide|image-2-.*image-3/i;
const isCleanSitemapPath = (type, urlPath) => {
  if (type !== "product") return true;
  if (urlPath.length > 200) return false;
  if (CORRUPTED_PRODUCT_SLUG.test(urlPath)) return false;
  return true;
};

const renderCollection = async (type) => {
  const items = await fetchAll(type);
  const inSitemap = [];
  let skipped = 0;
  for (const item of items) {
    // Skip corrupted/oversized product slugs before writing files (avoids NTFS ENAMETOOLONG/ENOENT crashes).
    if (!isCleanSitemapPath(type, item.path)) {
      skipped++;
      log(`skipping corrupted ${type} path (${item.path.length} chars): ${item.path.slice(0, 80)}...`);
      continue;
    }
    const tags = seoTags(type, slugFor(type, item.path), item.seo || {}, item.path);
    writePage(item.path, tags);
    // Sitemap: only URLs that are their own canonical.
    if (item.sitemap && sameUrl(tags.canonical, `${SITE_ORIGIN}${item.path}`)) {
      inSitemap.push(item);
    }
  }
  log(`${type}: ${items.length} pages (${inSitemap.length} in sitemap${skipped ? `, ${skipped} skipped` : ""})`);
  return inSitemap;
};

// ── 4. sitemaps ──────────────────────────────────────────────────────────────

const urlXml = (loc, lastmod, images = []) => {
  const img = images
    .filter((i) => i?.url)
    .map((i) => `\n    <image:image><image:loc>${escXml(i.url)}</image:loc></image:image>`)
    .join("");
  return `  <url>\n    <loc>${escXml(loc)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""}${img}\n  </url>`;
};

const writeUrlset = (name, entries, withImages = false) => {
  const ns = withImages ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' : "";
  const body = entries.map((e) => urlXml(e.loc, e.lastmod, withImages ? e.images : [])).join("\n");
  fs.writeFileSync(
    path.join(DIST, name),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${ns}>\n${body}\n</urlset>\n`
  );
  log(`${name}: ${entries.length} URLs`);
};

const writeSitemaps = (collections) => {
  const toEntries = (items) => items.map((i) => ({ loc: `${SITE_ORIGIN}${i.path}`, lastmod: i.lastmod, images: i.images }));
  writeUrlset("sitemap-pages.xml", [...sitemapPages].map((p) => ({ loc: p === "/" ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${p}` })));
  writeUrlset("sitemap-categories.xml", toEntries(collections.category));
  writeUrlset("sitemap-brands.xml", toEntries(collections.brand));
  writeUrlset("sitemap-blog.xml", toEntries(collections.blog), true);
  writeUrlset("sitemap-products.xml", toEntries(collections.product), true);
  const files = ["sitemap-pages.xml", "sitemap-categories.xml", "sitemap-brands.xml", "sitemap-blog.xml", "sitemap-products.xml"];
  fs.writeFileSync(
    path.join(DIST, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${files
      .map((f) => `  <sitemap>\n    <loc>${SITE_ORIGIN}/${f}</loc>\n    <lastmod>${TODAY}</lastmod>\n  </sitemap>`)
      .join("\n")}\n</sitemapindex>\n`
  );
};

// ── run ──────────────────────────────────────────────────────────────────────

const main = async () => {
  const indexFile = path.join(DIST, "index.html");
  if (!fs.existsSync(indexFile)) {
    log("dist/index.html not found - run vite build first. Skipping.");
    return;
  }
  template = fs.readFileSync(indexFile, "utf8");
  fs.rmSync(OUT, { recursive: true, force: true });
  log(`using API ${API}`);

  await renderMainPages();
  renderRoutePages();

  const collections = {};
  try {
    for (const type of ["category", "brand", "blog", "product"]) {
      collections[type] = await renderCollection(type);
    }
  } catch (err) {
    log(`WARNING: could not load the catalogue pages (${err.message}).`);
    log("The site still works as before; sitemaps from /public are kept. Is the backend deployed with /api/seo/prerender?");
    log(`wrote ${written} pages`);
    return;
  }

  writeSitemaps(collections);
  log(`wrote ${written} pages to dist/seo-pages`);
};

main().catch((err) => {
  // Never fail the build because of this step.
  log(`WARNING: skipped (${err.message})`);
});
