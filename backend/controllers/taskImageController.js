import cloudinary from "../config/CloudinaryConfig.js";
import Task, { MAX_IMAGES } from "../models/Task.js";
import { canEditTask } from "../utils/permissions.js";

const FOLDER = "pulseworks/task-images";
const POPULATE = [
  { path: "assignedTo", select: "name email" },
  { path: "team", select: "name members" },
  { path: "project", select: "name status" },
];

const isValidId = (id) => typeof id === "string" && /^[a-f\d]{24}$/i.test(id);

// Sends one image (kept in memory by Multer) to Cloudinary
const uploadToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: FOLDER,
        resource_type: "image",
        // Shrinks very large images, never enlarges small ones
        transformation: [{ width: 1200, height: 1200, crop: "limit" }],
      },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    stream.end(buffer);
  });

// Deletes one image. Returns true if it is gone (deleted or already missing).
const destroyImage = async (publicId) => {
  const { result } = await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
  return result === "ok" || result === "not found";
};

// Removes images that were uploaded but should not be kept
const cleanUp = (uploaded) =>
  Promise.all(uploaded.map((img) => destroyImage(img.public_id).catch(() => {})));

// POST /api/tasks/:id/images   (runs after handleTaskImagesUpload, so req.files are valid images)
export const addTaskImages = async (req, res) => {
  let uploaded = [];
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    // Only an admin or the task's creator can change its images
    if (!canEditTask(req, task))
      return res.status(403).json({ message: "You can only change images on your own tasks" });

    // A task can hold at most MAX_IMAGES images in total
    const room = MAX_IMAGES - task.images.length;
    if (room <= 0)
      return res.status(400).json({ message: `This task already has the maximum of ${MAX_IMAGES} images.` });
    if (req.files.length > room)
      return res.status(400).json({
        message: `This task has room for ${room} more image${room === 1 ? "" : "s"}, but you sent ${req.files.length}.`,
      });

    // 1. Upload every image to Cloudinary
    const results = await Promise.allSettled(req.files.map((file) => uploadToCloudinary(file.buffer)));
    uploaded = results.filter((r) => r.status === "fulfilled").map((r) => r.value);

    if (uploaded.length !== results.length) {
      results
        .filter((r) => r.status === "rejected")
        .forEach((r) => console.error("Cloudinary upload failed:", r.reason));
      await cleanUp(uploaded); // all or nothing: remove the ones that did upload
      return res.status(502).json({ message: "Image upload failed. No images were saved. Please try again." });
    }

    // 2. Save the secure_url and public_id of each image on the task
    try {
      task.images.push(...uploaded.map((img) => ({ url: img.secure_url, publicId: img.public_id })));
      await task.save();
    } catch (err) {
      console.error("Saving task images failed:", err);
      await cleanUp(uploaded); // the database failed, so do not leave orphans in Cloudinary
      return res.status(500).json({ message: "Could not save the images. Please try again." });
    }

    await task.populate(POPULATE);
    res.status(201).json(task);
  } catch (err) {
    console.error("Error adding task images:", err);
    await cleanUp(uploaded);
    res.status(500).json({ message: "Internal server error" });
  }
};

// DELETE /api/tasks/:id/images/:imageId
export const removeTaskImage = async (req, res) => {
  try {
    const { id, imageId } = req.params;
    if (!isValidId(imageId)) return res.status(400).json({ message: "Invalid image ID" });

    const task = await Task.findById(id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    if (!canEditTask(req, task))
      return res.status(403).json({ message: "You can only change images on your own tasks" });

    const image = task.images.id(imageId);
    if (!image) return res.status(404).json({ message: "Image not found on this task" });

    // Delete from Cloudinary first. If that fails, keep the database record.
    let deleted = false;
    try {
      deleted = await destroyImage(image.publicId);
    } catch (err) {
      console.error("Cloudinary delete failed:", err);
    }
    if (!deleted)
      return res.status(502).json({ message: "Could not delete the image. Please try again." });

    task.images.pull({ _id: imageId });
    await task.save();
    await task.populate(POPULATE);
    res.json(task);
  } catch (err) {
    console.error("Error removing task image:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};