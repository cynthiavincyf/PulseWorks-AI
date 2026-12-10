import express from "express";
import protect, { authorizeRoles } from "../middleware/auth.js";
import {
  getUsers,
  getEmployeesList,
  getManagersList,
  getUserById,
  createUser,
  updateUser,
  setUserStatus,
  deleteUser,
} from "../controllers/userController.js";

const router = express.Router();

router.use(protect); // every user route requires login

router.get("/", authorizeRoles("admin"), getUsers);
router.get("/employees", authorizeRoles("admin", "manager"), getEmployeesList);
router.get("/managers", authorizeRoles("admin", "manager"), getManagersList);
router.get("/:id", getUserById);
router.post("/", authorizeRoles("admin"), createUser);
router.put("/:id/status", authorizeRoles("admin"), setUserStatus);
router.put("/:id", updateUser);
router.delete("/:id", deleteUser);

export default router;