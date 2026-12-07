import mongoose from "mongoose";

export const PRIORITIES = ["Low", "Medium", "High"];
export const STATUSES = ["Pending", "In Progress", "Completed"];
export const MAX_IMAGES = 5;

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
      minlength: [3, "Task title must be at least 3 characters"],
      maxlength: [100, "Task title must be at most 100 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [1000, "Description must be at most 1000 characters"],
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Assigned employee is required"],
    },
    priority: {
      type: String,
      enum: { values: PRIORITIES, message: "Priority must be Low, Medium or High" },
      default: "Medium",
    },
    dueDate: { type: Date, required: [true, "Due date is required"] },
    status: {
      type: String,
      enum: { values: STATUSES, message: "Status must be Pending, In Progress or Completed" },
      default: "Pending",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Images stored in Cloudinary. Set only by the task image upload API,
    // never by POST or PUT /api/tasks.
    images: {
      type: [
        {
          url: { type: String, required: true },
          publicId: { type: String, required: true },
        },
      ],
      default: [],
      validate: [
        (list) => list.length <= MAX_IMAGES,
        `A task can have at most ${MAX_IMAGES} images`,
      ],
    },
  },
  { timestamps: true }
);

taskSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("Task", taskSchema);