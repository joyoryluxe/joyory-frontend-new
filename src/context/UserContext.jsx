import React, { createContext, useState, useEffect, useCallback, useRef } from "react";
import axiosInstance from "../utils/axiosInstance.js";
import { toast } from "react-toastify";

export const UserContext = createContext();

// ─── Login session rules ──────────────────────────────────────────────────────
// A customer stays logged in for 7 days from when they logged in. The SERVER is
// the only judge (GET /api/user/session returns loggedIn + expiresAt). The
// browser only keeps a copy so the page can show the right header instantly.
// A stray 401 never logs anyone out on its own: the server is asked first.
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const SESSION_EXPIRY_KEY = "joyory_session_expiry";
const USER_DATA_KEY = "joyory_user_data";
const RECHECK_ON_FOCUS_MS = 5 * 60 * 1000; // ask the server again when the tab comes back after 5 min
const LOCAL_TICK_MS = 60 * 1000;          // check the stored expiry every minute

const readLocal = () => {
  try {
    const expiry = Number(localStorage.getItem(SESSION_EXPIRY_KEY));
    const raw = localStorage.getItem(USER_DATA_KEY);
    return { expiry: Number.isFinite(expiry) && expiry > 0 ? expiry : null, data: raw ? JSON.parse(raw) : null };
  } catch {
    return { expiry: null, data: null };
  }
};

const writeLocal = (expiry, data) => {
  try {
    localStorage.setItem(SESSION_EXPIRY_KEY, String(expiry));
    localStorage.setItem(USER_DATA_KEY, JSON.stringify(data || {}));
  } catch { /* storage, cookies or network unavailable: nothing to do */ }
};

// The shop used to write its own "token=1" cookie. On localhost (and any setup where the
// shop and the API share a host) the browser sent it to the API next to the real login
// cookie, the API read "1" and logged the customer out. Remove any leftover copy. This
// cannot touch the real login cookie, which the browser keeps out of reach of scripts.
const removeLegacyTokenMarker = () => {
  try {
    document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  } catch { /* cookies unavailable */ }
};

const clearLocal = () => {
  try {
    localStorage.removeItem(SESSION_EXPIRY_KEY);
    localStorage.removeItem(USER_DATA_KEY);
    localStorage.removeItem("joyory_user_id");
  } catch { /* storage, cookies or network unavailable: nothing to do */ }
  try {
    document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  } catch { /* storage, cookies or network unavailable: nothing to do */ }
};

// The browser still had a saved login (not past its 7 days) but the server got
// no login cookie: tell the server, so admins can see which device or browser
// keeps dropping the cookie. Fire and forget; it never affects the customer.
const reportLostCookie = (local) => {
  try {
    const userId = local?.data?.id || local?.data?._id;
    if (!userId || !local.expiry || Date.now() >= local.expiry) return;
    axiosInstance
      .post("/api/user/session/lost", { userId, localExpiry: local.expiry, page: window.location.pathname })
      .catch(() => { /* diagnostics only */ });
  } catch { /* diagnostics only */ }
};

