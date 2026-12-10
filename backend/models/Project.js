import mongoose from "mongoose";

export const PROJECT_STATUSES = ["Planning", "Active", "On Hold", "Completed"];

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Project name is required"],
      trim: true,
      minlength: [2, "Project name must be at least 2 characters"],
      maxlength: [120, "Project name must be at most 120 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1500, "Description must be at most 1500 characters"],
      default: "",
    },
    startDate: {
      type: Date,
      required: [true, "Start date is required"],
    },
    endDate: {
      type: Date,
      required: [true, "End date is required"],
      validate: {
        validator: function (value) {
          if (!this.startDate || !value) return true;
          return new Date(value) >= new Date(this.startDate);
        },
        message: "End date must be on or after the start date",
      },
    },
    status: {
      type: String,
      enum: {
        values: PROJECT_STATUSES,
        message: "Status must be Planning, Active, On Hold, or Completed",
      },
      default: "Planning",
    },
    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Project manager is required"],
    },
    teams: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Team" }],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

projectSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("Project", projectSchema);
