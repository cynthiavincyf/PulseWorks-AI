import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import Team from "../models/Team.js";
import User from "../models/User.js";
import { cookieName, jwtSecret } from "./authConfig.js";

let ioInstance = null;

function parseCookies(cookieHeader = "") {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== "string") return cookies;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}

export function initSocket(httpServer) {
  const authorizedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((u) => u.trim().replace(/\/$/, ""))
    .filter(Boolean);

  ioInstance = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || authorizedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error("Origin not allowed by Socket.IO CORS"));
      },
      credentials: true,
    },
  });

  // Authenticate every Socket.IO connection using the HttpOnly JWT cookie
  ioInstance.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers?.cookie);
      const token = cookies[cookieName] || socket.handshake.auth?.token;
      if (!token) return next(new Error("Unauthorized: missing authentication cookie"));

      const { id } = jwt.verify(token, jwtSecret);
      const user = await User.findById(id).select("name email role isActive");
      if (!user || user.isActive === false) {
        return next(new Error("Unauthorized: account not found or deactivated"));
      }

      socket.userId = String(user._id);
      socket.userRole = user.role;
      socket.userName = user.name;
      next();
    } catch {
      next(new Error("Unauthorized: invalid or expired session"));
    }
  });

  ioInstance.on("connection", async (socket) => {
    // Join personal user room and role room
    socket.join(`user:${socket.userId}`);
    socket.join(`role:${socket.userRole}`);

    // Join rooms for all teams the user belongs to or leads
    try {
      const teams = await Team.find({
        $or: [{ members: socket.userId }, { leader: socket.userId }],
      }).select("_id");
      for (const team of teams) {
        socket.join(`team:${team._id}`);
      }
    } catch (err) {
      console.error("Failed to join team rooms on connect:", err);
    }

    socket.on("disconnect", () => {
      // Rooms are cleaned up automatically by Socket.IO
    });
  });

  return ioInstance;
}

export const getIO = () => ioInstance;

// Disconnect all active sockets for a user (used on logout or deactivation)
export async function disconnectUserSockets(userId) {
  if (!ioInstance || !userId) return;
  try {
    const sockets = await ioInstance.in(`user:${String(userId)}`).fetchSockets();
    for (const sock of sockets) {
      sock.disconnect(true);
    }
  } catch (err) {
    console.error("Error disconnecting user sockets:", err);
  }
}

// Keep team rooms synchronized when team membership changes while connected
export async function syncUserTeamRoom(userId, teamId, action = "join") {
  if (!ioInstance || !userId || !teamId) return;
  try {
    const sockets = await ioInstance.in(`user:${String(userId)}`).fetchSockets();
    const room = `team:${String(teamId)}`;
    for (const sock of sockets) {
      if (action === "leave") sock.leave(room);
      else sock.join(room);
    }
  } catch (err) {
    console.error("Error syncing team room:", err);
  }
}
