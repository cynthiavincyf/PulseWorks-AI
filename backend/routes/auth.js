import express from "express";
import protect from "../middleware/auth.js";
import { authRateLimiter } from "../middleware/rateLimiters.js";
import { register, login, logout, getMe } from "../controllers/authController.js";

const router = express.Router();

router.post("/register", authRateLimiter, register);
router.post("/login", authRateLimiter, login);
router.post("/logout", logout);
router.get("/me", protect, getMe);

export default router;
