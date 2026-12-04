import cors from "cors";

// Authorized frontend origin(s), from CLIENT_URL in .env (comma-separated if several)
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    // Allow the authorized frontend, and tools without an Origin header (Postman)
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    // Any other website gets no CORS headers, so its browser blocks the response
    callback(null, false);
  },
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
};

export default cors(corsOptions);