// JWT, cookie and password hashing settings. The values come from .env.
const { JWT_SECRET, JWT_EXPIRES_IN, BCRYPT_SALT_ROUNDS, NODE_ENV } = process.env;

// Stop the server at startup if the secret is missing, instead of failing at login
if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is missing. Add it to your .env file.");
}

export const jwtSecret = JWT_SECRET;
export const jwtExpiresIn = JWT_EXPIRES_IN || "7d"; // how long a token stays valid
export const saltRounds = Number(BCRYPT_SALT_ROUNDS) || 10; // bcrypt cost: 10 is a good balance

// The login cookie
const isProduction = NODE_ENV === "production";

export const cookieName = "token";
export const cookieMaxAge = 7 * 24 * 60 * 60 * 1000; // 7 days, in milliseconds
export const cookieOptions = {
  httpOnly: true, // JavaScript in the browser cannot read this cookie
  secure: isProduction, // only sent over HTTPS in production
  sameSite: isProduction ? "none" : "lax", // "none" is needed when the frontend is on another domain
  path: "/",
};