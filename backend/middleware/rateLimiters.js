import { rateLimit } from "express-rate-limit";

// Strict rate limiter for login and registration endpoints
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 30, // 30 auth attempts per 15 min window per IP
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  handler: (_req, res) =>
    res.status(429).json({
      message: "Too many authentication attempts. Please wait a few minutes and try again.",
    }),
});

// General API rate limiter for all /api routes
export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 200, // 200 requests per minute per IP
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  handler: (_req, res) =>
    res.status(429).json({
      message: "Too many requests. Please slow down and try again shortly.",
    }),
});
