import express from "express";
import protect, { authorizeRoles } from "../middleware/auth.js";
import {
  getUsers,
  getEmployeesList,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} from "../controllers/userController.js";

const router = express.Router();

router.use(protect); // every user route requires login

router.get("/", authorizeRoles("admin"), getUsers);
router.get("/employees", authorizeRoles("admin", "manager"), getEmployeesList);
router.get("/:id", getUserById);
router.post("/", authorizeRoles("admin"), createUser);
router.put("/:id", updateUser);
router.delete("/:id", deleteUser);

export default router;
