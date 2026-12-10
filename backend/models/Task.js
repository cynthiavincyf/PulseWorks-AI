import mongoose from "mongoose";

export const PRIORITIES = ["Low", "Medium", "High"];
export const STATUSES = ["Pending", "In Progress", "In Review", "Completed"];
export const MAX_IMAGES = 5;
export const MAX_ASSIGNEES = 10;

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
    // One or more employees. Older tasks that stored a single ID are
    // read as a list with one person, so nothing needs migrating.
    assignedTo: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
      validate: [
        {
          validator: (list) => list.length >= 1,
          message: "Assign the task to at least one employee",
        },
        {
          validator: (list) => list.length <= MAX_ASSIGNEES,
          message: `A task can be assigned to at most ${MAX_ASSIGNEES} employees`,
        },
      ],
    },
    priority: {
      type: String,
      enum: { values: PRIORITIES, message: "Priority must be Low, Medium or High" },
      default: "Medium",
    },
    dueDate: { type: Date, required: [true, "Due date is required"] },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: "Status must be Pending, In Progress, In Review or Completed",
      },
      default: "Pending",
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      default: null,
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
    comments: {
      type: [
        {
          text: {
            type: String,
            required: [true, "Comment text is required"],
            trim: true,
            maxlength: [1000, "Comment must be at most 1000 characters"],
          },
          author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
          },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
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