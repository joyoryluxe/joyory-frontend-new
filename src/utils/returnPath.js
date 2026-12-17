// The last page the shopper was on (saved by <ReturnPathTracker>), so login
// can send them back there instead of always to the home page.
export const RETURN_PATH_KEY = "joyory:returnTo";

export const getReturnPath = () => {
  try {
    const p = sessionStorage.getItem(RETURN_PATH_KEY);
    return p && p.startsWith("/") && !p.startsWith("//") ? p : null;
  } catch {
    return null;
  }
};
