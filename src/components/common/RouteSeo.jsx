import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  DEFAULT_TITLE,
  DEFAULT_DESCRIPTION,
  applyNoindex,
  applyIndexable,
  removeJsonLd,
  setMeta,
} from "../../utils/seoHead";
import { getRoutePolicy } from "../../utils/routeSeoPolicy";

// Applies the route-level rules in src/utils/routeSeoPolicy.js to <head>.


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
