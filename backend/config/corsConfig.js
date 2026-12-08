import cors from "cors";

// The only frontend that may call this API (set CLIENT_URL in .env)
const getAuthorizedOrigin = () =>
  (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");

const corsOptions = {
  origin(origin, callback) {
    // Postman and curl send no Origin header, so allow those.
    // Browsers always send one, so a browser on another site is blocked.
    if (!origin || origin === getAuthorizedOrigin()) {
      return callback(null, true);
    }
    const err = new Error(`Origin ${origin} is not allowed by CORS`);
    err.status = 403;
    return callback(err);
  },

  // Lets the browser send and receive the login cookie
  credentials: true,

  // Only these HTTP methods are allowed
  methods: ["GET", "POST", "PUT", "DELETE"],

  // Only these request headers are allowed
  allowedHeaders: ["Content-Type", "Authorization"],

  // Preflight (OPTIONS) requests succeed with 204
  optionsSuccessStatus: 204,
};

export default cors(corsOptions);