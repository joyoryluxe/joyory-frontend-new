// Product names on cards are real links (search engines follow them, and
// keyboard / screen-reader users can reach them). The card's own click
// handler still does the in-app navigation, so nothing changes visually.

// URL of a product's page, or undefined when it has no slug.
export const productHref = (p) => {
  const slug = p?.slugs?.[0] || p?.slug;
  return slug ? `/product/${slug}` : undefined;
};

// onClick for the link: let the parent handler navigate inside the app, but
// keep Ctrl/Cmd/Shift-click working (open in a new tab/window).
export const onProductLinkClick = (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
    e.stopPropagation();
    return;
  }
  e.preventDefault();
};

export const productLinkStyle = { color: "inherit", textDecoration: "none", display: "block" };
