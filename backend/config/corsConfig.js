import cors from "cors";

// Supports one origin or a comma-separated list in CLIENT_URL
// e.g. "http://localhost:5173,https://pulseworks-ai.vercel.app"
const getAuthorizedOrigins = () =>
  (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((u) => u.trim().replace(/\/$/, ""))
    .filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    // Postman, curl, and server-side health checks send no Origin header
    if (!origin || getAuthorizedOrigins().includes(origin)) {
      return callback(null, true);
    }
    const err = new Error(`Origin ${origin} is not allowed by CORS`);
    err.status = 403;
    return callback(err);
  },

  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
};

export default cors(corsOptions);
