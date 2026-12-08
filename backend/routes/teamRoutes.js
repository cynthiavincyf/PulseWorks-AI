import express from "express";
import protect, { authorizeRoles } from "../middleware/auth.js";
import {
  getTeams,
  createTeam,
  updateTeam,
  deleteTeam,
} from "../controllers/teamController.js";

const router = express.Router();

router.use(protect);

router.get("/", getTeams);
router.post("/", authorizeRoles("admin", "manager"), createTeam);
router.put("/:id", authorizeRoles("admin", "manager"), updateTeam);
router.delete("/:id", authorizeRoles("admin"), deleteTeam);

export default router;
