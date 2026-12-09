import client from "@/lib/api"; // your shared Axios instance (baseURL, HttpOnly cookie)

// The Gemini key lives only on the server, so nothing secret reaches the browser.

// An error whose message is safe to show to the user
export class SummarizeError extends Error {
  constructor(message, { status, rateLimited = false } = {}) {
    super(message);
    this.name = "SummarizeError";
    this.status = status;
    this.rateLimited = rateLimited;
  }
}

// POST /api/ai/summarize  ->  the summary text
export async function summarizeTask(text) {
  try {
    // The AI can take a few seconds, so allow longer than the default 10 s
    const { data } = await client.post("/ai/summarize", { text }, { timeout: 30000 });
    return data.summary;
  } catch (err) {
    if (err.response) {
      const { status, data } = err.response;
      const message = data?.message;

      if (status === 429)
        throw new SummarizeError(message || "Too many requests. Please wait a minute.", {
          status,
          rateLimited: true,
        });
      if (status === 401)
        throw new SummarizeError("Your session has expired. Please log in again.", { status });

      throw new SummarizeError(message || "Could not generate a summary. Please try again.", { status });
    }

    if (err.code === "ECONNABORTED")
      throw new SummarizeError("The AI took too long to answer. Please try again.");

    throw new SummarizeError("Can't reach the server. Is the backend running?");
  }
}