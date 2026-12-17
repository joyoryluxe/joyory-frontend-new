import { useEffect } from "react";
import { useLocation } from "react-router-dom";

import { RETURN_PATH_KEY } from "../../utils/returnPath";

// Saves the current page (not the login screens) for getReturnPath().
const AUTH_PATHS = new Set([
  "/login", "/signup", "/otp", "/verifyotp", "/forgotpassword", "/resetpassword",
  "/affiliatelogin", "/affiliate-login", "/affiliatesignup", "/affiliate-signup", "/404",
]);

const ReturnPathTracker = () => {
  const { pathname, search } = useLocation();

  useEffect(() => {
    const clean = pathname.replace(/\/+$/, "").toLowerCase() || "/";
    if (AUTH_PATHS.has(clean)) return;
    try {
      sessionStorage.setItem(RETURN_PATH_KEY, `${pathname}${search}`);
    } catch {
      /* storage unavailable: login falls back to home */
    }
  }, [pathname, search]);

  return null;
};

export default ReturnPathTracker;
