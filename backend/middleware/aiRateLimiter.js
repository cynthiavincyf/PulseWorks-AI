import { rateLimit } from "express-rate-limit";

// Each logged-in user may call the AI 5 times per minute.
// Use it AFTER the protect middleware, because it counts requests per user ID.
export const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 5, // requests allowed per window
  standardHeaders: true, // sends RateLimit and Retry-After headers
  legacyHeaders: false,
  keyGenerator: (req) => String(req.userId),
  handler: (req, res) =>
    res.status(429).json({
      message: "Too many summary requests. Please wait a minute and try again.",
    }),
});