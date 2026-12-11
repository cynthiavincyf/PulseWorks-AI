import logger from "../utils/logger.js";

// Used for any URL that no route handles
export const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// One place that turns every error into a clean JSON response
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  // Mongoose validation failed (missing field, too short, wrong enum value, ...)
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: errors[0], errors });
  }

  // Duplicate value on a unique field (for example the same email twice)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "value";
    const name = field.charAt(0).toUpperCase() + field.slice(1);
    return res.status(409).json({ message: `${name} already exists` });
  }

  // Invalid ObjectId or wrong data type
  if (err.name === "CastError") {
    return res.status(400).json({ message: `Invalid ${err.path}` });
  }

  // Broken JSON in the request body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON in request body" });
  }

  // Request body too large
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body is too large" });
  }

  if (err.status === 403 && err.message?.includes("not allowed by CORS")) {
    logger.warn("CORS origin rejected", { url: req.originalUrl });
    return res.status(403).json({ message: "Origin is not allowed" });
  }

  // Anything else: log it for the developer, hide details from the client
  logger.error("Unhandled error", { message: err.message, stack: err.stack, url: req.originalUrl });
  res.status(500).json({ message: "Internal server error" });
};