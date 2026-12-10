import http from "node:http";
import express from "express";
import cookieParser from "cookie-parser";
import helmetConfig from "./config/helmetConfig.js";
import corsConfig from "./config/corsConfig.js";
import { initSocket } from "./config/socket.js";
import requestLogger from "./middleware/requestLogger.js";
import sanitize from "./middleware/sanitize.js";
import { apiRateLimiter } from "./middleware/rateLimiters.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import authRoutes from "./routes/auth.js";
import employeeRoutes from "./routes/employeeRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import teamRoutes from "./routes/teamRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import activityRoutes from "./routes/activityRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";

const app = express();
const server = http.createServer(app);

// Needed on Render / reverse proxies for secure cookies & rate-limiter IP detection
app.set("trust proxy", 1);

// 1. Security, parsing, and Winston request logging
app.use(helmetConfig);
app.use(corsConfig);
app.use(cookieParser());
app.use(express.json({ limit: "10kb" }));
app.use(sanitize);
app.use(requestLogger);
if (process.env.NODE_ENV !== "test") {
  app.use("/api", apiRateLimiter);
}

// 2. Routes
app.get("/", (_req, res) => res.send("API is running"));
app.get("/api/health", (_req, res) =>
  res.json({ status: "ok", uptime: Math.round(process.uptime()), timestamp: new Date().toISOString() })
);
app.use("/api/auth", authRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/users", userRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/teams", teamRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/activities", activityRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/ai", aiRoutes);

// 3. Errors last
app.use(notFound);
app.use(errorHandler);

initSocket(server);

export { app, server };
export default app;
