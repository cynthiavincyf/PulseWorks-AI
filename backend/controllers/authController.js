import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { disconnectUserSockets } from "../config/socket.js";
import {
  jwtSecret,
  jwtExpiresIn,
  cookieName,
  cookieOptions,
  cookieMaxAge,
} from "../config/authConfig.js";

// The token holds only the user ID, and it expires
const makeToken = (id) => jwt.sign({ id }, jwtSecret, { expiresIn: jwtExpiresIn });

// What we send back about a user (never the password)
const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  profileImage: u.profileImage,
});

// Puts the token in an HttpOnly cookie. The token is NOT sent in the response body,
// so JavaScript in the browser never sees it.
const sendLoginCookie = (res, user, status = 200) => {
  const token = makeToken(user._id);
  res.cookie(cookieName, token, { ...cookieOptions, maxAge: cookieMaxAge });
  res.status(status).json({ user: publicUser(user) });
};

// Handles validation errors, duplicate emails, bad IDs and unexpected errors in one place
const handleError = (err, res) => {
  if (err.code === 11000)
    return res.status(409).json({ message: "Email already exists" });
  if (err.name === "ValidationError")
    return res.status(400).json({ message: Object.values(err.errors)[0].message });
  if (err.name === "CastError")
    return res.status(400).json({ message: `Invalid ${err.path}` });
  console.error(err);
  res.status(500).json({ message: "Server error." });
};

// POST /api/auth/register
export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body ?? {};

    // Values must be plain text. This blocks operator injection like {"$gt": ""}
    if ([name, email, password].some((v) => v !== undefined && typeof v !== "string"))
      return res.status(400).json({ message: "Name, email and password must be text." });

    // The model hashes the password. The role is always "employee" here.
    const user = await User.create({ name, email, password });
    sendLoginCookie(res, user, 201);
  } catch (err) {
    handleError(err, res);
  }
};

// POST /api/auth/login
export const login = async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== "string" || typeof password !== "string")
      return res.status(400).json({ message: "Email and password are required." });

    // The password is hidden by default, so ask for it here
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");

    // Same message for a wrong email and a wrong password, so attackers learn nothing
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ message: "Incorrect email or password." });
        // The password was right, but an admin has deactivated this account
    if (user.isActive === false)
      return res
        .status(403)
        .json({ message: "Your account has been deactivated. Please contact an administrator." });

    sendLoginCookie(res, user);
  } catch (err) {
    handleError(err, res);
  }
};

// POST /api/auth/logout
export const logout = async (req, res) => {
  // Disconnect any active Socket.IO connections for this user before clearing the cookie
  const token = req.cookies?.[cookieName];
  if (token) {
    try {
      const { id } = jwt.verify(token, jwtSecret);
      await disconnectUserSockets(id);
    } catch {
      // Ignore expired/invalid token during logout
    }
  }
  // Must use the same options as when the cookie was set, or the browser keeps it
  res.clearCookie(cookieName, cookieOptions);
  res.json({ message: "Logged out" });
};

// GET /api/auth/me   (the protect middleware has already set req.userId)
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: "User not found." });
    res.json({ user });
  } catch (err) {
    handleError(err, res);
  }
};