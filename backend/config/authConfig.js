// JWT and password hashing settings. The values come from .env.
const { JWT_SECRET, JWT_EXPIRES_IN, BCRYPT_SALT_ROUNDS } = process.env;

// Stop the server at startup if the secret is missing, instead of failing at login
if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is missing. Add it to your .env file.");
}

export const jwtSecret = JWT_SECRET;
export const jwtExpiresIn = JWT_EXPIRES_IN || "7d"; // how long a token stays valid
export const saltRounds = Number(BCRYPT_SALT_ROUNDS) || 10; // bcrypt cost: 10 is a good balance