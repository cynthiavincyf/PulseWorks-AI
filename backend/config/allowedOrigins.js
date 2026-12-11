const isProduction = process.env.NODE_ENV === "production";

export function getAllowedOrigins() {
  const configuredOrigins = process.env.CLIENT_URL;
  if (isProduction && !configuredOrigins) {
    throw new Error("CLIENT_URL must contain the authorized HTTPS frontend origin in production.");
  }

  const origins = (configuredOrigins || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  if (origins.length === 0) {
    throw new Error("CLIENT_URL must contain at least one authorized frontend origin.");
  }

  return origins.map((origin) => {
    let parsed;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error(`Invalid frontend origin in CLIENT_URL: ${origin}`);
    }

    if (parsed.origin !== origin || (isProduction && parsed.protocol !== "https:")) {
      throw new Error(`CLIENT_URL must contain valid${isProduction ? " HTTPS" : ""} origins only.`);
    }

    return parsed.origin;
  });
}
