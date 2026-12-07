import Task, { PRIORITIES, STATUSES } from "../models/Task.js";
import User from "../models/User.js";
import cloudinary from "../config/CloudinaryConfig.js";

const isValidId = (id) => typeof id === "string" && /^[a-f\d]{24}$/i.test(id);

// Only these fields can be set by the client
const ALLOWED = ["title", "description", "assignedTo", "priority", "dueDate", "status"];
const pick = (body = {}) =>
  Object.fromEntries(ALLOWED.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

const POPULATE = { path: "assignedTo", select: "name email" };

// Handles validation errors, bad IDs and unexpected errors in one place
const handleError = (err, res) => {
  if (err.name === "ValidationError")
    return res.status(400).json({ message: Object.values(err.errors)[0].message });
  if (err.name === "CastError")
    return res.status(400).json({ message: `Invalid ${err.path}` });
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
};

// Checks that the assigned employee ID is valid and exists
async function checkAssignee(id) {
  if (!isValidId(id)) return { code: 400, message: "Invalid assigned employee ID" };
  if (!(await User.exists({ _id: id })))
    return { code: 404, message: "Assigned employee not found" };
  return null;
}

// Deletes a task's images from Cloudinary. A failure is logged, not thrown,
// because the task is already deleted by the time this runs.
const deleteImagesFromCloudinary = async (images = []) => {
  const results = await Promise.allSettled(
    images.map((img) => cloudinary.uploader.destroy(img.publicId, { resource_type: "image" }))
  );
  results.forEach((r, i) => {
    if (r.status === "rejected")
      console.error(`Could not delete image ${images[i].publicId} from Cloudinary:`, r.reason);
  });
};

// GET /api/tasks   (optional: ?status=Pending&priority=High)
export const getTasks = async (req, res) => {
  try {
    const { status, priority } = req.query;
    const filter = {};

    if (status !== undefined) {
      if (typeof status !== "string" || !STATUSES.includes(status))
        return res.status(400).json({ message: "Invalid status filter" });
      filter.status = status;
    }
    if (priority !== undefined) {
      if (typeof priority !== "string" || !PRIORITIES.includes(priority))
        return res.status(400).json({ message: "Invalid priority filter" });
      filter.priority = priority;
    }

    res.json(await Task.find(filter).populate(POPULATE).sort({ createdAt: -1 }));
  } catch (err) {
    handleError(err, res);
  }
};

// GET /api/tasks/:id
export const getTaskById = async (req, res) => {
  try {
    if (!isValidId(req.params.id))
      return res.status(400).json({ message: "Invalid task ID" });
    const task = await Task.findById(req.params.id).populate(POPULATE);
    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json(task);
  } catch (err) {
    handleError(err, res);
  }
};

// POST /api/tasks
export const createTask = async (req, res) => {
  try {
    const data = pick(req.body);

    if (data.assignedTo !== undefined) {
      const problem = await checkAssignee(data.assignedTo);
      if (problem) return res.status(problem.code).json({ message: problem.message });
    }

    const task = await Task.create({ ...data, createdBy: req.userId });
    await task.populate(POPULATE);
    res.status(201).json(task);
  } catch (err) {
    handleError(err, res);
  }
};

// PUT /api/tasks/:id
export const updateTask = async (req, res) => {
  try {
    if (!isValidId(req.params.id))
      return res.status(400).json({ message: "Invalid task ID" });

    const data = pick(req.body);
    if (Object.keys(data).length === 0)
      return res.status(400).json({ message: "No valid fields to update" });

    if (data.assignedTo !== undefined) {
      const problem = await checkAssignee(data.assignedTo);
      if (problem) return res.status(problem.code).json({ message: problem.message });
    }

    const task = await Task.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    }).populate(POPULATE);
    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json(task);
  } catch (err) {
    handleError(err, res);
  }
};

// DELETE /api/tasks/:id   (also deletes the task's images from Cloudinary)
export const deleteTask = async (req, res) => {
  try {
    if (!isValidId(req.params.id))
      return res.status(400).json({ message: "Invalid task ID" });
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    await deleteImagesFromCloudinary(task.images);

    res.json({ message: "Task deleted", task });
  } catch (err) {
    handleError(err, res);
  }
};