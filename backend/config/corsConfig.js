import cors from "cors";
import { getAllowedOrigins } from "./allowedOrigins.js";

const authorizedOrigins = getAllowedOrigins();

const corsOptions = {
  origin(origin, callback) {
    // Postman, curl, and server-side health checks send no Origin header
    if (!origin || authorizedOrigins.includes(origin)) {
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