const EXPIRED_MESSAGE = "Your session has expired (7 days since you logged in). Please log in again.";

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const userRef = useRef(null);
  const inFlightRef = useRef(null);
  const lastCheckRef = useRef(0);

  // Keep the old object when nothing changed, so pages that reload on `user`
  // (address form, cart, wishlist) don't reset.
  const setUserIfChanged = useCallback((next) => {
    setUser((prev) => {
      const value = prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
      userRef.current = value;
      return value;
    });
  }, []);

  const isLoggedInLocally = () => Boolean(userRef.current?.authenticated);

  // Manual logout (header / menu) or a server-confirmed end of session.
  const logoutUser = useCallback(async (options = {}) => {
    if (options.callServer !== false) {
      try {
        // The server records this as a manual logout (Header / mobile menu).
        await axiosInstance.post("/api/user/logout", { reason: "manual" });
      } catch { /* storage, cookies or network unavailable: nothing to do */ }
    }

    clearLocal();

    // Clear the other client-accessible cookies on an explicit logout (as before).
    if (!options.reason) {
      try {
        document.cookie.split(";").forEach(
          (c) =>
            (document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date(0).toUTCString() + ";path=/"))
        );
      } catch { /* storage, cookies or network unavailable: nothing to do */ }
    }

    setUserIfChanged({ guest: true });

    if (options.reason === "expired" || options.sessionExpired) {
      toast.info(EXPIRED_MESSAGE, { toastId: "joyory-session-expired" });
    }
  }, [setUserIfChanged]);

  // Apply the server's answer. Returns the answer, or null if the server could not be asked.
  const applySession = useCallback((data) => {
    if (data?.loggedIn === true) {
      const expiry = data.expiresAt ? new Date(data.expiresAt).getTime() : Date.now() + SEVEN_DAYS_MS;
      const stored = readLocal().data || {};
      const merged = { ...stored, ...data.user };
      writeLocal(expiry, merged);
      setUserIfChanged({ ...merged, authenticated: true });
    } else if (data?.loggedIn === false) {
      const local = readLocal();
      const wasLoggedIn = isLoggedInLocally() || Boolean(local.expiry);
      if (data.reason === "not_logged_in") reportLostCookie(local);
      clearLocal();
      setUserIfChanged({ guest: true });
      if (wasLoggedIn && data.reason === "expired") {
        toast.info(EXPIRED_MESSAGE, { toastId: "joyory-session-expired" });
      }
    }
    return data;
  }, [setUserIfChanged]);

  // Ask the server. One request at a time; network errors / 503 keep the current state.
  const verifySession = useCallback(() => {
    if (inFlightRef.current) return inFlightRef.current;
    inFlightRef.current = axiosInstance
      .get("/api/user/session", { params: { _t: Date.now() } })
      .then((res) => applySession(res.data))
      .catch(() => null)
      .finally(() => {
        lastCheckRef.current = Date.now();
        inFlightRef.current = null;
      });
    return inFlightRef.current;
  }, [applySession]);

  const loginUser = useCallback((data) => {
    if (!data || data.guest) {
      logoutUser();
      return;
    }
    // Provisional copy right away; the server then supplies the exact expiry.
    writeLocal(Date.now() + SEVEN_DAYS_MS, data);
    setUserIfChanged({ ...data, authenticated: true });
    verifySession();
  }, [logoutUser, setUserIfChanged, verifySession]);

  useEffect(() => {
    removeLegacyTokenMarker();

    // 1. Show the stored state instantly, then let the server confirm or correct it
    //    (this also restores a login when the browser wiped its storage).
    const { expiry, data } = readLocal();
    if (expiry && Date.now() < expiry) {
      setUserIfChanged({ ...(data || {}), authenticated: true });
    } else {
      setUserIfChanged({ guest: true });
    }
    setLoading(false);
    verifySession();

    // 2. Tab comes back: ask the server again if it has been a while.
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "hidden") return;
      if (Date.now() - lastCheckRef.current >= RECHECK_ON_FOCUS_MS) verifySession();
    };
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    // 3. Every minute: if the stored 7-day expiry has passed, confirm with the server.
    const intervalId = setInterval(() => {
      const { expiry: exp } = readLocal();
      if (isLoggedInLocally() && exp && Date.now() >= exp) verifySession();
    }, LOCAL_TICK_MS);

    // 4. Any 401 from the API: do NOT log out blindly; ask the server whether the
    //    login is really gone. A stray 401 (stale request, other route) is ignored.
    const handleUnauthorized = () => {
      if (isLoggedInLocally()) verifySession();
    };
    window.addEventListener("joyory:session-expired", handleUnauthorized);

    return () => {
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      clearInterval(intervalId);
      window.removeEventListener("joyory:session-expired", handleUnauthorized);
    };
  }, [setUserIfChanged, verifySession]);

  return (
    <UserContext.Provider value={{ user, loginUser, logoutUser, loading, verifySession }}>
      {children}
    </UserContext.Provider>
  );
};
