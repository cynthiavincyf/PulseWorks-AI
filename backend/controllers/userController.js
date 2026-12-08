import User from "../models/User.js";
import cloudinary from "../config/CloudinaryConfig.js";

const isValidId = (id) => typeof id === "string" && /^[a-f\d]{24}$/i.test(id);

// Handles validation errors, duplicate emails, bad IDs and unexpected errors in one place
const handleError = (err, res) => {
  if (err.name === "ValidationError")
    return res.status(400).json({ message: Object.values(err.errors)[0].message });
  if (err.code === 11000)
    return res.status(409).json({ message: "Email already exists" });
  if (err.name === "CastError")
    return res.status(400).json({ message: `Invalid ${err.path}` });
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
};

// The protect middleware loads the current role for each authenticated request.
const isAdminRequest = (req) => req.userRole === "admin";

// Only these fields can be set by the client. "role" is allowed for admins only.
const pickFields = (body = {}, isAdmin = false) => {
  const data = {};
  for (const field of ["name", "email", "password"]) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  if (isAdmin && body.role !== undefined) data.role = body.role;
  return data;
};

// Every value must be plain text. This blocks operator injection like {"$gt": ""}
const allText = (data) => Object.values(data).every((v) => typeof v === "string");

// GET /api/users   (admin only)
export const getUsers = async (req, res) => {
  try {
    res.json(await User.find().sort({ createdAt: -1 }));
  } catch (err) {
    handleError(err, res);
  }
};

// GET /api/users/employees   (admin & manager: view employee details for task assignment)
export const getEmployeesList = async (req, res) => {
  try {
    res.json(await User.find({ role: "employee" }).sort({ createdAt: -1 }));
  } catch (err) {
    handleError(err, res);
  }
};

// GET /api/users/:id
export const getUserById = async (req, res) => {
  try {
    if (!isValidId(req.params.id))
      return res.status(400).json({ message: "Invalid user ID" });
    if (!isAdminRequest(req) && String(req.userId) !== req.params.id)
      return res.status(403).json({ message: "You can only view your own account" });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    handleError(err, res);
  }
};

// POST /api/users
export const createUser = async (req, res) => {
  try {
    const data = pickFields(req.body, isAdminRequest(req));
    if (!allText(data))
      return res.status(400).json({ message: "All fields must be text" });

    const user = await User.create(data); // the model hashes the password
    res.status(201).json(user);
  } catch (err) {
    handleError(err, res);
  }
};

// PUT /api/users/:id   (a user can edit themselves, an admin can edit anyone)
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid user ID" });

    const isAdmin = isAdminRequest(req);
    if (!isAdmin && String(req.userId) !== id)
      return res.status(403).json({ message: "You can only update your own account" });

    const data = pickFields(req.body, isAdmin);
    if (Object.keys(data).length === 0)
      return res.status(400).json({ message: "No valid fields to update" });
    if (!allText(data))
      return res.status(400).json({ message: "All fields must be text" });

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.set(data);
    await user.save(); // validates, and re-hashes the password if it changed
    res.json(user);
  } catch (err) {
    handleError(err, res);
  }
};

// DELETE /api/users/:id   (a user can delete themselves, an admin can delete anyone)
// Also deletes the user's profile picture from Cloudinary.
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid user ID" });

    const isAdmin = isAdminRequest(req);
    if (!isAdmin && String(req.userId) !== id)
      return res.status(403).json({ message: "You can only delete your own account" });

    const user = await User.findByIdAndDelete(id);
    if (!user) return res.status(404).json({ message: "User not found" });

    // The account is already deleted, so a Cloudinary failure is only logged
    const publicId = user.profileImage?.publicId;
    if (publicId) {
      try {
        await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
      } catch (err) {
        console.error(`Could not delete profile image ${publicId} from Cloudinary:`, err);
      }
    }

    res.json({ message: "User deleted", user });
  } catch (err) {
    handleError(err, res);
  }
};