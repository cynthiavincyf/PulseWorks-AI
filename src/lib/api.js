import axios from "axios";

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 10000,
  headers: { "Content-Type": "application/json" },
});

// Attach the token to every request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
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

      // Token expired or invalid: clear it and go back to the login page
      if (
        status === 401 &&
        localStorage.getItem("token") &&
        !window.location.pathname.startsWith("/login")
      ) {
        localStorage.removeItem("token");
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