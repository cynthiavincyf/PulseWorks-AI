// Cleans every incoming request body before it reaches a controller:
//  - removes keys that start with "$" or contain "."  (MongoDB operator injection,
//    e.g. {"email": {"$gt": ""}} or {"$where": "..."})
//  - strips < and > from text values (basic protection against HTML/script injection)
//  - trims extra spaces
// Passwords are left untouched so users can choose any characters.

const cleanValue = (value, key) => {
  if (Array.isArray(value)) return value.map((item) => cleanValue(item, key));

  if (value && typeof value === "object") {
    const cleaned = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith("$") || k.includes(".")) continue; // drop dangerous keys
      cleaned[k] = cleanValue(v, k);
    }
    return cleaned;
  }

  if (typeof value === "string" && key !== "password") {
    return value.replace(/[<>]/g, "").trim();
  }

  return value;
};

export default function sanitize(req, _res, next) {
  if (req.body && typeof req.body === "object") {
    req.body = cleanValue(req.body);
  }
  next();
}