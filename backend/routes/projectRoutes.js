import express from "express";
import protect, { authorizeRoles } from "../middleware/auth.js";
import {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
} from "../controllers/projectController.js";

const router = express.Router();

router.use(protect);

router.get("/", getProjects);
router.get("/:id", getProjectById);
router.post("/", authorizeRoles("admin", "manager"), createProject);
router.put("/:id", authorizeRoles("admin", "manager"), updateProject);
router.delete("/:id", authorizeRoles("admin"), deleteProject);

export default router;
