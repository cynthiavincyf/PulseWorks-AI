import express from "express";
import protect, { authorizeRoles } from "../middleware/auth.js";
import {
  getTeams,
  getTeamById,
  createTeam,
  updateTeam,
  addTeamMember,
  removeTeamMember,
  deleteTeam,
} from "../controllers/teamController.js";

const router = express.Router();

router.use(protect);

router.get("/", getTeams);
router.get("/:id", getTeamById);
router.post("/", authorizeRoles("admin", "manager"), createTeam);
router.put("/:id", authorizeRoles("admin", "manager"), updateTeam);
router.post("/:id/members", authorizeRoles("admin", "manager"), addTeamMember);
router.delete("/:id/members/:userId", authorizeRoles("admin", "manager"), removeTeamMember);
router.delete("/:id", authorizeRoles("admin"), deleteTeam);

export default router;
