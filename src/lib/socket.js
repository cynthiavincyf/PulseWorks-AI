import { io } from "socket.io-client";
import { getCurrentUser } from "@/lib/auth";

let socket = null;

function getSocketOrigin() {
  const raw = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
  try {
    return new URL(raw, window.location.origin).origin;
  } catch {
    return raw.replace(/\/api\/?$/, "");
  }
}

export function getSocket() {
  if (!socket) {
    socket = io(getSocketOrigin(), {
      withCredentials: true,
      autoConnect: false,
      transports: ["websocket", "polling"],
    });
  }
  return socket;
}

export function connectSocket() {
  const user = getCurrentUser();
  if (!user) return null;
  const s = getSocket();
  if (!s.connected) {
    s.connect();
  }
  return s;
}

export function disconnectSocket() {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}
