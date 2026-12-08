import express from "express";
import protect, { adminOnly } from "../middleware/auth.js";
import { getStats, updateUserRole } from "../controllers/adminController.js";

const router = express.Router();

// Every route here needs a login AND the admin role
router.use(protect, adminOnly);

router.get("/stats", getStats);
router.put("/users/:id/role", updateUserRole);

export default router;