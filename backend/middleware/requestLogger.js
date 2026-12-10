import logger from "../utils/logger.js";

// Logs every HTTP request with status code, response time, and user ID (if authenticated)
export default function requestLogger(req, res, next) {
  const start = Date.now();

  res.on("finish", () => {
    const durationMs = Date.now() - start;
    const meta = {
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      durationMs,
      ...(req.userId ? { userId: String(req.userId) } : {}),
      ip: req.ip,
    };

    if (res.statusCode >= 500) {
      logger.error("HTTP request failed", meta);
    } else if (res.statusCode >= 400) {
      logger.warn("HTTP client error", meta);
    } else {
      logger.info("HTTP request", meta);
    }
  });

  next();
}
