import { summarizeText, AiError } from "../services/aiService.js";
import { aiLimits } from "../config/aiConfig.js";

// POST /api/ai/summarize   body: { "text": "task description..." }
export const summarize = async (req, res) => {
  const { text } = req.body ?? {};

  // Validate the input before calling the AI (it costs money and quota)
  if (typeof text !== "string" || text.trim() === "")
    return res.status(400).json({ message: "Please enter the task description to summarise." });

  const clean = text.trim();
  if (clean.length < aiLimits.minInputChars)
    return res.status(400).json({
      message: `The description is too short to summarise. Write at least ${aiLimits.minInputChars} characters.`,
    });
  if (clean.length > aiLimits.maxInputChars)
    return res.status(400).json({
      message: `The description is too long. The maximum is ${aiLimits.maxInputChars} characters.`,
    });

  try {
    const summary = await summarizeText(clean);
    res.json({ summary });
  } catch (err) {
    if (err instanceof AiError) return res.status(err.status).json({ message: err.message });
    console.error("Error summarising text:", err);
    res.status(500).json({ message: "Server error." });
  }
};