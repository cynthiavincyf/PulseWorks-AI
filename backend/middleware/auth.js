import jwt from "jsonwebtoken";
import { jwtSecret } from "../config/authConfig.js";

// Protects a route: the request must have "Authorization: Bearer <token>"
export default function protect(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.split(" ")[1] : null;
  if (!token) return res.status(401).json({ message: "Not authorised. Please log in." });

  try {
    const payload = jwt.verify(token, jwtSecret);
    if (!payload.id) throw new Error("Token has no user ID");
    req.userId = payload.id;
    next();
  } catch (err) {
    const message =
      err.name === "TokenExpiredError"
        ? "Session expired. Please log in again."
        : "Invalid token. Please log in again.";
    res.status(401).json({ message });
  }
}