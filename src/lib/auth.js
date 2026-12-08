// Reads the logged-in user profile cached at login.
// The JWT itself lives in an HttpOnly cookie that JavaScript cannot read.
// The backend enforces authentication and RBAC on every request.
export function getCurrentUser() {
  try {
    const user = JSON.parse(localStorage.getItem("user"));
    return user && typeof user === "object" ? user : null;
  } catch {
    return null;
  }
}

export function getCurrentUserId() {
  const user = getCurrentUser();
  return user?.id ?? user?._id ?? null;
}
