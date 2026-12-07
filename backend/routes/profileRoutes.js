import express from "express";
import protect from "../middleware/auth.js";
import { handleImageUpload } from "../middleware/upload.js";
import {
  getProfile,
  uploadProfileImage,
  removeProfileImage,
} from "../controllers/profileController.js";

const router = express.Router();

router.use(protect); // every profile route requires login

router.get("/", getProfile);
router.post("/image", handleImageUpload, uploadProfileImage);
router.delete("/image", removeProfileImage);

export default router;