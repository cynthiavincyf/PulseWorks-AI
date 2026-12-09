import express from "express";
import protect from "../middleware/auth.js";
import { aiRateLimiter } from "../middleware/aiRateLimiter.js";
import { summarize } from "../controllers/aiController.js";

const router = express.Router();

router.use(protect); // login required (the cookie), so the order matters:
router.post("/summarize", aiRateLimiter, summarize); // then the rate limit, then the controller

export default router;