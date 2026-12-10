import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { saltRounds } from "../config/authConfig.js";

export const ROLES = ["employee", "manager", "admin"];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      minlength: [2, "Full name must be at least 2 characters"],
      maxlength: [60, "Full name must be at most 60 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Enter a valid email address"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false,
    },
    role: {
      type: String,
      enum: { values: ROLES, message: "Invalid role" },
      default: "employee",
    },
    // false = the account is deactivated and cannot log in. Only an admin can change it.
    isActive: {
      type: Boolean,
      default: true,
    },
    // Set only by the profile image upload API (not by PUT /api/users/:id)
    profileImage: {
      url: { type: String },
      publicId: { type: String },
    },
  },
  { timestamps: true }
);

// Hash the password whenever it is new or changed (never store plain text)
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, saltRounds);
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

// The password can never leak through res.json()
userSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("User", userSchema);