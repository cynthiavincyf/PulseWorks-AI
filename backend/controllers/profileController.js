import User from "../models/User.js";
import cloudinary from "../config/CloudinaryConfig.js";

const FOLDER = "pulseworks/profile-images";

// Sends the image buffer to Cloudinary and returns the upload result
const uploadToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: FOLDER,
        resource_type: "image",
        transformation: [{ width: 500, height: 500, crop: "limit" }],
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

// GET /api/profile
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    console.error("Error fetching profile:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

// POST /api/profile/image   (runs after handleImageUpload, so req.file is a valid image)
export const uploadProfileImage = async (req, res) => {
  let uploaded;
  try {
    const user = await User.findById(req.userId).select("profileImage");
    if (!user) return res.status(404).json({ message: "User not found" });
    const oldPublicId = user.profileImage?.publicId;

    // 1. Upload the new image
    try {
      uploaded = await uploadToCloudinary(req.file.buffer);
    } catch (err) {
      console.error("Cloudinary upload failed:", err);
      return res.status(502).json({ message: "Image upload failed. Please try again." });
    }

    // 2. Save the URL and public ID in MongoDB
    let updated;
    try {
      updated = await User.findByIdAndUpdate(
        req.userId,
        { profileImage: { url: uploaded.secure_url, publicId: uploaded.public_id } },
        { new: true, runValidators: true }
      );
    } catch (err) {
      // Database failed: remove the image we just uploaded so nothing is left behind
      console.error("Saving profile image failed:", err);
      await destroyImage(uploaded.public_id).catch(() => {});
      return res.status(500).json({ message: "Could not save the profile image. Please try again." });
    }

    // 3. Delete the previous image (the new one is already saved, so this can fail safely)
    if (oldPublicId && oldPublicId !== uploaded.public_id) {
      await destroyImage(oldPublicId).catch((err) =>
        console.error("Could not delete the old profile image:", err)
      );
    }

    res.status(200).json({ message: "Profile image uploaded", user: updated });
  } catch (err) {
    console.error("Error uploading profile image:", err);
    if (uploaded) await destroyImage(uploaded.public_id).catch(() => {});
    res.status(500).json({ message: "Internal server error" });
  }
};

// DELETE /api/profile/image
export const removeProfileImage = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("profileImage");
    if (!user) return res.status(404).json({ message: "User not found" });

    const publicId = user.profileImage?.publicId;
    if (!publicId) return res.status(404).json({ message: "No profile image to delete" });

    // Delete from Cloudinary first. If that fails, keep the database record.
    try {
      await destroyImage(publicId);
    } catch (err) {
      console.error("Cloudinary delete failed:", err);
      return res.status(502).json({ message: "Could not delete the image. Please try again." });
    }

    const updated = await User.findByIdAndUpdate(
      req.userId,
      { $unset: { profileImage: 1 } },
      { new: true }
    );
    res.json({ message: "Profile image deleted", user: updated });
  } catch (err) {
    console.error("Error deleting profile image:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};