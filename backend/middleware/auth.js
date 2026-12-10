import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { cookieName, jwtSecret } from "../config/authConfig.js";

// Verifies the JWT stored in the HttpOnly cookie (with Bearer fallback if sent).
// Sets req.userId and req.userRole from the database on every request.
export default async function protect(req, res, next) {
  const cookieToken = req.cookies?.[cookieName];
  const header = req.headers.authorization || "";
  const bearerToken = header.startsWith("Bearer ") ? header.split(" ")[1] : null;
  const token = cookieToken || bearerToken;

  if (!token) {
    return res.status(401).json({ message: "Not authorised. Please log in." });
  }

  try {
    const { id } = jwt.verify(token, jwtSecret);
    const user = await User.findById(id).select("role isActive");
    if (!user) {
      return res.status(401).json({ message: "User no longer exists." });
    }

    // A deactivated account stops working immediately, even with a valid cookie
    if (user.isActive === false) {
      return res
        .status(403)
        .json({ message: "Your account has been deactivated. Please contact an administrator." });
    }

    req.userId = user._id;
    req.userRole = user.role;
    next();
  } catch {
    res.status(401).json({ message: "Session expired or invalid token. Please log in again." });
  }
}

// Reusable RBAC authorization middleware.
// Example: router.post("/", protect, authorizeRoles("admin", "manager"), createTask)
export const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.userRole || !allowedRoles.includes(req.userRole)) {
    return res.status(403).json({
      message: "Forbidden: you do not have permission to perform this action.",
    });
  }
  next();
};

// Convenience alias for admin-only routes
export const adminOnly = authorizeRoles("admin");