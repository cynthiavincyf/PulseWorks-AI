import express from "express";
import protect, { authorizeRoles } from "../middleware/auth.js";
import { handleTaskImagesUpload } from "../middleware/upload.js";
import { addTaskImages, removeTaskImage } from "../controllers/taskImageController.js";
import {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  addTaskComment,
  deleteTask,
} from "../controllers/taskController.js";

const router = express.Router();

router.use(protect);

// Rejects a bad task ID before any file is processed
const checkId = (req, res, next) =>
  /^[a-f\d]{24}$/i.test(req.params.id)
    ? next()
    : res.status(400).json({ message: "Invalid task ID" });

router.get("/", getTasks);
router.get("/:id", getTaskById);
router.post("/", authorizeRoles("admin", "manager"), createTask);
router.put("/:id", updateTask);
router.post("/:id/comments", checkId, addTaskComment);
router.delete("/:id", authorizeRoles("admin"), deleteTask);

// Task images (Cloudinary)
router.post("/:id/images", checkId, handleTaskImagesUpload, addTaskImages);
router.delete("/:id/images/:imageId", checkId, removeTaskImage);

export default router;
