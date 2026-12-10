import User, { ROLES } from "../models/User.js";
import cloudinary from "../config/CloudinaryConfig.js";
import { disconnectUserSockets } from "../config/socket.js";
import { getActiveAdminIds, recordAndEmitActivity } from "../utils/notify.js";
import { allPlainText, escapeRegex, pageInfo, parsePagination } from "../utils/query.js";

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
// "isActive" is NOT here: it can only change through PUT /api/users/:id/status.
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

// Builds the database filter from ?search=&role=&status=active|inactive
const buildUserFilter = (query) => {
  const { search, role, status } = query;
  if (!allPlainText({ search, role, status })) return { error: "Invalid filter" };

  const filter = {};

  if (role) {
    if (!ROLES.includes(role)) return { error: "Invalid role filter" };
    filter.role = role;
  }

  if (status) {
    if (!["active", "inactive"].includes(status)) return { error: "Status filter must be active or inactive" };
    // Older accounts have no isActive value stored, and they count as active
    filter.isActive = status === "active" ? { $ne: false } : false;
  }

  if (search && search.trim()) {
    if (search.length > 100) return { error: "Search text is too long" };
    const pattern = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [{ name: pattern }, { email: pattern }];
  }

  return { filter };
};

// GET /api/users   (admin only)
//   ?search=ann&role=employee&status=active&page=1&limit=10
// Without ?page or ?limit the full list is returned as a plain array, so older screens keep working.
export const getUsers = async (req, res) => {
  try {
    const { filter, error } = buildUserFilter(req.query);
    if (error) return res.status(400).json({ message: error });

    if (req.query.page === undefined && req.query.limit === undefined)
      return res.json(await User.find(filter).sort({ createdAt: -1 }));

    const paging = parsePagination(req.query);
    if (paging.error) return res.status(400).json({ message: paging.error });

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit),
      User.countDocuments(filter),
    ]);

    res.json({ data: users, ...pageInfo(total, paging.page, paging.limit) });
  } catch (err) {
    handleError(err, res);
  }
};

// GET /api/users/employees   (admin & manager: active employees, for task assignment)
export const getEmployeesList = async (req, res) => {
  try {
    res.json(await User.find({ role: "employee", isActive: { $ne: false } }).sort({ createdAt: -1 }));
  } catch (err) {
    handleError(err, res);
  }
};

// GET /api/users/managers   (admin & manager: active managers and admins, for project assignment)
export const getManagersList = async (req, res) => {
  try {
    res.json(
      await User.find({
        role: { $in: ["admin", "manager"] },
        isActive: { $ne: false },
      }).sort({ createdAt: -1 })
    );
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

// POST /api/users   (admin only)
export const createUser = async (req, res) => {
  try {
    const data = pickFields(req.body, isAdminRequest(req));
    if (!allText(data))
      return res.status(400).json({ message: "All fields must be text" });

    const user = await User.create(data); // the model hashes the password
    const otherAdmins = await getActiveAdminIds(req.userId);
    await recordAndEmitActivity({
      type: "user_created",
      category: "admin",
      message: `Created ${user.role} account for ${user.name}`,
      performedBy: req.userId,
      targetUser: user._id,
      recipientIds: otherAdmins,
      broadcastAdmins: true,
    });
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

    if (isAdmin) {
      const otherAdmins = await getActiveAdminIds(req.userId);
      await recordAndEmitActivity({
        type: "user_updated",
        category: "admin",
        message: `Updated user account for ${user.name}`,
        performedBy: req.userId,
        targetUser: user._id,
        recipientIds: [...otherAdmins, user._id],
        broadcastAdmins: true,
      });
    }

    res.json(user);
  } catch (err) {
    handleError(err, res);
  }
};

// PUT /api/users/:id/status   body: { "isActive": true | false }   (admin only)
// Deactivated users cannot log in, and their open sessions stop working.
export const setUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid user ID" });

    const { isActive } = req.body ?? {};
    if (typeof isActive !== "boolean")
      return res.status(400).json({ message: "isActive must be true or false" });

    // An admin who deactivates their own account would lock themselves out
    if (String(req.userId) === id && isActive === false)
      return res.status(400).json({ message: "You cannot deactivate your own account" });

    const user = await User.findByIdAndUpdate(id, { isActive }, { new: true });
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!isActive) {
      await disconnectUserSockets(user._id);
    }

    const otherAdmins = await getActiveAdminIds(req.userId);
    await recordAndEmitActivity({
      type: isActive ? "user_activated" : "user_deactivated",
      category: "admin",
      message: `${isActive ? "Activated" : "Deactivated"} account for ${user.name}`,
      performedBy: req.userId,
      targetUser: user._id,
      recipientIds: otherAdmins,
      broadcastAdmins: true,
    });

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