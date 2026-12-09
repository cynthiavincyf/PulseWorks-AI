// The AI replies in this format:
//   Objective: one sentence.
//   Key activities:
//   - first
//   - second
// This splits it so the UI can show a heading and a list.
// If the reply doesn't match, the raw text is returned so nothing is lost.
export function parseSummary(text = "") {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  let objective = "";
  const activities = [];

  for (const line of lines) {
    if (/^objective\s*:/i.test(line)) {
      objective = line.replace(/^objective\s*:/i, "").trim();
    } else if (/^[-*•]\s+/.test(line)) {
      activities.push(line.replace(/^[-*•]\s+/, "").trim());
    }
  }

  if (!objective && activities.length === 0) return { raw: text.trim() };
  return { objective, activities };
}