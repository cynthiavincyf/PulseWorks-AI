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

// Same signature as before, so Login and Register keep working
export async function api(path, options = {}) {
  try {
    const res = await client.request({
      url: path,
      method: options.method || "GET",
      data: options.body,
    });
    return res.data;
  } catch (err) {
    if (err.response)
      throw new Error(err.response.data?.message || "Something went wrong.");
    throw new Error("Can't reach the server. Is the backend running?");
  }
}

export default client;
