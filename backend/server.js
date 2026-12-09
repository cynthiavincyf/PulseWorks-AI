import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import connectDB from "./config/db.js";
import helmetConfig from "./config/helmetConfig.js";
import corsConfig from "./config/corsConfig.js";
import sanitize from "./middleware/sanitize.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import authRoutes from "./routes/auth.js";
import employeeRoutes from "./routes/employeeRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import teamRoutes from "./routes/teamRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";

const app = express();

// 1. Security and parsing
app.use(helmetConfig);                      // security headers first
app.use(corsConfig);                        // CORS before the routes
app.use(cookieParser());                    // reads the login cookie
app.use(express.json({ limit: "10kb" }));   // read JSON bodies
app.use(sanitize);                          // clean the body before the routes

// 2. Routes
app.get("/", (req, res) => res.send("API is running"));
app.use("/api/auth", authRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/users", userRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/teams", teamRoutes);
app.use("/api/ai", aiRoutes);               // AI task summarizer (login + rate limit)

// 3. Errors last
app.use(notFound);                          // after ALL routes
app.use(errorHandler);                      // very last

connectDB().then(() => {
  app.listen(process.env.PORT, () =>
    console.log("Server running on port", process.env.PORT)
  );
});