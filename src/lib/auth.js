// Reads the logged-in user's id from the login token (JWT).
// This is only used to decide which buttons to show.
// The backend still checks permissions on every request.
export function getCurrentUserId() {
  try {
    const token = localStorage.getItem("token");
    if (!token) return null;
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).id ?? null;
  } catch {
    return null;
  }
}
