// AI settings. The values come from .env, so the API key never reaches the frontend.
const { GEMINI_API_KEY, GEMINI_MODEL } = process.env;

if (!GEMINI_API_KEY) {
  console.warn("GEMINI_API_KEY is not set. The AI summarizer will return an error until you add it to .env");
}

export const geminiApiKey = GEMINI_API_KEY;
export const geminiModel = GEMINI_MODEL || "gemini-2.5-flash"; // use the model name shown in Google AI Studio

export const aiLimits = {
  minInputChars: 15, // too short to summarise
  maxInputChars: 4000, // keeps costs and request size under control
  maxOutputTokens: 1024, // upper limit for the reply (the prompt asks for a short one)
  timeoutMs: 20000, // give up if the AI takes longer than 20 seconds
};