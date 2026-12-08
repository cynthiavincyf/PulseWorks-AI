import express from "express";
import protect, { authorizeRoles } from "../middleware/auth.js";
import {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
} from "../controllers/employeeController.js";

const router = express.Router();

router.use(protect);

router.get("/", authorizeRoles("admin", "manager"), getEmployees);
router.get("/:id", authorizeRoles("admin", "manager"), getEmployeeById);
router.post("/", authorizeRoles("admin"), createEmployee);
router.put("/:id", authorizeRoles("admin"), updateEmployee);
router.delete("/:id", authorizeRoles("admin"), deleteEmployee);

export default router;
