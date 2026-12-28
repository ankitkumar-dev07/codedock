
"use strict";

import { Schema, model } from "mongoose";

const ref = (to) => ({
  type: Schema.Types.ObjectId,
  ref: to,
  required: true,
  index: true,
});

const userSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
  },
  { timestamps: true },
);

const projectSchema = new Schema(
  {
    owner: ref("User"),
    name: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      default: "",
    },
  },
  { timestamps: true },
);

// Faster project listing sorted by recently updated
projectSchema.index({ owner: 1, updatedAt: -1 });

const fileSchema = new Schema(
  {
    project: ref("Project"),
    path: {
      type: String,
      required: true,
    },
    content: {
      type: String,
      default: "",
    },
  },
  { timestamps: true },
);

// Fast file lookup and unique file paths per project
fileSchema.index(
  { project: 1, path: 1 },
  { unique: true },
);

export const User = model("User", userSchema);
export const Project = model("Project", projectSchema);
export const ProjectFile = model("ProjectFile", fileSchema);
