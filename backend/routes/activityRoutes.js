import express from "express";
import protect from "../middleware/auth.js";
import { getActivities, getNotifications } from "../controllers/activityController.js";

const router = express.Router();

router.use(protect);

router.get("/", getActivities);
router.get("/notifications", getNotifications);

export default router;
