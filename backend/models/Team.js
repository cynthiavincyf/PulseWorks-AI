import mongoose from "mongoose";

export const MIN_TEAM_MEMBERS = 1;

const teamSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Team name is required"],
      trim: true,
      unique: true,
      minlength: [2, "Team name must be at least 2 characters"],
      maxlength: [80, "Team name must be at most 80 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, "Team description must be at most 300 characters"],
      default: "",
    },
    leader: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    members: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
      validate: [
        {
          validator: (list) => Array.isArray(list) && list.length >= MIN_TEAM_MEMBERS,
          message: "A team must include at least one member",
        },
        {
          validator: (list) => {
            const ids = (list || []).map((id) => String(id));
            return new Set(ids).size === ids.length;
          },
          message: "Duplicate team membership is not allowed",
        },
      ],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

teamSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("Team", teamSchema);
