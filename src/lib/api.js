import axios from "axios";
import { disconnectSocket } from "@/lib/socket";

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 10000,
  withCredentials: true, // send & receive HttpOnly JWT cookies automatically
  headers: { "Content-Type": "application/json" },
});

// One place for all API calls. Throws an Error with a readable message.
export async function api(path, options = {}) {
  try {
    const res = await client.request({
      url: path,
      method: options.method || "GET",
      data: options.body,
      headers: options.headers,
    });
    return res.data;
  } catch (err) {
    if (err.response) {
      const { status, data } = err.response;

      // Cookie missing, expired, or invalid: clear cached user profile and go to login
      if (
        status === 401 &&
        localStorage.getItem("user") &&
        !window.location.pathname.startsWith("/login")
      ) {
        disconnectSocket();
        localStorage.removeItem("user");
        window.location.assign("/login");
      }

      const error = new Error(data?.message || data?.error || "Something went wrong.");
      error.status = status;
      throw error;
    }
    if (err.code === "ECONNABORTED") {
      throw new Error("The request timed out. Please try again.");
    }
    throw new Error("Can't reach the server. Is the backend running?");
  }
}

export default client;
